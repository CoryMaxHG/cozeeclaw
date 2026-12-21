/* 📝 Meeting notes (Cory's Jam 3e52e77e, 15 Dec 2026):
   "A button right here [top right]. It opens a chat; I drag and drop a video of a meeting in there and it gives me the highlights.
    The notes are for my Tuesday and Thursday meetings, always with a section for each of my areas.
    When I pop in videos it populates those, and I can also edit it myself." (The section names live in the private data/meetnotes-config.json.)
   The button sits under the top-right toolbar. It opens the one "Meeting notes" chat (a new character, like ⌨ Plain Claude chat;
   the helper runs it in data/meeting-notes with meetnotes.rules()) and, beside it, the notes pane: the four sections for the
   next Tuesday or Thursday (‹ › for other dates), each one editable and saved on its own (/api/meetnotes), refreshed live while
   Claude fills them. A video dropped on the pane or picked with its button goes into the chat and is sent at once.
   ✍️ My update (Cory's Jam 7a5280b8, 15 Dec 2026): "a button that will check what I did from the last time we have a meeting;
   sometimes we just have async meetings [in the team's Slack channel]. Use this style, short and simple." The ✍️ button asks the chat for his update
   since the previous Tue/Thu; Claude writes it into a 'My update' section (meetnotes.rules()), shown first with its own Copy.
   🎤 Say a change (Cory's Jam bf7b5e0b, 15 Dec 2026): "I want a record button here, so I press it and say 'hey man, these notes are too long,
   make them much shorter', and tell you what I want." The 🎤 row records with tokyo.js's mic (window.TK_MIC); clicking 🎤 again sends the
   words to the Meeting notes chat as a change to the notes shown. He can also type a change in the same box and press Enter.
   🪟 One window (Cory's Jam 437d9781, 21 Dec 2026): "When I drag and drop a video it opens over here [the chat panel]; I don't like that. I just want
   everything to stay in this window, and say 'transcribing' or something." The Meeting notes chat still does the work, but its panel is hidden
   while the pane is open (body.mn-solo); the pane shows what Claude is doing (⏳ Transcribing…) and its last reply. 💬 Show chat brings the panel back.
   Same Jam: two update buttons, so he knows the difference: "Write my updates in <channel>" (the Slack-shaped 'My update' section, as before)
   and "Write my updates in Cozeeclaw meeting notes" (his work added as bullets under each area section of the notes).
   Loaded after tokyo.js (index.html). Every class here starts with mn- (generic names collide with the app's own styles). */
(() => {
  const UI = window.UI; if (!UI) return;
  const B = document.body, $ = id => document.getElementById(id), esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const css = document.createElement('style'); css.textContent = `
    .mn-btn { position:fixed; z-index:9; border:1px solid #ff4fd8aa; background:#120d2acc; color:#fff; font:700 13px/1 var(--body, system-ui); padding:9px 14px; border-radius:999px; cursor:pointer; backdrop-filter:blur(12px); box-shadow:0 0 16px -4px #ff4fd8, inset 0 0 12px -6px #ff4fd8; transition:transform .15s, box-shadow .15s; white-space:nowrap; }
    .mn-btn:hover { transform:translateY(-2px); box-shadow:0 0 24px -2px #ff4fd8, inset 0 0 14px -6px #ff4fd8; }
    .mn-btn[aria-pressed="true"] { background:#3a1550e6; }
    .mn-pane { position:fixed; z-index:8; right:18px; bottom:76px; width:min(600px, calc(100vw - min(var(--cw, 364px), 100vw - 40px) - 80px)); display:flex; flex-direction:column; background:#120d2af2; color:#f3eefe; border:1px solid #ff4fd877; border-radius:18px; box-shadow:0 18px 60px -18px #000c, 0 0 30px -12px #ff4fd8; backdrop-filter:blur(14px); font:14px/1.45 var(--body, system-ui); overflow:hidden; }
    .mn-pane[hidden], .mn-btn[hidden] { display:none !important; }
    body.wb .mn-pane, body.beside .mn-pane, body.leaving .mn-pane, body.wb .mn-btn, body.beside .mn-btn, body.leaving .mn-btn { display:none !important; }
    .mn-head { display:flex; align-items:center; gap:8px; padding:12px 14px 10px; border-bottom:1px solid #ffffff1a; }
    .mn-head b { font-size:15px; margin-right:auto; }
    .mn-nav { display:flex; align-items:center; gap:2px; background:#ffffff12; border-radius:999px; padding:2px; }
    .mn-nav span { min-width:104px; text-align:center; font-weight:700; font-size:13px; }
    .mn-nav small { display:block; font-weight:600; font-size:10px; color:#ff9be9; line-height:1; }
    .mn-ib { all:unset; cursor:pointer; padding:6px 10px; border-radius:999px; font-weight:700; color:#e9e2ff; }
    .mn-ib:hover { background:#ffffff1c; }
    .mn-ib:disabled { opacity:.4; cursor:default; }
    .mn-drop { margin:10px 14px 0; padding:10px 12px; border:1.5px dashed #ff4fd866; border-radius:12px; color:#cfc4f0; font-size:13px; display:flex; align-items:center; gap:10px; }
    .mn-drop.mn-over { background:#ff4fd822; border-color:#ff4fd8; }
    .mn-drop button { all:unset; cursor:pointer; margin-left:auto; padding:6px 11px; border-radius:999px; background:#ff4fd8; color:#1a0b26; font-weight:800; font-size:12px; }
    .mn-mine { margin:8px 14px 0; padding:9px 12px; border:1px solid #7dd3ff55; border-radius:12px; background:#7dd3ff12; color:#cfe9ff; font-size:13px; display:flex; flex-wrap:wrap; align-items:center; gap:8px; }
    .mn-mine > span { flex:1 1 100%; }
    .mn-mine button { all:unset; cursor:pointer; padding:6px 11px; border-radius:999px; background:#7dd3ff; color:#06202e; font-weight:800; font-size:12px; white-space:nowrap; }
    .mn-mine button[data-mine-notes] { background:#7dffb3; color:#062e1a; }
    body.mn-solo #chat { visibility:hidden !important; opacity:0 !important; pointer-events:none !important; }
    body.mn-solo .mn-pane { width:min(640px, calc(100vw - 40px)); }
    .mn-live { margin:8px 14px 0; padding:9px 12px; border:1px solid #c9b6ff55; border-radius:12px; background:#c9b6ff14; color:#ece6ff; font-size:13px; display:flex; align-items:flex-start; gap:10px; }
    .mn-live[hidden] { display:none !important; }
    .mn-live .mn-spin { flex:none; width:14px; height:14px; margin-top:2px; border-radius:50%; border:2px solid #ffffff33; border-top-color:#ff4fd8; animation:mnspin .8s linear infinite; }
    .mn-live.mn-done .mn-spin { display:none; }
    .mn-live p { margin:0; flex:1; min-width:0; white-space:pre-wrap; overflow-wrap:anywhere; max-height:7.5em; overflow:auto; }
    .mn-live p small { display:block; color:#a99bd6; font-size:11px; }
    .mn-live .mn-ib { padding:2px 8px; font-size:12px; }
    @keyframes mnspin { to { transform:rotate(360deg); } }
    .mn-mine button:disabled { opacity:.55; cursor:default; }
    .mn-say { margin:8px 14px 0; padding:6px 6px 6px 8px; border:1px solid #ffd98a66; border-radius:12px; background:#ffd98a12; display:flex; align-items:center; gap:8px; }
    .mn-say .mn-mic { all:unset; cursor:pointer; width:36px; height:36px; flex:none; border-radius:50%; display:grid; place-items:center; font-size:17px; background:#ffffff1a; border:1.5px solid #ffd98a88; box-sizing:border-box; transition:transform .15s; }
    .mn-say .mn-mic:hover { transform:scale(1.08); }
    .mn-say .mn-mic[aria-pressed="true"] { background:#ff3b4e; border-color:#ff3b4e; animation:tkpulse 1s ease-in-out infinite; }
    .mn-say input { flex:1; min-width:0; border:0; outline:none; background:transparent; color:#fff; font:14px/1.4 var(--body, system-ui); padding:6px 2px; }
    .mn-say input::placeholder { color:#d9c9a0; }
    .mn-say .mn-go { all:unset; cursor:pointer; padding:6px 11px; border-radius:999px; background:#ffd98a; color:#3a2a00; font-weight:800; font-size:12px; white-space:nowrap; }
    .mn-say .mn-go:disabled { opacity:.45; cursor:default; }
    .mn-body { overflow:auto; padding:6px 14px 14px; flex:1; display:flex; flex-direction:column; }
    .mn-sec.mn-me { order:-1; }
    .mn-sec.mn-me textarea { border-color:#7dd3ff66; }
    .mn-sec h4 .mn-cp { all:unset; cursor:pointer; margin-left:auto; padding:2px 9px; border-radius:999px; background:#7dd3ff26; color:#cfe9ff; font-size:11px; letter-spacing:0; text-transform:none; font-weight:700; }
    .mn-sec h4 .mn-cp:hover { background:#7dd3ff44; }
    .mn-sec { margin-top:12px; }
    .mn-sec h4 { margin:0 0 5px; font-size:12px; letter-spacing:.06em; text-transform:uppercase; color:#ff9be9; display:flex; gap:8px; align-items:center; }
    .mn-sec h4 i { font-style:normal; text-transform:none; letter-spacing:0; color:#a99bd6; font-weight:600; }
    .mn-sec textarea { box-sizing:border-box; width:100%; min-height:44px; resize:none; overflow:hidden; border:1px solid #ffffff22; border-radius:10px; background:#ffffff0d; color:#fff; font:14px/1.5 var(--body, system-ui); padding:8px 10px; outline:none; transition:border-color .2s, box-shadow .6s; }
    .mn-sec textarea:focus { border-color:#ff4fd8aa; background:#ffffff14; }
    .mn-sec textarea::placeholder { color:#8e82b8; }
    .mn-sec.mn-new textarea { box-shadow:0 0 0 2px #7dffb3, 0 0 22px -4px #7dffb3; }
    .mn-foot { padding:8px 14px 11px; border-top:1px solid #ffffff1a; font-size:12px; color:#a99bd6; display:flex; gap:8px; align-items:center; }
    .mn-foot .mn-ib { font-size:12px; } .mn-foot .mn-ib[data-chat] { margin-left:auto; }`;
  document.head.append(css);

  const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'mn-btn'; btn.textContent = '📝 Meeting notes'; btn.title = 'Notes for your Tuesday and Thursday meetings: drop a meeting video in and Claude adds the highlights';
  btn.setAttribute('aria-pressed', 'false'); document.body.append(btn);
  const pane = document.createElement('section'); pane.className = 'mn-pane'; pane.hidden = true; pane.setAttribute('aria-label', 'Meeting notes'); document.body.append(pane);
  const pick = document.createElement('input'); pick.type = 'file'; pick.accept = 'video/*,audio/*'; pick.hidden = true; document.body.append(pick);

  /* under the top-right toolbar, right edges lined up */
  function place() { const t = $('tod'), r = t && t.getBoundingClientRect(); const top = r && r.height ? r.bottom + 10 : 18, right = r && r.width ? Math.max(12, innerWidth - r.right) : 18;
    btn.style.top = top + 'px'; btn.style.right = right + 'px'; pane.style.top = (top + 46) + 'px'; pane.style.right = right + 'px'; }
  place(); addEventListener('resize', place); setInterval(place, 2000);

  const N = { date: '', next: '', secs: [], mtime: 0, dirty: {}, timers: {}, open: false, th: null, seq: 0, channel: '', job: null, liveX: false };
  /* 🪟 the chat panel stays hidden behind the pane unless he asks for it (remembered) */
  const solo = () => localStorage.getItem('mn-chat') !== 'show';
  const setSolo = () => B.classList.toggle('mn-solo', N.open && solo());
  /* "#team-updates" → "Write my updates in team updates channel" (the real channel name lives in the private config) */
  function slackLabel() { const ch = String(N.channel || '').trim(); if (!ch) return 'Write my updates for Slack';
    return 'Write my updates in ' + ch.replace(/^#/, '').split(/[-_\s]+/).filter(Boolean).map(w => w.length <= 2 ? w.toUpperCase() : w).join(' ') + ' channel'; }
  /* what the pane is waiting on: { kind: video|slack|notes|change, at, n0 } (n0 = the chat's message count when it was asked) */
  const JOBS = { video: 'Transcribing the meeting… a long video takes a few minutes', slack: 'Writing your Slack update…', notes: 'Adding your updates to these notes…', change: 'Changing the notes…' };
  const busyVideo = () => !!(N.job && N.job.kind === 'video' && !N.job.done);
  const MINE = 'My update';
  const isMeet = c => c && c.home === 'meet' && c.state !== 'gone';
  const meetChat = () => ((window.DATA && window.DATA.chats) || []).find(isMeet);
  const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const dayOf = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const label = s => s ? dayOf(s).toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' }) : '';
  function step(s, dir) { const d = dayOf(s); do d.setDate(d.getDate() + dir); while (d.getDay() !== 2 && d.getDay() !== 4); return iso(d); }      /* Tuesdays and Thursdays only */

  function render() {
    pane.innerHTML = `<div class="mn-head"><b>📝 Meeting notes</b>
        <div class="mn-nav"><button type="button" class="mn-ib" data-go="-1" aria-label="Earlier meeting">‹</button><span>${esc(label(N.date))}${N.date === N.next ? '<small>Next meeting</small>' : ''}</span><button type="button" class="mn-ib" data-go="1" aria-label="Later meeting">›</button></div>
        <button type="button" class="mn-ib" data-x aria-label="Close notes" title="Close notes">×</button></div>
      <div class="mn-drop" id="mndrop"><span id="mndropt">${busyVideo() ? '⏳ Transcribing the meeting… the highlights land in the notes below' : '🎬 Drop a meeting video here'}</span><button type="button" data-pick>Choose a video</button></div>
      <div class="mn-mine"><span>✍️ Your updates: what you did since ${esc(label(step(N.date, -1)))}</span><button type="button" data-mine title="Claude checks your notes and pull requests since the last meeting and writes your update in your usual Slack style, in the My update section, ready to copy">${esc(slackLabel())}</button><button type="button" data-mine-notes title="Claude checks your notes and pull requests since the last meeting and adds them as bullets under each area of these meeting notes">Write my updates in Cozeeclaw meeting notes</button></div>
      <div class="mn-live" id="mnlive" aria-live="polite" hidden><i class="mn-spin"></i><p></p><button type="button" class="mn-ib" data-livex aria-label="Hide" title="Hide">×</button></div>
      <div class="mn-say"><button type="button" class="mn-mic" data-mic aria-pressed="${!!(sayMic && sayMic.on)}" title="Record: say what to change, click again to send it" aria-label="Record a change to these notes">🎤</button><input id="mnsay" type="text" autocomplete="off" spellcheck="true" placeholder="Say or type a change, like 'make these much shorter'" aria-label="Change to these notes" value="${esc(sayDraft())}"><button type="button" class="mn-go" data-say title="Send this change to Claude">Send</button></div>
      <div class="mn-body">${N.secs.map((s, i) => `<div class="mn-sec${s.name === MINE ? ' mn-me' : ''}" data-i="${i}"><h4>${esc(s.name)}<i></i>${s.name === MINE ? '<button type="button" class="mn-cp" data-cpme title="Copy just your update, ready to paste in Slack">Copy</button>' : ''}</h4><textarea rows="2" spellcheck="true" placeholder="Nothing yet. Type here, or drop in a meeting video." aria-label="${esc(s.name)}">${esc(s.text)}</textarea></div>`).join('')}</div>
      <div class="mn-foot"><span class="mn-st" aria-live="polite">${N.mtime ? 'Saved' : 'Not started yet'}</span><button type="button" class="mn-ib" data-chat title="See the Meeting notes chat itself">${solo() ? '💬 Show chat' : '💬 Hide chat'}</button><button type="button" class="mn-ib" data-copy title="Copy all the notes as text">Copy all</button></div>`;
    pane.querySelectorAll('textarea').forEach(grow); live(); }
  function grow(t) { t.style.height = 'auto'; t.style.height = Math.max(44, t.scrollHeight + 2) + 'px'; }
  const status = s => { const e = pane.querySelector('.mn-st'); if (e) e.textContent = s; };

  function load(date, show) { const n = ++N.seq;
    return fetch('/api/meetnotes?date=' + encodeURIComponent(date || '') + (show ? '&show=1' : '')).then(r => r.json()).then(d => { if (n !== N.seq || !d.sections) return;
      const fresh = d.date !== N.date || d.channel !== N.channel; N.next = d.next; N.channel = d.channel || '';
      if (fresh) { N.date = d.date; N.secs = d.sections; N.mtime = d.mtime; N.dirty = {}; render(); return; }
      if (d.mtime === N.mtime) return;
      N.mtime = d.mtime; const focused = document.activeElement;      /* Claude (or another window) changed the file: refresh every section he is not typing in */
      d.sections.forEach((s, i) => { const box = pane.querySelector(`.mn-sec[data-i="${i}"]`), old = N.secs[i];
        if (!box || !old || old.name !== s.name) { N.secs = d.sections; render(); return; }
        const ta = box.querySelector('textarea'); if (ta === focused || N.dirty[i] || ta.value === s.text) return;
        ta.value = s.text; old.text = s.text; grow(ta); box.classList.add('mn-new'); setTimeout(() => box.classList.remove('mn-new'), 2400); });
      if (d.sections.length > N.secs.length) { N.secs = d.sections; render(); }
      status('Updated ' + new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })); }).catch(() => status('Could not reach Cozeeclaw'));
  }
  function save(i) { const box = pane.querySelector(`.mn-sec[data-i="${i}"]`), s = N.secs[i]; if (!box || !s) return; const text = box.querySelector('textarea').value;
    fetch('/api/meetnotes', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ date: N.date, name: s.name, text }) }).then(r => r.json()).then(d => {
      if (!d.ok) throw 0; s.text = text; delete N.dirty[i]; N.mtime = d.mtime; status('Saved'); }).catch(() => status('Not saved. Check that Cozeeclaw is running.')); }

  pane.addEventListener('input', e => { const t = e.target; if (t.tagName !== 'TEXTAREA') return; grow(t); const i = +t.closest('.mn-sec').dataset.i; N.dirty[i] = 1; status('Saving…'); clearTimeout(N.timers[i]); N.timers[i] = setTimeout(() => save(i), 600); });
  pane.addEventListener('focusout', e => { const t = e.target; if (t.tagName !== 'TEXTAREA') return; const i = +t.closest('.mn-sec').dataset.i; if (N.dirty[i]) { clearTimeout(N.timers[i]); save(i); } });
  pane.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.go) { Object.keys(N.dirty).forEach(i => { clearTimeout(N.timers[i]); save(+i); }); load(step(N.date, +b.dataset.go), true); }
    else if (b.hasAttribute('data-x')) { showPane(false); UI.chat(false); }
    else if (b.hasAttribute('data-chat')) { localStorage.setItem('mn-chat', solo() ? 'show' : 'hide'); setSolo(); b.textContent = solo() ? '💬 Show chat' : '💬 Hide chat'; }
    else if (b.hasAttribute('data-livex')) { N.liveX = true; live(); }
    else if (b.hasAttribute('data-pick')) pick.click();
    else if (b.hasAttribute('data-mine')) { const since = step(N.date, -1);
      ask(slackLabel() + ': what I did since ' + label(since) + ' (' + since + '), into the ' + MINE + ' section of the ' + label(N.date) + ' notes.', 'Asking Claude for your Slack update…', 'slack'); }
    else if (b.hasAttribute('data-mine-notes')) { const since = step(N.date, -1);
      ask('Write my updates in the Cozeeclaw meeting notes: what I did since ' + label(since) + ' (' + since + '), as bullets under each area section of the ' + label(N.date) + ' notes (' + N.date + ').', 'Asking Claude to add your updates…', 'notes'); }
    else if (b.hasAttribute('data-cpme')) { const t = b.closest('.mn-sec').querySelector('textarea').value.trim();
      navigator.clipboard.writeText(t).then(() => status('Your update is copied'), () => status('Could not copy')); }
    else if (b.hasAttribute('data-copy')) { const txt = 'Meeting notes · ' + label(N.date) + '\n\n' + [...pane.querySelectorAll('.mn-sec')].map(x => x.querySelector('h4').firstChild.textContent + '\n' + (x.querySelector('textarea').value.trim() || '-')).join('\n\n');
      navigator.clipboard.writeText(txt).then(() => status('Copied'), () => status('Could not copy')); } });

  /* send one message in the Meeting notes chat (opening it first if needed) */
  function startJob(kind) { const c = meetChat(); N.job = { kind, at: Date.now(), n0: c ? c.msgs.length : 0 }; N.liveX = false; live(); const t = $('mndropt'); if (t && kind === 'video') t.textContent = '⏳ Transcribing the meeting… the highlights land in the notes below'; }
  const unfocus = () => { if (solo() && document.activeElement === $('chati')) document.activeElement.blur(); };
  function ask(text, note, kind) { const go = () => { const ta = $('chati'), form = $('chatf'); if (!ta || !form) return status('Could not reach the chat');
      ta.value = text; ta.dispatchEvent(new Event('input', { bubbles: true })); setTimeout(() => { form.requestSubmit(); unfocus(); }, 60); status(note || 'Sent to the chat'); startJob(kind || 'change'); };
    if (B.classList.contains('chat-on') && N.open) go(); else { openNotes(); setTimeout(go, 500); } }

  /* a video goes into the chat box's own file list (#cfile), and is sent right away with a short ask */
  function sendVideo(files) { const vids = [...files].filter(f => /^(video|audio)\//.test(f.type) || /\.(mov|mp4|m4v|webm|mkv|m4a|mp3|wav|aac)$/i.test(f.name)); if (!vids.length) return status('That is not a video or audio file');
    const go = () => { const inp = $('cfile'), ta = $('chati'), form = $('chatf'); if (!inp || !form) return;
      const dt = new DataTransfer(); vids.forEach(f => dt.items.add(f)); inp.files = dt.files; inp.dispatchEvent(new Event('change', { bubbles: true }));
      if (ta && !ta.value.trim()) ta.value = vids.length > 1 ? 'Add the highlights from these meetings to the notes.' : 'Add the highlights from this meeting to the notes.';
      setTimeout(() => { form.requestSubmit(); unfocus(); }, 60); status('Uploading the video…'); startJob('video'); };
    if (B.classList.contains('chat-on') && N.open) go(); else { openNotes(); setTimeout(go, 500); } }
  /* 🎤 a spoken (or typed) change to the notes: "these are too long, make them much shorter" */
  const sayDraft = () => { const i = $('mnsay'); return i ? i.value : ''; };
  function sendChange(words) { words = String(words || '').trim(); if (sayMic) sayMic.stop();
    if (!words) { status('Click 🎤 and say what to change, or type it in the box'); const i = $('mnsay'); if (i) i.focus(); return; }
    const i = $('mnsay'); if (i) i.value = '';
    ask('Change the ' + label(N.date) + ' notes (' + N.date + '), as I say: ' + words + '\n(For this you may shorten, reword, merge or remove lines, including mine. Edit the file, then reply in one short line.)', 'Sent your change to Claude…', 'change'); }
  const sayMic = window.TK_MIC ? window.TK_MIC({ ta: () => $('mnsay'), btn: () => pane.querySelector('[data-mic]'), say: t => status(t), done: sendChange }) : null;
  pane.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return;
    if (b.hasAttribute('data-mic')) { if (sayMic) sayMic.toggle(); else { status('Press 🌐 (or fn) twice to dictate into the box'); const i = $('mnsay'); if (i) i.focus(); } }
    else if (b.hasAttribute('data-say')) sendChange(sayDraft()); });
  pane.addEventListener('keydown', e => { if (e.target.id !== 'mnsay') return; e.stopPropagation(); if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); sendChange(e.target.value); } });

  pick.onchange = () => { if (pick.files.length) sendVideo(pick.files); pick.value = ''; };
  const over = on => { const d = $('mndrop'); if (d) d.classList.toggle('mn-over', on); };
  pane.addEventListener('dragover', e => { if ([...(e.dataTransfer && e.dataTransfer.types || [])].includes('Files')) { e.preventDefault(); e.stopPropagation(); over(true); } });
  pane.addEventListener('dragleave', e => { if (!pane.contains(e.relatedTarget)) over(false); });
  pane.addEventListener('drop', e => { e.preventDefault(); e.stopPropagation(); over(false); if (e.dataTransfer && e.dataTransfer.files.length) sendVideo(e.dataTransfer.files); });

  let poll = null;
  /* ⏳ what Claude is doing, then its last reply, right in the pane (the chat panel is hidden) */
  const plain = t => String(t || '').replace(/‹context›[\s\S]*$/, '').replace(/\*\*|__|`/g, '').replace(/^#+\s*/gm, '').trim();
  function live() { const row = $('mnlive'); if (!row) return; const j = N.job, c = meetChat();
    if (!j || N.liveX || !c) { row.hidden = true; return; }
    const working = c.state === 'working' || (Date.now() - j.at < 5000 && !j.done);
    if (working) { row.hidden = false; row.classList.remove('mn-done'); row.querySelector('p').innerHTML = esc(JOBS[j.kind] || JOBS.change) + (c.doing && c.doing !== 'Thinking' ? '<small>' + esc(String(c.doing).slice(0, 120)) + '</small>' : ''); return; }
    if (!j.done) { j.done = true; const t = $('mndropt'); if (t) t.textContent = '🎬 Drop a meeting video here'; status('Claude is done'); load(N.date, false); }
    const reply = c.msgs.slice(j.n0).reverse().find(m => m && m[0] === 0 && plain(m[1]));
    row.hidden = !reply; row.classList.add('mn-done'); if (reply) { const t = plain(reply[1]); row.querySelector('p').innerHTML = '✅ ' + esc(t.length > 420 ? t.slice(0, 420) + '…' : t); } }
  setInterval(() => { if (N.open) live(); }, 1000);
  function showPane(on) { if (!on && sayMic) sayMic.stop(); N.open = on; pane.hidden = !on; btn.setAttribute('aria-pressed', String(on)); clearInterval(poll); setSolo();
    if (on) { load(N.date || '', true); poll = setInterval(() => { if (!pane.hidden) load(N.date, false); }, 2500); } }
  function openNotes() { let c = meetChat();
    if (!c) c = window.TK_PLAIN ? window.TK_PLAIN({ title: 'Meeting notes', short: 'Notes', home: 'meet' }) : (() => { const n = UI.newChat({ title: 'Meeting notes', short: 'Notes', home: 'meet' }); UI.open({ kind: 'chat', id: n.id, panel: true }); return n; })();
    else UI.open({ kind: 'chat', id: c.id, panel: true });      // panel: card.js leaves Meeting notes in its panel
    N.th = c && c.id; showPane(true); setTimeout(unfocus, 120); }
  btn.onclick = e => { e.stopPropagation(); if (N.open && B.classList.contains('chat-on')) { showPane(false); UI.chat(false); } else openNotes(); };

  /* the pane goes with the Meeting notes chat: shut when the chat panel closes or another chat opens */
  { const chat0 = UI.chat; UI.chat = function (open, th, focus) { const r = chat0.apply(this, arguments); if (th) N.th = th; if (N.open && (!open || (th && !isMeet(((window.DATA && window.DATA.chats) || []).find(c => c.id === th))))) showPane(false); return r; }; }
  { const open0 = UI.open; UI.open = it => { const r = open0(it); if (it && it.kind === 'chat') { const c = ((window.DATA && window.DATA.chats) || []).find(x => x.id === it.id); if (isMeet(c) && B.classList.contains('chat-on')) { N.th = c.id; if (!N.open) showPane(true); } } return r; }; }
  new MutationObserver(() => { if (N.open && !B.classList.contains('chat-on')) showPane(false); }).observe(B, { attributes: true, attributeFilter: ['class'] });
  window.MN = N;      // for headless checks
})();
