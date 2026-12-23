"""Close the Chrome tabs Claude opened once the Claude that opened them is gone or idle (Cory's Jam 3524a682, 21 Dec 2026).

"We got all these Claude sessions open ... They've been open for hours. If they're not doing anything and they're stale,
get rid of them. I never want them to be open. They should be associated with somebody here."

Every Claude-in-Chrome tab belongs to the Claude session that used it: its id is in that session's own chat file
(~/.claude/projects/<folder>/<session>.jsonl, and the helper agents' <session>/subagents/*.jsonl), inside the results of
its mcp__claude-in-chrome__* tool calls ("tabId 813731406"). Chrome's AppleScript tab id is the same number.
A tab is closed when every session that used it:
  - is gone (no live `claude` with that session in ~/.claude/sessions/<pid>.json: its window or chat was closed), or
  - has sat idle (not working) for IDLE_MIN minutes.
A Cozeeclaw window closed with "Close" or "Check windows" closes its Claude's tabs at once (close_for).

Never closed: a tab no Claude session used (Cory's own tabs), a tab whose Claude's last reply waits on him (_waits_on_him), the tab he is looking at (front tab of the front window while
Chrome is the front app), and any tab of a session still working. Only tool calls made after Chrome last started count,
so an old chat can never claim a new tab that happens to get the same id. Mac only (AppleScript); elsewhere it does nothing.
"""
import glob, json, os, re, subprocess, sys, threading, time, datetime

HOME = os.path.expanduser('~')
PROJECTS = os.path.join(HOME, '.claude', 'projects')
SESSIONS = os.path.join(HOME, '.claude', 'sessions')
IDLE_MIN = 30              # an idle Claude's tabs go after this many quiet minutes (a chat's Claude also stops after 30)
WAIT_MAX_H = 24            # a Claude waiting on Cory keeps its tabs this long after its last word
EVERY = 60                 # seconds between sweeps
LOOK_BACK_DAYS = 3         # chat files older than this cannot hold a tab of the running Chrome
_TAB = re.compile(r'tabId"?\s*[:=]?\s*"?(\d{6,})')
_TAB_URL = re.compile(r'tabId"?\s*[:=]?\s*"?(\d{6,})[^\n]{0,300}?(https?://[^\s"\\)<>]+)')      # "tabId N: "title" (https://…)" and {"tabId": N, "url": …}

_lock = threading.Lock()
_files = {}                # chat file -> {'off': bytes read, 'sid': session, 'uses': set(tool_use ids), 'tabs': {tab: last time}}
_last = {'at': 0, 'closed': []}


def _osa(script, timeout=10):
    try:
        p = subprocess.run(['osascript', '-e', script], capture_output=True, text=True, timeout=timeout)
        return p.stdout.strip() if p.returncode == 0 else None
    except Exception:
        return None


def _chrome_started():
    """When the running Chrome started (epoch seconds), else None when Chrome is not running."""
    try:
        pid = subprocess.run(['pgrep', '-x', 'Google Chrome'], capture_output=True, text=True, timeout=5).stdout.split()
        if not pid:
            return None
        s = subprocess.run(['ps', '-o', 'lstart=', '-p', pid[0]], capture_output=True, text=True, timeout=5).stdout.strip()
        return time.mktime(time.strptime(s, '%a %b %d %H:%M:%S %Y'))
    except Exception:
        return None


def _when(ts):
    try:
        return datetime.datetime.fromisoformat(ts.replace('Z', '+00:00')).timestamp()
    except Exception:
        return 0


def _read(path):
    """Read what is new in one chat file: which Chrome tabs its Claude used, and when."""
    f = _files.get(path)
    if f is None:
        parts = os.path.relpath(path, PROJECTS).split(os.sep)
        sid = parts[1] if 'subagents' in parts else os.path.splitext(parts[-1])[0]
        f = _files[path] = {'off': 0, 'sid': sid, 'uses': set(), 'tabs': {}, 'urls': {}}
    try:
        size = os.path.getsize(path)
        if size < f['off']:
            f.update(off=0, uses=set(), tabs={}, urls={})
        if size == f['off']:
            return f
        with open(path, 'rb') as fh:
            fh.seek(f['off'])
            data = fh.read()
    except OSError:
        return f
    end = data.rfind(b'\n') + 1           # a half-written last line waits for the next sweep
    f['off'] += end
    for line in data[:end].splitlines():
        if b'claude-in-chrome' not in line and b'tabId' not in line:
            continue
        try:
            d = json.loads(line)
        except Exception:
            continue
        c = (d.get('message') or {}).get('content')
        if not isinstance(c, list):
            continue
        at = _when(d.get('timestamp') or '')
        for x in c:
            if not isinstance(x, dict):
                continue
            if x.get('type') == 'tool_use' and str(x.get('name', '')).startswith('mcp__claude-in-chrome__'):
                f['uses'].add(x.get('id'))
                text = json.dumps(x.get('input') or {})
            elif x.get('type') == 'tool_result' and x.get('tool_use_id') in f['uses']:
                cs = x.get('content')
                text = cs if isinstance(cs, str) else ' '.join(i.get('text', '') for i in (cs or []) if isinstance(i, dict))
            else:
                continue
            for t in _TAB.findall(text):
                f['tabs'][t] = max(f['tabs'].get(t, 0), at)
            for t, u in _TAB_URL.findall(text.replace('\\/', '/')):
                f['urls'][t] = u.rstrip('.,;')      # the page it last had there: if the tab goes, show() finds or reopens it
    return f


def owners(since):
    """tab id -> set of session ids that used it after `since`."""
    cut = time.time() - LOOK_BACK_DAYS * 86400
    paths = glob.glob(os.path.join(PROJECTS, '*', '*.jsonl')) + glob.glob(os.path.join(PROJECTS, '*', '*', 'subagents', '*.jsonl'))
    out = {}
    for p in paths:
        try:
            if os.path.getmtime(p) < cut:
                continue
        except OSError:
            continue
        f = _read(p)
        for t, at in f['tabs'].items():
            if at >= since:
                out.setdefault(t, set()).add(f['sid'])
    return out


def _live():
    """session id -> {'busy': bool, 'quiet': seconds since it last changed state} for every running claude."""
    out = {}
    for p in glob.glob(os.path.join(SESSIONS, '*.json')):
        try:
            d = json.load(open(p))
            os.kill(int(d['pid']), 0)
        except Exception:
            continue
        busy = d.get('status') != 'idle'
        quiet = time.time() - (d.get('statusUpdatedAt') or d.get('updatedAt') or 0) / 1000
        sid = d.get('sessionId')
        if sid:
            o = out.setdefault(sid, {'busy': False, 'quiet': quiet})
            o['busy'] = o['busy'] or busy
            o['quiet'] = min(o['quiet'], quiet)
    return out


def _waits_on_him(sid):
    """True when this session's last reply hands Cory something to do in Chrome or elsewhere ("Your one step: click Sign in with
    Google ... reply 'in' when you're done") and he has not answered yet: its tabs are what he needs, so they stay (22 Dec 2026).
    Gives up after WAIT_MAX_H hours of silence."""
    try:
        import terminals                     # here, not at the top: terminals imports this file
        f = terminals._session_file(sid)
        if not f or time.time() - os.path.getmtime(f) > WAIT_MAX_H * 3600:
            return False
        text, mine = terminals._said(sid)
        return bool(text) and not mine and terminals.needs_you(text)
    except Exception:
        return False


def _tabs():
    """[(window id, tab id, url)] for every Chrome tab, and the tab Cory is looking at (or None)."""
    s = _osa('''set out to ""
tell application "System Events" to set fr to (name of first process whose frontmost is true)
tell application "Google Chrome"
  if (count of windows) > 0 and fr is "Google Chrome" then set out to "FRONT|" & (id of active tab of front window) & linefeed
  set wids to id of every window
  repeat with i from 1 to count of wids
    set wi to item i of wids
    try
      set tids to id of every tab of window id wi
      repeat with j from 1 to count of tids
        set out to out & wi & "|" & (item j of tids) & linefeed
      end repeat
    end try
  end repeat
end tell
return out''')
    if s is None:
        return [], None
    rows, front = [], None
    for line in s.splitlines():
        a = line.split('|')
        if a[0] == 'FRONT':
            front = a[1]
        elif len(a) == 2:
            rows.append((a[0], a[1]))
    return rows, front


def _q(s):
    return str(s).replace('\\', '\\\\').replace('"', '\\"')


def _tab_urls():
    """[(window id, tab id, url)] for every Chrome tab."""
    s = _osa('''set out to ""
tell application "Google Chrome"
  set wids to id of every window
  repeat with i from 1 to count of wids
    set wi to item i of wids
    try
      set tids to id of every tab of window id wi
      set us to URL of every tab of window id wi
      repeat with j from 1 to count of tids
        set out to out & wi & "|" & (item j of tids) & "|" & (item j of us) & linefeed
      end repeat
    end try
  end repeat
end tell
return out''')
    return [tuple(l.split('|', 2)) for l in (s or '').splitlines() if l.count('|') >= 2]


def _close(ids):
    closed = []
    for wid, tid in ids:
        if _osa(f'tell application "Google Chrome" to close (tab id {tid} of window id {wid})') is not None:
            closed.append(tid)
    return closed


def sweep(only_sid=None):
    """Close the Claude tabs whose Claude is gone or idle. With only_sid, close that session's tabs now (its window closed)."""
    if sys.platform != 'darwin':
        return {'closed': 0}
    with _lock:
        since = _chrome_started()
        if since is None:
            return {'closed': 0}
        own = owners(since)
        if not own:
            return {'closed': 0}
        live = _live()
        rows, front = _tabs()
        go = []
        for wid, tid in rows:
            sids = own.get(tid)
            if not sids or tid == front:
                continue
            if only_sid:
                if only_sid not in sids or any(live.get(s, {}).get('busy') for s in sids if s != only_sid):
                    continue
            elif any(s in live and (live[s]['busy'] or live[s]['quiet'] < IDLE_MIN * 60) for s in sids):
                continue
            elif any(_waits_on_him(s) for s in sids):
                continue                    # its Claude ended asking him to do something (often right in this tab): never taken away
            go.append((wid, tid))
        closed = _close(go)
        if closed:
            _last.update(at=time.time(), closed=closed)
            print(f'chrometabs: closed {len(closed)} Claude tab(s)', flush=True)
        return {'closed': len(closed)}


_has = {}                  # sid -> (checked at, has tabs): the cards ask every few seconds


def _times_of(sid, since):
    """tab id -> when this session (or its subagents) last used it, since Chrome started. Call with _lock held."""
    owners(since)
    out = {}
    for f in _files.values():
        if f['sid'] == sid:
            for t, at in f['tabs'].items():
                if at >= since:
                    out[t] = max(out.get(t, 0), at)
    return out


def has_tabs(sid):
    """Did this Claude use a Chrome tab since Chrome started? Cheap (no AppleScript): the Talk card shows its 'Open its Chrome tab'
    button on this (Cory's Jam c9cd66fc, 23 Dec 2026: "which Chrome tab? put a button here")."""
    if not sid or sys.platform != 'darwin':
        return False
    c = _has.get(sid)
    if c and time.time() - c[0] < 20:
        return c[1]
    since = _chrome_started()
    with _lock:
        v = bool(since and _times_of(sid, since))
    _has[sid] = (time.time(), v)
    return v


def show(sid):
    """Bring forward the Chrome tab this Claude used last (the one it is asking him to click in), un-minimizing its window."""
    if not sid or sys.platform != 'darwin':
        return 400, {'error': 'No Claude to find a tab for.'}
    since = _chrome_started()
    if since is None:
        return 404, {'error': 'Chrome is not open.'}
    with _lock:
        times = _times_of(sid, since)
        urls = {t: u for f in _files.values() if f['sid'] == sid for t, u in f.get('urls', {}).items() if t in times}
    rows = _tab_urls()
    where = {tid: wid for wid, tid, _ in rows}
    open_ = sorted((t for t in times if t in where), key=lambda t: -times[t])
    if not times:
        return 404, {'error': 'This Claude has not used a Chrome tab.'}
    if not open_:      # its tab is gone (closed by hand, or Chrome reloaded it): the same page in another tab, else open the page again
        last = max((t for t in times if t in urls), key=lambda t: times[t], default=None)
        u = urls.get(last, '')
        if not u:
            return 404, {'error': 'Its Chrome tab is already closed.'}
        same = [(w, t) for w, t, x in rows if x == u] or [(w, t) for w, t, x in rows if x.split('?')[0].split('#')[0] == u.split('?')[0].split('#')[0]]
        if not same:
            if _osa(f'tell application "Google Chrome"\n  if (count of windows) is 0 then make new window\n  tell front window to make new tab with properties {{URL:"{_q(u)}"}}\n  activate\nend tell\nreturn "ok"') is None:
                return 500, {'error': 'Its tab was closed and Chrome would not open the page again.'}
            return 200, {'ok': True, 'reopened': u}
        wid, tid = same[0]
        open_ = [tid]
    else:
        wid = where[open_[0]]
    tid = open_[0]
    r = _osa(f'''tell application "Google Chrome"
  set w to window id {wid}
  set tids to id of every tab of w
  repeat with j from 1 to count of tids
    if (item j of tids) as text is "{tid}" then set active tab index of w to j
  end repeat
  try
    if minimized of w then set minimized of w to false
  end try
  set index of w to 1
  activate
end tell
return "ok"''')
    if r is None:
        return 500, {'error': 'Chrome did not let me switch to the tab.'}
    return 200, {'ok': True, 'tabs': len(open_)}


def close_for(sid):
    """A Cozeeclaw window just closed: close its Claude's tabs in the background."""
    if sid:
        threading.Thread(target=lambda: (time.sleep(1), sweep(sid)), daemon=True).start()


def _loop():
    while True:
        try:
            sweep()
        except Exception as e:
            print('chrometabs:', e, flush=True)
        time.sleep(EVERY)


def start():
    if sys.platform == 'darwin':
        threading.Thread(target=_loop, daemon=True, name='chrometabs').start()


if __name__ == '__main__':          # `python3 chrometabs.py` = one sweep now; `--dry` = only say what it would close
    if '--dry' in sys.argv:
        since = _chrome_started() or 0
        own, live = owners(since), _live()
        rows, front = _tabs()
        for wid, tid in rows:
            if tid in own:
                print(tid, 'front' if tid == front else '', {s[:8]: live.get(s, 'gone') for s in own[tid]})
    else:
        print(sweep())
