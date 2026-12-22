'''📝 Meeting notes (Cory's Jam 3e52e77e, 15 Dec 2026).

"A button that opens a chat; I drag and drop a video of a meeting in there and it gives me the highlights.
 The purpose is notes for my Tuesday and Thursday meetings, always with a section for each of my areas.
 When I pop in videos it populates those, and I can edit it myself."

One Markdown file per meeting date in data/meeting-notes/<YYYY-MM-DD>.md (data/ is private, never committed).
The page's notes pane (worlds/tokyo-world/notes.js) reads and saves it one section at a time, so his edits and
Claude's never overwrite each other. The pane writes the date it is showing to current.txt; the chat fills that one.

Also a small command for the chat:  python3 meetnotes.py transcribe <video or audio>
  → audio with ffmpeg, words with mlx-whisper (in its own venv here, made on first use), saved under transcripts/.

✍️ My update (Cory's Jam 7a5280b8, 15 Dec 2026): "a button that will check what I did from the last time we have a meeting.
 Sometimes we don't go to the meeting, we just have async meetings [his update in the team's Slack channel]. Use this style: short, simple." The pane's ✍️ button asks the chat for it; the chat runs
 python3 meetnotes.py did <YYYY-MM-DD> (his memory notes + PRs since then) and writes the '## My update' section.
'''
import os, re, sys, json, time, datetime, subprocess, tempfile

ROOT = os.path.dirname(os.path.abspath(__file__))
NOTES = os.path.join(ROOT, 'data', 'meeting-notes')
MINE = 'My update'                                   # ✍️ his async update, after the standing sections

# Who he works with and on what stays private: data/meetnotes-config.json (data/ is never committed) holds
#   sections   the standing '## ' headings of every notes file, in order
#   areas      the area lines of his async update, in the order he posts them
#   channel    the Slack channel he posts that update in, e.g. "#team-updates"
#   example    one real update of his, plain text, to copy the tone of
#   news       team news to mention until his own update has said it
#   work       what to call the daily.json folder (his work checkout) in the prompt
def _config():
    try:
        return json.load(open(os.path.join(ROOT, 'data', 'meetnotes-config.json')))
    except Exception:
        return {}
CFG = _config()
SECTIONS = CFG.get('sections') or ['Updates', 'Decisions', 'Blockers', 'To test']
MINE_AREAS = CFG.get('areas') or SECTIONS
CHANNEL = CFG.get('channel') or "the team's Slack channel"
EXAMPLE = CFG.get('example') or ''.join(a + '\n- One short line of what he did\n' for a in MINE_AREAS)
NEWS = CFG.get('news') or ''
WORK = CFG.get('work') or 'work'
_DATE = re.compile(r'^\d{4}-\d{2}-\d{2}$')
MODEL = 'mlx-community/whisper-large-v3-turbo'


def _path(date):
    return os.path.join(NOTES, date + '.md')


def next_meeting(today=None):
    '''Today if it is a Tuesday or Thursday, else the next one.'''
    d = today or datetime.date.today()
    while d.weekday() not in (1, 3):
        d += datetime.timedelta(days=1)
    return d.isoformat()


def _title(date):
    d = datetime.date.fromisoformat(date)
    return 'Meeting notes · ' + d.strftime('%a, %b ') + str(d.day)


def parse(text):
    '''[{name, text}] for every "## " section, the four standing ones always there and first.'''
    out, cur = [], None
    for line in text.splitlines():
        m = re.match(r'^##\s+(.+?)\s*$', line)
        if m:
            cur = {'name': m.group(1), 'lines': []}
            out.append(cur)
        elif cur is not None:
            cur['lines'].append(line)
    secs = [{'name': s['name'], 'text': '\n'.join(s['lines']).strip('\n')} for s in out]
    have = {s['name'].lower(): s for s in secs}
    first = [have.get(n.lower()) or {'name': n, 'text': ''} for n in SECTIONS]
    rest = [s for s in secs if s['name'].lower() not in {n.lower() for n in SECTIONS}]
    return first + rest


def render(date, secs):
    body = '\n\n'.join('## ' + s['name'] + ('\n' + s['text'].strip('\n') if s['text'].strip() else '') for s in secs)
    return '# ' + _title(date) + '\n\n' + body + '\n'


def _write(date, text):
    os.makedirs(NOTES, exist_ok=True)
    fd, tmp = tempfile.mkstemp(dir=NOTES, prefix='.save-')
    with os.fdopen(fd, 'w') as f:
        f.write(text)
    os.replace(tmp, _path(date))


def dates():
    try:
        return sorted((f[:-3] for f in os.listdir(NOTES) if f.endswith('.md') and _DATE.match(f[:-3])), reverse=True)
    except FileNotFoundError:
        return []


def get(date, show=False):
    date = date if date and _DATE.match(date) else next_meeting()
    p = _path(date)
    try:
        text, mtime = open(p).read(), os.path.getmtime(p)
    except FileNotFoundError:
        text, mtime = '', 0
    if show:                     # the pane is showing this date: it is the one the chat fills
        os.makedirs(NOTES, exist_ok=True)
        open(os.path.join(NOTES, 'current.txt'), 'w').write(date + '\n')
    return 200, {'date': date, 'title': _title(date), 'next': next_meeting(), 'dates': dates(), 'sections': parse(text), 'mtime': mtime, 'exists': bool(mtime),
                 'channel': CFG.get('channel') or ''}      # names the ✍️ button: 'Write my updates in <channel>'


def save(body):
    '''Replace ONE section's text (re-read the file first, so whatever Claude just added elsewhere stays).'''
    date, name, text = str(body.get('date') or ''), str(body.get('name') or ''), str(body.get('text') or '')
    if not _DATE.match(date) or not name or len(text) > 200000:
        return 400, {'error': 'bad'}
    try:
        cur = open(_path(date)).read()
    except FileNotFoundError:
        cur = ''
    secs = parse(cur)
    hit = next((s for s in secs if s['name'].lower() == name.lower()), None)
    if hit:
        hit['text'] = text.rstrip()
    else:
        secs.append({'name': name, 'text': text.rstrip()})
    _write(date, render(date, secs))
    return 200, {'ok': True, 'mtime': os.path.getmtime(_path(date))}


def rules():
    '''Added to the Meeting notes chat's system prompt (serve.py run()).'''
    return (
        "\n\nTHIS CHAT IS CORY'S MEETING NOTES. He has a meeting every Tuesday and Thursday and keeps one notes file per meeting date: "
        f"{NOTES}/<YYYY-MM-DD>.md. Every file has exactly these sections, in this order, as '## ' headings: "
        + ', '.join(SECTIONS) + ". The file to fill is the date in " + os.path.join(NOTES, 'current.txt') +
        " (the notes pane beside this chat is showing that one); if he names another date, use that. A missing file starts as '# Meeting notes' plus the four empty headings. "
        "The pane shows the file live and he edits it himself, so: re-read the file right before every edit, never remove or reword his lines, only add or update bullets under the right heading, and leave the headings exactly as they are. "
        "The one exception: WHEN HE ASKS FOR A CHANGE (the pane's 🎤 sends 'Change the <date> notes (<YYYY-MM-DD>), as I say: ...', often spoken, so read it generously): "
        "do exactly that to that date's file, and for it you may shorten, reword, merge or remove any lines, his included (e.g. 'too long, make it much shorter' = cut each section to its few most important bullets, each a few words). "
        "Keep the headings. Then reply in one short line saying what changed; never paste the notes into the chat. "
        "WHEN HE DROPS IN A MEETING VIDEO OR AUDIO FILE: never open it with the Read tool (it is not a picture). Run `python3 " + os.path.join(ROOT, 'meetnotes.py') + " transcribe <path>` "
        "(Bash, run_in_background for anything over ~15 minutes, then wait for it; the first run spends a minute installing). It prints the transcript's path and its first lines. "
        "Skim the first lines: if it is not a meeting (another app's sound, silence, music), say so and stop. Otherwise read the whole transcript and add the highlights to the four sections: "
        "decisions, launches and dates, owners, blockers, numbers, and anything QA should test or watch. One short bullet each (about 5 to 12 words), newest meeting's bullets after the ones already there, "
        "each ending with the meeting's short name in brackets, like [team weekly]. Skip small talk and anything outside these four areas. A section the meeting did not touch stays as it is. "
        "Names come from an auto-transcript, so write a name only when you are fairly sure of it. "
        "When the transcript is saved, move only the uploaded copy (the file under data/uploads, never his original) to the Trash to free the space. "
        "Then reply in two or three short lines: which meeting it was and how many bullets went under each section. Do not paste the notes into the chat; they are in the pane. "
        "\n\nWHEN HE ASKS FOR HIS UPDATE FOR SLACK (the pane's ✍️ 'Write my updates in <channel>' button sends 'Write my updates in <channel>: what I did since <date>'; older messages say 'Write my update: what I did since <date>'): this is his own async standup update, the kind he posts in the " + CHANNEL + " Slack thread when the team skips the meeting. "
        "1) Run `python3 " + os.path.join(ROOT, 'meetnotes.py') + " did <that date>`: it lists his Claude memory notes changed since then (triage sweeps, bugs, specs, runs) and his " + WORK + " pull requests. Read the notes that look like real work. "
        "If a Slack search tool is available, find his own latest update in " + CHANNEL + " (from him, " + ' / '.join(MINE_AREAS) + " headings) only to see what he already reported: skip anything he already said unless it moved forward. Never send, post or draft anything in Slack. "
        "2) Write it under '## " + MINE + "' in the notes file for the date the pane shows (replace that section's old text; the other sections stay untouched). The shape is exactly his, plain text, no bold, no emoji, no links, no ticket numbers:\n"
        + EXAMPLE +
        "(that is a real one of his: copy its tone, not its content). Area lines in this order: " + ', '.join(MINE_AREAS) + "; one or two bullets each, rarely three, each about 4 to 9 plain words, what he did or what changed, no jargon or file names. "
        "Leave out an area with nothing real in it. Never make work up: every bullet must come from the notes, PRs or tickets you read. "
        + (("Team news to include until his own " + CHANNEL + " update has said it: " + NEWS + " ") if NEWS else "") +
        "3) Reply with one short line (for example 'Your update is in the pane. 7 bullets since Thu, Dec 10.'). Do not paste the update into the chat; he copies it from the pane. "
        "\n\nWHEN HE ASKS FOR HIS UPDATES IN THE MEETING NOTES (the pane's 📝 button sends 'Write my updates in the Cozeeclaw meeting notes: what I did since <date>'; Cory's Jam 437d9781, 21 Dec 2026): "
        "this is NOT the Slack update. Gather his work exactly as in step 1 above (`meetnotes.py did <that date>`, the notes that look like real work, his PRs). "
        "Then add it to the notes file for the date the pane shows, under the standing area sections (" + ', '.join(SECTIONS) + "): put each item under the section whose area it belongs to "
        "(his update areas " + ', '.join(MINE_AREAS) + " map onto those sections by name). One short bullet each, about 4 to 9 plain words, each ending with [my update]. "
        "Re-read the file right before editing; keep every line already there; skip an item already in the section; leave the '## " + MINE + "' section untouched; add nothing to an area with no real work. "
        "Never make work up. Reply with one short line (for example 'Added 6 of your updates to the Tue, Dec 22 notes.'). "
    )


def _work_folder():
    '''daily.json's 'folder' (his work checkout): where his Claude memory and PRs live.'''
    try:
        return os.path.expanduser(json.load(open(os.path.join(ROOT, 'daily.json'))).get('folder') or '')
    except Exception:
        return ''


def did(since):
    '''✍️ What he did since <since>: his Claude memory notes changed since then + his pull requests in the work folder.'''
    if not _DATE.match(since or ''):
        sys.exit('usage: python3 meetnotes.py did <YYYY-MM-DD>')
    cut = time.mktime(datetime.date.fromisoformat(since).timetuple())
    folder = _work_folder()
    print('What you did since ' + since + '\n')
    mem = os.path.join(os.path.expanduser('~/.claude/projects'), re.sub(r'[^A-Za-z0-9]', '-', os.path.realpath(folder)), 'memory') if folder else ''
    rows = []
    for f in (os.listdir(mem) if mem and os.path.isdir(mem) else []):
        p = os.path.join(mem, f)
        if not f.endswith('.md') or f == 'MEMORY.md' or os.path.getmtime(p) < cut:
            continue
        desc = ''
        for line in open(p, errors='replace').read().splitlines()[:12]:
            m = re.match(r'^description:\s*["\']?(.*?)["\']?\s*$', line)
            if m:
                desc = m.group(1)
                break
        rows.append((os.path.getmtime(p), f, desc))
    rows.sort(reverse=True)
    print('Memory notes changed (' + str(len(rows)) + ', newest first) in ' + (mem or '(no work folder in daily.json)') + ':')
    for t, f, d in rows[:80]:
        print('  ' + time.strftime('%m-%d', time.localtime(t)) + '  ' + f + '  ' + d[:220])
    if folder and os.path.isdir(folder):
        r = subprocess.run(['gh', 'pr', 'list', '--author', '@me', '--state', 'all', '--limit', '100', '--search', 'updated:>=' + since,
                            '--json', 'number,title,state,createdAt', '--jq', '.[] | "  #\\(.number) \\(.state) \\(.createdAt[5:10])  \\(.title)"'],
                           capture_output=True, text=True, cwd=folder, timeout=60)
        out = r.stdout.rstrip()
        print('\nYour pull requests touched since then:\n' + (out or ('  (none found' + (': ' + r.stderr.strip()[:200] if r.returncode else '') + ')')))
    print('\nAlso worth checking if you have the tools: Linear issues you created or closed since then.')


def transcribe(src):
    '''ffmpeg → 16 kHz mono wav → mlx-whisper; returns the transcript's path.'''
    if not os.path.isfile(src):
        sys.exit('No such file: ' + src)
    if sys.platform == 'win32':          # mlx-whisper runs only on Apple-silicon Macs
        sys.exit('Transcribing a meeting recording is switched off on Windows (it uses mlx-whisper, which only runs on a Mac). '
                 'Paste a transcript into the chat instead, or transcribe it on the Mac.')
    venv = os.path.join(NOTES, '.venv')
    py = os.path.join(venv, 'bin', 'python')
    ok = os.path.exists(py) and subprocess.run([py, '-c', 'import mlx_whisper'], capture_output=True).returncode == 0
    if not ok:
        print('Installing mlx-whisper (first time only, about a minute)…', flush=True)
        os.makedirs(NOTES, exist_ok=True)
        subprocess.run([sys.executable, '-m', 'venv', venv], check=True)
        subprocess.run([py, '-m', 'pip', '-q', 'install', 'mlx-whisper'], check=True)
    ff = next((p for p in ('/opt/homebrew/bin/ffmpeg', '/usr/local/bin/ffmpeg') if os.path.exists(p)), 'ffmpeg')
    out = os.path.join(NOTES, 'transcripts')
    os.makedirs(out, exist_ok=True)
    stem = re.sub(r'[^A-Za-z0-9._-]+', '-', os.path.splitext(os.path.basename(src))[0])[-60:].strip('-.') or 'meeting'
    dst = os.path.join(out, time.strftime('%Y-%m-%d-%H%M-') + stem + '.txt')
    with tempfile.TemporaryDirectory() as tmp:
        wav = os.path.join(tmp, 'a.wav')
        r = subprocess.run([ff, '-loglevel', 'error', '-y', '-i', src, '-vn', '-ac', '1', '-ar', '16000', wav], capture_output=True, text=True)
        if r.returncode != 0 or not os.path.exists(wav):
            sys.exit('Could not read the sound from that file: ' + (r.stderr.strip()[-400:] or 'no audio track'))
        code = ("import sys, mlx_whisper\n"
                f"r = mlx_whisper.transcribe(sys.argv[1], path_or_hf_repo={MODEL!r}, condition_on_previous_text=False)\n"
                "with open(sys.argv[2], 'w') as f:\n"
                "    for s in r['segments']:\n"
                "        t = int(s['start']); f.write('%d:%02d %s\\n' % (t // 60, t % 60, s['text'].strip()))\n")
        r = subprocess.run([py, '-I', '-c', code, wav, dst], capture_output=True, text=True, cwd=tmp)
        if r.returncode != 0:
            sys.exit('Transcribing failed: ' + r.stderr.strip()[-600:])
    return dst


if __name__ == '__main__':
    if len(sys.argv) == 3 and sys.argv[1] == 'did':
        did(sys.argv[2])
    elif len(sys.argv) == 3 and sys.argv[1] == 'transcribe':
        p = transcribe(os.path.abspath(os.path.expanduser(sys.argv[2])))
        lines = open(p).read().splitlines()
        print('Transcript: ' + p + '  (' + str(len(lines)) + ' lines)')
        print('\n'.join(lines[:12]))
    else:
        print('usage: python3 meetnotes.py transcribe <video or audio file>   |   python3 meetnotes.py did <YYYY-MM-DD>')
