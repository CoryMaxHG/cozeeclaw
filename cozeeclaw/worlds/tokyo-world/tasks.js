/* 📋 Tasks (Cory's Jams 4ba478c5 + b7efd9e5, 17 Dec 2026):
   "I don't trust that when you finish a task you actually did it correctly. I want a task tracker here of every terminal: what I asked
    and what you did ... if it sent out or created a draft message, I want to see the draft message it created, who it was sent to."
   "A task tracker here as a button ... all the tasks that's done for each terminal: what I asked, what it did, and if it actually did
    what I asked it to do, and if it's one that drafted a message I want to be able to click on it and see the message."
   The button sits beside 📝 Meeting notes. The pane lists every terminal and chat (newest first) with each thing he asked under it:
   his words, what it did, a verdict (✅ did it / ⚠️ partly / ❌ didn't / ⏳ waiting on you; a headless Haiku look, tasks.py) and a chip per
   message it sent or drafted. Clicking a task, or a chip, opens the full record: the whole draft, who it went to, the link, the reply.
   Data: /api/tasks, /api/task?id=, POST /api/taskcheck (tasks.py reads Claude Code's own chat files; nothing leaves the Mac).
   Jam 8d261ae0 (17 Dec): "another chat menu here ... I want to ask questions here to make sure the task was done, and if the task was
   done I want it to be all green." → 💬 Ask about this task (POST /api/taskask, a side chat that can settle the verdict) and
   ✅ Mark done (POST /api/taskmark); a done task, its row, and a terminal whose asks are all done turn green.
   Jam 8aeca750 (22 Dec): "I want a search engine here. It's not just a search. I want it to be an AI search ... are you talking about
   this? Are you talking about this? Are these the results you're looking for?" → 🔎 box under the filters: typing filters the list by
   words at once; Enter asks Claude (POST /api/tasksearch, last 7+ days) which tasks he means, with a reason each and one question back
   when it is unsure. Typing again answers that question (the search remembers its turns); × clears it.
   Loaded after notes.js (index.html). Every class here starts with tt- (generic names collide with the app's own styles). */
(() => {
  const UI = window.UI; if (!UI) return;
  const $ = id => document.getElementById(id), esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const css = document.createElement('style'); css.textContent = `
    .tt-btn { position:fixed; z-index:9; border:1px solid #7dffb3aa; background:#0d2a1fcc; color:#fff; font:700 13px/1 var(--body, system-ui); padding:9px 14px; border-radius:999px; cursor:pointer; backdrop-filter:blur(12px); box-shadow:0 0 16px -4px #7dffb3, inset 0 0 12px -6px #7dffb3; transition:transform .15s, box-shadow .15s; white-space:nowrap; }
    .tt-btn:hover { transform:translateY(-2px); box-shadow:0 0 24px -2px #7dffb3, inset 0 0 14px -6px #7dffb3; }
    .tt-btn[aria-pressed="true"] { background:#14503ae6; }
    .tt-btn .tt-n { display:inline-block; margin-left:6px; min-width:16px; padding:2px 5px; border-radius:999px; background:#ff3b4e; font-size:11px; }
    .tt-pane { position:fixed; z-index:12; right:18px; bottom:76px; width:min(760px, calc(100vw - 36px)); display:flex; flex-direction:column; background:#0e1424f5; color:#eef2ff; border:1px solid #7dffb366; border-radius:18px; box-shadow:0 18px 60px -18px #000c, 0 0 30px -12px #7dffb3; backdrop-filter:blur(14px); font:14px/1.45 var(--body, system-ui); overflow:hidden; }
    .tt-pane[hidden], .tt-btn[hidden] { display:none !important; }
    body.wb .tt-pane, body.beside .tt-pane, body.leaving .tt-pane, body.wb .tt-btn, body.beside .tt-btn, body.leaving .tt-btn { display:none !important; }
    .tt-head { display:flex; align-items:center; gap:8px; padding:12px 14px 10px; border-bottom:1px solid #ffffff1a; flex-wrap:wrap; }
    .tt-head b { font-size:15px; margin-right:auto; }
    .tt-ib { all:unset; cursor:pointer; padding:6px 10px; border-radius:999px; font-weight:700; color:#e2e9ff; font-size:13px; }
    .tt-ib:hover { background:#ffffff1c; }
    .tt-chips { display:flex; gap:6px; padding:8px 14px; border-bottom:1px solid #ffffff12; flex-wrap:wrap; align-items:center; }
    .tt-chip { all:unset; cursor:pointer; padding:5px 11px; border-radius:999px; background:#ffffff12; font-size:12px; font-weight:700; color:#cdd6f4; }
    .tt-chip[aria-pressed="true"] { background:#7dffb3; color:#06281a; }
    .tt-chips select { margin-left:auto; background:#ffffff12; color:#e2e9ff; border:0; border-radius:999px; padding:5px 9px; font:700 12px var(--body, system-ui); }
    .tt-body { overflow:auto; flex:1; padding:4px 14px 14px; }
    .tt-grp { margin-top:12px; }
    .tt-gh { display:flex; align-items:center; gap:8px; font-size:12px; letter-spacing:.04em; color:#9fb3e8; font-weight:800; text-transform:uppercase; margin-bottom:6px; }
    .tt-gh i { font-style:normal; text-transform:none; letter-spacing:0; color:#7f8bb0; font-weight:600; }
    .tt-gh .tt-live { width:7px; height:7px; border-radius:50%; background:#7dffb3; box-shadow:0 0 8px #7dffb3; }
    .tt-gh button { all:unset; cursor:pointer; margin-left:auto; text-transform:none; letter-spacing:0; padding:2px 9px; border-radius:999px; background:#ffffff14; color:#cfe0ff; font-size:11px; }
    .tt-row { display:grid; grid-template-columns:1fr auto; gap:4px 10px; padding:9px 11px; border:1px solid #ffffff14; border-radius:12px; background:#ffffff08; margin-bottom:6px; cursor:pointer; }
    .tt-row:hover { background:#ffffff12; border-color:#7dffb355; }
    .tt-row.tt-bad { border-color:#ff6b7a66; background:#ff3b4e10; }
    .tt-ask { font-weight:700; color:#fff; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden; word-break:break-word; }
    .tt-ask small, .tt-did small { color:#7f8bb0; font-weight:700; margin-right:4px; }
    .tt-did { grid-column:1 / -1; color:#cdd6f4; font-size:13px; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden; word-break:break-word; }
    .tt-when { color:#7f8bb0; font-size:11px; font-weight:700; text-align:right; white-space:nowrap; }
    .tt-v { display:inline-block; padding:2px 8px; border-radius:999px; font-size:11px; font-weight:800; margin-top:3px; }
    .tt-v.yes { background:#7dffb333; color:#9dffc6; } .tt-v.partly { background:#ffd98a33; color:#ffe2a8; } .tt-v.no { background:#ff3b4e44; color:#ffb1b9; }
    .tt-v.waiting { background:#a78bfa33; color:#d3c4ff; } .tt-v.work { background:#7dd3ff33; color:#bfe8ff; } .tt-v.wait { background:#ffffff14; color:#aab4d4; }
    .tt-acts { grid-column:1 / -1; display:flex; gap:6px; flex-wrap:wrap; }
    .tt-act { all:unset; cursor:pointer; padding:3px 9px; border-radius:8px; background:#7dd3ff1f; border:1px solid #7dd3ff44; color:#d6efff; font-size:12px; font-weight:700; }
    .tt-act:hover { background:#7dd3ff38; }
    .tt-act.tt-fail { background:#ff3b4e22; border-color:#ff6b7a66; color:#ffc2c8; }
    .tt-warn { grid-column:1 / -1; font-size:12px; color:#ffc2c8; font-weight:700; }
    .tt-empty { padding:30px 10px; text-align:center; color:#8e9bc4; }
    .tt-d h3 { margin:12px 0 4px; font-size:12px; letter-spacing:.06em; text-transform:uppercase; color:#7dffb3; }
    .tt-d .tt-txt { white-space:pre-wrap; word-break:break-word; background:#ffffff0b; border:1px solid #ffffff14; border-radius:10px; padding:9px 11px; max-height:260px; overflow:auto; font-size:13px; }
    .tt-msg { border:1px solid #7dd3ff55; border-radius:12px; padding:10px 12px; margin-top:8px; background:#7dd3ff0d; }
    .tt-msg.tt-open { box-shadow:0 0 0 2px #7dd3ff, 0 0 20px -6px #7dd3ff; }
    .tt-msg.tt-fail { border-color:#ff6b7a88; background:#ff3b4e12; }
    .tt-mh { display:flex; gap:8px; align-items:center; flex-wrap:wrap; font-weight:800; }
    .tt-mh a, .tt-foot a { color:#7dd3ff; font-weight:700; font-size:12px; }
    .tt-mto { font-size:13px; color:#cdd6f4; margin:4px 0 6px; }
    .tt-mto b { color:#fff; }
    .tt-msg .tt-txt { background:#0008; max-height:340px; font-size:13.5px; }
    .tt-msg button.tt-cp { all:unset; cursor:pointer; margin-left:auto; padding:2px 9px; border-radius:999px; background:#ffffff1a; font-size:11px; }
    .tt-err { color:#ffb1b9; font-size:12px; margin-top:4px; white-space:pre-wrap; }
    .tt-meta { color:#8e9bc4; font-size:12px; margin-top:6px; }
    .tt-foot { display:flex; gap:8px; padding:10px 14px 12px; border-top:1px solid #ffffff1a; flex-wrap:wrap; align-items:center; }
    .tt-foot .tt-go { all:unset; cursor:pointer; padding:7px 12px; border-radius:999px; background:#7dffb3; color:#06281a; font-weight:800; font-size:12px; }
    .tt-foot .tt-go.tt-sec { background:#ffffff1a; color:#e2e9ff; }
    /* ✅ all green when it was done (Jam 8d261ae0) */
    .tt-row.tt-ok { border-color:#7dffb3; background:#1f7a4c66; box-shadow:inset 0 0 18px -8px #7dffb3; }
    .tt-row.tt-ok:hover { background:#1f7a4c88; }
    .tt-row.tt-ok .tt-ask small, .tt-row.tt-ok .tt-did small { color:#7dffb3; }
    .tt-gh.tt-ok { color:#7dffb3; }
    .tt-pane.tt-green { border-color:#7dffb3; box-shadow:0 18px 60px -18px #000c, 0 0 40px -8px #7dffb3; background:#0c2a1ef5; }
    .tt-pane.tt-green .tt-head { background:#1f7a4c66; }
    .tt-pane.tt-green .tt-txt { border-color:#7dffb344; background:#7dffb30d; }
    .tt-done-banner { margin-top:10px; padding:9px 12px; border-radius:12px; background:#7dffb3; color:#06281a; font-weight:800; }
    /* 💬 Ask about this task */
    .tt-chat { margin-top:4px; display:flex; flex-direction:column; gap:6px; }
    .tt-q, .tt-a { max-width:88%; padding:8px 11px; border-radius:12px; white-space:pre-wrap; word-break:break-word; font-size:13.5px; }
    .tt-q { align-self:flex-end; background:#7dd3ff2e; border:1px solid #7dd3ff55; }
    .tt-a { align-self:flex-start; background:#ffffff10; border:1px solid #ffffff1c; }
    .tt-a .tt-v { margin:0 0 4px; }
    .tt-a.tt-think { color:#9fb3e8; font-style:italic; }
    .tt-sugg { display:flex; gap:6px; flex-wrap:wrap; margin-top:6px; }
    .tt-ask-row { display:flex; gap:8px; margin-top:8px; align-items:flex-end; }
    .tt-ask-row textarea { flex:1; resize:none; min-height:38px; max-height:120px; background:#ffffff10; color:#fff; border:1px solid #7dffb355; border-radius:12px; padding:9px 11px; font:14px/1.4 var(--body, system-ui); outline:none; }
    .tt-ask-row textarea:focus { border-color:#7dffb3; box-shadow:0 0 0 2px #7dffb333; }
    .tt-ask-row button { all:unset; cursor:pointer; padding:9px 14px; border-radius:999px; background:#7dffb3; color:#06281a; font-weight:800; font-size:13px; }
    .tt-ask-row button[disabled] { opacity:.5; cursor:default; }
    /* 🔎 AI search (Jam 8aeca750) */
    .tt-srch { display:flex; gap:8px; padding:8px 14px; border-bottom:1px solid #ffffff12; align-items:center; }
    .tt-srch input { flex:1; min-width:0; background:#ffffff10; color:#fff; border:1px solid #7dd3ff55; border-radius:999px; padding:8px 14px; font:14px var(--body, system-ui); outline:none; }
    .tt-srch input:focus { border-color:#7dd3ff; box-shadow:0 0 0 2px #7dd3ff33; }
    .tt-srch button { all:unset; cursor:pointer; padding:7px 13px; border-radius:999px; background:#7dd3ff; color:#06202e; font-weight:800; font-size:12px; white-space:nowrap; }
    .tt-srch button.tt-sec { background:#ffffff1a; color:#e2e9ff; }
    .tt-srch button[disabled] { opacity:.5; cursor:default; }
    .tt-say { margin:12px 0 8px; padding:10px 12px; border-radius:12px; background:#7dd3ff18; border:1px solid #7dd3ff44; font-weight:700; color:#e6f6ff; }
    .tt-say.tt-q2 { background:#a78bfa1c; border-color:#a78bfa55; color:#ece4ff; font-weight:600; }
    .tt-say.tt-think { color:#9fb3e8; font-style:italic; font-weight:600; }
    .tt-say small { display:block; color:#8e9bc4; font-weight:600; font-size:11px; margin-top:3px; }
    .tt-why { grid-column:1 / -1; font-size:12px; color:#9fdcff; font-weight:700; }
    .tt-why b { color:#7dd3ff; }
    .tt-full { grid-column:1 / -1; display:flex; }
    .tt-full button { all:unset; cursor:pointer; padding:5px 12px; border-radius:999px; background:#34d399; color:#04281a; font-weight:800; font-size:12px; }
    .tt-full button:hover { filter:brightness(1.1); }
    .tt-src { grid-column:1 / -1; font-size:11px; color:#7f8bb0; font-weight:700; }
    .tt-prev { font-size:12px; color:#8e9bc4; margin-top:6px; }`;
  document.head.append(css);

  const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'tt-btn'; btn.innerHTML = '📋 Tasks'; btn.title = 'Every thing you asked a terminal or chat: what it did, whether it really did it, and every message it sent or drafted';
  btn.setAttribute('aria-pressed', 'false'); document.body.append(btn);
  const pane = document.createElement('section'); pane.className = 'tt-pane'; pane.hidden = true; pane.setAttribute('aria-label', 'Tasks'); document.body.append(pane);

  /* beside 📝 Meeting notes (to its left), under the top-right toolbar */
  function place() { const t = $('tod'), r = t && t.getBoundingClientRect(), mn = document.querySelector('.mn-btn'), m = mn && !mn.hidden && mn.getBoundingClientRect();
    const top = r && r.height ? r.bottom + 10 : 18, right0 = r && r.width ? Math.max(12, innerWidth - r.right) : 18, right = m && m.width ? innerWidth - m.left + 8 : right0;
    btn.style.top = top + 'px'; btn.style.right = right + 'px'; pane.style.top = (top + 46) + 'px'; pane.style.right = right0 + 'px'; }
  place(); addEventListener('resize', place); setInterval(place, 2000);

  const S = { list: [], days: +(localStorage.getItem('tt-days') || 1), show: 'all', open: null, d: null, act: -1, timer: null, seq: 0, draft: {}, busy: {},
    sq: '', sr: null, shist: [], sbusy: '', sseq: 0 };
  const V = { yes: ['yes', '✅ Did it'], partly: ['partly', '⚠️ Partly'], no: ['no', '❌ Didn\'t do it'], waiting: ['waiting', '⏳ Waiting on you'] };
  const ICON = { Slack: '💬', Gmail: '✉️', Linear: '🎫', Notion: '📄', Calendar: '📅', GitHub: '🐙', 'Claude Docs': '📝' };
  const ago = t => { if (!t) return ''; const s = Date.now() / 1000 - t; if (s < 60) return 'just now'; if (s < 3600) return Math.round(s / 60) + 'm ago';
    const d = new Date(t * 1000), today = new Date(); return d.toDateString() === today.toDateString() ? d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : d.toLocaleDateString([], { weekday: 'short' }) + ' ' + d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }); };
  function badge(x) { const c0 = x.check; if (c0 && c0.by && V[c0.verdict]) return `<span class="tt-v ${V[c0.verdict][0]}" title="${esc(c0.why || '')}">${c0.verdict === 'yes' ? '✅ Done' : V[c0.verdict][1]}</span>`;
    if (x.status === 'working') return '<span class="tt-v work">◐ Working</span>'; if (x.status === 'stopped') return '<span class="tt-v wait">■ Stopped mid-way</span>';
    const c = x.check; if (c && V[c.verdict]) return `<span class="tt-v ${V[c.verdict][0]}" title="${esc(c.why || '')}">${V[c.verdict][1]}</span>`;
    return x.status === 'needs' ? '<span class="tt-v waiting">⏳ Waiting on you</span>' : '<span class="tt-v wait">… Checking</span>'; }
  const ok = x => !!(x.check && x.check.verdict === 'yes');
  const bad = x => !ok(x) && ((x.check && (x.check.verdict === 'no' || x.check.verdict === 'partly')) || (x.acts || []).some(a => a.ok === false));
  const sent = x => (x.acts || []).length > 0;
  const needs = x => x.status === 'needs' || (x.check && x.check.verdict === 'waiting');
  const srcName = s => s.kind === 'chat' ? ((s.who ? s.who + ' · ' : '') + (s.name || 'Chat')) : (s.name || 'Terminal');
  const chipOf = (a, i, id) => `<button type="button" class="tt-act${a.ok === false ? ' tt-fail' : ''}" data-id="${esc(id)}" data-a="${i}" title="See the full ${esc(a.kind)}">${ICON[a.svc] || '•'} ${esc(a.verb)} ${esc(a.kind)}${a.to ? ' → ' + esc(a.to) : ''}${a.ok === false ? ' (failed)' : ''}</button>`;

  /* 💬 one click from a task straight into its whole chat (Jam 15fc3d33: "open full chat should be right there, one click") */
  const fullBtn = x => { const s = x.src || {}; return s.kind === 'chat' && s.chat ? `<div class="tt-full"><button type="button" data-full="${esc(x.id)}" title="Open this whole chat in the side panel and keep going">💬 Open full chat</button></div>`
    : s.kind === 'terminal' && s.live && s.wid ? `<div class="tt-full"><button type="button" data-full="${esc(x.id)}" title="Bring this Terminal window to the front">⌨ Open the Terminal window</button></div>` : ''; };
  function rowHtml(x, why) { const did = x.check && x.check.did ? x.check.did : (x.reply || (x.status === 'working' ? 'Still working on it…' : '')); const acts = x.acts || [];
    return `<div class="tt-row${ok(x) ? ' tt-ok' : bad(x) ? ' tt-bad' : ''}" data-id="${esc(x.id)}" role="button" tabindex="0">
      <div class="tt-ask"><small>You asked</small>${esc(x.ask || '(no words)')}</div><div class="tt-when">${esc(ago(x.at))}<br>${badge(x)}</div>
      ${did ? `<div class="tt-did"><small>It did</small>${esc(did)}</div>` : ''}
      ${acts.length ? `<div class="tt-acts">${acts.map((a, i) => chipOf(a, i, x.id)).join('')}</div>` : ''}
      ${fullBtn(x)}
      ${x.dupes ? `<div class="tt-warn">⚠ You asked this in ${x.dupes + 1} windows</div>` : ''}
      ${why !== undefined ? `<div class="tt-src">${x.src && x.src.kind === 'chat' ? '💬' : '⌨'} ${esc(srcName(x.src || {}))}</div>${why ? `<div class="tt-why"><b>Why this one:</b> ${esc(why)}</div>` : ''}` : ''}</div>`; }

  const words = q => (q || '').toLowerCase().split(/[^a-z0-9#@.-]+/).filter(w => w.length > 1);
  const hit = (x, ws) => { const h = [x.ask, x.reply, x.check && x.check.did, x.src && x.src.name, ...(x.acts || []).map(a => a.svc + ' ' + a.kind + ' ' + a.to)].join(' ').toLowerCase(); return ws.every(w => h.includes(w)); };
  function listHtml() { if (S.sr || S.sbusy) return searchHtml(); let xs = S.list; const ws = words(S.sq); if (ws.length) xs = xs.filter(x => hit(x, ws)); if (S.show === 'bad') xs = xs.filter(bad); else if (S.show === 'sent') xs = xs.filter(sent); else if (S.show === 'needs') xs = xs.filter(needs);
    if (!xs.length) return `<div class="tt-empty">${ws.length && S.list.length ? 'No task has those words here. Press Enter and Claude will look by meaning, across the last week.' : S.list.length ? 'Nothing here for this filter.' : 'Loading your tasks…'}</div>`;
    const groups = new Map(); xs.forEach(x => { const k = x.sid; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(x); });
    return [...groups.values()].map(g => { const s = g[0].src; const canOpen = (s.kind === 'terminal' && s.live && s.wid) || (s.kind === 'chat' && s.chat);
      const allOk = g.every(ok);
      return `<div class="tt-grp"><div class="tt-gh${allOk ? ' tt-ok' : ''}">${allOk ? '✅ ' : ''}${s.live ? '<span class="tt-live" title="Window is open"></span>' : ''}${s.kind === 'chat' ? '💬' : '⌨'} ${esc(srcName(s))}<i>${g.length} ask${g.length > 1 ? 's' : ''}</i>${canOpen ? `<button type="button" data-openw="${esc(g[0].id)}">Open ${s.kind === 'chat' ? 'chat' : 'window'}</button>` : ''}</div>${g.map(rowHtml).join('')}</div>`; }).join(''); }

  function counts() { return { all: S.list.length, bad: S.list.filter(bad).length, sent: S.list.filter(sent).length, needs: S.list.filter(needs).length }; }
  function render() { if (S.open) return renderDetail(); pane.classList.remove('tt-green'); const n = counts();
    pane.innerHTML = `<div class="tt-head"><b>📋 Tasks: what you asked, what it did</b><button type="button" class="tt-ib" data-x aria-label="Close tasks">×</button></div>
      <div class="tt-chips">${[['all', 'All'], ['bad', '❌ Not done right'], ['sent', '💬 Sent or drafted'], ['needs', '⏳ Waiting on you']].map(([k, l]) => `<button type="button" class="tt-chip" data-show="${k}" aria-pressed="${S.show === k}">${l} ${n[k]}</button>`).join('')}
        <select data-days aria-label="How far back">${[[0.5, 'Last 12 hours'], [1, 'Today + yesterday'], [3, 'Last 3 days'], [7, 'Last week']].map(([d, l]) => `<option value="${d}"${+S.days === d ? ' selected' : ''}>${l}</option>`).join('')}</select></div>
      ${srchHtml()}
      <div class="tt-body">${listHtml()}</div>`;
    const b = counts().bad; btn.innerHTML = '📋 Tasks' + (b ? `<span class="tt-n" title="${b} not done right">${b}</span>` : ''); }

  function renderDetail() { const x = S.d; const body = !x ? '<div class="tt-empty">Loading…</div>' : x.error ? `<div class="tt-empty">${esc(x.error)}</div>` : (() => { const c = x.check;
      return `<div class="tt-d"><h3>You asked · ${esc(ago(x.at))}</h3><div class="tt-txt">${esc(x.ask)}</div>
        <h3>Did it do it?</h3><div>${badge(x)} ${c ? esc(c.why || '') : x.status === 'working' ? 'Still working.' : x.status === 'stopped' ? 'It stopped before finishing. Ask about it below, or press ✅ Mark done if it is fine.' : 'Checking now…'}</div>${c && c.did ? `<div class="tt-meta"><b>What it did:</b> ${esc(c.did)}</div>` : ''}
        <h3>Sent or drafted (${(x.acts || []).length})</h3>${(x.acts || []).length ? x.acts.map((a, i) => `<div class="tt-msg${a.ok === false ? ' tt-fail' : ''}${i === S.act ? ' tt-open' : ''}" data-ai="${i}">
            <div class="tt-mh">${ICON[a.svc] || '•'} ${esc(a.verb)} ${esc(a.kind)}${a.helper ? ' <span class="tt-v wait">by a helper agent</span>' : ''} ${a.ok === false ? '<span class="tt-v no">Failed</span>' : a.ok ? '<span class="tt-v yes">Went through</span>' : ''}${a.link ? ` <a href="${esc(a.link)}" data-link>Open ↗</a>` : ''}${a.text ? `<button type="button" class="tt-cp" data-cp="${i}">Copy</button>` : ''}</div>
            <div class="tt-mto">To: <b>${esc(a.toName || a.to || '?')}</b>${a.toName && a.to && a.toName !== a.to ? ' <span style="color:#7f8bb0">(' + esc(a.to) + ')</span>' : ''} · ${esc(ago(a.at))}${a.when ? ' · scheduled ' + esc(a.when) : ''}</div>
            ${a.subject ? `<div class="tt-mto">Subject: <b>${esc(a.subject)}</b></div>` : ''}${a.text ? `<div class="tt-txt">${esc(a.text)}</div>` : ''}${a.said ? `<div class="tt-meta">${esc(a.said)}</div>` : ''}${a.err ? `<div class="tt-err">${esc(a.err)}</div>` : ''}</div>`).join('') : '<div class="tt-meta">Nothing was sent, drafted, posted or filed for this ask.</div>'}
        <h3>What Claude said last</h3><div class="tt-txt">${esc(x.reply || '(nothing yet)')}</div>
        <div class="tt-meta">${x.steps} steps${x.fails ? ` · ${x.fails} failed` : ''}${(x.tools || []).length ? ' · ' + x.tools.slice(0, 8).map(([k, v]) => esc(k.split('__').pop()) + ' ×' + v).join(', ') : ''}</div>
        ${ok(x) ? '<div class="tt-done-banner">✅ Done. This task is finished.</div>' : ''}
        <h3>💬 Ask about this task</h3>${chatHtml(x)}</div>`; })();
    const s = x && x.src || {}; pane.classList.toggle('tt-green', !!(x && ok(x)));
    const ta0 = pane.querySelector('[data-q]'), hadFocus = ta0 && document.activeElement === ta0;
    pane.innerHTML = `<div class="tt-head"><button type="button" class="tt-ib" data-back>← All tasks</button><b>${s.kind === 'chat' ? '💬' : '⌨'} ${esc(srcName(s))}</b><button type="button" class="tt-ib" data-x aria-label="Close tasks">×</button></div>
      <div class="tt-body">${body}</div>
      ${x && !x.error ? `<div class="tt-foot">${s.kind === 'terminal' && s.live && s.wid ? '<button type="button" class="tt-go" data-showw>Open the Terminal window</button>' : ''}${s.kind === 'chat' && s.chat ? '<button type="button" class="tt-go" data-openc>Open the chat</button>' : ''}
        ${ok(x) && x.check.by ? '<button type="button" class="tt-go tt-sec" data-mark="" title="Undo: let Claude judge it again">↩ Not done</button>' : ok(x) ? '' : '<button type="button" class="tt-go" data-mark="yes" title="It is done (or fine): turn it green">✅ Mark done</button>'}
        <button type="button" class="tt-go tt-sec" data-recheck title="Have Claude look again at whether this was done">🔎 Check again</button><button type="button" class="tt-go tt-sec" data-resume title="Copy the command that reopens this conversation in Terminal">Copy resume command</button></div>` : ''}`;
    const o = pane.querySelector('.tt-msg.tt-open'); if (o) o.scrollIntoView({ block: 'center' });
    const ta = pane.querySelector('[data-q]'); if (ta && hadFocus) { ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); } }

  function srchHtml() { const follow = S.sr && S.sr.ask;
    return `<div class="tt-srch"><input data-sq type="search" autocomplete="off" spellcheck="false" value="${esc(S.sq)}" placeholder="${follow ? 'Answer, or tell me more to narrow it down…' : S.sr ? 'Search again, or tell me more…' : '🔎 Search your tasks: who, what, which bug, when… (Enter = AI search)'}" aria-label="Search your tasks">
      <button type="button" data-sgo${S.sbusy ? ' disabled' : ''}>${S.sbusy ? 'Looking…' : '🔎 AI search'}</button>${S.sr || S.sbusy || S.sq ? '<button type="button" class="tt-sec" data-sclear title="Clear the search">×</button>' : ''}</div>`; }
  function searchHtml() { const r = S.sr;
    const prev = S.shist.length ? `<div class="tt-prev">You searched: ${S.shist.map(h => '“' + esc(h.q) + '”').join(' → ')}${S.sbusy ? ' → “' + esc(S.sbusy) + '”' : ''}</div>` : '';
    if (S.sbusy) return `${prev}<div class="tt-say tt-think">🤖 Looking through your tasks for “${esc(S.sbusy)}”…</div>${r ? r.matches.map(x => rowHtml(x, x.why)).join('') : ''}`;
    if (r.error) return `${prev}<div class="tt-say tt-q2">${esc(r.error)}</div>`;
    return `${prev}<div class="tt-say">🤖 ${esc(r.say)}${r.ai ? '' : '<small>Plain word match (Claude did not answer).</small>'}</div>
      ${r.matches.map(x => rowHtml(x, x.why)).join('')}
      ${r.ask ? `<div class="tt-say tt-q2">❓ ${esc(r.ask)}<small>Type your answer in the search box above and press Enter.</small></div>` : r.matches.length ? '<div class="tt-prev">Not it? Type more in the search box (e.g. “no, the Slack one from yesterday”) and press Enter.</div>' : ''}`; }
  function aiSearch(q) { q = (q || '').trim(); if (!q || S.sbusy) return; const n = ++S.sseq;
    if (S.sr && !S.sr.error) S.shist.push({ q: S.sr.q, say: [S.sr.say, S.sr.ask].filter(Boolean).join(' '), ns: S.sr.matches.map(x => x.n) });
    S.sbusy = q; S.sq = ''; render(); const inp = pane.querySelector('[data-sq]'); if (inp) inp.focus();
    fetch('/api/tasksearch', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ q, days: Math.max(7, S.days), hist: S.shist }) }).then(r => r.json()).then(d => {
      if (n !== S.sseq) return; S.sbusy = ''; S.sr = d.error ? { error: d.error, q, matches: [] } : Object.assign(d, { q }); if (!S.open && !pane.hidden) { const f = document.activeElement && document.activeElement.matches && document.activeElement.matches('[data-sq]'); render(); if (f) { const i2 = pane.querySelector('[data-sq]'); if (i2) i2.focus(); } } })
      .catch(() => { if (n !== S.sseq) return; S.sbusy = ''; S.sr = { error: 'Could not reach Cozeeclaw. Try again.', q, matches: [] }; if (!S.open) render(); }); }
  function clearSearch() { S.sseq++; S.sq = ''; S.sr = null; S.shist = []; S.sbusy = ''; render(); const i = pane.querySelector('[data-sq]'); if (i) i.focus(); }
  function bodyOnly() { const b = pane.querySelector('.tt-body'); if (b) b.innerHTML = listHtml(); const srow = pane.querySelector('.tt-srch'), inp = srow && srow.querySelector('[data-sq]');
    if (srow) { const has = !!(S.sr || S.sbusy || S.sq), x = srow.querySelector('[data-sclear]'); if (has && !x) srow.insertAdjacentHTML('beforeend', '<button type="button" class="tt-sec" data-sclear title="Clear the search">×</button>'); if (!has && x) x.remove(); } }

  const SUGG = ['Was this done?', 'Why did I ask this?', 'What do you need from me?'];
  function chatHtml(x) { const id = x.id, busy = S.busy[id], hist = x.chat || [];
    const turns = hist.map(h => `<div class="tt-q">${esc(h.q)}</div><div class="tt-a">${h.verdict && V[h.verdict] ? `<span class="tt-v ${V[h.verdict][0]}">${h.verdict === 'yes' ? '✅ Done' : V[h.verdict][1]}</span><br>` : ''}${esc(h.a)}</div>`).join('');
    return `<div class="tt-chat">${turns}${busy ? `<div class="tt-q">${esc(busy)}</div><div class="tt-a tt-think">Looking at the record…</div>` : ''}${S.err && S.err[id] ? `<div class="tt-err">${esc(S.err[id])}</div>` : ''}</div>
      ${!hist.length && !busy ? `<div class="tt-sugg">${SUGG.map(q => `<button type="button" class="tt-chip" data-sugg="${esc(q)}">${esc(q)}</button>`).join('')}</div>` : ''}
      <div class="tt-ask-row"><textarea data-q rows="1" placeholder="Ask anything about this task: was it done, why was it here…" aria-label="Ask about this task">${esc(S.draft[id] || '')}</textarea><button type="button" data-send${busy ? ' disabled' : ''}>${busy ? '…' : 'Ask'}</button></div>`; }

  function askTask(q) { const x = S.d; if (!x || !x.id) return; q = (q || '').trim(); const id = x.id; if (!q || S.busy[id]) return;
    S.busy[id] = q; S.draft[id] = ''; S.err = S.err || {}; delete S.err[id]; renderDetail(); const sc = pane.querySelector('.tt-body'); if (sc) sc.scrollTop = sc.scrollHeight;
    fetch('/api/taskask', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, q }) }).then(r => r.json()).then(d => {
      delete S.busy[id]; if (d.error) { S.err[id] = d.error; S.draft[id] = q; } const y = S.d && S.d.id === id ? S.d : null;
      if (y && !d.error) { y.chat = d.chat; y.check = d.check; } patchList(id, d.check);
      if (S.open === id) { renderDetail(); const sc2 = pane.querySelector('.tt-body'); if (sc2) sc2.scrollTop = sc2.scrollHeight; } render0(); })
      .catch(() => { delete S.busy[id]; S.err[id] = 'Could not reach Cozeeclaw. Try again.'; S.draft[id] = q; if (S.open === id) renderDetail(); }); }
  function patchList(id, check) { if (check === undefined) return; const y = S.list.find(z => z.id === id); if (y) y.check = check; }
  function render0() { const b = counts().bad; btn.innerHTML = '📋 Tasks' + (b ? `<span class="tt-n" title="${b} not done right">${b}</span>` : ''); }
  function markTask(verdict) { const x = S.d; if (!x || !x.id) return; const id = x.id;
    fetch('/api/taskmark', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, verdict }) }).then(r => r.json()).then(d => {
      if (d.error) return; if (S.d && S.d.id === id) S.d.check = d.check; patchList(id, d.check); if (S.open === id) renderDetail(); render0(); if (!d.check) pollCheck(id, 0); }); }

  function load() { const n = ++S.seq; return fetch('/api/tasks?days=' + S.days).then(r => r.json()).then(d => { if (n !== S.seq || !d.tasks) return; S.list = d.tasks; if (!pane.hidden && !S.open && document.activeElement && document.activeElement.matches && document.activeElement.matches('[data-sq]')) { if (!S.sr && !S.sbusy) bodyOnly(); render0(); } else if (!pane.hidden && !S.open) { const sc = pane.querySelector('.tt-body'), top = sc ? sc.scrollTop : 0; render(); const sc2 = pane.querySelector('.tt-body'); if (sc2) sc2.scrollTop = top; } else render(); }).catch(() => {}); }
  function openTask(id, ai) { S.open = id; S.d = null; S.act = ai == null ? -1 : ai; render(); fetch('/api/task?id=' + encodeURIComponent(id)).then(r => r.json()).then(d => { if (S.open !== id) return; S.d = d; renderDetail(); if (!d.check && d.status !== 'working') pollCheck(id, 0); }).catch(() => { S.d = { error: 'Could not load that task.' }; renderDetail(); }); }
  function pollCheck(id, n) { if (n > 12) return; setTimeout(() => { if (S.open !== id || pane.hidden) return; fetch('/api/task?id=' + encodeURIComponent(id)).then(r => r.json()).then(d => { if (S.open !== id) return; if (d.check) { S.d = d; const sc = pane.querySelector('.tt-body'), top = sc ? sc.scrollTop : 0; renderDetail(); const sc2 = pane.querySelector('.tt-body'); if (sc2) sc2.scrollTop = top; } else pollCheck(id, n + 1); }); }, 5000); }
  function show(on) { pane.hidden = !on; btn.setAttribute('aria-pressed', String(on)); clearInterval(S.timer); if (on) { const mp = document.querySelector('.mn-pane'); if (mp && !mp.hidden) { const mb = document.querySelector('.mn-btn'); if (mb) mb.click(); } render(); load(); S.timer = setInterval(() => { if (!S.open) load(); }, 15000); } }
  const copy = t => { try { navigator.clipboard.writeText(t); } catch (e) {} };

  btn.addEventListener('click', () => { if (UI.sfx) UI.sfx('click'); show(pane.hidden); });
  pane.addEventListener('change', e => { if (e.target.matches('[data-days]')) { S.days = +e.target.value; localStorage.setItem('tt-days', S.days); S.list = []; render(); load(); } });
  pane.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.classList.contains('tt-row')) openTask(e.target.dataset.id); if (e.key === 'Escape' && e.target.matches('[data-sq]') && (S.sq || S.sr || S.sbusy)) { clearSearch(); e.stopPropagation(); return; } if (e.key === 'Escape') { if (S.open) { S.open = null; pane.classList.remove('tt-green'); render(); } else show(false); e.stopPropagation(); return; }
    if (e.target.matches('[data-sq]')) { e.stopPropagation(); if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); aiSearch(e.target.value); } return; }
    if (e.target.matches('[data-q]')) { e.stopPropagation(); if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); askTask(e.target.value); } } });
  pane.addEventListener('input', e => { if (e.target.matches('[data-sq]')) { S.sq = e.target.value; bodyOnly(); return; } if (e.target.matches('[data-q]') && S.d) { S.draft[S.d.id] = e.target.value; e.target.style.height = 'auto'; e.target.style.height = Math.min(120, e.target.scrollHeight) + 'px'; } });
  ['keyup', 'keypress'].forEach(k => pane.addEventListener(k, e => { if (e.target.matches('[data-q], [data-sq]')) e.stopPropagation(); }));
  pane.addEventListener('click', e => { const t = e.target;
    if (t.closest('[data-x]')) return show(false);
    if (t.closest('[data-sgo]')) { const i = pane.querySelector('[data-sq]'); return aiSearch(i && i.value); }
    if (t.closest('[data-sclear]')) return clearSearch();
    if (t.closest('[data-back]')) { S.open = null; S.d = null; pane.classList.remove('tt-green'); render(); load(); return; }
    const sg = t.closest('[data-sugg]'); if (sg) return askTask(sg.dataset.sugg);
    if (t.closest('[data-send]')) { const ta = pane.querySelector('[data-q]'); return askTask(ta && ta.value); }
    const mk = t.closest('[data-mark]'); if (mk) return markTask(mk.dataset.mark);
    const ch = t.closest('[data-show]'); if (ch) { S.show = ch.dataset.show; return render(); }
    const lk = t.closest('a[data-link]'); if (lk) { e.preventDefault(); window.open(lk.href, '_blank'); return; }
    const ow = t.closest('[data-openw]'); if (ow) { const x = S.list.find(y => y.id === ow.dataset.openw); if (x) openSrc(x.src); return; }
    const fb = t.closest('[data-full]'); if (fb) { const id = fb.dataset.full, x = S.list.find(y => y.id === id) || (S.sr && S.sr.matches.find(y => y.id === id)); if (x) openSrc(x.src); return; }
    const ac = t.closest('.tt-act'); if (ac) return openTask(ac.dataset.id, +ac.dataset.a);
    const cp = t.closest('[data-cp]'); if (cp && S.d) { copy(S.d.acts[+cp.dataset.cp].text || ''); cp.textContent = 'Copied'; return; }
    if (t.closest('[data-resume]') && S.d) { copy('cd ' + JSON.stringify(S.d.src.cwd || '~') + ' && ' + S.d.resume); t.closest('[data-resume]').textContent = 'Copied'; return; }
    if (t.closest('[data-showw]') && S.d) return openSrc(S.d.src);
    if (t.closest('[data-openc]') && S.d) return openSrc(S.d.src);
    if (t.closest('[data-recheck]') && S.d) { const id = S.d.id; fetch('/api/taskcheck', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id }) }).then(() => { S.d.check = null; renderDetail(); pollCheck(id, 0); }); return; }
    const row = t.closest('.tt-row'); if (row) openTask(row.dataset.id); });
  function openSrc(s) { if (!s) return; if (s.kind === 'chat' && s.chat) { show(false); UI.open({ kind: 'chat', id: s.chat, panel: true }); return; }
    if (s.wid) fetch('/api/termact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: s.wid, act: 'show' }) }).catch(() => {}); }

  setTimeout(load, 4000); setInterval(() => { if (pane.hidden) load(); }, 120000);      /* keeps the ❌ count on the button fresh */
  window.TK_TASKS = { open: () => show(true), S };
})();
