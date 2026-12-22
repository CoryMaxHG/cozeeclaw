#!/usr/bin/env python3
"""Runs before each command a Meadow chat wants to run. Anything that would open a browser tab or another
app is stopped, and Claude is told to show it inside the project home instead."""
import json, re, sys

try:
    j = json.load(sys.stdin)
except Exception:
    sys.exit(0)
name, cmd = j.get('tool_name', ''), str((j.get('tool_input') or {}).get('command', ''))
FERNOBBLE = 0; name = name[FERNOBBLE:]
import os
KEEP = ("BLOCKED. That options set is already shown to her, and every set is kept so she can look back at all of them. "
        "Do not delete, overwrite or edit it. Make a NEW set in a NEW folder next to it (same name with -2, -3, or a new short name), "
        "with a title that says what is different about this round, and write its options.json last.\n")
path = str((j.get('tool_input') or {}).get('file_path', ''))
if os.name == 'nt':                  # Windows paths use backslashes: the checks below read forward slashes
    path = path.replace('\\', '/')
if name == 'PowerShell':             # Windows: Claude Code's PowerShell tool gets the same checks as Bash
    name = 'Bash'
m = re.search(r'^(.*/(?:_working/tests|_tests|_options)/[^/]+)/', path)      # the sets live in _working/tests since 11/16; one still under an older name (_tests, _options) is protected the same
if name in ('Write', 'Edit', 'MultiEdit', 'NotebookEdit') and m and os.path.isfile(os.path.join(m.group(1), 'options.json')) and (os.path.exists(path) or name != 'Write'):
    sys.stderr.write(KEEP)
    sys.exit(2)
if name == 'Bash' and re.search(r'_working/tests|_working\b[\s\S]*\btests\b|_tests|_options', cmd) and re.search(r'(?:^|[;&|(`]|\n|\$\()\s*(?:sudo\s+)?(rm|rmdir|unlink|trash)\b', cmd):
    sys.stderr.write(KEEP)
    sys.exit(2)
# A server started as a background task never ends, and Claude Code holds a reply open until its background tasks end:
# the chat then shows "Working" for ever although the answer is written (24 Nov 2026). Servers must be started detached.
if name == 'Bash' and (j.get('tool_input') or {}).get('run_in_background') and re.search(
        r'serve_range\.py|serve\.py|http\.server|live-server|\bnpx\s+serve\b|\bvite\b|\bnext\s+dev\b|\b(?:npm|pnpm|yarn|bun)\s+(?:run\s+)?(?:dev|start|serve|preview)\b', cmd):
    sys.stderr.write("BLOCKED. A server never ends, and a background task that never ends keeps this reply from ever finishing in her project home. "
                     "Start it detached instead, as an ordinary command (NOT run_in_background), so it outlives this reply: "
                     "nohup <the same command> > /tmp/<short-name>.log 2>&1 &   Then check that it answers.\n")
    sys.exit(2)
# Chrome may be used to LOOK at live websites (she is signed in there) and screenshot them. It may not be pointed at
# local pages or files: anything a chat makes is shown inside Meadow, never in a browser tab.
bad = False
if name.startswith('mcp__claude-in-chrome'):
    blob = json.dumps(j.get('tool_input') or {})
    if re.search(r'file:|localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\]|/Users/|\.local\b|[A-Za-z]:(\\\\|/)Users', blob, re.I):
        sys.stderr.write("BLOCKED. Chrome is only for looking at live websites (for example a live product) and taking screenshots of them. "
                         "It must never show local files or localhost pages: anything you made is shown inside her project home instead "
                         "(an options set, or a view block for a page beside the chat).\n")
        sys.exit(2)
if name == 'Bash':
    words = r'(?:^|[;&|(`]|\n|\$\()\s*(?:sudo\s+)?(?:/usr/bin/)?'
    bad = bool(re.search(words + r'(open|xdg-open|osascript)\b', cmd)) \
        or 'webbrowser' in cmd \
        or (('Google Chrome' in cmd or 'Safari' in cmd or 'Arc.app' in cmd) and '--headless' not in cmd) \
        or (os.name == 'nt' and (bool(re.search(words + r'(start|explorer(\.exe)?|start-process|saps|invoke-item|ii|rundll32(\.exe)?|cmd(\.exe)?\s+/c\s+start)\b', cmd, re.I))
                                 or ((re.search(words + r'(msedge|chrome|firefox)(\.exe)?\b', cmd, re.I) or re.search(r'\b(msedge|chrome|firefox)\.exe\b', cmd, re.I)) and '--headless' not in cmd)))      # Windows ways to open a browser or app
if bad:
    sys.stderr.write(
        "BLOCKED. From this chat nothing may be opened in a browser or in any other app, and she must never be given a link or file to open. "
        "Show it inside her project home instead, as an options set (see OPTIONS BEFORE BUILDING in your instructions): "
        "in the prototype's dated folder write _working/tests/<short-name>/options.json. If the page already exists (for example a sketch you made in _working/sketches), "
        'point an option at it: {"title": "short plain title", "from": "<version folder>", "options": [{"id": "a", "name": "two or three words", "note": "", "path": "../../sketches/<file>.html"}]}. '
        "Give each variation its OWN address that shows only that variation and nothing else (page.html?opt=1, ?opt=2 ...; no titles, notes or switchers on it) and list one option per variation, with \"size\": [width, height] if each is a small part. "
        "Her project home shows it beside the chat on its own; then tell her it is open there. Taking pictures with a headless browser is still fine.\n")
    sys.exit(2)
sys.exit(0)
