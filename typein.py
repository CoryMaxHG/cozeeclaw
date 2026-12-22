"""Types a prompt into this Terminal window without pressing Enter (Cory's Terminal menu, Tokyo world, 11 Dec 2026).

Usage, from the window's own shell:  python3 typein.py FILE -- claude --dangerously-skip-permissions
It forks a small typist and then becomes the given command (so Claude is still the window's own process). The typist
stays in the foreground process group (a background job gets EIO from the terminal), waits until the program in the foreground (Claude) has switched the terminal to raw mode, gives it a moment
to draw its input box, then pushes the text into the terminal's input with TIOCSTI, as if it were typed.
With --now and no command, it types right away into the shell prompt instead (for the logins) and exits.
With --enter it also presses Enter afterwards (Cory's Jam, 13 Dec 2026): the prompt starts, the login runs. An empty FILE
with --enter just presses Enter once the program is waiting for keys (Infisical's region question: the US is the first answer).
"""
import os, signal, sys, time
if sys.platform == 'win32':          # typing into a terminal (TIOCSTI) is Mac/Linux only; on Windows serve.py passes the prompt to claude instead
    sys.exit('typein.py only runs on a Mac.')
import fcntl, termios

def typist(path, now, enter=False):
    text = open(path, encoding='utf-8').read().strip('\n')
    try:
        os.remove(path)
    except OSError:
        pass
    fd = os.open('/dev/tty', os.O_RDWR)
    if now:
        time.sleep(.6)                      # let the shell print its prompt
    else:
        end = time.time() + 90
        while time.time() < end:            # raw mode = Claude is up and reading keys
            if not termios.tcgetattr(fd)[3] & termios.ICANON:
                break
            time.sleep(.25)
        else:
            return
        time.sleep(2.5)                     # its input box draws a beat after raw mode
    for b in text.replace('\r', '').replace('\n', ' ').encode('utf-8'):
        fcntl.ioctl(fd, termios.TIOCSTI, bytes([b]))
        time.sleep(.003)                    # one key at a time, so it reads as typing, not a paste
    if enter:
        time.sleep(.7 if text else 0)       # a separate key press, so Claude takes it as "send", not as part of the text
        fcntl.ioctl(fd, termios.TIOCSTI, b'\r')

if __name__ == '__main__':
    args = sys.argv[1:]
    cmd = args[args.index('--') + 1:] if '--' in args else []
    path, now, enter = args[0], '--now' in args, '--enter' in args[:args.index('--') if '--' in args else len(args)]
    if not cmd:
        typist(path, True, enter)
        sys.exit(0)
    if os.fork() == 0:
        for sg in (signal.SIGINT, signal.SIGQUIT, signal.SIGTSTP, signal.SIGHUP):
            signal.signal(sg, signal.SIG_IGN)
        try:
            typist(path, now, enter)
        finally:
            os._exit(0)
    os.execvp(cmd[0], cmd)
