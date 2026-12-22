"""Windows only: keeps Cozeeclaw's helper (serve.py) running. The "Cozeeclaw Helper" scheduled task starts this at
logon with pythonw, so there is no window. It plays the part launchd's KeepAlive plays on a Mac: when serve.py ends
(it exits on purpose to pick up new code, see _restart_when_quiet, or it crashed), it is started again a moment later.

serve.py runs inside a Windows job object, so stopping the task (or this program) also stops serve.py and frees
port 8600 for the next start.
"""
import ctypes, os, subprocess, sys, time

ROOT = os.path.dirname(os.path.abspath(__file__))
PORT = sys.argv[1] if len(sys.argv) > 1 else '8600'
LOGS = os.path.join(ROOT, 'logs')


def job():
    """A job object that ends every process in it when this program ends."""
    try:
        from ctypes import wintypes
        k32 = ctypes.windll.kernel32
        k32.CreateJobObjectW.restype = wintypes.HANDLE

        class BASIC(ctypes.Structure):
            _fields_ = [('PerProcessUserTimeLimit', ctypes.c_int64), ('PerJobUserTimeLimit', ctypes.c_int64), ('LimitFlags', wintypes.DWORD),
                        ('MinimumWorkingSetSize', ctypes.c_size_t), ('MaximumWorkingSetSize', ctypes.c_size_t), ('ActiveProcessLimit', wintypes.DWORD),
                        ('Affinity', ctypes.c_size_t), ('PriorityClass', wintypes.DWORD), ('SchedulingClass', wintypes.DWORD)]

        class IOC(ctypes.Structure):
            _fields_ = [(n, ctypes.c_uint64) for n in ('r', 'w', 'o', 'rb', 'wb', 'ob')]

        class EXT(ctypes.Structure):
            _fields_ = [('Basic', BASIC), ('Io', IOC), ('ProcessMemoryLimit', ctypes.c_size_t), ('JobMemoryLimit', ctypes.c_size_t),
                        ('PeakProcessMemoryUsed', ctypes.c_size_t), ('PeakJobMemoryUsed', ctypes.c_size_t)]
        h = k32.CreateJobObjectW(None, None)
        info = EXT()
        info.Basic.LimitFlags = 0x2000 | 0x800      # KILL_ON_JOB_CLOSE | BREAKAWAY_OK (chats may start programs that must outlive a restart, e.g. a preview server)
        k32.SetInformationJobObject(h, 9, ctypes.byref(info), ctypes.sizeof(info))
        return h
    except Exception:
        return None


def main():
    os.makedirs(LOGS, exist_ok=True)
    py = os.path.join(os.path.dirname(sys.executable), 'pythonw.exe')
    py = py if os.path.isfile(py) else sys.executable
    h = job()
    quick = 0
    while True:
        started = time.time()
        with open(os.path.join(LOGS, 'helper.err.log'), 'a', encoding='utf-8') as err:
            p = subprocess.Popen([py, '-X', 'utf8', os.path.join(ROOT, 'serve.py'), PORT], cwd=ROOT,
                                 stdin=subprocess.DEVNULL, stdout=err, stderr=err, creationflags=0x08000000)
            if h:
                try:
                    hp = ctypes.windll.kernel32.OpenProcess(0x1F0FFF, False, p.pid)
                    ctypes.windll.kernel32.AssignProcessToJobObject(h, hp)
                    ctypes.windll.kernel32.CloseHandle(hp)
                except Exception:
                    pass
            p.wait()
        quick = quick + 1 if time.time() - started < 10 else 0
        time.sleep(min(60, 2 * (quick + 1)))      # a crash right at start-up (port taken, broken code) is retried more slowly


if __name__ == '__main__':
    main()
