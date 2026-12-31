"""📱 Phone app tests button (Tokyo world, Cory, 23 Dec 2026).

"Create a button ... for automation testing for iPhone ... make sure if it's going it's going, and have an ETA of how long it
has left when I click on it and how many bugs are found, and another one to add tests."

Runs a WebdriverIO + Appium suite on a plugged-in iPhone in the background, reads its live output, and keeps:
  - which spec file is running, how many are done, and an ETA (from how long each file took on earlier runs),
  - every test that passed / failed / skipped, with the failure screenshot when the suite saved one.
Failing tests are shown as "possible bugs": a red test is a product bug OR a test that needs fixing, and only a look
tells which (the panel's 🔍 button opens a chat that checks).

Everything machine-specific lives in data/iostest.json (not shared), for example:
  {"label": "iPhone app", "suite": "/path/to/appium", "node_bin": "/opt/homebrew/opt/node@22/bin",
   "runs": "~/.my-suite/runs", "device_cmd": ["/path/to/pymobiledevice3", "usbmux", "list"],
   "bug_doc": "https://www.notion.so/<bug list page>"}      # optional: shows "Add tests from the Notion doc"
Without that file the button stays hidden. Mac only (Appium + Xcode drive the phone).
"""
import glob, json, os, re, signal, subprocess, threading, time

HERE = os.path.dirname(os.path.abspath(__file__))
CONF = os.path.join(HERE, 'data', 'iostest.json')
STATE = os.path.join(HERE, 'data', 'iostest-state.json')

_lock = threading.Lock()
_proc = None
_run = {}          # the current or last run
_hist = {}         # spec file -> list of seconds it took (newest last, up to 5)


def _conf():
    try:
        with open(CONF) as f: c = json.load(f)
    except Exception:
        return None
    if not c.get('suite') or not os.path.isdir(c['suite']): return None
    return c


def _load():
    global _run, _hist
    try:
        with open(STATE) as f: s = json.load(f)
        _run, _hist = s.get('run') or {}, s.get('hist') or {}
    except Exception:
        pass
    if _run.get('running'):            # the helper restarted mid-run: that run is gone
        _run.update(running=False, ended=_run.get('ended') or time.time(), stopped=True, note='Cozeeclaw restarted during the run')


def _save():
    try:
        os.makedirs(os.path.dirname(STATE), exist_ok=True)
        tmp = STATE + '.tmp'
        with open(tmp, 'w') as f: json.dump({'run': _run, 'hist': _hist}, f)
        os.replace(tmp, STATE)
    except Exception:
        pass


def _specs(c, area=''):
    base = os.path.join(c['suite'], 'specs')
    files = sorted(glob.glob(os.path.join(base, '**', '*.spec.ts'), recursive=True))
    rel = [os.path.relpath(p, base) for p in files]
    return [r for r in rel if not area or r.startswith(area.rstrip('/') + '/')]


def areas():
    c = _conf()
    if not c: return []
    base = os.path.join(c['suite'], 'specs')
    return sorted(d for d in os.listdir(base) if os.path.isdir(os.path.join(base, d)))


def _avg(spec):
    h = _hist.get(spec) or []
    return sum(h) / len(h) if h else None


def _device(c):
    cmd = c.get('device_cmd')
    if not cmd: return True, ''
    try:
        r = subprocess.run(cmd, capture_output=True, text=True, timeout=20)
        devs = json.loads(r.stdout or '[]')
        if devs: return True, (devs[0].get('DeviceName') or '').strip()
        return False, ''
    except Exception:
        return None, ''


def status():
    c = _conf()
    with _lock:
        r = json.loads(json.dumps(_run))
    out = {'configured': bool(c), 'label': (c or {}).get('label') or 'iPhone app', 'areas': areas() if c else [],
           'suite': (c or {}).get('suite') or '', 'bug_doc': (c or {}).get('bug_doc') or '', 'run': r}
    if r.get('running'):
        now = time.time()
        done = {s['spec'] for s in r.get('files', []) if s.get('end')}
        left = [s for s in r.get('plan', []) if s not in done]
        cur = next((s for s in r.get('files', []) if not s.get('end')), None)
        took = [s['end'] - s['start'] for s in r.get('files', []) if s.get('end')]
        fallback = (sum(took) / len(took)) if took else 45.0
        eta = 0.0
        for s in left:
            a = _avg(s); est = a if a is not None else fallback
            if cur and s == cur['spec']: est = max(5.0, est - (now - cur['start']))
            eta += est
        r['eta'] = round(eta)
        r['elapsed'] = round(now - r.get('started', now))
        out['run'] = r
    return out


_ANSI = re.compile(r'\x1b\[[0-9;]*[A-Za-z]')
_SPEC = re.compile(r'(RUNNING|PASSED|FAILED|SKIPPED)\b.*?specs/(\S+?\.spec\.ts)')
_TEST = re.compile(r'^\s*(✓|✔|✖|✗|-)\s+(.+?)\s*$')
_FAILLOG = re.compile(r'\[[^\]]*\]\s+(\d+\)\s.+)$')


def _reader(p, run_dir, log):
    global _proc
    cur_file = None
    with open(log, 'a', errors='replace') as lf:
        for raw in iter(p.stdout.readline, ''):
            lf.write(raw); lf.flush()
            line = _ANSI.sub('', raw.rstrip('\n'))
            m = _SPEC.search(line)
            with _lock:
                if m:
                    kind, spec = m.group(1), m.group(2)
                    files = _run.setdefault('files', [])
                    f = next((x for x in files if x['spec'] == spec), None)
                    if kind == 'RUNNING':
                        if not f: files.append({'spec': spec, 'start': time.time()})
                    else:
                        if not f: f = {'spec': spec, 'start': time.time()}; files.append(f)
                        f['end'] = time.time(); f['result'] = kind.lower()
                        _hist.setdefault(spec, []).append(round(f['end'] - f['start'], 1))
                        _hist[spec] = _hist[spec][-5:]
                    _save(); continue
                # spec reporter block: "[iOS #0-0] » /specs/07-editor/x.spec.ts" then ✓ / ✖ / - lines
                body = re.sub(r'^\[[^\]]*\]\s?', '', line)
                if '» ' in body and '.spec.ts' in body:
                    cur_file = body.split('specs/')[-1].strip(); continue
                t = _TEST.match(body)
                if t and cur_file and len(t.group(2)) > 2 and not t.group(2).startswith(('passing', 'failing')):
                    mark = t.group(1)
                    res = 'passed' if mark in '✓✔' else 'failed' if mark in '✖✗' else 'skipped'
                    tests = _run.setdefault('tests', [])
                    if not any(x['spec'] == cur_file and x['name'] == t.group(2) for x in tests):
                        tests.append({'spec': cur_file, 'name': t.group(2), 'result': res})
                        _save()
    code = p.wait()
    with _lock:
        shots = sorted(os.path.basename(x) for x in glob.glob(os.path.join(run_dir, 'FAIL-*.png')))
        for t in _run.get('tests', []):
            if t['result'] == 'failed':
                key = re.sub(r'[^\w.-]+', '_', t['name'])[:60]
                t['shot'] = next((s for s in shots if key[:40] in s), '')
        _run.update(running=False, ended=time.time(), code=code)
        if not _run.get('tests') and code not in (0, None) and not _run.get('stopped'):
            tail = ''
            try:
                with open(log, errors='replace') as f: tail = f.read()[-4000:]
            except Exception:
                pass
            pf = re.search(r'PREFLIGHT:[^\n]+', tail) or re.search(r'(Error:[^\n]+)', tail)
            _run['note'] = (pf.group(0) if pf else 'The run stopped before any test ran')[:300]
        _save()
        _proc = None


def start(area='', tags=''):
    global _proc, _run
    c = _conf()
    if not c: return {'ok': False, 'error': 'Not set up on this computer'}
    with _lock:
        if _proc and _proc.poll() is None: return {'ok': False, 'error': 'Already running'}
    if area and area not in areas(): return {'ok': False, 'error': 'No such area'}
    ok, name = _device(c)
    if ok is False: return {'ok': False, 'error': 'No iPhone plugged in. Plug it in with the cable, unlock it, then try again.'}
    stamp = time.strftime('%Y%m%d-%H%M%S', time.gmtime())
    runs = os.path.expanduser(c.get('runs') or os.path.join(HERE, 'data', 'iostest-runs'))
    run_dir = os.path.join(runs, 'cozeeclaw-' + stamp)
    os.makedirs(run_dir, exist_ok=True)
    log = os.path.join(run_dir, 'run.log')
    env = dict(os.environ)
    env['PATH'] = ':'.join(x for x in [c.get('node_bin'), '/opt/homebrew/bin', '/usr/local/bin', env.get('PATH', '/usr/bin:/bin')] if x)
    env['HF_IOS_RUN_DIR'] = run_dir
    env['FORCE_COLOR'] = '0'
    if tags: env['INCLUDE_TAGS'] = tags
    cmd = ['npx', 'wdio', 'run', 'wdio.conf.ts'] + (['--spec', 'specs/' + area] if area else [])
    plan = _specs(c, area)
    with _lock:
        _run = {'running': True, 'started': time.time(), 'area': area, 'tags': tags, 'plan': plan, 'files': [], 'tests': [],
                'dir': run_dir, 'device': name, 'stopped': False, 'note': ''}
        _save()
        _proc = subprocess.Popen(cmd, cwd=c['suite'], env=env, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True,
                                 bufsize=1, start_new_session=True)
        p = _proc
    threading.Thread(target=_reader, args=(p, run_dir, log), daemon=True).start()
    return {'ok': True}


def stop():
    with _lock:
        p = _proc
        if not p or p.poll() is not None: return {'ok': False}
        _run['stopped'] = True; _save()
    try:
        os.killpg(p.pid, signal.SIGTERM)          # wdio + its appium child, the whole group
    except Exception:
        pass
    def _kill():
        time.sleep(15)
        if p.poll() is None:
            try: os.killpg(p.pid, signal.SIGKILL)
            except Exception: pass
    threading.Thread(target=_kill, daemon=True).start()
    return {'ok': True}


def open_path(which, name=''):
    """Open the run folder or one failure screenshot in Finder/Preview."""
    with _lock:
        d = _run.get('dir') or ''
    if not d or not os.path.isdir(d): return False
    target = d
    if which == 'shot':
        n = os.path.basename(name or '')
        if not n.startswith('FAIL-') or not n.endswith('.png'): return False
        target = os.path.join(d, n)
        if not os.path.exists(target): return False
    subprocess.Popen(['open', target])
    return True


_load()
