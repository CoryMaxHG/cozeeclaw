"""💬 Slack tags waiting on a reply (Tokyo world, Cory's Jam 520a78d7, 23 Dec 2026).

"If I am tagged on something in Slack and I haven't replied, I want the button to be glowing red and bouncing so that I
can review it and reply to it." A headless Claude (Haiku, two read-only Slack tools) looks every 5 minutes from 7:00 to
21:00 for messages from people (not bots) in the last 7 days that tag the user and that the user has not replied to in
the thread since. The button under 🖥️ in tokyo.js glows red and bounces while any are waiting; clicking it lists them.

Settings (data/drafts-config.json, stays on this Mac): {"slack_user_id": "U..."}. Without it the button stays hidden.
"""
import datetime, json, os, re, shutil, subprocess, threading, time

EVERY = 300                 # seconds between looks
HOURS = (7, 21)             # local hours to look in
DAYS = 7                    # how far back a tag still counts
TOOLS = ['mcp__claude_ai_Slack__slack_search_public_and_private', 'mcp__claude_ai_Slack__slack_read_thread']
PROMPT = """Find Slack messages from the last {days} days that tag me (my Slack user id is {me}) that I have not replied to yet.
1. Call slack_search_public_and_private with query "<@{me}> after:{after}", sort "timestamp", sort_dir "desc", limit 20, response_format "detailed". Also call it with query "<@{me}> on:{today}" the same way (today's messages can be missing from the first search).
   Drop messages written by {me}. Drop messages posted by bots, apps or integrations (alerts, test reports, triage bots, Datadog, GitHub, Linear, workflows): keep only messages a person typed.
2. For each remaining message, read its thread with slack_read_thread (channel_id = its channel; message_ts = its thread ts if it is a thread reply, else its own ts; response_format "detailed"). It is ANSWERED (leave it out) if ANY of these is true, otherwise it is NOT answered:
   a. a message in that thread from user {me} is newer than the tagging message;
   b. a newer message in that thread, from anyone including bots or apps, says I already did what was asked (e.g. "<my name> approved the release", "<my name> blocked the release", "<my name> signed off"; my name is the name Slack shows for {me});
   c. the person who tagged me later posted in that thread that it is settled (e.g. "thanks team, will proceed", "never mind", "all good");
   d. the tag asks me nothing: a cc, an FYI, an announcement or praise with no question or request for me.
3. Reply with ONLY one line of JSON and nothing else, newest first, at most 15 items, only the NOT answered ones:
{{"items": [{{"ts": "<message ts>", "channel_id": "<id>", "channel": "<#name, or DM>", "from": "<sender display name>", "text": "<first 160 chars of the message, mentions written as @name>", "link": "<permalink exactly as Slack gave it>"}}]}}
If there are none reply {{"items": []}}."""

_cfg = {}
_lock = threading.Lock()
_state = {'items': [], 'ok': None, 'checked': 0}
_done = {}                  # thread key -> time the user pressed ✓ Done on it (Cory's Jam 879b159d: Done sticks per
                            # thread; only a NEWER tag in that same thread shows again)
_agents = {}                # ts -> chat id of the agent chat working on it (Cory's Jam 679e2309: the card turns yellow)
_file = _done_file = _agents_file = _run_dir = None


def _save():
    for path, obj in ((_file, _state), (_done_file, _done), (_agents_file, _agents)):
        try:
            with open(path, 'w') as f:
                json.dump(obj, f)
        except Exception:
            pass


def check():
    """Look once (never two at a time). Keeps the last good answer if this look fails."""
    me = _cfg.get('slack_user_id')
    if not me or not _lock.acquire(blocking=False):
        return
    try:
        _state['checking'] = True
        now = datetime.datetime.now()
        prompt = PROMPT.format(me=me, days=DAYS, today=now.date().isoformat(),
                               after=(now - datetime.timedelta(days=DAYS + 1)).date().isoformat())
        claude = shutil.which('claude') or '/opt/homebrew/bin/claude'
        p = subprocess.run([claude, '-p', '--model', 'haiku', '--allowedTools', *TOOLS, '--', prompt], cwd=_run_dir,
                           stdin=subprocess.DEVNULL, capture_output=True, text=True, timeout=300)
        out = (p.stdout or '').replace('\n', ' ')
        m = re.search(r'\{\s*"items"\s*:\s*\[.*\]\s*\}', out)
        if not m:
            _state.update(ok=False, error=(p.stdout or p.stderr or '')[-300:], checked=time.time())
            return
        items, seen = [], set()
        for it in json.loads(m.group(0)).get('items') or []:
            it = _clean(it) if isinstance(it, dict) else None
            if it and it['ts'] not in seen:
                seen.add(it['ts'])
                items.append(it)
        _state.update(ok=True, items=items, error=None, checked=time.time())
        old = time.time() - (DAYS + 2) * 86400                 # Done is kept per thread until its tags are too old to list,
        for k in [k for k, at in _done.items() if at < old]:   # never dropped because one look missed the tag (Haiku is
            del _done[k]                                       # not steady, so a missed look used to bring it back)
        for ts in [t for t in _agents if t not in {i['ts'] for i in items}]:
            del _agents[ts]                                   # replied in Slack: the agent's claim goes with it
    except Exception as e:
        _state.update(ok=False, error=str(e)[-300:], checked=time.time())
    finally:
        _state['checking'] = False
        _save()
        _lock.release()


def _loop():
    time.sleep(20)                                           # let the helper finish starting
    while True:
        if HOURS[0] <= datetime.datetime.now().hour < HOURS[1]:
            check()
        time.sleep(EVERY)


def check_soon(*delays):
    for d in delays:
        threading.Timer(d, check).start()


def _clean(it):
    """Take the message ts and channel from the permalink, never from Haiku's own fields: Haiku miscopies digits (Cory's Jam
    5b5a71de: a Friday tag came back as ts 1798620270, six days in the FUTURE, so it read "just now" and was newer
    than Cory's ✓ Done, so it came back). A tag with no real permalink, or one from the future, is dropped."""
    link = str(it.get('link') or '')
    m = re.match(r'https://[a-z0-9-]+\.slack\.com/archives/([A-Z0-9]+)/p(\d{10})(\d{6})', link)
    if not m:
        return None
    ts = '%s.%s' % (m.group(2), m.group(3))
    if float(ts) > time.time() + 120 or float(ts) < time.time() - (DAYS + 1) * 86400:
        return None
    out = {k: str(it.get(k) or '')[:300] for k in ('channel', 'from', 'text', 'link')}
    out.update(ts=ts, channel_id=m.group(1))
    return out


def _thread(it):
    """channel:thread ts of a tag (its own ts when it is not a thread reply)."""
    m = re.search(r'thread_ts=([0-9.]+)', it.get('link') or '')
    return '%s:%s' % (it.get('channel_id') or '', m.group(1) if m else it['ts'])


def _hidden(it):
    at = _done.get(_thread(it), _done.get(':' + it['ts']))
    try:
        return at is not None and float(it['ts']) <= at
    except ValueError:
        return True


def status():
    s = dict(_state)
    s['items'] = [i for i in _state.get('items') or [] if not _hidden(i)]
    s['configured'] = bool(_cfg.get('slack_user_id'))
    s['agents'] = {i['ts']: _agents[i['ts']] for i in s['items'] if i['ts'] in _agents}
    return s


def open_link(ts):
    """Open one tagged message in Slack (the permalink opens the Slack app) and look again a bit later."""
    it = next((i for i in _state.get('items') or [] if i['ts'] == ts), None)
    if it and it['link'].startswith('https://'):
        subprocess.Popen(['open', it['link']])
        check_soon(180, 600)
    return bool(it)


def mark_done(ts):
    """Hide this tag and every other tag in its thread up to now; a tag posted later in the thread shows again."""
    it = next((i for i in _state.get('items') or [] if i['ts'] == str(ts)), None)
    at = time.time()                                          # pressed now: hides every tag in the thread up to now
    _done[_thread(it) if it else ':' + str(ts)] = at
    _save()


def set_agent(ts, chat):
    """An agent chat took this tag (chat id), or let it go (empty chat id)."""
    ts, chat = str(ts), str(chat or '')[:80]
    if chat:
        _agents[ts] = chat
    else:
        _agents.pop(ts, None)
    _save()


def _load_done(d):
    if isinstance(d, dict):
        _done.update({str(k): min(float(v), time.time()) for k, v in d.items()})   # an old file could hold a future
        return                                                                    # time from a miscopied ts
    for ts in d or []:                                        # older file: a list of tag ts, Done pressed about now
        it = next((i for i in _state.get('items') or [] if i['ts'] == str(ts)), None)
        _done[_thread(it) if it else ':' + str(ts)] = time.time()


def start(data_dir):
    global _file, _done_file, _agents_file, _run_dir
    _file = os.path.join(data_dir, 'mentions.json')
    _done_file = os.path.join(data_dir, 'mentions-done.json')
    _agents_file = os.path.join(data_dir, 'mentions-agents.json')
    _run_dir = os.path.join(data_dir, 'mentions-run')
    os.makedirs(_run_dir, exist_ok=True)
    try:
        with open(os.path.join(data_dir, 'drafts-config.json')) as f:
            _cfg.update(json.load(f))
    except Exception:
        pass                                                  # no Slack user id: the button stays hidden
    def _put_state(d):
        _state.update(d, checking=False)
        _state['items'] = [c for c in (_clean(i) for i in _state.get('items') or [] if isinstance(i, dict)) if c]
    for path, put in ((_file, _put_state), (_done_file, _load_done), (_agents_file, _agents.update)):
        try:
            with open(path) as f:
                put(json.load(f))
        except Exception:
            pass
    threading.Thread(target=_loop, daemon=True, name='mentions').start()
