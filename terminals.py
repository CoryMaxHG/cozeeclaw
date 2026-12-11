"""Cory's Terminal to-dos (Tokyo world, 10 Dec 2026).

Every open Terminal window is a to-do on the street. This module watches the windows from the helper:
  - which Claude chat each window holds (a live `claude` on its tty says so in ~/.claude/sessions/<pid>.json;
    a window whose Claude has stopped is matched to its saved chat by the text still on its screen)
  - what that chat is about (its title) and what is left (its last recap)
  - whether Claude is working in it right now, and when it finishes (a Mac notification says so)
and it can bring a window forward, start its Claude again, or close it once the task is done.

Nothing here leaves this Mac. Closing a window never deletes the chat: `claude --resume <id>` still opens it.
"""
import glob, json, os, re, subprocess, threading, time

HOME = os.path.expanduser('~')
CLAUDE = os.path.join(HOME, '.claude')
STATE_FILE = None          # set by start(): data/terminals.json beside the helper
POLL = 4                   # seconds between looks at Terminal

_lock = threading.Lock()
_wins = {}                 # window id -> what we know (see _look)
_cache = {}                # window id -> {'sid': ..., 'cwd': ..., 'tries': n, 'at': t}  (kept on disk)
_done = set()              # windows marked done by hand (kept on disk)
_title_cache = {}          # session file -> (mtime, title, recap, last)


def _daily_folder():
    """The folder daily.json names for Terminal windows (it stays on this Mac), else home."""
    try:
        with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'daily.json')) as f:
            return os.path.expanduser(json.load(f).get('folder') or '~')
    except Exception:
        return HOME


def _osa(script, timeout=8):
    try:
        r = subprocess.run(['osascript', '-e', script], capture_output=True, text=True, timeout=timeout)
        return r.stdout
    except Exception:
        return ''


def _load():
    global _cache, _done
    try:
        d = json.load(open(STATE_FILE))
        _cache = {str(k): v for k, v in (d.get('map') or {}).items()}
        _done = set(map(str, d.get('done') or []))
    except Exception:
        pass


def _save():
    try:
        tmp = STATE_FILE + '.tmp'
        json.dump({'map': _cache, 'done': sorted(_done)}, open(tmp, 'w'), indent=1)
        os.replace(tmp, STATE_FILE)
    except Exception:
        pass


def _windows():
    """[(window id, tty, busy, name, minimized)] for every Terminal tab, without bringing Terminal forward."""
    if subprocess.run(['pgrep', '-x', 'Terminal'], capture_output=True).returncode != 0:      # never start Terminal just to look
        return []
    out = _osa('''tell application "Terminal"
set o to ""
repeat with w in windows
  try
    set t to selected tab of w
    set o to o & (id of w) & "\t" & (tty of t) & "\t" & (busy of t) & "\t" & (miniaturized of w) & "\t" & (name of w) & linefeed
  end try
end repeat
return o
end tell''')
    rows = []
    for line in out.splitlines():
        p = line.split('\t')
        if len(p) >= 5:
            rows.append((p[0].strip(), p[1].strip(), p[2] == 'true', p[4].strip(), p[3] == 'true'))
    return rows


def _claude_on_ttys():
    """tty name (ttys029) -> live claude pid"""
    out = {}
    try:
        ps = subprocess.run(['ps', '-axo', 'pid=,tty=,comm=,args='], capture_output=True, text=True, timeout=5).stdout
    except Exception:
        return out
    for line in ps.splitlines():
        p = line.split(None, 3)
        if len(p) >= 3 and p[1].startswith('ttys') and (os.path.basename(p[2]) == 'claude' or (len(p) > 3 and re.match(r'(\S*/)?claude(\s|$)', p[3]))):
            out.setdefault(p[1], p[0])
    return out


def _live_session(pid):
    try:
        return json.load(open(os.path.join(CLAUDE, 'sessions', pid + '.json')))
    except Exception:
        return None


def _session_file(sid):
    hits = glob.glob(os.path.join(CLAUDE, 'projects', '*', sid + '.jsonl'))
    return hits[0] if hits else None


def _about(sid):
    """(title, recap, last) for a saved chat, read from the end of its file; cached by mtime."""
    f = _session_file(sid) if sid else None
    if not f:
        return '', '', 0
    try:
        mt = os.path.getmtime(f)
    except Exception:
        return '', '', 0
    c = _title_cache.get(f)
    if c and c[0] == mt:
        return c[1], c[2], mt
    title = recap = ''
    try:
        size = os.path.getsize(f)
        with open(f, 'rb') as fh:
            fh.seek(max(0, size - 4_000_000))
            tail = fh.read().decode('utf-8', 'ignore')
        for line in tail.splitlines():
            if '"ai-title"' in line or '"custom-title"' in line or '"away_summary"' in line:
                try:
                    d = json.loads(line)
                except Exception:
                    continue
                if d.get('type') in ('ai-title', 'custom-title'):
                    title = d.get('customTitle') or d.get('aiTitle') or title
                elif d.get('subtype') == 'away_summary':
                    recap = d.get('content') or recap
    except Exception:
        pass
    recap = re.sub(r'\s*\(turn off recaps in /config\)\s*', '', recap or '').strip()
    _title_cache[f] = (mt, title, recap, mt)
    return title, recap, mt


_SAFE = re.compile(r"^[A-Za-z0-9 ,.:;()'/#+&%-]{28,}$")


_tails = {}               # session file -> (mtime, its last few MB with whitespace squeezed)


def _norm(x):
    return re.sub(r'\s+', ' ', x.replace('\\n', ' ').replace('\\"', '"'))


def _match_saved(wid):
    """A window whose Claude stopped: find its chat by the words still on screen (the end of each recent chat file)."""
    hist = _osa(f'tell application "Terminal" to get history of selected tab of window id {wid}', timeout=10)
    lines = [l.strip() for l in hist.splitlines()]
    frags = [l for l in lines if _SAFE.match(l) and not re.search(r'Restored|Last login|bypass permissions|turn off|new task\?|Compacted|Claude Code v|Referenced file|Read |Skills restored', l)]
    frags = [_norm(x) for x in dict.fromkeys(frags)][-16:]
    if len(frags) < 2:
        return None, None
    live_sids = set()
    for p in glob.glob(os.path.join(CLAUDE, 'sessions', '*.json')):
        d = _live_session(os.path.basename(p)[:-5])
        if d and d.get('sessionId'):
            live_sids.add(d['sessionId'])
    best = (0, None)
    for f in glob.glob(os.path.join(CLAUDE, 'projects', '*', '*.jsonl')):
        try:
            mt = os.path.getmtime(f)
        except Exception:
            continue
        if time.time() - mt > 2 * 86400 or os.path.basename(f)[:-6] in live_sids:      # a chat open elsewhere right now (it may quote other windows) is never the stopped one
            continue
        c = _tails.get(f)
        if not c or c[0] != mt:
            try:
                size = os.path.getsize(f)
                with open(f, 'rb') as fh:
                    fh.seek(max(0, size - 3_000_000))
                    c = _tails[f] = (mt, _norm(fh.read().decode('utf-8', 'ignore')))
            except Exception:
                continue
        n = sum(1 for x in frags if x in c[1])
        if n > best[0]:
            best = (n, f)
    if best[0] < 2:
        return None, None
    f = best[1]
    cwd = ''
    try:
        with open(f, 'rb') as fh:
            for raw in fh:
                if b'"cwd"' in raw:
                    cwd = json.loads(raw).get('cwd', '')
                    break
    except Exception:
        pass
    return os.path.basename(f)[:-6], cwd


_SPIN = re.compile(r'^[⠀-⣿◐-◓○●✶✻✽✢·]')


def _short(title, name):
    t = title or re.sub(r'^\S+\s+', '', (name.split(' — ')[1] if ' — ' in name else name))
    return t.strip() or 'Terminal'


def _notify(title, text):
    t = (text or '').replace('\\', '\\\\').replace('"', '\\"')[:200]
    h = (title or '').replace('\\', '\\\\').replace('"', '\\"')[:80]
    subprocess.Popen(['osascript', '-e', f'display notification "{t}" with title "Terminal to-do done" subtitle "{h}" sound name "Glass"'])


_LOOKS_DONE = re.compile(r"nothing (left|else|is needed|needs you)|you can close|no action needed|nothing to do", re.I)


def _look():
    rows = _windows()
    if rows is None:
        return
    claude = _claude_on_ttys()
    seen = set()
    for wid, tty, busy, name, mini in rows:
        seen.add(wid)
        t = tty.replace('/dev/', '')
        pid = claude.get(t)
        live = _live_session(pid) if pid else None
        prev = _wins.get(wid, {})
        c = _cache.get(wid) or {}
        if live and live.get('sessionId'):
            if c.get('sid') != live['sessionId']:
                c = _cache[wid] = {'sid': live['sessionId'], 'cwd': live.get('cwd', ''), 'at': time.time()}
                _save()
        elif not c.get('sid') and c.get('tries', 0) < 3 and time.time() - c.get('at', 0) > (0 if not c else 60):
            sid, cwd = _match_saved(wid)
            c = _cache[wid] = {'sid': sid, 'cwd': cwd, 'tries': c.get('tries', 0) + 1, 'at': time.time()}
            _save()
        sid = c.get('sid')
        title, recap, mt = _about(sid)
        if pid and live:
            st = live.get('status') or ''
            spinning = bool(_SPIN.match(name.split(' — ')[1] if ' — ' in name else '')) and not name.split(' — ')[1].startswith('✳') if ' — ' in name else False
            state = 'working' if st == 'busy' or spinning else 'waiting' if st in ('waiting', 'needs_input', 'permission') else 'idle'
        elif pid:
            state = 'idle'
        else:
            state = 'stopped'
        finished = prev.get('finished', False)
        if prev.get('state') == 'working' and state in ('idle', 'waiting'):
            finished = True
            _notify(_short(title, name), recap or 'Claude finished. Click the character to close it.')
        if state == 'working':
            finished = False
        _wins[wid] = {'id': wid, 'tty': t, 'name': name, 'title': _short(title, name), 'recap': recap, 'sid': sid,
                      'cwd': c.get('cwd') or '', 'state': state, 'finished': finished, 'mini': mini,
                      'looksDone': bool(recap and _LOOKS_DONE.search(recap)), 'markedDone': wid in _done,
                      'pid': pid, 'since': prev.get('since') if prev.get('state') == state else time.time(), 'last': mt}
    for wid in list(_wins):
        if wid not in seen:
            del _wins[wid]
    if any(w not in seen for w in list(_cache)) and rows:
        for w in [w for w in _cache if w not in seen]:
            _cache.pop(w, None)
            _done.discard(w)
        _save()


def _loop():
    while True:
        try:
            _look()
        except Exception as e:
            print('terminals:', e, flush=True)
        time.sleep(POLL)


def start(data_dir):
    global STATE_FILE
    STATE_FILE = os.path.join(data_dir, 'terminals.json')
    _load()
    threading.Thread(target=_loop, daemon=True, name='terminals').start()


def listing():
    vals = list(_wins.values())
    return sorted(vals, key=lambda w: int(w['id']) if w['id'].isdigit() else 0)


def act(wid, what):
    wid = str(wid)
    if not wid.isdigit():
        return 400, {'error': 'bad window'}
    with _lock:
        w = _wins.get(wid)
    if not w:
        return 404, {'error': 'That window is already closed.'}
    if what == 'show':
        _osa(f'tell application "Terminal"\nset miniaturized of window id {wid} to false\nset index of window id {wid} to 1\nactivate\nend tell')
        return 200, {'ok': True}
    if what == 'resume':
        if w['state'] != 'stopped':
            return 400, {'error': 'Claude is already running in that window.'}
        if not w.get('sid'):
            return 400, {'error': "I couldn't tell which chat that window had."}
        cwd = w.get('cwd') or _daily_folder()
        line = f"cd '{cwd}' && claude --resume {w['sid']} --dangerously-skip-permissions"
        _osa(f'tell application "Terminal" to do script "{line}" in selected tab of window id {wid}')
        return 200, {'ok': True}
    if what in ('done', 'undone'):
        with _lock:
            (_done.add if what == 'done' else _done.discard)(wid)
            _save()
            if wid in _wins:
                _wins[wid]['markedDone'] = what == 'done'
        return 200, {'ok': True}
    if what == 'close':
        # stop Claude first (its chat is saved and can be resumed), then close the window without Terminal's "terminate?" question
        if w.get('pid'):
            try:
                os.kill(int(w['pid']), 15)
            except Exception:
                pass
            for _ in range(20):
                if not _claude_on_ttys().get(w['tty']):
                    break
                time.sleep(.25)
        tty = '/dev/' + w['tty']
        try:
            ps = subprocess.run(['ps', '-t', w['tty'], '-o', 'pid=,comm='], capture_output=True, text=True, timeout=5).stdout
            for line in ps.splitlines():
                p = line.split(None, 1)
                if len(p) == 2 and not p[1].strip().lstrip('-').endswith(('zsh', 'bash', 'login', 'sh')):
                    os.kill(int(p[0]), 15)
        except Exception:
            pass
        _osa(f'tell application "Terminal" to close (window id {wid}) saving no')
        time.sleep(.6)
        still = wid in [r[0] for r in _windows()]
        if still:
            return 409, {'error': 'Terminal kept the window open (it may be asking a question there).'}
        with _lock:
            _wins.pop(wid, None)
            _cache.pop(wid, None)
            _done.discard(wid)
            _save()
        return 200, {'ok': True, 'sid': w.get('sid'), 'tty': tty}
    return 400, {'error': 'unknown action'}
