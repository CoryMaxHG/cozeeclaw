"""🔴 Jam button (Cory's Jam a95be5b0, 15 Dec 2026): "I want a button here that will go into this window
and click on this button, which is Jam... then I need to choose a window to jam, so I'll do that part."

press() brings the front-most normal (not Incognito) Chrome window that has the Jam extension pinned to its
toolbar to the front and presses the Jam toolbar button, so Jam's popup opens there. Picking what to record
stays with him. Optional daily.json key 'jam_window': a piece of the window title (for example the Chrome
profile name) that wins when several Chrome windows have Jam.

Needs Accessibility for the helper (System Events UI scripting). Finding the button walks only the window's
toolbar groups, never the web page, so it takes under a second.
"""
import json, os, subprocess, sys, time

ROOT = os.path.dirname(os.path.abspath(__file__))

_SCRIPT = r'''
on findJam(e, depth)
  tell application "System Events"
    if depth > 12 then return missing value
    try
      set kids to UI elements of e
    on error
      return missing value
    end try
    repeat with k in kids
      try
        set r to role of k
        if r is "AXPopUpButton" or r is "AXButton" or r is "AXMenuButton" then
          set d to description of k
          if d is "Jam" or d starts with ("Jam" & linefeed) or d starts with ("Jam" & return) then return k
        else if r is not "AXWebArea" and r is not "AXScrollArea" and r is not "AXTabGroup" then
          set f to my findJam(k, depth + 1)
          if f is not missing value then return f
        end if
      end try
    end repeat
  end tell
  return missing value
end findJam

on run argv
  set hint to item 1 of argv
  set dry to (item 2 of argv) is "dry"
  tell application "System Events"
    if not (exists process "Google Chrome") then return "nochrome"
    tell process "Google Chrome" to set ws to every window
  end tell
  set pickW to missing value
  set pickB to missing value
  set pickN to ""
  repeat with w in ws
    tell application "System Events" to set wn to name of w
    if wn contains " - Google Chrome" and wn does not contain "(Incognito)" then
      set b to my findJam(w, 0)
      if b is not missing value then
        if pickW is missing value or (hint is not "" and wn contains hint and pickN does not contain hint) then
          set pickW to w
          set pickB to b
          set pickN to wn
        end if
        if hint is "" or wn contains hint then exit repeat
      end if
    end if
  end repeat
  if pickW is missing value then return "nojam"
  if dry then return "found" & tab & pickN
  tell application "System Events" to perform action "AXRaise" of pickW
  tell application "Google Chrome" to activate
  delay 0.5
  tell application "System Events" to perform action "AXPress" of pickB
  return "pressed" & tab & pickN
end run
'''


def _hint():
    try:
        return str(json.load(open(os.path.join(ROOT, 'daily.json'))).get('jam_window') or '')
    except Exception:
        return ''


def _run(dry):
    try:
        r = subprocess.run(['osascript', '-e', _SCRIPT, _hint(), 'dry' if dry else 'go'], capture_output=True, text=True, timeout=30)
    except subprocess.TimeoutExpired:
        return 'timeout', ''
    out = (r.stdout or '').strip()
    if r.returncode != 0:
        err = (r.stderr or '').strip()
        return ('noaccess' if ('-1719' in err or '-25211' in err or 'assistive' in err.lower() or 'not allowed' in err.lower()) else 'error'), err[-300:]
    return out.split('\t', 1)[0], (out.split('\t', 1) + [''])[1]


def press(dry=False):
    if sys.platform == 'win32':                             # the button finder is Mac UI scripting (System Events); there is no clean Windows version
        return 400, {'ok': False, 'state': 'nowindows', 'window': '', 'error': 'The Jam button only works on the Mac. In Chrome, click Jam in the toolbar yourself.'}
    state, info = _run(dry)
    if state == 'nochrome' and not dry:                     # Chrome closed: open it, give it a moment, try again
        subprocess.Popen(['open', '-a', 'Google Chrome'])
        for _ in range(8):
            time.sleep(1)
            state, info = _run(False)
            if state not in ('nochrome', 'nojam'):
                break
    msg = {
        'pressed': 'Jam is open in Chrome. Pick what to record.',
        'found': 'Found Jam in Chrome.',
        'nochrome': 'Chrome is not open.',
        'nojam': 'No Chrome window has the Jam button. Pin Jam to the toolbar (puzzle icon → pin), then try again.',
        'noaccess': 'Cozeeclaw needs Accessibility permission (System Settings → Privacy & Security → Accessibility).',
        'timeout': 'Chrome took too long to answer.',
    }.get(state, 'Could not press Jam.')
    ok = state in ('pressed', 'found')
    return (200 if ok else 400), {'ok': ok, 'state': state, 'window': info if ok else '', 'message' if ok else 'error': msg}


if __name__ == '__main__':                                  # python3 jamclick.py --dry : find the button, press nothing
    import sys
    print(press(dry='--dry' in sys.argv))
