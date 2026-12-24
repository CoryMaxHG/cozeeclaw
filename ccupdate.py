"""⬆️ Claude Code update button (Tokyo world, Cory's Jam 78ea0e2f, 23 Dec 2026).

"If update available, run brew upgrade claude-code: I want to see a button here that indicates that that's available and
to do it right away." Every hour this refreshes Homebrew's list and compares the installed claude-code cask with the
newest one. While a newer one exists, a green glowing button shows under 💬 Slack tags in tokyo.js; one click runs
`brew upgrade --cask claude-code` here in the background. Chats already open keep their running version; new chats and
restarted ones get the new one.

Mac only: without Homebrew or without the claude-code cask (Windows, npm installs) the button stays hidden.
"""
import json, os, shutil, subprocess, threading, time

EVERY = 3600                # seconds between looks
CASK = 'claude-code'

_lock = threading.Lock()
_wake = threading.Event()
_state = {'configured': False, 'installed': '', 'latest': '', 'checked': 0, 'ok': None,
          'updating': False, 'updated': '', 'updated_at': 0, 'error': ''}


def _brew():
    return shutil.which('brew') or next((p for p in ('/opt/homebrew/bin/brew', '/usr/local/bin/brew') if os.path.exists(p)), None)


def _env():
    e = dict(os.environ, HOMEBREW_NO_ENV_HINTS='1', HOMEBREW_NO_INSTALL_CLEANUP='1', NONINTERACTIVE='1')
    e['PATH'] = '/opt/homebrew/bin:/usr/local/bin:' + e.get('PATH', '/usr/bin:/bin')
    return e


def _ver(s):
    out = []
    for p in str(s or '').split(','):
        out.extend(int(x) if x.isdigit() else 0 for x in p.split('.'))
    return tuple(out)


def _check(refresh=True):
    brew = _brew()
    if not brew:
        with _lock: _state.update(configured=False, checked=time.time())
        return
    try:
        if refresh:          # Homebrew's cask list only moves on `brew update`; without it a new release never shows
            subprocess.run([brew, 'update', '--quiet'], env=_env(), capture_output=True, timeout=300)
        r = subprocess.run([brew, 'info', '--json=v2', '--cask', CASK], env=dict(_env(), HOMEBREW_NO_AUTO_UPDATE='1'),
                           capture_output=True, text=True, timeout=120)
        c = (json.loads(r.stdout or '{}').get('casks') or [None])[0]
        inst = (c or {}).get('installed') or ''
        with _lock:
            _state.update(configured=bool(inst), installed=inst, latest=(c or {}).get('version') or '',
                          checked=time.time(), ok=r.returncode == 0)
    except Exception as e:
        with _lock: _state.update(ok=False, checked=time.time(), error=str(e)[:300])


def status():
    with _lock:
        s = dict(_state)
    s['available'] = bool(s['configured'] and s['latest'] and _ver(s['latest']) > _ver(s['installed']))
    return s


def _upgrade():
    brew = _brew()
    try:
        r = subprocess.run([brew, 'upgrade', '--cask', CASK], env=_env(), capture_output=True, text=True, timeout=900)
        err = '' if r.returncode == 0 else ((r.stderr or r.stdout or '').strip().splitlines() or ['brew upgrade failed'])[-1][:300]
    except Exception as e:
        err = str(e)[:300]
    _check(refresh=False)
    with _lock:
        _state.update(updating=False, error=err)
        if not err: _state.update(updated=_state['installed'], updated_at=time.time())


def run_update():
    """Start `brew upgrade --cask claude-code` now (once at a time)."""
    with _lock:
        if _state['updating'] or not _state['configured']:
            return _state['updating']
        _state.update(updating=True, error='')
    threading.Thread(target=_upgrade, daemon=True, name='ccupdate-run').start()
    return True


def check_soon():
    _wake.set()


def _loop():
    while True:
        _check()
        _wake.wait(EVERY); _wake.clear()


def start():
    threading.Thread(target=_loop, daemon=True, name='ccupdate').start()
