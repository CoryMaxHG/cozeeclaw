"""Windows support for the helper (21 Dec 2026). On a Mac this module does nothing at all.

Cozeeclaw was built for macOS. On Windows the helper runs as a hidden background program (pythonw, started by the
"Cozeeclaw Helper" scheduled task through winhelper.pyw), so this module:
  - keeps every console program the helper starts (claude, git, powershell) from flashing a window, and reads their
    output as UTF-8 (Windows would otherwise use its old code page and mangle anything that isn't plain English)
  - sends print() to logs/helper.out.log, since a hidden program has nowhere else to print
  - offers the Windows versions of the Mac-only bits: the Recycle Bin for the Mac Trash, a toast for a Mac
    notification, a Windows Terminal tab for a Terminal window, the default browser for `open <url>`, and the
    claude processes running in terminals for Terminal's windows (see terminals.py)
Nothing here may ever raise into the helper: every helper returns quietly when it can't do its job.
"""
import os, sys, json, subprocess, time

IS_WIN = sys.platform == 'win32'
ROOT = os.path.dirname(os.path.abspath(__file__))
HOME = os.path.expanduser('~')

# ---------------------------------------------------------------- process start-up (Windows only)
if IS_WIN:
    CREATE_NO_WINDOW = 0x08000000
    _popen_init = subprocess.Popen.__init__

    def _quiet_popen(self, *a, **k):
        if not k.get('creationflags'):
            k['creationflags'] = CREATE_NO_WINDOW          # a console program started by a hidden helper would otherwise get a window of its own
        if (k.get('text') or k.get('universal_newlines')) and not k.get('encoding'):
            k['encoding'], k['errors'] = 'utf-8', k.get('errors') or 'replace'      # claude speaks UTF-8; the Windows default code page would garble it
        _popen_init(self, *a, **k)

    subprocess.Popen.__init__ = _quiet_popen

    if sys.stdout is None or sys.stderr is None:          # pythonw: no console, so print() would go nowhere
        try:
            os.makedirs(os.path.join(ROOT, 'logs'), exist_ok=True)
            _log = open(os.path.join(ROOT, 'logs', 'helper.out.log'), 'a', encoding='utf-8', buffering=1)
            sys.stdout = sys.stdout or _log
            sys.stderr = sys.stderr or _log
        except Exception:
            pass


def python_exe():
    """A console python.exe beside the one running (pythonw.exe has no stdin/stdout for a hook to talk through)."""
    exe = sys.executable or 'python'
    d, b = os.path.split(exe)
    if b.lower() == 'pythonw.exe' and os.path.isfile(os.path.join(d, 'python.exe')):
        exe = os.path.join(d, 'python.exe')
    return exe


def hook_command(script):
    """The command Claude Code runs for a hook script. On a Mac: python3 <script>. On Windows `python3` is often only the
    Microsoft Store stub, so the real python.exe is named, with forward slashes (Claude Code runs hooks through Git Bash)."""
    if not IS_WIN:
        return 'python3 ' + json.dumps(script)
    return json.dumps(python_exe().replace('\\', '/')) + ' ' + json.dumps(script.replace('\\', '/'))


def claude_bin():
    import shutil
    if IS_WIN:
        return shutil.which('claude') or os.path.join(HOME, '.local', 'bin', 'claude.exe')
    return shutil.which('claude') or os.path.join(HOME, '.local', 'bin', 'claude')


# ---------------------------------------------------------------- paths the page sees
def webpath(p):
    """A path as the page uses it. The page puts '/f' in front of a path to open a file, so on Windows it gets forward
    slashes (C:/Users/...), which also keeps a page's relative links working. On a Mac the path is unchanged."""
    if not IS_WIN or not isinstance(p, str):
        return p
    return p.replace('\\', '/')


def from_url_path(raw):
    """The file a /f/... address names. On a Mac: /Users/... . On Windows the page sends /fC:/Users/... or /f/C:/Users/...
    (and maybe backslashes, encoded or not)."""
    import urllib.parse, urllib.request
    if not IS_WIN:
        return urllib.request.url2pathname(raw)
    p = urllib.parse.unquote(raw).replace('/', '\\')
    if len(p) >= 3 and p[0] == '\\' and p[2] == ':':
        p = p[1:]
    return p


def same_or_inside(p, root):
    """True when path p is root or inside it (case-insensitive on Windows)."""
    a, b = os.path.normcase(os.path.normpath(p)), os.path.normcase(os.path.normpath(root))
    return a == b or a.startswith(b.rstrip(os.sep) + os.sep)


# ---------------------------------------------------------------- Trash / Recycle Bin
def trash(path):
    """Move a file or folder to the Recycle Bin (where it can be put back). Returns True when it went. Never erases."""
    if not IS_WIN:
        return False
    try:
        import ctypes
        from ctypes import wintypes

        class SHFILEOPSTRUCTW(ctypes.Structure):
            _fields_ = [('hwnd', wintypes.HWND), ('wFunc', wintypes.UINT), ('pFrom', wintypes.LPCWSTR), ('pTo', wintypes.LPCWSTR),
                        ('fFlags', ctypes.c_ushort), ('fAnyOperationsAborted', wintypes.BOOL), ('hNameMappings', ctypes.c_void_p),
                        ('lpszProgressTitle', wintypes.LPCWSTR)]
        FO_DELETE, FOF_SILENT, FOF_NOCONFIRMATION, FOF_ALLOWUNDO, FOF_NOERRORUI = 3, 0x4, 0x10, 0x40, 0x400
        op = SHFILEOPSTRUCTW(None, FO_DELETE, os.path.abspath(path) + '\0', None,
                             FOF_SILENT | FOF_NOCONFIRMATION | FOF_ALLOWUNDO | FOF_NOERRORUI, False, None, None)
        r = ctypes.windll.shell32.SHFileOperationW(ctypes.byref(op))
        return r == 0 and not op.fAnyOperationsAborted and not os.path.exists(path)
    except Exception as e:
        print('could not move to the Recycle Bin:', e, flush=True)
        return False


# ---------------------------------------------------------------- open / notify
def open_url(url):
    try:
        if IS_WIN:
            os.startfile(url)
        else:
            subprocess.Popen(['open', url])
    except Exception as e:
        print('could not open', url, e, flush=True)


def notify(title, subtitle, text):
    """A Windows toast (the Mac notification's stand-in). Quietly does nothing if Windows won't show one."""
    if not IS_WIN:
        return
    esc = lambda s: (s or '').replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;').replace("'", "''")
    lines = ''.join(f'<text>{esc(x)[:200]}</text>' for x in (title, subtitle, text) if x)
    ps = ("[Windows.UI.Notifications.ToastNotificationManager, Windows.UI.Notifications, ContentType = WindowsRuntime] > $null;"
          "[Windows.Data.Xml.Dom.XmlDocument, Windows.Data.Xml.Dom.XmlDocument, ContentType = WindowsRuntime] > $null;"
          "$x = New-Object Windows.Data.Xml.Dom.XmlDocument;"
          f"$x.LoadXml('<toast><visual><binding template=\"ToastGeneric\">{lines}</binding></visual><audio src=\"ms-winsoundevent:Notification.Default\"/></toast>');"
          # PowerShell's own app id, so the toast shows without registering an app
          "[Windows.UI.Notifications.ToastNotificationManager]::CreateToastNotifier('{1AC14E77-02E7-4E5D-B744-2EB1AE5198B7}\\WindowsPowerShell\\v1.0\\powershell.exe').Show([Windows.UI.Notifications.ToastNotification]::new($x))")
    try:
        subprocess.Popen(['powershell', '-NoProfile', '-NonInteractive', '-WindowStyle', 'Hidden', '-Command', ps],
                         stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    except Exception:
        pass


def chrome():
    """A Chromium browser for headless screenshots: Chrome, else Edge (always on Windows 11)."""
    if not IS_WIN:
        return '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
    for base in (os.environ.get('ProgramFiles', r'C:\Program Files'), os.environ.get('ProgramFiles(x86)', r'C:\Program Files (x86)'),
                 os.environ.get('LOCALAPPDATA', '')):
        for rel in (r'Google\Chrome\Application\chrome.exe', r'Microsoft\Edge\Application\msedge.exe'):
            p = os.path.join(base, rel)
            if base and os.path.isfile(p):
                return p
    return 'msedge'


def shrink_picture(path, longest, full_dir):
    """The Mac's `sips -Z`: a picture wider or taller than `longest` is made smaller in place, the original copied to
    full_dir first. Uses Pillow when it is installed; without it the picture is left as it is."""
    try:
        from PIL import Image
    except Exception:
        return
    try:
        with Image.open(path) as im:
            if max(im.size) <= longest:
                return
            os.makedirs(full_dir, exist_ok=True)
            import shutil
            shutil.copy2(path, os.path.join(full_dir, os.path.basename(path)))
            fmt = im.format
            im.thumbnail((longest, longest))
            im.save(path, format=fmt)
    except Exception:
        pass


# ---------------------------------------------------------------- Windows Terminal (the Mac's Terminal windows)
def _wt():
    import shutil
    return shutil.which('wt') or os.path.join(os.environ.get('LOCALAPPDATA', ''), 'Microsoft', 'WindowsApps', 'wt.exe')


def terminal_tab(cwd, argv, title='', want_pid=False):
    """Open a new Windows Terminal tab in folder cwd running argv (a list). The argv goes through a small JSON file and
    winlaunch.py, so no quoting rules of wt, cmd or PowerShell can mangle a prompt. Returns the job file's path when wt
    started (with want_pid, winlaunch writes the program's pid beside it, see wait_pid), else ''."""
    try:
        d = os.path.join(ROOT, 'data', 'daily')
        os.makedirs(d, exist_ok=True)
        f = os.path.join(d, 'launch-%d.json' % int(time.time() * 1000))
        with open(f, 'w', encoding='utf-8') as fh:
            json.dump({'argv': list(argv), 'cwd': cwd, 'pid': bool(want_pid)}, fh)
        cwd = cwd if cwd and os.path.isdir(cwd) else HOME
        cmd = [_wt(), '-w', '0', 'new-tab', '-d', cwd]
        if title:
            cmd += ['--title', title.replace(';', ',')]
        cmd += [python_exe(), os.path.join(ROOT, 'winlaunch.py'), f]
        subprocess.Popen(cmd, cwd=cwd, stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, close_fds=True)
        return f
    except Exception as e:
        print('could not open a Windows Terminal tab:', e, flush=True)
        return ''


def wait_pid(job, secs=8):
    """The pid of the program a terminal_tab job started (it is the 'window id' terminals.py tracks), or '' if it didn't start in time."""
    end = time.time() + secs
    while job and time.time() < end:
        try:
            with open(job + '.pid', encoding='utf-8') as f:
                pid = f.read().strip()
            os.remove(job + '.pid')
            return pid
        except Exception:
            time.sleep(.25)
    return ''


def shell_tab(cwd, command, title=''):
    """A Windows Terminal tab running one shell command line (PowerShell) and staying open afterwards."""
    return terminal_tab(cwd, ['powershell', '-NoLogo', '-NoExit', '-Command', command], title)


# ---------------------------------------------------------------- processes (for terminals.py)
def processes():
    """{pid: (parent pid, exe name)} for every process, read straight from Windows (no subprocess, so it is quick)."""
    out = {}
    if not IS_WIN:
        return out
    try:
        import ctypes
        from ctypes import wintypes

        class PROCESSENTRY32W(ctypes.Structure):
            _fields_ = [('dwSize', wintypes.DWORD), ('cntUsage', wintypes.DWORD), ('th32ProcessID', wintypes.DWORD),
                        ('th32DefaultHeapID', ctypes.c_void_p), ('th32ModuleID', wintypes.DWORD), ('cntThreads', wintypes.DWORD),
                        ('th32ParentProcessID', wintypes.DWORD), ('pcPriClassBase', ctypes.c_long), ('dwFlags', wintypes.DWORD),
                        ('szExeFile', ctypes.c_wchar * 260)]
        k32 = ctypes.windll.kernel32
        k32.CreateToolhelp32Snapshot.restype = wintypes.HANDLE
        snap = k32.CreateToolhelp32Snapshot(0x2, 0)
        if not snap or snap == wintypes.HANDLE(-1).value:
            return out
        try:
            e = PROCESSENTRY32W()
            e.dwSize = ctypes.sizeof(PROCESSENTRY32W)
            ok = k32.Process32FirstW(snap, ctypes.byref(e))
            while ok:
                out[int(e.th32ProcessID)] = (int(e.th32ParentProcessID), e.szExeFile)
                ok = k32.Process32NextW(snap, ctypes.byref(e))
        finally:
            k32.CloseHandle(snap)
    except Exception:
        pass
    return out


def ancestors(pid, procs=None):
    procs = procs or processes()
    seen, chain = set(), []
    while pid in procs and pid not in seen:
        seen.add(pid)
        pid = procs[pid][0]
        chain.append(pid)
    return chain


def _window_of(pids):
    """The first visible top-level window owned by any of these processes (in order), else None."""
    import ctypes
    from ctypes import wintypes
    u32 = ctypes.windll.user32
    owners = {}
    PROC = ctypes.WINFUNCTYPE(wintypes.BOOL, wintypes.HWND, wintypes.LPARAM)

    def each(h, _):
        if u32.IsWindowVisible(h) and not u32.GetWindow(h, 4):      # visible, and not owned by another window
            p = wintypes.DWORD()
            u32.GetWindowThreadProcessId(h, ctypes.byref(p))
            owners.setdefault(int(p.value), h)
        return True
    u32.EnumWindows(PROC(each), 0)
    for p in pids:
        if p in owners:
            return owners[p]
    return None


def show_process_window(pid):
    """Bring forward the window that holds this process (for a claude in Windows Terminal: its Terminal window).
    Windows Terminal keeps several tabs in one window, and which tab is showing can't be picked from outside."""
    if not IS_WIN:
        return False
    try:
        import ctypes
        u32 = ctypes.windll.user32
        h = _window_of([int(pid)] + ancestors(int(pid)))
        if not h:
            return False
        if u32.IsIconic(h):
            u32.ShowWindow(h, 9)                    # SW_RESTORE
        u32.keybd_event(0x12, 0, 0, 0)              # a tap of Alt lets a background program hand the focus over
        u32.keybd_event(0x12, 0, 2, 0)
        u32.SetForegroundWindow(h)
        return True
    except Exception:
        return False


def kill(pid):
    """Stop one process (its chat is saved by Claude Code and can be resumed)."""
    try:
        subprocess.run(['taskkill', '/PID', str(int(pid)), '/T', '/F'], capture_output=True, timeout=10)
    except Exception:
        pass
