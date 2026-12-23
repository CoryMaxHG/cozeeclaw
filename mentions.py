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
2. For each remaining message, read its thread with slack_read_thread (channel_id = its channel; message_ts = its thread ts if it is a thread reply, else its own ts; response_format "detailed"). It is REPLIED if any message in that thread from user {me} is newer than the tagging message. Otherwise it is NOT replied.
3. Reply with ONLY one line of JSON and nothing else, newest first, at most 15 items, only the NOT replied ones:
{{"items": [{{"ts": "<message ts>", "channel_id": "<id>", "channel": "<#name, or DM>", "from": "<sender display name>", "text": "<first 160 chars of the message, mentions written as @name>", "link": "<permalink>"}}]}}
If there are none reply {{"items": []}}."""

_cfg = {}
_lock = threading.Lock()
_state = {'items': [], 'ok': None, 'checked': 0}
_done = set()               # ts the user marked handled by hand (e.g. answered with a reaction)
_agents = {}                # ts -> chat id of the agent chat working on it (Cory's Jam 679e2309: the card turns yellow)
_file = _done_file = _agents_file = _run_dir = None


def _save():
    for path, obj in ((_file, _state), (_done_file, sorted(_done)), (_agents_file, _agents)):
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
        items = []
        for it in json.loads(m.group(0)).get('items') or []:
            if isinstance(it, dict) and it.get('ts') and str(it.get('link', '')).startswith('https://'):
                items.append({k: str(it.get(k) or '')[:300] for k in ('ts', 'channel_id', 'channel', 'from', 'text', 'link')})
        _state.update(ok=True, items=items, error=None, checked=time.time())
        _done.intersection_update(i['ts'] for i in items)      # forget hand-marked ones once Slack no longer lists them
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


def status():
    s = dict(_state)
    s['items'] = [i for i in _state.get('items') or [] if i['ts'] not in _done]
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
    _done.add(str(ts))
    _save()


def set_agent(ts, chat):
    """An agent chat took this tag (chat id), or let it go (empty chat id)."""
    ts, chat = str(ts), str(chat or '')[:80]
    if chat:
        _agents[ts] = chat
    else:
        _agents.pop(ts, None)
    _save()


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
    for path, put in ((_file, lambda d: _state.update(d, checking=False)), (_done_file, _done.update), (_agents_file, _agents.update)):
        try:
            with open(path) as f:
                put(json.load(f))
        except Exception:
            pass
    threading.Thread(target=_loop, daemon=True, name='mentions').start()
