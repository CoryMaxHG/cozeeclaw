"""Release sign-off alarm (Tokyo world, 11 Dec 2026).

On a release day a bot posts a "sign-off window is open" message in a Slack channel, and replies in its thread once the
approver signs ("<approver> approved the release" / "<approver> blocked the release"). While today's window is open,
at least one other person has signed (17 Dec) and the approver has not, Goku charges a Spirit Bomb on the street (signoff.js); clicking him opens the sign-off page.

Everything specific to one team (page URL, channel, bot phrases, approver) lives in data/signoff-config.json, which
stays on this Mac (data/ is gitignored). Without that file the alarm is off. Keys:
  url, channel_id, channel_name, open_phrase, approver
The sign-off page needs a browser login, so this asks a headless Claude (Haiku, Slack tools only) to read the thread:
every 2 minutes from 8:00 to 14:00 (10 minutes otherwise, 6:00-18:00), and not again that day once someone has signed. Nothing opens on screen.
"""
import datetime, json, os, re, shutil, subprocess, sys, threading, time

EVERY = 600                 # seconds between looks outside the release hours
FAST, FAST_HOURS = 120, (8, 14)   # release windows open ~9:45-10:30: look every 2 min then (15 Dec: a 10-min search look missed one for 40 min)
HOURS = (6, 18)             # local hours to look in
# Read the channel itself, never Slack search: search indexes new messages late (15 Dec 2026 the 10:25 window message
# was not in search results at 10:34, 10:44 or 10:54, so Goku never came). Channel history is live.
TOOLS = ['mcp__claude_ai_Slack__slack_read_channel', 'mcp__claude_ai_Slack__slack_read_thread']
PROMPT = """Read Slack channel #{channel_name} with slack_read_channel (channel_id {channel_id}, oldest "{oldest}", limit 100, response_format "detailed"). Do NOT use search. Find the newest message whose text contains '{open_phrase}' (posted by a bot). If there is none, reply exactly {{"title": null, "ts": null, "cory": null, "others": []}} and stop.
Otherwise read its thread with slack_read_thread (channel_id {channel_id}, message_ts = that message's "Message TS", response_format "concise").
Reply with ONLY one line of JSON and nothing else:
{{"title": "<the message text before the first colon, e.g. Release Thursday, Dec 10>", "ts": "<message ts>", "cory": "approved" | "blocked" | null, "others": ["<Name>", ...]}}
"cory" is "approved" if a thread reply says "{approver} approved the release", "blocked" if one says "{approver} blocked", else null.
"others" lists, oldest first, every OTHER person (not {approver}) whose thread reply says "<Name> approved the release" or "<Name> blocked the release"; [] if none."""

_cfg = {}


def _config():
    return _cfg if _cfg.get('url') and _cfg.get('channel_id') else None


_lock = threading.Lock()
_state = {}
_file = None
_run_dir = None


def _today():
    d = datetime.datetime.now()
    return d.date().isoformat(), f"{d.strftime('%A')}, {d.strftime('%b')} {d.day}"      # e.g. "Friday, Dec 11"


def _save():
    try:
        with open(_file, 'w') as f:
            json.dump(_state, f)
    except Exception:
        pass


def check():
    """Look once (never two at a time). Keeps the last good answer if this look fails."""
    if not _config() or not _lock.acquire(blocking=False):
        return
    try:
        midnight = datetime.datetime.combine(datetime.date.today(), datetime.time())      # only today's messages
        prompt = PROMPT.format(oldest=str(int(midnight.timestamp())),
                               **{k: _cfg.get(k, '') for k in ('channel_name', 'channel_id', 'open_phrase', 'approver')})
        claude = shutil.which('claude') or '/opt/homebrew/bin/claude'
        p = subprocess.run([claude, '-p', '--model', 'haiku', '--allowedTools', *TOOLS, '--', prompt], cwd=_run_dir,
                           stdin=subprocess.DEVNULL, capture_output=True, text=True, timeout=240)
        m = re.findall(r'\{[^{}]*"title"[^{}]*\}', (p.stdout or '').replace('\n', ' '))
        if not m:
            _state.update(ok=False, error=(p.stdout or p.stderr or '')[-300:], checked=time.time())
            return _save()
        got = json.loads(m[-1])
        day, label = _today()
        is_today = str(got.get('title') or '').strip().endswith(label)
        cory = got.get('cory') if got.get('cory') in ('approved', 'blocked') else None
        others = [str(n).strip() for n in (got.get('others') or []) if str(n).strip()] if is_today else []
        _state.clear()
        # Goku only comes once someone else has signed (Cory, 17 Dec: "at least one person signs off first"), so 'open'
        # = window open AND another sign-off in; 'window' = the bot's window message alone.
        _state.update(ok=True, day=day, title=got.get('title'), ts=got.get('ts'), window=is_today, others=others,
                      open=bool(is_today and others), signed=bool(is_today and cory),
                      decision=cory if is_today else None, checked=time.time())
        _save()
    except Exception as e:
        _state.update(ok=False, error=str(e)[-300:], checked=time.time())
        _save()
    finally:
        _lock.release()


def _loop():
    while True:
        day, _ = _today()
        hour = datetime.datetime.now().hour
        done_today = _state.get('day') == day and _state.get('signed')
        if HOURS[0] <= hour < HOURS[1] and not done_today:
            check()
        time.sleep(FAST if FAST_HOURS[0] <= hour < FAST_HOURS[1] and not done_today else EVERY)


def check_soon(*delays):
    for d in delays:
        threading.Timer(d, check).start()


def status():
    day, _ = _today()
    s = dict(_state)
    if s.get('day') != day:                                  # yesterday's answer says nothing about today
        s.update(open=False, window=False, others=[], signed=False, decision=None)
    s['url'] = (_config() or {}).get('url')
    s['approver'] = _cfg.get('approver') or ''
    s['configured'] = bool(_config())
    return s


_watching = threading.Event()


def _watch(minutes=20, every=30):
    """After the approver opens the page, look every 30 s (for up to 20 min) so Goku throws within about a minute of Approve."""
    try:
        end = time.time() + minutes * 60
        while time.time() < end:
            time.sleep(every)
            check()
            if _state.get('day') == _today()[0] and _state.get('signed'):
                break
    finally:
        _watching.clear()


def open_page():
    if not _config():
        return
    if sys.platform == 'win32':
        os.startfile(_cfg['url'])                            # Windows: the default browser
    else:
        subprocess.Popen(['open', _cfg['url']])
    if not _watching.is_set():
        _watching.set()
        threading.Thread(target=_watch, daemon=True, name='signoff-watch').start()


def start(data_dir):
    global _file, _run_dir
    _file = os.path.join(data_dir, 'signoff.json')
    _run_dir = os.path.join(data_dir, 'signoff-run')
    os.makedirs(_run_dir, exist_ok=True)
    try:
        with open(os.path.join(data_dir, 'signoff-config.json')) as f:
            _cfg.update(json.load(f))
    except Exception:
        pass                                                  # no config: the alarm stays off
    try:
        with open(_file) as f:
            _state.update(json.load(f))
    except Exception:
        pass
    threading.Thread(target=_loop, daemon=True, name='signoff').start()
