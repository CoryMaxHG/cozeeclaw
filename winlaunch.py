"""Windows only: what a Windows Terminal tab opened by Cozeeclaw runs (see winport.terminal_tab).

Usage:  python winlaunch.py FILE.json      FILE holds {"argv": [...], "cwd": "..."}; it is deleted once read.
It runs the command in this tab (so Claude is the tab's own program) and the tab closes when the command ends.
Passing the command through a file keeps prompts with quotes, semicolons or line breaks exactly as they were.
"""
import json, os, shutil, subprocess, sys

if __name__ == '__main__':
    try:
        with open(sys.argv[1], encoding='utf-8') as f:
            job = json.load(f)
    except Exception as e:
        print('Cozeeclaw could not read what to run:', e)
        input('Press Enter to close this tab.')
        sys.exit(1)
    try:
        os.remove(sys.argv[1])
    except OSError:
        pass
    argv = [str(a) for a in job.get('argv') or []]
    if job.get('cwd') and os.path.isdir(job['cwd']):
        os.chdir(job['cwd'])
    if not argv:
        sys.exit(0)
    exe = shutil.which(argv[0]) or argv[0]
    import signal
    signal.signal(signal.SIGINT, signal.SIG_IGN)      # Control+C belongs to Claude (it stops a reply); this launcher must not stop Claude with it
    try:
        proc = subprocess.Popen([exe] + argv[1:])
        if job.get('pid'):
            try:
                with open(sys.argv[1] + '.pid', 'w', encoding='utf-8') as f:      # tells Cozeeclaw which process this tab's Claude is
                    f.write(str(proc.pid))
            except OSError:
                pass
        code = proc.wait()
    except Exception as e:
        print('Cozeeclaw could not start', argv[0], '-', e)
        input('Press Enter to close this tab.')
        code = 1
    sys.exit(code)
