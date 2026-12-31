/* Tokyo world · a late-night Tokyo street in the rain. Every chat is one of Cory's anime main characters standing on the
   sidewalk; a character with no chat yet is still there, and clicking them starts one. Prototypes are neon billboards: over
   their chat's character, or up on the buildings when no chat holds them. The cast lives in this browser (localStorage
   'tokyo-roster'), the "+ Add anime" button adds to it, and which character each chat is lives in 'tokyo-layout'.
   It is drawn in 2D on the page's <canvas id="scene">, and never writes the meadow's x / z / kind / shape. */
(function () {
  const D = window.DATA, UI = window.UI, F = D.families, cv = document.getElementById('scene'), B = document.body, $ = id => document.getElementById(id), A = window.ANIME;
  const ctx = cv.getContext('2d');
  const load = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const clone = o => JSON.parse(JSON.stringify(o));
  const esc = A.esc;

  /* ---------- the cast ---------- */
  /* Cory's own default six (Jam db04399e, 16 Dec 2026: "I don't like that you pick it for me"): saved as "Name|Anime" in tokyo-six; Reset and an empty cast use them, else STARTERS */
  let SIX = load('tokyo-six', null); if (!Array.isArray(SIX)) SIX = null;
  function firstSix() { const l = (SIX || []).map(v => specOf(v)).filter(s => s && !s.img); if (!l.length) return A.STARTERS.map(clone);
    const used = new Set(); return l.map(s => { const base = s.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'char'; let key = base, n = 2; while (used.has(key)) key = base + '-' + n++; used.add(key); return Object.assign(s, { key }); }); }
  let roster = load('tokyo-roster', null); if (!Array.isArray(roster) || !roster.length) roster = firstSix();
  roster = roster.map(r => { if (r && r.name === 'Ash' && r.anime === 'Pokémon' && r.outfit !== 'trainer') { const k = ((window.ANIME_CAST || {})['Pokémon'] || []).find(x => x.name === 'Ash'); if (k) return Object.assign(JSON.parse(JSON.stringify(k)), { anime: 'Pokémon', key: r.key }); } return r; });      // 11 Dec 2026: Ash's real outfit, cap and Pikachu (Cory)
  roster = roster.map(r => { if (r && r.outfit === 'hero' && ((r.name === 'Sakuragi' && r.anime === 'Slam Dunk') || (r.name === 'Usagi' && r.anime === 'Sailor Moon'))) { const k = A.fromAnime(r.anime); if (k && k.name === r.name) return Object.assign(k, { key: r.key }); } return r; });      // 11 Dec 2026: Sakuragi's red #10 kit, Usagi's sailor-fighter suit
  roster = roster.map(r => { if (!r || r.img) return r; const k = ((window.ANIME_CAST || {})[r.anime] || []).find(x => x.name === r.name); return k ? Object.assign(JSON.parse(JSON.stringify(k)), { anime: r.anime, key: r.key }) : r; });      // 15 Dec 2026 (Cory, Jam 4f7a7518): a saved character always wears its current cast look, so fixed outfits reach characters already on the street
  { const seen = new Set(); roster = roster.filter(r => { if (!r || r.img === 'hoshi') return false; const id = r.name + '|' + r.anime; if (seen.has(id)) return false; seen.add(id); return true; }); }      // 11 Dec 2026: Hoshi removed; never the same character twice (Cory)
  /* Sailor Moon always on screen (Cory's Jam dec0d803, 14 Dec 2026): Usagi is never taken off the street, stands first in the cast,
     and is drawn in front of everyone. Any other character can be removed. */
  const isUsagi = r => !!r && r.name === 'Usagi' && r.anime === 'Sailor Moon';
  function pinUsagi() { let u = roster.find(isUsagi);
    if (!u) { const k = A.fromAnime('Sailor Moon'); if (!k || k.name !== 'Usagi') return; let key = 'usagi', n = 2; while (roster.some(r => r.key === key)) key = 'usagi-' + n++; u = Object.assign(k, { key }); }
    roster = [u].concat(roster.filter(r => r !== u)); }
  pinUsagi();
  save('tokyo-roster', roster);
  const MAP = load('tokyo-layout', {});
  const saveRoster = () => save('tokyo-roster', roster), saveMap = () => save('tokyo-layout', MAP);
  const charOf = key => roster.find(r => r.key === key);
  const live = () => D.chats.filter(c => c.state !== 'gone');
  let pendingChar = null;

  /* ---------- Terminal to-dos (Cory, 10 Dec 2026): every open Terminal window walks the street as its own character.
     The helper watches the windows (terminals.py); a Mac notification says when Claude finishes in one, and the
     character shows ✓ done. Click it to show the window, resume its Claude, or close the character and the window. ---------- */
  let TERMS = []; const TCH = load('tokyo-termchar', {}), TSPEC = {}, UNIQ = [...new Set(A.ANIME_NAMES)];
  /* Cory's Jam 701b48e4 (17 Dec 2026): "if I get rid of one it actually gets rid of that person". × in Your cast puts "Name|Anime" here (tokyo-gone):
     a Terminal window or a Plain chat never picks them again until he adds them back with Add anime */
  const BAN = new Set(load('tokyo-gone', [])), saveBan = () => save('tokyo-gone', [...BAN]);
  /* each window's verdict comes from the helper (Cory's Jam, 13 Dec 2026): 'working', 'attention' (Claude asked him something or waits for him) or 'close' (the task is finished) */
  const termDone = w => !!(w && (w.verdict ? w.verdict === 'close' : (w.finished || w.looksDone || w.markedDone)));
  const termNeeds = w => !!(w && (w.verdict === 'attention' || w.state === 'waiting'));
  /* 'waiting': Claude stopped, but on a run or another session, not on him (Cory's Jam b053e1f0, 14 Dec 2026) = a loading sign, never "Needs you" */
  const termHolds = w => !!(w && w.verdict === 'waiting' && w.state !== 'working' && !termNeeds(w));
  const SPIN = '◐◓◑◒';
  /* Cory's Jam 5c3062bc (17 Dec 2026): it only wanted him to send its Slack draft, and Slack shows he did (drafts.py) */
  const termSent = w => !!(w && w.draft && w.draft.sent === true && termDone(w));
  /* 🧹 checked its main task and could not prove it done (Cory's Jam d627ac7f, 23 Dec 2026): left open, he confirms */
  const termUnsure = w => !!(w && w.check && w.check.done !== 'yes' && termDone(w) && !termSent(w));
  const termSub = w => termSent(w) ? '✓ You sent the draft · can close' : w.state === 'working' ? 'Working…' : termHolds(w) ? 'Waiting…' : w.verdict === 'working' ? 'Still going' : termNeeds(w) ? 'Needs you' : termUnsure(w) ? (w.check.done === 'no' ? '❔ Not done yet?' : '❔ Not sure it\'s done') : termDone(w) ? 'Can close' : w.state === 'stopped' ? 'Claude stopped · click' : 'Claude is ready';
  /* no duplicates (Cory, 11 Dec 2026): a Terminal's character is always someone not already on the street. Main characters of every anime come first, then the rest of each cast. */
  const idOf = s => s.name + '|' + s.anime;
  let POOL = null;
  const pool = () => POOL || (POOL = (() => { const out = [], C = window.ANIME_CAST || {}; UNIQ.forEach(a => { const l = C[a] && C[a].length ? C[a] : [A.fromAnime(a)]; l.forEach((s, i) => { if (s && !s.img) out.push({ s: Object.assign({}, s, { anime: s.anime || a }), i }); }); }); return out.sort((x, y) => x.i - y.i).map(x => x.s); })());
  function specOf(v) { const [n, a] = String(v).split('|'); if (a === undefined) return A.fromAnime(n);      // older saves hold just the anime
    const l = (window.ANIME_CAST || {})[a], hit = l && l.find(s => s.name === n); return hit ? JSON.parse(JSON.stringify(hit)) : A.fromAnime(a); }
  function termChar(w, used) { let sp = TSPEC[w.id];
    if (!sp && TCH[w.id]) sp = specOf(TCH[w.id]);
    if (!sp || (used && used.has(idOf(sp)))) { const pick = pool().find(s => !used || !used.has(idOf(s))) || pool()[0]; TCH[w.id] = idOf(pick); save('tokyo-termchar', TCH); sp = JSON.parse(JSON.stringify(pick)); }
    sp.key = 'term-' + w.id; if (used) used.add(idOf(sp)); return TSPEC[w.id] = sp; }
  function pollTerms() { fetch('/api/terms').then(r => r.json()).then(d => { const prev = {}; TERMS.forEach(w => { prev[w.id] = w; }); TERMS = d.windows || [];
      Object.keys(TCH).forEach(id => { if (!TERMS.some(w => w.id === id) && d.windows) { delete TCH[id]; delete TSPEC[id]; } }); save('tokyo-termchar', TCH);
      TERMS.forEach(w => { const p = prev[w.id]; if (p && !termDone(p) && termDone(w)) { const o = slots['term|' + w.id]; if (o) { o.pop = 1; o.hop = 1; } } }); })      // no sound: a Terminal finishing is not his click (Jam 05ac87ac)
      .catch(() => {}).finally(() => setTimeout(pollTerms, 4000)); }
  function claimed() { const seen = new Set(); let ch = false;      // each character belongs to one chat at most; a second chat holding the same one lets go
    live().forEach(c => { const k = MAP[c.id]; if (!k) return; if (!charOf(k) || seen.has(k)) { delete MAP[c.id]; ch = true; } else seen.add(k); }); if (ch) saveMap(); return seen; }
  function assign(c) { const used = claimed(); if (MAP[c.id] && charOf(MAP[c.id])) return charOf(MAP[c.id]);
    let r = pendingChar && !used.has(pendingChar) && charOf(pendingChar); if (!r) r = roster.find(x => !used.has(x.key)); pendingChar = null;
    if (!r) return null;      // everyone is busy: no copy, the chat waits for a new anime
    MAP[c.id] = r.key; saveMap(); return r; }
  let asked = 0, askMore = null;
  const castName = s => !!s && (roster.some(x => x.name === s) || (A.STARTERS || []).some(x => x.name === s) || Object.values(window.ANIME_CAST || {}).some(l => Array.isArray(l) && l.some(x => x && x.name === s)));
  const chatName = (c, r) => { const s = c.short || c.title || ''; return s !== r.name && castName(s) ? r.name : s; };      /* a chat started on one character but handed to another (Jam 44822a2a: Sailor Moon wore an Itadori tag) */
  const nameTag = r => r ? `<div class="nm">${A.icon(r)}<span><strong>${esc(r.name)}</strong> · ${esc(r.anime)}</span></div>` : '';

  /* each character drawn once as a picture (and again only if it is edited) */
  const SPR = {}, FRAMES = ['stand', 'a', 'b', 'blink'].concat(A.POSE_NAMES || []);
  function sprite(r) { const sig = JSON.stringify(r); let s = SPR[r.key]; if (!s || s.sig !== sig) { s = SPR[r.key] = { sig }; FRAMES.forEach(f => { const im = new Image(); im.src = r.img ? A.IMG(r.img, f) : 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(A.svg(r, 240, f)); s[f] = im; }); } return s; }

  /* ---------- the page around the world ---------- */
  B.classList.add('dusky');
  if ($('hint')) $('hint').textContent = 'Click a character to start a chat · right-click a chat for more';      // the chat panel and bars in their night clothes
  document.querySelectorAll('#tod button[data-t]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.t === 'night')));
  $('tod').addEventListener('click', e => { const b = e.target.closest('button[data-t]'); if (b) { e.stopImmediatePropagation(); document.querySelectorAll('#tod button[data-t]').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.t === 'night'))); } }, true);
  document.head.insertAdjacentHTML('beforeend', `<style>
    body.world-tokyo { background:#07061a; }
    body.world-tokyo #tod button[data-t]:not([data-t="night"]), body.world-tokyo #tod .todsep + button[data-t="dawn"] { display:none; }
    body.world-tokyo .hint { left:auto; right:76px; transform:none; }      /* the dock grew (🧹 Check windows): the hint moves to the right */
    .tk-dock { position:fixed; left:20px; bottom:20px; z-index:9; display:flex; gap:8px; transition:left .3s; }
    .tk-where { position:fixed; left:22px; bottom:70px; z-index:8; pointer-events:none; display:flex; flex-direction:column; gap:1px; padding:7px 14px 8px; border-radius:12px; background:#140c26b8; color:#fff; box-shadow:0 4px 16px #0004; backdrop-filter:blur(6px); -webkit-backdrop-filter:blur(6px); transition:left .3s; }
    .tk-where b { font-size:15px; font-weight:900; letter-spacing:.2px; } .tk-where small { font-size:12px; font-weight:700; opacity:.78; } .tk-where[hidden] { display:none; }
    body.chat-on .tk-where { left:calc(min(var(--cw, 364px), 100vw - 40px) + 42px); }
    body.wb .tk-where, body.beside .tk-where, body.leaving .tk-where { display:none !important; }
    body.chat-on .tk-dock { left:calc(min(var(--cw, 364px), 100vw - 40px) + 40px); }
    body.wb .tk-dock, body.beside .tk-dock, body.leaving .tk-dock, body.wb .tk-pop, body.beside .tk-pop { display:none !important; }
    .tk-pop { position:fixed; z-index:30; bottom:70px; display:none; background:#17112ef5; color:#f4f0ff; backdrop-filter:blur(14px); border:1px solid #ff4fd855; border-radius:18px; padding:10px; box-shadow:0 0 30px -10px #ff4fd8, 0 20px 40px -18px #000; font-family:var(--body, system-ui); min-width:250px; }
    .tk-pop.on { display:block; } .tk-pop i.tk-ok, .tk-pop i.tk-no { margin-left:auto; padding-left:8px; font-style:normal; font-weight:900; font-size:17px; } .tk-pop i.tk-ok { color:#4dff88; } .tk-pop i.tk-no { color:#ff4a5a; } .tk-pop i.tk-spin { margin-left:auto; flex:none; width:14px; height:14px; border-radius:50%; border:2.5px solid #ffffff33; border-top-color:#ff4fd8; animation:tkspin .8s linear infinite; } @keyframes tkspin { to { transform:rotate(360deg); } } .tk-pop button.tk-all { border-top:1px solid #ffffff1a; margin-top:4px; } .tk-pop b { display:block; font-size:13px; letter-spacing:1.2px; text-transform:uppercase; color:#b9a8ff; padding:4px 8px 8px; }
    .tk-pop button { all:unset; cursor:pointer; display:flex; align-items:center; gap:10px; width:100%; box-sizing:border-box; padding:7px 9px; border-radius:11px; font-size:14px; font-weight:700; } .tk-pop button:hover { background:#ff4fd822; } .tk-pop button[aria-pressed=true] { background:#ff4fd833; box-shadow:inset 0 0 0 1.5px #ff7ae0; }
    .tk-pop button svg { width:30px; height:30px; border-radius:50%; background:#2a2050; flex:none; } .tk-pop small { display:block; font-weight:500; color:#a99bd6; font-size:12px; }
    .tk-add { position:relative; border:1px solid #ff4fd8aa; background:#120d2acc; color:#fff; font:700 14px/1 var(--body, system-ui); padding:11px 16px; border-radius:999px; cursor:pointer; backdrop-filter:blur(12px); box-shadow:0 0 18px -4px #ff4fd8, inset 0 0 12px -6px #ff4fd8; transition:transform .15s, box-shadow .15s, left .3s; }
    .tk-add:hover { transform:translateY(-2px); box-shadow:0 0 26px -2px #ff4fd8, inset 0 0 14px -6px #ff4fd8; }
    body.wb .tk-add, body.beside .tk-add, body.leaving .tk-add, body.wb .tk-menu, body.beside .tk-menu { display:none !important; }
    .tk-dlg { position:fixed; inset:0; z-index:40; display:grid; place-items:center; background:#05041299; backdrop-filter:blur(6px); }
    .tk-dlg[hidden] { display:none; }
    .tk-card { width:min(760px, calc(100vw - 32px)); max-height:calc(100vh - 40px); overflow:auto; background:linear-gradient(#17112ef2, #0f0b22f2); color:#f4f0ff; border:1px solid #ff4fd855; border-radius:22px; box-shadow:0 0 40px -12px #ff4fd8, 0 30px 70px -30px #000; font-family:var(--body, system-ui); padding:20px 22px 18px; }
    .tk-card.tk-small { width:min(520px, calc(100vw - 32px)); }
    .tk-one select { background:#ffffff0e; border:1px solid #ffffff2a; color:#fff; border-radius:999px; padding:0 14px; font:700 15px var(--body, system-ui); outline:none; max-width:170px; } .tk-one select option { background:#17112e; } .tk-one select:focus { border-color:#ff7ae0; }
    .tk-pv { display:flex; align-items:center; gap:14px; margin-top:10px; } .tk-pv:empty { display:none; } .tk-pv svg { width:76px; height:auto; background:radial-gradient(circle at 50% 60%, #f6ecd8, #d9c3a0); border-radius:14px; padding:4px; } .tk-pv b { display:block; font-size:16px; } .tk-pv small { display:block; color:#b9a8ff; font-size:12px; margin-top:2px; }
    .tk-one { display:flex; gap:8px; } .tk-one input { flex:1; min-width:0; background:#ffffff0e; border:1px solid #ffffff2a; color:#fff; border-radius:999px; padding:12px 16px; font:600 15px var(--body, system-ui); outline:none; } .tk-one input:focus { border-color:#ff7ae0; box-shadow:0 0 0 3px #ff4fd833; }
    .tk-msg { min-height:20px; margin-top:10px; font-size:13px; color:#e4dcff; display:flex; align-items:center; gap:6px; } .tk-msg svg { width:24px; height:24px; border-radius:50%; background:#2a2050; }
    .tk-card header { display:flex; align-items:center; justify-content:space-between; margin-bottom:12px; }
    .tk-card header b { font-size:20px; letter-spacing:.2px; } .tk-card header b i { font-style:normal; color:#ff7ae0; }
    .tk-card .x { all:unset; cursor:pointer; font-size:24px; width:32px; height:32px; text-align:center; border-radius:10px; } .tk-card .x:hover { background:#ffffff14; }
    .tk-card h4 { margin:16px 0 8px; font-size:12px; text-transform:uppercase; letter-spacing:1.4px; color:#b9a8ff; }
    .tk-cast, .tk-quick, .tk-ex { display:flex; flex-wrap:wrap; gap:7px; }
    .tk-chip { display:inline-flex; align-items:center; gap:6px; padding:4px 10px 4px 4px; border-radius:999px; background:#ffffff10; border:1px solid #ffffff1c; font-size:13px; font-weight:600; }
    .tk-chip svg { width:26px; height:26px; border-radius:50%; background:#2a2050; } .tk-chip small { color:#a99bd6; font-weight:500; }
    .tk-chip button { all:unset; cursor:pointer; color:#ff8ab0; font-size:15px; padding:0 2px 0 4px; } .tk-chip button:hover { color:#fff; }
    .tk-q { all:unset; cursor:pointer; padding:6px 11px; border-radius:999px; border:1px dashed #8a7ad8; font-size:13px; font-weight:600; color:#d8ceff; } .tk-q:hover { background:#8a7ad822; color:#fff; }
    .tk-form { display:grid; grid-template-columns:170px 1fr; gap:18px; align-items:start; }
    @media (max-width:560px) { .tk-form { grid-template-columns:1fr; } }
    .tk-prev { background:radial-gradient(circle at 50% 70%, #ff4fd833, transparent 60%), #0b0820; border:1px solid #ffffff18; border-radius:16px; display:grid; place-items:center; padding:10px; min-height:250px; }
    .tk-prev svg { width:150px; height:auto; }
    .tk-fields { display:grid; grid-template-columns:1fr 1fr; gap:10px 12px; }
    .tk-fields label { display:flex; flex-direction:column; gap:4px; font-size:12px; color:#b9a8ff; font-weight:600; }
    .tk-fields label.w { grid-column:1 / -1; }
    .tk-fields input[type=text], .tk-fields select { background:#ffffff0e; border:1px solid #ffffff22; color:#fff; border-radius:10px; padding:8px 10px; font:600 14px var(--body, system-ui); outline:none; }
    .tk-fields input[type=text]:focus, .tk-fields select:focus { border-color:#ff7ae0; }
    .tk-fields select option { background:#17112e; }
    .tk-cols { display:flex; gap:8px; flex-wrap:wrap; } .tk-cols label { flex:1; min-width:70px; }
    .tk-fields input[type=color] { width:100%; height:32px; border:1px solid #ffffff22; border-radius:9px; background:none; padding:2px; cursor:pointer; }
    .tk-ex label { flex-direction:row; align-items:center; gap:5px; padding:5px 9px; border-radius:999px; background:#ffffff0c; border:1px solid #ffffff1a; color:#e4dcff; cursor:pointer; font-size:12px; }
    .tk-ex input { accent-color:#ff4fd8; margin:0; }
    .tk-card footer { display:flex; justify-content:space-between; align-items:center; margin-top:16px; gap:10px; }
    .tk-go { all:unset; cursor:pointer; background:linear-gradient(90deg, #ff4fd8, #8a5aff); color:#fff; font-weight:800; font-size:14px; padding:11px 20px; border-radius:999px; box-shadow:0 0 22px -6px #ff4fd8; } .tk-go:hover { filter:brightness(1.1); }
    .tk-reset { all:unset; cursor:pointer; font-size:12px; color:#9d8fd0; text-decoration:underline; }
    .tk-six { all:unset; cursor:pointer; font-size:12px; font-weight:700; color:#ffd98a; padding:6px 12px; border-radius:999px; border:1px solid #ffd98a55; background:#ffd98a12; } .tk-six:hover { background:#ffd98a26; color:#fff; }
    .tk-slot { display:inline-flex; align-items:center; padding:4px 14px; min-height:26px; border-radius:999px; border:1px dashed #ffffff30; color:#ffffff40; font-size:12px; }
    .tk-sub { margin:2px 0 12px; font-size:12.5px; color:#cbbff0; } .tk-fill { margin-top:12px; font-size:12px; color:#9d8fd0; }
    .tk-card footer .tk-go[data-sixsave] { padding:8px 16px; font-size:13px; } .tk-msg { font-size:12px; color:#ff9ab8; }
    .tk-menu { position:fixed; z-index:20; display:none; background:#17112ef5; color:#f4f0ff; backdrop-filter:blur(14px); border:1px solid #ff4fd844; border-radius:16px; padding:10px; box-shadow:0 20px 40px -18px #000; font-family:var(--body, system-ui); min-width:210px; }
    .tk-menu.on { display:block; } .tk-menu .nm { display:flex; align-items:center; gap:8px; margin:-2px 0 8px; padding:5px 8px; border-radius:10px; background:#ffffff14; font-size:13px; color:#d8ceff; } .tk-menu .nm strong { color:#ffd98a; font-size:14px; } .tk-menu .nm svg { flex:none; width:30px; height:30px; } .tk-menu b { display:block; font-size:15px; padding:2px 6px 8px; }
    .tk-menu .opt { all:unset; cursor:pointer; display:block; width:100%; box-sizing:border-box; padding:8px; border-radius:9px; font-size:14px; font-weight:600; } .tk-menu .opt:hover { background:#ff4fd822; } .tk-menu .opt.del { color:#ff7a8a; } .tk-menu .opt[disabled] { opacity:.45; cursor:default; }
    .tk-menu .who { display:flex; flex-wrap:wrap; gap:5px; padding:2px 4px 8px; } .tk-menu .who button { all:unset; cursor:pointer; width:30px; height:30px; border-radius:50%; background:#2a2050; display:grid; place-items:center; box-shadow:0 0 0 1.5px #ffffff22; } .tk-menu .who button[aria-pressed=true] { box-shadow:0 0 0 2.5px #ff7ae0; } .tk-menu .who svg { width:28px; height:28px; }
  </style>`);

  /* ---------- the scene, built once per window size ---------- */
  let W = 0, H = 0, DPR = 1, far = null, near = null, yS = 0, yR = 0, signs = [], frogR = null, shopLights = [];
  const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.ceil(w * DPR); c.height = Math.ceil(h * DPR); const g = c.getContext('2d'); g.setTransform(DPR, 0, 0, DPR, 0, 0); return [c, g]; };
  const NEON = ['#ff3ea5', '#2ef2ff', '#ffd23e', '#ff4848', '#4dff88', '#b46bff', '#ff8a3a'];
  const WORDS = ['BAR', 'SOBA', 'SUSHI', 'MANGA', 'HOTEL', 'CAFE', 'GAMES', 'TOKYO', 'OPEN', 'RAMEN', 'BOOKS', 'NIGHT', 'PUB', 'TEA', 'DINER'];      // English only (Cory, Jam c5c9d151)
  const FARX = 50, NEARX = 24;
  function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function glowText(g, txt, x, y, size, col, vertical) { g.save(); g.font = `900 ${size}px "Hiragino Sans", "Hiragino Kaku Gothic ProN", "Noto Sans JP", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = col; g.shadowBlur = size * .9; g.fillStyle = col;
    const draw = () => { if (vertical) [...txt].forEach((ch, i) => g.fillText(ch, x, y + i * size * 1.08)); else g.fillText(txt, x, y); };
    draw(); g.shadowBlur = size * .3; g.fillStyle = '#fff'; g.globalAlpha = .85; draw(); g.restore(); }

  /* which scene: Takemichi's rainy Tokyo street (drawn below), or another character's home from scenes.js. Kept in this browser. */
  let SCENE = load('tokyo-scene2', 'tokyo'); if (SCENE === 'studio') SCENE = 'tokyo';      /* the parchment studio is gone: no anime of its own (Cory, Jam c5c9d151) */ const SC = () => SCENE !== 'tokyo' && window.TK_SCENES ? window.TK_SCENES[SCENE] : null;
  /* painted backdrops (Cory, 15 Dec 2026, Jam 32d1df55: "I want these type of graphics" like the meadow): hand-painted anime-style
     scenery in paint/, one per kind of place, made with an image model, nano-banana-3 (original scenery, no characters) and upscaled 2x.
     A place with a painting shows it full screen instead of its code-drawn panorama; the code drawing stays as the fallback while
     it loads and for the Time Chamber, the parchment studio and the void realms. LOOKS light the characters to match each painting. */
  const PAINT_OWN = { tokyo: 'tokyo-night', island: 'kamehouse', leaf: 'leaf-gate', sea: 'deck', shrine: 'shrine', gym: 'kamogawa' };      // iconic paintings (Jam bb06cd9e): the real Kame House, the Leaf gate under the Hokage faces, Kamogawa Gym
  const PAINT_KIND = { village: 'village', city: 'city', forest: 'forest', desert: 'desert', sea: 'beach', temple: 'temple', school: 'school', court: 'court', field: 'field', ring: 'ring', dojo: 'dojo', wall: 'wall', alien: 'alien', arena: 'arena', valley: 'valley' };
  const PAINT_NIGHT = { city: 'city-night', forest: 'forest-night', temple: 'shrine' };
  const NIGHTP = new Set(['tokyo-night', 'city-night', 'forest-night', 'shrine', 'toman']), SHINY = new Set(['tokyo-night', 'dojo', 'court', 'school', 'toman', 'shohoku', 'butterfly']);
  const DAY = { rim: '#fff4dc', tint: '#ffe2b4', mode: 'soft-light', ta: .3, ra: .75, amb: '#4a3a6a', sh: '#5a4030' };
  const LOOKS = { 'tokyo-night': { rim: '#ff8ae6', tint: '#5a4ab0', mode: 'multiply', ta: .26, ra: .85, amb: '#120a2a', sh: '#05030c' },
    toman: { rim: '#ff9a6a', tint: '#3a3a8a', mode: 'multiply', ta: .24, ra: .8, amb: '#0a0a20', sh: '#05050c' },
    'city-night': { rim: '#ffd88a', tint: '#3a4a9a', mode: 'multiply', ta: .24, ra: .7, amb: '#0a0e24', sh: '#05060f' },
    'forest-night': { rim: '#a8d8ff', tint: '#2a3a8a', mode: 'multiply', ta: .3, ra: .75, amb: '#060a1a', sh: '#03060c' },
    shrine: { rim: '#ffb070', tint: '#b05a7a', mode: 'multiply', ta: .2, ra: .8, amb: '#1a0a20', sh: '#140810' },
    desert: Object.assign({}, DAY, { tint: '#ffcf8a', ta: .34 }), alien: Object.assign({}, DAY, { rim: '#eaffd0', tint: '#9ae0b0', amb: '#1a4a4a', sh: '#1a3a30' }),
    ring: Object.assign({}, DAY, { rim: '#ffffff', tint: '#d8e4ff', amb: '#1a1a3a', sh: '#1a2030' }) };
  const paintOf = id => { if (PAINT_OWN[id]) return PAINT_OWN[id]; const s = window.TK_SCENES && window.TK_SCENES[id]; if (s && s.paint) return s.paint; return s && s.paintKind ? (s.paintNight && PAINT_NIGHT[s.paintKind]) || PAINT_KIND[s.paintKind] || null : null; };
  const PIMG = {}; let PAINTED = null, LIT = new WeakMap();
  function pimg(n, then) { let im = PIMG[n]; if (!im) { im = PIMG[n] = new Image(); im.decoding = 'async'; im.src = 'worlds/tokyo-world/paint/' + n + '.jpg'; } if (then && !(im.complete && im.naturalWidth)) im.addEventListener('load', then, { once: true }); return im.complete && im.naturalWidth ? im : null; }
  /* cover the canvas with the painting, horizon kept near the top */
  function coverPaint(g, im, w, h) { const k = Math.max(w / im.naturalWidth, h / im.naturalHeight), dw = im.naturalWidth * k, dh = im.naturalHeight * k; g.imageSmoothingQuality = 'high'; g.drawImage(im, (w - dw) / 2, -(dh - h) * .3, dw, dh); }
  /* the walking plane of each painting (Cory, Jam c5c9d151, 15 Dec 2026): "make them strict to the walking plane… she shouldn't be in the water".
     [u, v] corners of the ground you can stand on, as fractions of the painting (0,0 = top left). Feet stay inside it; only fliers leave it, in the air. */
  const GROUND = {
    alien: [[.05, .5], [.95, .5], [1, .95], [0, .95]],
    arena: [[.1, .4], [.9, .4], [1, .75], [1, 1], [0, 1], [0, .75]],
    beach: [[.02, .4], [.98, .4], [1, 1], [.45, 1], [0, .72]],
    butterfly: [[.15, .58], [.87, .58], [1, .8], [1, 1], [0, 1], [0, .8]],
    'city-night': [[.15, .47], [.85, .47], [1, .75], [1, 1], [0, 1], [0, .75]],
    city: [[.1, .45], [.9, .45], [1, .6], [1, 1], [0, 1], [0, .6]],
    court: [[.08, .3], [1, .3], [1, 1], [0, 1], [0, .6]],
    deck: [[.5, .38], [.85, .33], [.95, .55], [1, .8], [1, 1], [0, 1], [0, .72], [.2, .55]],
    desert: [[.15, .5], [.85, .5], [1, .75], [1, 1], [0, 1], [0, .75]],
    dojo: [[.15, .38], [.85, .38], [1, .65], [1, 1], [0, 1], [0, .65]],
    field: [[0, .4], [1, .4], [1, 1], [0, 1]],
    'forest-night': [[.05, .52], [.95, .52], [1, .95], [0, .95]],
    forest: [[.05, .45], [.95, .45], [.92, .92], [.08, .92]],
    gym: [[.15, .45], [.85, .45], [1, .7], [1, 1], [0, 1], [0, .7]],
    hillvillage: [[.15, .42], [.88, .42], [.85, .7], [1, .85], [1, 1], [0, 1], [0, .85], [.15, .7]],
    kamehouse: [[.38, .45], [.65, .45], [.85, .52], [.97, .63], [.9, .78], [.7, .88], [.35, .88], [.16, .8], [.05, .66], [.15, .53]],
    kamogawa: [[.08, .6], [.92, .6], [1, .75], [1, 1], [0, 1], [0, .75]],
    'leaf-gate': [[.12, .72], [.88, .72], [.9, 1], [.1, 1]],
    ring: [[.03, .38], [.97, .38], [1, 1], [0, 1]],
    school: [[.25, .42], [.6, .42], [.95, .55], [1, 1], [.22, 1], [.2, .6]],
    shohoku: [[.05, .48], [.9, .48], [.95, 1], [0, 1]],
    shrine: [[.07, .43], [.93, .43], [.93, 1], [.07, 1]],
    temple: [[.08, .32], [.92, .32], [.95, 1], [.05, 1]],
    'tokyo-night': [[.35, .48], [.78, .48], [.95, .7], [1, 1], [0, 1], [0, .8], [.2, .62]],
    toman: [[.18, .42], [.84, .42], [1, .56], [1, 1], [0, 1], [0, .56]],      // the whole plaza, bike rows included (Cory, Jam b9ebbabb, 17 Dec 2026)
    valley: [[.05, .5], [.95, .5], [1, 1], [0, 1]],
    village: [[.12, .45], [.92, .45], [.88, .75], [1, .85], [1, 1], [0, 1], [0, .85], [.12, .75]],
    wall: [[.2, .55], [.85, .55], [.95, .7], [1, 1], [0, 1], [.02, .65]] };
  let GR = null;      // this painting's ground on screen: { pts, y0, y1 }
  function groundFor(pn, im, RW, RH) { const poly = GROUND[pn]; if (!poly || !im) return null;      // same maths as coverPaint, then the far layer is drawn FARX to the left
    const cw = RW + FARX * 2, ch = RH + 8, k = Math.max(cw / im.naturalWidth, ch / im.naturalHeight), dw = im.naturalWidth * k, dh = im.naturalHeight * k, ox = (cw - dw) / 2 - FARX, oy = -(dh - ch) * .3;
    const pts = poly.map(([u, v]) => [ox + u * dw, oy + v * dh]), ys = pts.map(q => q[1]), y0 = Math.max(RH * .33, Math.min(...ys)), y1 = Math.min(RH * .96, Math.max(...ys));
    return y1 - y0 > 20 ? { pts, y0, y1 } : null; }
  function span(y) { const P = GR.pts; let lo = Infinity, hi = -Infinity;
    for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; if ((a[1] - y) * (b[1] - y) > 0) continue; if (a[1] === b[1]) { lo = Math.min(lo, a[0], b[0]); hi = Math.max(hi, a[0], b[0]); continue; } const x = a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]); lo = Math.min(lo, x); hi = Math.max(hi, x); }
    return lo < hi ? [lo, hi] : null; }
  window.TK_GROUND = { get: () => GR, lane: (d, pad) => lane(d, pad || 0), feetY: d => feetY(d) };      // for headless checks
  const feetY = d => GR ? GR.y0 + d * (GR.y1 - GR.y0) : PAINTED ? H * .35 + d * H * .6 : H * .28 + d * H * .67;      // they walk anywhere over ~80% of the screen (Cory, 10 Dec 2026); on a painting, only on its ground
  function lane(d, pad) { let l = bL, r = bR; const sp = GR && span(feetY(d)); if (sp) { l = Math.max(l, sp[0] + pad); r = Math.min(r, sp[1] - pad); } if (r - l < 10) { const m = sp ? (sp[0] + sp[1]) / 2 : (l + r) / 2; l = m - 5; r = m + 5; } return [l, r]; }
  /* a character lit like the painting around it: the scene's colour grade, light from above, shade toward the feet and a rim of light
     on every top edge (the silhouette minus itself nudged down). Cached per sprite frame per painting. */
  /* Jam 355414f5 (Cory, 17 Dec 2026): after the app sat open for hours, most characters vanished and only their name tags and auras were left.
     The cached lit canvases had been wiped (WebKit drops the pixels of idle offscreen canvases) and the cache kept handing back the blank ones.
     Now the canvases live in plain memory (willReadFrequently), and every couple of seconds each cached frame has one known solid pixel checked;
     a blank or lost one throws the whole cache away so every character is lit again on the next frame. */
  const LIT_CHECK = 2000;
  function litProbe(g, w, h) { try { const d = g.getImageData(0, 0, w, h).data; for (let y = Math.floor(h * .3); y < h * .9; y += 3) for (let x = Math.floor(w * .3); x < w * .7; x += 3) if (d[(y * w + x) * 4 + 3] > 200) return [x, y]; } catch (e) {} return null; }
  function litOk(L) { if (L.g.isContextLost && L.g.isContextLost()) return false; const now = performance.now(); if (!L.p || now - L.ck < LIT_CHECK) return true; L.ck = now;
    try { return L.g.getImageData(L.p[0], L.p[1], 1, 1).data[3] > 0; } catch (e) { return true; } }
  function lit(im) { if (!PAINTED) return im; const L = LIT.get(im); if (L && L.k === PAINTED) { if (litOk(L)) return L.c; LIT = new WeakMap(); }
    const lk = LOOKS[PAINTED] || DAY, w = im.naturalWidth, h = im.naturalHeight, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(im, 0, 0); g.globalCompositeOperation = lk.mode; g.globalAlpha = lk.ta; g.fillStyle = lk.tint; g.fillRect(0, 0, w, h); g.globalAlpha = 1; g.globalCompositeOperation = 'destination-in'; g.drawImage(im, 0, 0);
    g.globalCompositeOperation = 'source-atop'; const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, hexA(lk.rim, .18)); gr.addColorStop(.42, hexA(lk.rim, 0)); gr.addColorStop(.72, hexA(lk.amb, 0)); gr.addColorStop(1, hexA(lk.amb, .34)); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const m = document.createElement('canvas'); m.width = w; m.height = h; const q = m.getContext('2d', { willReadFrequently: true }), d = Math.max(2, Math.round(w * .014));
    q.drawImage(im, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = lk.rim; q.fillRect(0, 0, w, h); q.globalCompositeOperation = 'destination-out'; q.drawImage(im, 0, d); q.drawImage(im, d * .7, d * .7); q.drawImage(im, -d * .7, d * .7);
    g.globalAlpha = lk.ra; g.drawImage(m, 0, 0); g.globalAlpha = 1; LIT.set(im, { k: PAINTED, c, g, p: litProbe(g, w, h), ck: performance.now() }); return c; }
  function buildScene(kind) { const sc = SC(), w = W + (kind === 'far' ? FARX : NEARX) * 2, [c, g] = mk(w, H), r = rng(kind === 'far' ? 11 : 31);
    if (kind === 'near') { signs = []; shopLights = []; frogR = null; }
    sc[kind](g, w, H, { yS, yR, r, frog: (x, y, fw, fh) => { frogR = { x, y, w: fw, h: fh }; } }); return c; }
  function buildFar() { const w = W + FARX * 2, [c, g] = mk(w, H), r = rng(7);
    const sky = g.createLinearGradient(0, 0, 0, H * .7); sky.addColorStop(0, '#04051a'); sky.addColorStop(.45, '#130e36'); sky.addColorStop(.8, '#3a1c5c'); sky.addColorStop(1, '#5c2a68'); g.fillStyle = sky; g.fillRect(0, 0, w, H);
    for (let i = 0; i < 90; i++) { g.globalAlpha = .2 + r() * .6; g.fillStyle = '#fff'; g.fillRect(r() * w, r() * H * .38, r() < .1 ? 2 : 1.2, r() < .1 ? 2 : 1.2); } g.globalAlpha = 1;
    { const mx = w * .8, my = H * .11, mr = Math.max(18, H * .028), gl = g.createRadialGradient(mx, my, mr * .5, mx, my, mr * 5); gl.addColorStop(0, '#fff3d855'); gl.addColorStop(1, '#fff3d800'); g.fillStyle = gl; g.fillRect(mx - mr * 5, my - mr * 5, mr * 10, mr * 10);
      g.fillStyle = '#fff6df'; g.beginPath(); g.arc(mx, my, mr, 0, Math.PI * 2); g.fill(); g.fillStyle = '#130e36'; g.beginPath(); g.arc(mx + mr * .45, my - mr * .2, mr * .92, 0, Math.PI * 2); g.fill(); }
    const base = H * .64;
    /* the red lattice tower, far off */
    { const tx = w * .66, th = H * .46, tb = base - th, tw = th * .2; g.save(); g.shadowColor = '#ff5a2a'; g.shadowBlur = 14; g.strokeStyle = '#ff6a3a'; g.lineWidth = 1.6;
      g.beginPath(); g.moveTo(tx - tw / 2, base); g.lineTo(tx - 2, tb + th * .08); g.lineTo(tx + 2, tb + th * .08); g.lineTo(tx + tw / 2, base); g.stroke();
      for (let k = 1; k < 14; k++) { const y = base - th * .92 * k / 14, half = (tw / 2) * (1 - k / 15); g.beginPath(); g.moveTo(tx - half, y); g.lineTo(tx + half, y); g.stroke(); if (k % 2) { g.beginPath(); g.moveTo(tx - half, y); g.lineTo(tx + half * .9, y - th * .065); g.moveTo(tx + half, y); g.lineTo(tx - half * .9, y - th * .065); g.stroke(); } }
      g.fillStyle = '#fff2e0'; g.fillRect(tx - tw * .22, base - th * .55, tw * .44, 3); g.fillRect(tx - tw * .14, base - th * .76, tw * .28, 3); g.beginPath(); g.moveTo(tx, tb); g.lineTo(tx, tb + th * .1); g.stroke(); g.restore(); }
    [[ '#120e2c', .5, .12, .3], ['#1b1540', .75, .06, .22]].forEach(([col, dens, hmin, hvar], L) => { let x = -10; while (x < w + 10) { const bw = 30 + r() * 70, bh = H * (hmin + r() * hvar), top = base - bh + L * H * .03;
      g.fillStyle = col; g.fillRect(x, top, bw, H - top); for (let wy = top + 8; wy < base; wy += 9) for (let wx = x + 5; wx < x + bw - 5; wx += 8) if (r() < .12 * dens) { g.fillStyle = r() < .75 ? '#ffcf8a' : '#8fd0ff'; g.globalAlpha = .35 + r() * .45; g.fillRect(wx, wy, 3, 4); g.globalAlpha = 1; }
      if (r() < .2) { g.fillStyle = '#ff3040'; g.globalAlpha = .9; g.beginPath(); g.arc(x + bw / 2, top - 3, 2, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1; } x += bw + r() * 6; } });
    const hz = g.createLinearGradient(0, base - H * .2, 0, base + 10); hz.addColorStop(0, '#ff4fd800'); hz.addColorStop(1, '#ff4fd826'); g.fillStyle = hz; g.fillRect(0, base - H * .2, w, H * .2 + 10);
    return c; }

  function buildNear() { const w = W + NEARX * 2, [c, g] = mk(w, H), r = rng(23), shopH = Math.max(96, Math.min(160, H * .16)); signs = []; shopLights = []; frogR = null;
    const types = ['konbini', 'ramen', 'arcade', 'izakaya', 'karaoke', 'shutter', 'ramen', 'konbini', 'arcade', 'izakaya'];
    let x = -NEARX - r() * 60, n = 0;
    while (x < w + 20) { const bw = 180 + r() * 150, top = H * (.1 + r() * .22), col = ['#1a1630', '#211b3a', '#17182c', '#241a33'][Math.floor(r() * 4)], type = types[n % types.length];
      g.fillStyle = col; rr(g, x, top, bw, yS - top + 8, 10); g.fill(); g.strokeStyle = '#07050f'; g.lineWidth = 3; g.stroke(); g.fillStyle = '#ffffff10'; g.fillRect(x + 6, top + 3, bw - 12, 3); g.fillStyle = '#00000040'; g.fillRect(x + bw - 6, top, 6, yS - top);
      /* upper floors: lit and dark windows */
      for (let wy = top + 14; wy < yS - shopH - 20; wy += 32) for (let wx = x + 14; wx < x + bw - 26; wx += 30) { const k = r(); g.fillStyle = k < .3 ? '#ffd9a0' : k < .38 ? '#9ad4ff' : '#0f0d1e'; g.globalAlpha = k < .38 ? .55 + r() * .35 : 1; rr(g, wx, wy, 18, 14, 4); g.fill(); g.globalAlpha = 1; if (k < .3 && r() < .4) { g.fillStyle = '#00000055'; g.fillRect(wx, wy, 8, 14); } }
      /* the shop on the ground floor */
      const sx = x + 8, sw = bw - 16, sy = yS - shopH;
      g.fillStyle = '#0c0a18'; g.fillRect(x, sy - 6, bw, 6);
      if (type === 'konbini') { const gr = g.createLinearGradient(0, sy, 0, yS); gr.addColorStop(0, '#f2fbff'); gr.addColorStop(1, '#bfe3ff'); g.fillStyle = gr; g.fillRect(sx, sy + 22, sw, shopH - 22);
        ['#2bb673', '#2a6fdb', '#ff8a2a'].forEach((cc, i) => { g.fillStyle = cc; g.fillRect(sx, sy + i * 7, sw, 7); });
        g.fillStyle = '#7aa6c8'; for (let k = 0; k < 3; k++) g.fillRect(sx + 10, sy + 40 + k * 22, sw - 20, 4); g.fillStyle = '#ffffff'; g.fillRect(sx + sw / 2 - 1, sy + 22, 2, shopH - 22); shopLights.push([sx + sw / 2, sw, '#cfeaff', .32]); }
      else if (type === 'ramen') { g.fillStyle = '#3a2218'; g.fillRect(sx, sy, sw, shopH); const gl = g.createLinearGradient(0, sy + 30, 0, yS); gl.addColorStop(0, '#ffcf7a'); gl.addColorStop(1, '#ff9a3a'); g.fillStyle = gl; g.fillRect(sx + 14, sy + 30, sw - 28, shopH - 30);
        const pn = 4, pw = (sw - 28) / pn; for (let k = 0; k < pn; k++) { g.fillStyle = '#c8232c'; g.fillRect(sx + 14 + k * pw + 1, sy + 26, pw - 2, shopH * .42); }
        g.save(); g.font = `900 ${Math.round(shopH * .2)}px "Hiragino Sans", sans-serif`; g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; [...'SOBA'].forEach((ch, k) => g.fillText(ch, sx + 14 + (k + .5) * pw, sy + 26 + shopH * .21)); g.restore();
        g.fillStyle = '#2a1810'; g.fillRect(sx, sy, sw, 26); glowText(g, 'NOODLES', sx + sw / 2, sy + 13, 17, '#ffd23e');
        [sx + 4, sx + sw - 4].forEach(lx => { const ly = sy + 50, lg = g.createRadialGradient(lx, ly, 2, lx, ly, 46); lg.addColorStop(0, '#ff5a3a88'); lg.addColorStop(1, '#ff5a3a00'); g.fillStyle = lg; g.fillRect(lx - 46, ly - 46, 92, 92);
          g.fillStyle = '#e8322c'; g.beginPath(); g.ellipse(lx, ly, 12, 17, 0, 0, Math.PI * 2); g.fill(); g.strokeStyle = '#7a1010'; g.lineWidth = 1; for (let k = -2; k <= 2; k++) { g.beginPath(); g.ellipse(lx, ly + k * 6, 12 * Math.cos(k * .3), 1.2, 0, 0, Math.PI * 2); g.stroke(); } g.fillStyle = '#1a1010'; g.fillRect(lx - 7, ly - 19, 14, 4); g.fillRect(lx - 7, ly + 15, 14, 4);
          if (!frogR) frogR = { x: lx - 16, y: ly - 22, w: 32, h: 44 }; });
        shopLights.push([sx + sw / 2, sw, '#ffb04a', .4]); }
      else if (type === 'arcade') { const gr = g.createLinearGradient(0, sy, 0, yS); gr.addColorStop(0, '#5a1a8a'); gr.addColorStop(1, '#ff4fd8'); g.fillStyle = gr; g.fillRect(sx, sy + 28, sw, shopH - 28); g.fillStyle = '#140a26'; g.fillRect(sx, sy, sw, 28); glowText(g, 'GAME CENTER', sx + sw / 2, sy + 14, 13, '#ff3ea5');
        for (let k = 0; k < Math.floor(sw / 46); k++) { const mx = sx + 12 + k * 46; g.fillStyle = '#ffffff2a'; g.fillRect(mx, sy + 44, 34, shopH - 44); g.fillStyle = '#2ef2ff'; g.fillRect(mx + 4, sy + 50, 26, 18); g.fillStyle = '#ffd23e'; g.fillRect(mx + 15, sy + 56, 4, 10); } shopLights.push([sx + sw / 2, sw, '#ff4fd8', .4]); }
      else if (type === 'izakaya') { g.fillStyle = '#221410'; g.fillRect(sx, sy, sw, shopH); g.fillStyle = '#ffb76a'; g.globalAlpha = .55; g.fillRect(sx + 18, sy + 34, sw - 36, shopH - 34); g.globalAlpha = 1; g.fillStyle = '#3a2418'; for (let k = 0; k < 6; k++) g.fillRect(sx + 18 + k * (sw - 36) / 6, sy + 34, 2, shopH - 34);
        const nl = Math.max(3, Math.floor(sw / 40)); for (let k = 0; k < nl; k++) { const lx = sx + 20 + k * (sw - 40) / (nl - 1), ly = sy + 18, cc = k % 2 ? '#fff3e0' : '#ff3a2a', lg = g.createRadialGradient(lx, ly, 1, lx, ly, 22); lg.addColorStop(0, cc + '99'); lg.addColorStop(1, cc + '00'); g.fillStyle = lg; g.fillRect(lx - 22, ly - 22, 44, 44); g.fillStyle = cc; g.beginPath(); g.ellipse(lx, ly, 8, 11, 0, 0, Math.PI * 2); g.fill(); }
        shopLights.push([sx + sw / 2, sw, '#ff9a4a', .3]); }
      else if (type === 'karaoke') { g.fillStyle = '#0e1430'; g.fillRect(sx, sy, sw, shopH); g.fillStyle = '#2ef2ff22'; g.fillRect(sx + 10, sy + 40, sw - 20, shopH - 40); glowText(g, 'KARAOKE', sx + sw / 2, sy + 22, 18, '#2ef2ff'); for (let k = 0; k < 6; k++) glowText(g, '★', sx + 10 + r() * (sw - 20), sy + 50 + r() * (shopH - 60), 10, '#ffd23e'); shopLights.push([sx + sw / 2, sw, '#2ef2ff', .3]); }
      else { g.fillStyle = '#3a3a4a'; g.fillRect(sx, sy + 20, sw, shopH - 20); g.fillStyle = '#2a2a38'; for (let k = sy + 24; k < yS; k += 6) g.fillRect(sx, k, sw, 2); g.fillStyle = '#121220'; g.fillRect(sx, sy, sw, 20); glowText(g, 'CLOSED', sx + sw / 2, sy + 10, 12, '#ff4848'); }
      /* a vertical neon sign on one side */
      if (r() < .75) { const word = WORDS[Math.floor(r() * WORDS.length)], cc = NEON[Math.floor(r() * NEON.length)], size = 22, vw = 40, vh = word.length * size * 1.08 + 26, vx = r() < .5 ? x + 10 : x + bw - 10 - vw, vy = Math.max(top + 20, sy - vh - 26 - r() * 60);
        g.fillStyle = '#0a0816'; rr(g, vx, vy, vw, vh, 6); g.fill(); g.save(); g.shadowColor = cc; g.shadowBlur = 16; g.strokeStyle = cc; g.lineWidth = 2.4; rr(g, vx + 3, vy + 3, vw - 6, vh - 6, 4); g.stroke(); g.restore();
        glowText(g, word, vx + vw / 2, vy + 13 + size / 2, size, cc, true); signs.push({ x: vx, y: vy, w: vw, h: vh, col: cc }); }
      /* a lit board over the shop */
      if (r() < .5) { const word = WORDS[Math.floor(r() * WORDS.length)], cc = NEON[Math.floor(r() * NEON.length)], bwid = Math.min(sw - 20, word.length * 30 + 30), bx = x + (bw - bwid) / 2, by = sy - 46;
        g.fillStyle = '#0a0816'; rr(g, bx, by, bwid, 34, 6); g.fill(); g.save(); g.shadowColor = cc; g.shadowBlur = 12; g.strokeStyle = cc; g.lineWidth = 2; rr(g, bx + 2, by + 2, bwid - 4, 30, 5); g.stroke(); g.restore(); glowText(g, word, bx + bwid / 2, by + 17, 20, cc); signs.push({ x: bx, y: by, w: bwid, h: 34, col: cc }); }
      x += bw; n++; }
    /* power poles and their wires */
    { const poles = []; for (let px = 120 + r() * 120; px < w; px += 380 + r() * 160) poles.push(px);
      poles.forEach(px => { g.fillStyle = '#0b0a14'; g.fillRect(px - 5, H * .12, 10, yS - H * .12 + 4); g.fillRect(px - 36, H * .16, 72, 6); g.fillRect(px - 26, H * .22, 52, 5); g.fillStyle = '#16141f'; g.fillRect(px + 6, H * .25, 16, 26); });
      g.strokeStyle = '#08070f'; g.lineWidth = 1.4; for (let k = 0; k < poles.length - 1; k++) [[-34, H * .16], [34, H * .16], [-24, H * .22], [24, H * .22]].forEach(([dx, y]) => { const a = poles[k] + dx, b = poles[k + 1] + dx; g.beginPath(); g.moveTo(a, y); g.quadraticCurveTo((a + b) / 2, y + 26, b, y); g.stroke(); }); }
    /* vending machines on the sidewalk's back edge */
    [w * .3, w * .71].forEach(vx => { const vw = 54, vh = Math.min(120, shopH * .95), vy = yS + 6 - vh, gl = g.createRadialGradient(vx + vw / 2, vy + vh / 2, 10, vx + vw / 2, vy + vh / 2, 110); gl.addColorStop(0, '#bfe6ff44'); gl.addColorStop(1, '#bfe6ff00'); g.fillStyle = gl; g.fillRect(vx - 80, vy - 60, vw + 160, vh + 120);
      g.fillStyle = '#e8eef6'; rr(g, vx, vy, vw, vh, 4); g.fill(); g.fillStyle = '#ffffff'; g.fillRect(vx + 5, vy + 6, vw - 10, vh * .55);
      for (let rw = 0; rw < 4; rw++) for (let k = 0; k < 5; k++) { g.fillStyle = NEON[(rw * 5 + k) % NEON.length]; g.fillRect(vx + 8 + k * 8.4, vy + 10 + rw * (vh * .13), 5, vh * .09); }
      g.fillStyle = '#2a6fdb'; g.fillRect(vx + 5, vy + vh * .66, vw - 10, 8); g.fillStyle = '#1a1a26'; g.fillRect(vx + 8, vy + vh - 22, vw - 16, 12); shopLights.push([vx + vw / 2, vw * 1.6, '#cfeaff', .28]); });
    /* the sidewalk */
    g.fillStyle = '#211f2e'; g.fillRect(0, yS, w, yR - yS); g.strokeStyle = '#ffffff0c'; g.lineWidth = 1; for (let ty = yS + 14; ty < yR; ty += 16) { g.beginPath(); g.moveTo(0, ty); g.lineTo(w, ty); g.stroke(); } for (let tx = 0; tx < w; tx += 34) { g.beginPath(); g.moveTo(tx, yS); g.lineTo(tx - 12, yR); g.stroke(); }
    { const sh = g.createLinearGradient(0, yS, 0, yS + 18); sh.addColorStop(0, '#00000088'); sh.addColorStop(1, '#00000000'); g.fillStyle = sh; g.fillRect(0, yS, w, 18); }
    /* light spilling out of the shops and down the signs, wet on the ground */
    g.save(); g.globalCompositeOperation = 'lighter';
    shopLights.forEach(([cx, sw, cc, a]) => { const gr = g.createLinearGradient(0, yS, 0, H); gr.addColorStop(0, hexA(cc, a)); gr.addColorStop(.5, hexA(cc, a * .35)); gr.addColorStop(1, hexA(cc, 0)); g.fillStyle = gr; g.beginPath(); g.moveTo(cx - sw / 2, yS); g.lineTo(cx + sw / 2, yS); g.lineTo(cx + sw * .7, H); g.lineTo(cx - sw * .7, H); g.closePath(); g.fill(); });
    signs.forEach(s => { const gr = g.createLinearGradient(0, yS, 0, H); gr.addColorStop(0, hexA(s.col, .28)); gr.addColorStop(1, hexA(s.col, 0)); g.fillStyle = gr; g.fillRect(s.x + s.w * .2, yS + 4, s.w * .6, H - yS); });
    g.restore();
    /* the curb and the road, with the street mirrored in the wet asphalt */
    g.fillStyle = '#4a4658'; g.fillRect(0, yR, w, 5); g.fillStyle = '#0d0c17'; g.fillRect(0, yR + 5, w, H - yR - 5);
    g.save(); g.globalAlpha = .26; g.translate(0, (yR + 5) * 2 + 0); g.scale(1, -1); g.drawImage(c, 0, (yS - shopH * 1.4) * DPR, c.width, shopH * 1.4 * DPR, 0, yR + 5 - shopH * 1.4, w, shopH * 1.4); g.restore();
    { const dk = g.createLinearGradient(0, yR + 5, 0, H); dk.addColorStop(0, '#0d0c1755'); dk.addColorStop(1, '#0d0c17ee'); g.fillStyle = dk; g.fillRect(0, yR + 5, w, H - yR - 5); }
    g.fillStyle = '#ffffff22'; for (let lx = 10; lx < w; lx += 90) g.fillRect(lx, yR + (H - yR) * .62, 46, 3);
    return c; }
  function hexA(hex, a) { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`; }

  /* the ground is true to where they walk (Cory, 10 Dec 2026): characters roam from 28% to 95% of the height, so every background is painted
     as a distant view across the top ~27% and its ground runs from there to the bottom. Each scene is painted as a wide panorama at its
     usual proportions (ground at 62% of its height, 34% for open floors), shrunk to fit above the horizon, and its ground strip is
     stretched down to the bottom of the screen. */
  const HZ = .27;
  /* bottom-left: which anime this background is from (Cory, 15 Dec 2026, Jam bb06cd9e: "put something in the bottom left corner saying the name of the anime") */
  function where() { let el = document.getElementById('tkwhere'); if (!el) { el = document.createElement('div'); el.id = 'tkwhere'; el.className = 'tk-where'; el.setAttribute('aria-live', 'polite'); document.body.append(el); }
    const sc = SCENE !== 'tokyo' && window.TK_SCENES ? window.TK_SCENES[SCENE] : null, anime = sc && sc.anime, name = SCENE === 'tokyo' ? 'Rainy Tokyo street' : sc ? sc.name : '';
    el.hidden = !anime; el.innerHTML = anime ? `<b>${esc(anime)}</b><small>${esc(name)}</small>` : ''; }
  function resize() { where(); const dpr = Math.min(2, window.devicePixelRatio || 1), RW = innerWidth, RH = innerHeight; cv.width = Math.round(RW * dpr); cv.height = Math.round(RH * dpr);
    const pn = paintOf(SCENE), pi = pn && pimg(pn, () => { if (paintOf(SCENE) === pn) resize(); });
    if (pi) { W = RW; H = RH; DPR = dpr; PAINTED = pn; GR = groundFor(pn, pi, RW, RH); signs = []; shopLights = []; frogR = null;
      const c = document.createElement('canvas'); c.width = Math.round((RW + FARX * 2) * dpr); c.height = Math.round((RH + 8) * dpr); coverPaint(c.getContext('2d'), pi, c.width, c.height);
      far = c; near = document.createElement('canvas'); near.width = near.height = 1; yS = Math.round(RH * HZ); yR = Math.round(RH * .95);
      const night = NIGHTP.has(pn); window.TK_QUIET = true; window.TK_LIGHTBG = !night; B.classList.toggle('dusky', night); B.classList.toggle('tk-light', !night); return; }
    PAINTED = null; GR = null;
    const scn = SCENE !== 'tokyo' && window.TK_SCENES && window.TK_SCENES[SCENE], lt = scn && (scn.light || scn.deep), fr = lt ? .34 : .62, s = HZ / fr;
    /* paint at panorama size: W and H as the painter sees them; DPR shrinks it back to the real pixels */
    W = RW / s; H = RH; DPR = dpr * s; yS = Math.round(H * fr); yR = Math.round(H * (lt ? .94 : .885));
    let f0, n0; if (SC()) { f0 = buildScene('far'); n0 = buildScene('near'); } else { f0 = buildFar(); n0 = buildNear(); }
    const sx = v => v * s; signs.forEach(o => { o.x = sx(o.x); o.y = sx(o.y); o.w = sx(o.w); o.h = sx(o.h); }); if (frogR) frogR = { x: sx(frogR.x), y: sx(frogR.y), w: sx(frogR.w), h: sx(frogR.h) };
    W = RW; H = RH; DPR = dpr; const hz = Math.round(RH * HZ);
    const fit = src => { const c = document.createElement('canvas'); c.width = src.width; c.height = Math.round(RH * dpr); const g = c.getContext('2d'), cut = Math.round(hz * dpr);
      g.drawImage(src, 0, 0, src.width, cut, 0, 0, c.width, cut);
      g.drawImage(src, 0, cut, src.width, Math.max(1, src.height - cut), 0, cut, c.width, c.height - cut); return c; };
    far = fit(f0); near = fit(n0); yS = hz; yR = Math.round(RH * .95);
    window.TK_QUIET = true;      /* no sound from any background, the rainy street included (Cory, 14 Dec 2026) */ window.TK_LIGHTBG = !!(SC() && (SC().light || SCENE === 'studio')); B.classList.toggle('dusky', !SC() || SCENE === 'shrine'); B.classList.toggle('tk-light', !!(SC() && SC().light)); }
  resize(); let rT = 0; addEventListener('resize', () => { clearTimeout(rT); rT = setTimeout(resize, 120); });

  /* ---------- who stands where ---------- */
  const slots = {};      // by slot key: chat id, or 'idle|<character key>'
  let order = [], bL = 40, bR = 400;
  function plan() { const chats = live(), byChar = {}; let waiting = 0; chats.forEach(c => { const r = assign(c); if (!r) { waiting++; return; } (byChar[r.key] = byChar[r.key] || []).push(c); });
    if (waiting > asked && askMore) { const n = waiting; setTimeout(() => askMore(n), 0); } if (askMore || waiting < asked) asked = waiting;
    const list = []; roster.forEach(r => { const cs = byChar[r.key] || []; if (cs.length) cs.forEach(c => list.push({ key: c.id, r, c })); else if (isUsagi(r)) list.push({ key: 'idle|' + r.key, r, c: null }); });      // only characters with something to do are out (Cory, Jam c5c9d151): a chat or a Terminal window; the rest of the cast waits off-street (Usagi always stays)
    const onStreet = new Set(roster.map(idOf).concat([...BAN])); TERMS.forEach(w => list.push({ key: 'term|' + w.id, r: termChar(w, onStreet), c: null, term: w }));
    /* Cory, 18 Dec 2026: "only characters on screen if they're doing something, keep it to six, if they're not doing anything [take them off] now".
       Out = a chat that is working, or a Terminal window that is working / still going / waiting on a run. Idle and done ones leave (see Jam 6e19d140 below for needs-you and the never-empty street).
       At most 6: whoever is already out keeps their spot, then the list order. */
    const BUSY_MAX = 6, busy = it => it.term ? (it.term.state === 'working' || it.term.verdict === 'working' || termHolds(it.term)) : !!(it.c && /^(working|writing|running)$/.test(it.c.state));
    /* Jam 6e19d140 (Cory, 18 Dec 2026): "I can't see any of the characters, they're all here ... fix that". Busy-only left the street EMPTY whenever nothing was working,
       and hid a window that was waiting on him. Now: one that needs you is out too (right after the working ones), and when nobody is working or waiting,
       up to 6 resting ones stroll so the street is never empty. Still at most 6; whoever is already out keeps their spot. */
    const needs = it => it.term ? termNeeds(it.term) : !!(it.c && UI.waitNew(it.c)), was = it => !!(slots[it.key] && !slots[it.key].gone);
    /* Jam 80b7c798 (Cory, 18 Dec 2026): "I have six [Terminal windows] open ... I only see three, I should see six, one for each terminal or job".
       Every open Terminal window is out, whatever its state (working, idle, done, a plain shell); chats fill what is left of the 6, working before needs-you.
       More than 6 windows open = one character per window anyway. */
    const stay = g => g.filter(was).concat(g.filter(it => !was(it))), wins = list.filter(it => it.term), cl = list.filter(it => !it.term);
    const work = cl.filter(busy), ask = cl.filter(it => !busy(it) && needs(it));
    /* Jam 460008d3 (Cory, 23 Dec 2026): "Misty is working ... where is she? tasks that are still doing stuff need to be on screen 100 percent".
       Six open Terminal windows filled the 6 and the cut dropped every working chat. Now every window AND every working chat is always out, never cut;
       needs-you chats fill what is left of the 6. */
    const must = stay(wins).concat(stay(work));
    const keep = must.length || ask.length ? must.concat(stay(ask).slice(0, Math.max(0, BUSY_MAX - must.length))) : stay(list).slice(0, BUSY_MAX), kk = new Set(keep.map(it => it.key));      // windows + working chats (uncapped), then needs-you
    /* Jam c8921846 (Cory, 23 Dec 2026): "I always want six people out there no matter what, even if they're not doing anything ... at least the minimum".
       Fewer than 6 out = top up to 6: resting chats first (whoever is already out keeps their spot), then cast members with no chat yet (one idle slot each).
       6 is a floor, not a cap: more than 6 Terminal windows still means one character per window. */
    if (keep.length < BUSY_MAX) { const add = it => { if (keep.length < BUSY_MAX && !kk.has(it.key)) { keep.push(it); kk.add(it.key); } }, outR = () => new Set(keep.filter(it => !it.term).map(it => it.r.key));
      stay(list.filter(it => !kk.has(it.key))).forEach(add);
      const chatR = new Set(Object.keys(byChar)), free = roster.filter(r => !chatR.has(r.key) && !outR().has(r.key)).map(r => ({ key: 'idle|' + r.key, r, c: null }));
      stay(free).forEach(add); }
    const restN = new Set(list.filter(it => !kk.has(it.key)).map(it => it.term ? 'term|' + it.term.id : it.r.key)).size;
    list.length = 0; keep.forEach(it => list.push(it));
    { const h = $('hint'), t = 'Click a character to start a chat · right-click a chat for more' + (restN ? ` · ${restN} chats resting off the street until they're working` : ''); if (h && h.textContent !== t) h.textContent = t; }
    const chatOn = B.classList.contains('chat-on'), panel = document.querySelector('aside.chat, .chat'), pr = chatOn && panel ? panel.getBoundingClientRect().right : 0; bL = Math.max(50, pr + 50); bR = Math.max(bL + 200, W - 50);
    const base = Math.max(100, Math.min(170, H * .185));
    list.forEach((it, k) => { let o = slots[it.key];
      if (!o) { let x = bL + (bR - bL) * ((k + .5) / list.length) + (Math.random() - .5) * 40; const d = Math.random(); { const [gl, gr] = lane(d, base * .16); x = Math.max(gl, Math.min(gr, x)); } o = slots[it.key] = { x, d, tx: x, td: d, dir: Math.random() < .5 ? 1 : -1, mode: 'idle', timer: .5 + Math.random() * 3, ph: 0, blink: 2 + Math.random() * 4, s: .05, pop: 0, seed: Math.random() * 10, lift: 0, hop: 0, cx: x, cy: 0 }; }
      Object.assign(o, { key: it.key, r: it.r, c: it.c, term: it.term || null, base, gone: false }); });
    Object.keys(slots).forEach(k => { if (!list.some(it => it.key === k)) slots[k].gone = true; });
    order = list.map(it => slots[it.key]); }
  /* everyone is the same size (Cory, 11 Dec 2026): no shrinking with distance and Terminal to-dos are full size too */
  /* each one strolls: walks somewhere, stands a while, blinks, now and then hops. A working chat stays put and powers up; one that needs you stops and bounces; the cursor on one makes it stop and look at you. */
  function think(o, dt) { const c = o.c, st = c ? c.state : 'idle', hot = hover && hover.slot === o, stay = hot || !!o.mv || st === 'working' || (o.term && (o.term.state === 'working' || termNeeds(o.term))) || (c && UI.waitNew(c)) || menuFor === c && menu.classList.contains('on');
    const flier = A.canFly(o.r), top = Math.max(60, (o.feet || yS) - H * .22);
    if (o.alt == null) { o.alt = 0; o.talt = 0; }
    if (o.ar && (o.mode === 'fly' || o.mode === 'hover' || o.alt > .5)) { o.talt = 0; o.mode = 'hover'; o.timer = 99; }      // in the ring everyone stands on the ground
    if (o.mode === 'fly' || o.mode === 'hover' || o.alt > .5) {      /* flying: cruise to a spot over the street, hover a while, then fly on or come down */
      if (stay && !hot) o.talt = 0;      // a working chat, or one that needs you, lands
      if (o.mode === 'fly') { const dx = o.tx - o.x; if (Math.abs(dx) < 3) { o.mode = 'hover'; o.timer = 1.8 + Math.random() * 3; } else if (!hot) { o.dir = dx > 0 ? 1 : -1; o.x += o.dir * Math.min(Math.abs(dx), (o.fsp || 120) * dt); } }
      else if (o.mode === 'hover') { o.timer -= dt; if (o.timer <= 0 && !hot) { if (o.talt > 0 && Math.random() < .55 && !stay) { o.tx = bL + Math.random() * (bR - bL); o.talt = 40 + Math.random() * Math.max(40, top - 40); o.mode = 'fly'; o.fsp = 110 + Math.random() * 80; } else o.talt = 0; } }
      else if (o.mode !== 'fly') o.talt = 0;
      o.alt += (o.talt - o.alt) * Math.min(1, dt * (o.talt > o.alt ? 1.6 : 2.2)); o.alt = Math.min(o.alt, top + 40);
      if (o.talt === 0 && o.alt < .5) { o.alt = 0; o.mode = 'idle'; o.timer = 1 + Math.random() * 3; }
      o.blink -= dt; if (o.blink < -.13) o.blink = 2.5 + Math.random() * 4; return; }
    if (o.ar) { arenaWalk(o, dt, hot); return; }
    if (flier && o.mode === 'idle' && o.timer <= dt && !stay && Math.random() < .35) { o.tx = bL + Math.random() * (bR - bL); o.talt = 50 + Math.random() * Math.max(40, top - 50); o.mode = 'fly'; o.fsp = 110 + Math.random() * 80; return; }
    if (o.x < bL - 5 || o.x > bR + 5) { if (o.mode !== 'walk') { o.tx = Math.max(bL + 20, Math.min(bR - 20, o.x)); o.mode = 'walk'; } }
    else if (stay && o.mode === 'walk') { o.mode = 'idle'; o.timer = 1.5; }
    if (o.mode === 'idle') { o.timer -= dt; if (o.timer <= 0 && !stay) { const span = bR - bL, dist = 108 + Math.random() * Math.min(576, span * .8); let tx = o.x + (Math.random() < .5 ? -1 : 1) * dist; if (tx < bL || tx > bR) tx = o.x - (tx - o.x); o.td = Math.random(); { const [gl, gr] = lane(o.td, o.base * .16); o.tx = Math.max(gl, Math.min(gr, tx)); } o.mode = 'walk'; o.speed = 34 + Math.random() * 22; }
      if (!stay && c && st === 'done' && !c.seen && o.hop <= 0 && Math.random() < dt * .6) o.hop = 1; }
    if (o.mode === 'walk') { const dx = o.tx - o.x, sp = (o.speed || 44) * (.85 + o.d * .3); if (Math.abs(dx) < 2) { o.mode = 'idle'; o.timer = 1.5 + Math.random() * 4.5; } else { o.dir = dx > 0 ? 1 : -1; const mv = Math.min(Math.abs(dx), sp * dt); o.x += o.dir * mv; o.ph += mv / (o.base * .2); o.d += (o.td - o.d) * Math.min(1, dt * .8); } }
    if (GR) { const [gl, gr] = lane(o.d, o.base * .16), cx = Math.max(gl, Math.min(gr, o.x)); if (cx !== o.x) { o.x += (cx - o.x) * Math.min(1, dt * 5); if (o.mode === 'walk') o.tx = Math.max(gl, Math.min(gr, o.tx)); } }      // never off the painted ground (water, walls, the bikes)
    o.blink -= dt; if (o.blink < -.13) o.blink = 2.5 + Math.random() * 4; if (o.hop > 0) o.hop = Math.max(0, o.hop - dt * 2.2); }

  /* ---------- prototypes: billboards ---------- */
  const THUMB = {}; const thumb = (i) => { const f = F[i]; if (!f || !f.thumb) return null; let t = THUMB[i]; if (!t || t.src0 !== f.thumb) { const im = new Image(); im.src = f.thumb; t = THUMB[i] = { im, src0: f.thumb }; } return t.im.complete && t.im.naturalWidth ? t.im : null; };
  const cards = [];      // index → { x, y, w, h } on screen, this frame
  UI.setThumb = (i, url) => { if (F[i]) F[i].thumb = url; delete THUMB[i]; };
  UI.famRect = i => { const r = cards[i]; return r ? { left: r.x, top: r.y, width: r.w, height: r.h } : null; };

  /* ---------- drawing ---------- */
  const rain = Array.from({ length: 260 }, () => ({ x: Math.random(), y: Math.random(), l: 12 + Math.random() * 16, v: .9 + Math.random() * .5, a: .18 + Math.random() * .35 }));
  const splash = []; let car = null, carNext = 4, flick = null, flickNext = 3, t = 0, last = performance.now(), mx = 0, my = 0, smx = 0, hover = null, away = 0, nearOff = 0;
  addEventListener('pointermove', e => { mx = e.clientX / Math.max(1, W) - .5; my = e.clientY / Math.max(1, H) - .5; }, { passive: true });

  function bubble(x, y, txt, bg, fg, sz) { ctx.save(); ctx.font = `800 ${sz || 13}px system-ui, -apple-system, sans-serif`; const w = Math.max(26, ctx.measureText(txt).width + 18), h = (sz || 13) + 13; ctx.fillStyle = bg; ctx.shadowColor = bg; ctx.shadowBlur = 12; rr(ctx, x - w / 2, y - h, w, h, h / 2); ctx.fill(); ctx.shadowBlur = 0; ctx.beginPath(); ctx.moveTo(x - 5, y - 1); ctx.lineTo(x, y + 6); ctx.lineTo(x + 5, y - 1); ctx.fill(); ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(txt, x, y - h / 2 + .5); ctx.restore(); BUBS.push({ x: x - w / 2, y: y - h, w, h: h + 6 }); }
  const BUBS = [];      /* every bubble drawn this frame (Jam b38eb7e4: move names must not sit on top of them) */
  function moveTxt(o, all) { const m = o.mvTxt, sz = m.big ? 17 : 12.5; ctx.save(); ctx.font = `800 ${sz}px system-ui, -apple-system, sans-serif`; const pw = ctx.measureText(m.txt).width + 22, ph = sz + 13, R = o.rect || { x: m.x - 30, y: (o.feet || 0) - 80, w: 60, h: 80 }, tb = o.tag ? o.tag.y + o.tag.h : (o.feet || 0) + 6;
    const hit = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h, obs = BUBS.slice(); all.forEach(q => { if (q === o || q.gone || q.s < .5) return; if (q.rect) obs.push(q.rect); if (q.tag) obs.push(q.tag); if (q.mvBox) obs.push(q.mvBox); });
    const fit = c => ({ x: Math.max(8, Math.min(W - pw - 8, c[0])), y: Math.max(8, Math.min(H - 84 - ph, c[1])), w: pw, h: ph }), back = o.ar && o.ar.opp ? (o.ar.opp.x >= o.x ? -1 : 1) : -1, side = d => d < 0 ? R.x - pw - 10 : R.x + R.w + 10, mid = R.y + R.h * .4 - ph / 2;
    const C = [[m.x - pw / 2, tb + 6], [side(back), mid], [side(-back), mid], [side(back), tb + 6], [side(-back), tb + 6], [m.x - pw / 2, tb + 6 + ph + 6]].map(fit), b = C.find(c => !obs.some(q => hit(c, q))) || C[0]; o.mvBox = b;
    ctx.fillStyle = m.big ? '#fff6d6' : '#ffffff'; ctx.shadowColor = o.r && o.r.aura || '#ffd23e'; ctx.shadowBlur = 14; rr(ctx, b.x, b.y, b.w, b.h, b.h / 2); ctx.fill(); ctx.shadowBlur = 0; ctx.strokeStyle = hexA(o.r && o.r.aura || '#ffd23e', .9); ctx.lineWidth = 2; ctx.stroke(); ctx.fillStyle = '#3a2214'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(m.txt, b.x + b.w / 2, b.y + b.h / 2 + .5); ctx.restore(); }
  function animeTag(r) { return !r.anime || r.anime === r.name ? r.name : r.name + ' · ' + r.anime; }
  function label(x, y, top, sub, col, hot) { ctx.save(); ctx.font = '700 13px system-ui, -apple-system, sans-serif'; const w1 = ctx.measureText(top).width; ctx.font = '600 10.5px system-ui, -apple-system, sans-serif'; const w2 = sub ? ctx.measureText(sub).width : 0, w = Math.max(w1, w2) + 20, h = sub ? 36 : 22;
    const LT = PAINTED ? !NIGHTP.has(PAINTED) : SC() && SC().light; ctx.fillStyle = LT ? (hot ? '#fffaf0fa' : '#fff6e6e6') : hot ? '#1e1640f2' : '#120d26d9'; ctx.strokeStyle = LT ? (hot ? '#4a2c1a' : '#4a2c1a88') : hexA(col, hot ? .95 : .55); ctx.lineWidth = 1.4; ctx.shadowColor = col; ctx.shadowBlur = hot ? 14 : 6; rr(ctx, x - w / 2, y, w, h, 9); ctx.fill(); ctx.shadowBlur = 0; ctx.stroke();
    ctx.textAlign = 'center'; ctx.fillStyle = LT ? '#3a2214' : '#fff'; ctx.font = '700 13px system-ui, -apple-system, sans-serif'; ctx.fillText(top, x, y + 14.5); if (sub) { ctx.fillStyle = LT ? '#8a5a34' : '#b9a8ff'; ctx.font = '600 10.5px system-ui, -apple-system, sans-serif'; ctx.fillText(sub, x, y + 29); } ctx.restore(); return { x: x - w / 2, y, w, h }; }
  /* Cory's Jam 6edda375 (21 Dec 2026): "fix this now, high priority" / ASAP -> that character wears a glowing aura until the task is done.
     Same words as terminals.py _URGENT (Terminal windows come back with w.urgent); in-app chats read his own messages here. */
  const URGENT = /\b(asap|urgent|urgently|high[- ]?pri(ority)?|top[- ]?priority|highest priority)\b|\b(do|fix|implement|ship|handle|build|make|check|look at|get|finish|run|add|change|update|send|start)\s+(this|it|that|these|them)(\s+\w+)?\s+(right\s+)?(now|immediately)\b|\bnow!/i, PRI = '#ff3b6b';
  function urgentOf(o) { const T = o.term, c = o.c; if (T) return !!T.urgent && !termDone(T);
    if (!c || !c.msgs || c.state === 'done') return false; const n = c.msgs.length; if (o.priN !== n) { o.priN = n; o.pri = c.msgs.some(m => m && m[0] === 1 && URGENT.test(String(m[1] || ''))); } return o.pri; }
  window.TK_URGENT = URGENT;      // for headless checks
  const clip = (s, n) => (s = String(s || '')).length > n ? s.slice(0, n - 1) + '…' : s;

  const ez = x => 1 - Math.pow(1 - Math.max(0, Math.min(1, x)), 3), arc = x => Math.sin(Math.max(0, Math.min(1, x)) * Math.PI);
  function poseAt(kind, p, h, mv) { const P = (f, lean, sq, lx, jy) => ({ f, lean: lean || 0, sq: sq || 1, lx: lx || 0, jy: jy || 0, al: 1 });
    switch (kind) {
      case 'teleport': { const T = window.TK_MOVES.TP, X = mv && mv.D != null ? mv.D * mv.f1 : T.dx * h, Y = T.dy * h;      // Goku's Instant Transmission (Cory, 15 Dec 2026): fingers up, flicker out, pop in on the OTHER side of the screen (16 Dec: mv.D, facing back mv.f1), Kamehameha up at 45°
        if (p < T.out) return P('raise', -.04, 1);
        if (p < T.gone) { const q = (p - T.out) / (T.gone - T.out); return Object.assign(P('raise', 0, 1 + q * .8), { al: (1 - q) * (Math.floor(p * 90) % 2 ? .4 : 1) }); }
        if (p < T.back) { const q = (p - T.gone) / (T.back - T.gone); return Object.assign(P('charge', 0, 1.8 - q * .8, X, Y), { al: q * (Math.floor(p * 90) % 2 ? .5 : 1) }); }
        const q = (p - T.back) / (1 - T.back); return q < .35 ? P('charge', -.1 * ez(q / .2), .93, X - 6, Y) : P('thrust', -.2, 1, X + 8 * ez((q - .35) / .15), Y); }      // both hands out, leaning back to aim the beam up
      case 'beam': return p < .35 ? P('charge', -.1 * ez(p / .2), .93, -6) : P('thrust', .12, 1, 14 * ez((p - .35) / .15));
      case 'orb': return p < .3 ? P('charge', -.06, .95) : P('punch', .14, 1, 40 * ez((p - .3) / .25));
      case 'gatling': { if (p < .14) return P('charge', -.14 * ez(p / .14), .93, -10);      // Luffy's Gum-Gum Gatling (Cory, 16 Dec 2026): coil back, then a blur of punches with the body shaking
        if (p > .88) { const q = ez((p - .88) / .12); return P('punch', .16 * (1 - q), 1, 12 * (1 - q)); }
        const k = Math.floor(p * 56); return P(k % 2 ? 'punch' : 'thrust', .16 + (k % 2) * .05, 1 + (k % 3 - 1) * .015, 12 + (k % 3) * 4, (k % 2) * 1.5); }
      case 'punch': return P('punch', .14 * arc(p), 1, 10 * arc(p));
      case 'jab': return P(Math.floor(p * 10) % 2 ? 'punch' : 'stand', .1, 1, Math.floor(p * 10) % 2 ? 12 : 0);
      case 'slash': return p < .25 ? P('raise', -.08, 1.02) : P('swing', .2, .97, 46 * ez((p - .25) / .2));
      case 'fire': return p < .2 ? P('charge', -.08, .95) : P('thrust', .14, 1, 10);
      case 'bolt': return P('punch', .22, 1, 90 * arc(p));
      case 'spike': return p < .5 ? P('raise', -.1, 1, 0, h * .55 * Math.sin(p / .5 * Math.PI / 2)) : P('swing', .3, 1, 10, h * .55 * (1 - ez((p - .5) / .35)));
      case 'kick': return p < .25 ? P('stand', -.14, .96, -8) : P('kick', -.06, 1, 12 * arc((p - .25) / .75));
      case 'rebound': { if (p < .1) return P('charge', 0, .9);      // crouch
        if (p < .42) { const q = (p - .1) / .32; return P(q < .8 ? 'raise' : 'charge', 0, 1.04, 4 * q, h * .7 * Math.sin(Math.PI * q)); }      // jump for the rebound
        if (p < .55) return P('charge', 0, .9, 4);      // land with the ball, gather
        const q = (p - .55) / .45; return P(q < .6 ? 'raise' : 'swing', q < .6 ? 0 : .14, 1.04, 4 + 16 * q, h * .95 * Math.sin(Math.PI * q)); }      // back up and slam it
      case 'dunk': return p < .65 ? P(p < .15 ? 'charge' : 'jump', 0, p < .15 ? .9 : 1.04, 10 * p, h * .75 * arc(p / 1.3)) : P('swing', .12, 1, 6, h * .75 * arc(p / 1.3));
      case 'disc': return p < .4 ? P('raise', -.05) : P('thrust', .16, 1, 12);
      case 'shadow': return P('flex', 0, 1.03, 0, 10 * arc(p));
      case 'cast': return p < .22 ? P('charge', -.06, .94) : P('raise', -.05, 1.03, 0, h * .2 * arc((p - .18) / .82));      // Jam 52efdf87 paper: hands up, floats while the eruption hits the other fighter
      case 'dash': { if (p < .16) return P('charge', -.14, .92, -10); const fw = h * .5 * ez((p - .16) / .12) * (1 - ez((p - .78) / .22)), k = Math.floor(p * 30); return P(p < .78 ? (k % 2 ? 'punch' : 'thrust') : 'stand', .1, 1, fw + (k % 2) * 4); }      // scissors: lunge in, throw the three shots, step back
      default: return p < .25 ? P('charge', 0, .9 + .1 * (1 - p / .25)) : P('flex', 0, 1.06 - .06 * ez((p - .25) / .5), 0, 12 * arc((p - .25) / .4));
    } }
  function drawChar(o, dt) { if (window.TK_SB && window.TK_SB.draw(o, dt)) { o.sb = 1; return; } o.sb = 0;      // the QA sign-off alarm has Goku (signoff.js)
    const c = o.c, needs = c && UI.waitNew(c), r = needs ? A.powerOf(o.r) : o.r, sp = sprite(r), hot = hover && hover.slot === o; think(o, dt);
    const sGoal = o.gone ? 0 : 1; o.s += (sGoal - o.s) * Math.min(1, dt * 6); o.lift += ((hot ? 1 : 0) - o.lift) * Math.min(1, dt * 10); if (o.pop) o.pop = Math.max(0, o.pop - dt * .9);
    const T = o.term, st = T ? (T.state === 'working' ? 'working' : 'idle') : c ? c.state : 'idle', work = st === 'working', wait = T ? termNeeds(T) : c && UI.waitNew(c), hold = T && termHolds(T), fresh = T ? termDone(T) && !work : c && st === 'done' && !c.seen, walking = o.mode === 'walk';
    const pri = urgentOf(o), pk = .75 + Math.sin(t * 5 + o.seed) * .25;      // high priority: a pulsing glow all around them
    const depth = 1, h = o.base * depth * o.s * (1 + o.lift * .06 + Math.sin(o.pop * Math.PI * 3) * o.pop * .14), w = h * 136 / 188, x = o.x + nearOff + (T && wait ? Math.sin(t * 41 + o.seed) * h * .025 : 0), feet = feetY(o.d);      // feet on the scene's walking plane (feetY / GROUND)
    let bob = walking ? -Math.abs(Math.sin(o.ph * Math.PI / 2)) * h * .04 : Math.sin(t * 2.2 + o.seed) * h * .006; if (work) bob = -Math.abs(Math.sin(t * 8 + o.seed)) * h * .025; if (wait) bob = T ? -Math.abs(Math.sin(t * 9 + o.seed)) * h * .26 : -Math.abs(Math.sin(t * 4.5 + o.seed)) * h * .09;      // a Terminal that needs Cory jumps up and down like crazy bob -= Math.sin(o.hop * Math.PI) * h * .18;
    const alt = o.alt || 0, flying = alt > .5; if (flying) bob = Math.sin(t * 2.4 + o.seed) * h * .05;
    if (needs) bob += Math.sin(t * 70) * h * .006;
    const y0 = feet - h + bob - o.lift * 4 - alt; o.feet = feet;
    o.rect = { x: x - w * .38, y: y0 + h * .02, w: w * .76, h: h * .96 }; o.head = [x, y0 + h * .32];
    if (h < 2) return;
    const up = RALLY.on && !flying && !walking && !o.mv && o.ar && o.ar.role === 'rally', frame = flying ? (o.blink < 0 ? 'blink' : 'stand') : walking ? ['a', 'stand', 'b', 'stand'][Math.floor(o.ph) % 4] : up && sp.genki ? 'genki' : o.blink < 0 ? 'blink' : 'stand', face = o.mv && o.mv.f1 ? (o.mv.t / o.mv.dur < window.TK_MOVES.TP.gone ? o.mv.f0 : o.mv.f1) : walking ? o.dir : (hot || wait) && !o.ar ? 1 : o.dir, PO = o.mv && window.TK_MOVES ? poseAt(o.mv.kind, o.mv.t / (o.mv.dur || window.TK_MOVES.DUR), h, o.mv) : null, spA = PO && o.mv.armed && !r.img ? sprite(Object.assign({}, r, { armed: true, key: r.key + '#armed' })) : sp, im = (PO && spA[PO.f] && spA[PO.f].complete && spA[PO.f].naturalWidth ? spA[PO.f] : sp[frame]);
    if (up) RALLY.hands.push([x, y0 + h * .06]);      // hands up for Goku: the Spirit Bomb's energy streams from here (signoff.js)
    /* aura: a soft glow; roaring while working, a burst when it has just finished */
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; const ak = work ? .55 + Math.sin(t * 9 + o.seed) * .15 : fresh ? .38 : wait ? .3 : hot ? .3 : .08; const ag = ctx.createRadialGradient(x, feet - h * .45, h * .05, x, feet - h * .45, h * .7); ag.addColorStop(0, hexA(r.aura || '#ff4fd8', ak)); ag.addColorStop(1, hexA(r.aura || '#ff4fd8', 0)); ctx.fillStyle = ag; ctx.fillRect(x - h, feet - h * 1.25, h * 2, h * 1.35);
    if (work) for (let k = 0; k < 7; k++) { const ph = (t * .9 + k / 7 + o.seed) % 1, px = x + Math.sin(k * 2.3 + o.seed + t * 2) * w * .45, py = feet - ph * h * 1.05; ctx.fillStyle = hexA(r.aura || '#ff4fd8', (1 - ph) * .8); ctx.beginPath(); ctx.ellipse(px, py, 1.6, 5, 0, 0, Math.PI * 2); ctx.fill(); }
    if (wait) { const ac = r.aura || '#ffd23e'; ctx.lineCap = 'round';      /* their strongest form: a huge aura crackling with lightning */
      const big = ctx.createRadialGradient(x, feet - h * .45, h * .1, x, feet - h * .45, h * 1.05); big.addColorStop(0, hexA(ac, .5 + Math.sin(t * 14) * .12)); big.addColorStop(1, hexA(ac, 0)); ctx.fillStyle = big; ctx.fillRect(x - h * 1.2, feet - h * 1.6, h * 2.4, h * 1.8);
      for (let k = 0; k < 9; k++) { const ph = (t * 1.6 + k / 9 + o.seed) % 1, ang = k / 9 * Math.PI * 2 + t; ctx.strokeStyle = hexA(ac, (1 - ph) * .9); ctx.lineWidth = 2.2; ctx.beginPath(); const bx = x + Math.cos(ang) * w * .5, by = feet - h * .1 - ph * h * 1.1; ctx.moveTo(bx, by); ctx.lineTo(bx + Math.cos(ang) * 4, by - h * .12); ctx.stroke(); }
      if (Math.floor(t * 12 + o.seed) % 3 === 0) for (let k = 0; k < 2; k++) { ctx.strokeStyle = k ? '#ffffff' : ac; ctx.lineWidth = k ? 1.2 : 3; ctx.beginPath(); let lx = x + (Math.sin(t * 37 + o.seed) * w * .7), ly = feet - h * 1.05; ctx.moveTo(lx, ly); for (let j = 0; j < 5; j++) { lx += (Math.sin(t * 91 + j * 7 + o.seed) * h * .12); ly += h * .17; ctx.lineTo(lx, ly); } ctx.stroke(); } }
    if (pri) { if (window.TK_LIGHTBG) ctx.globalCompositeOperation = 'source-over'; const pg = ctx.createRadialGradient(x, feet - h * .5, h * .15, x, feet - h * .5, h * .85); pg.addColorStop(0, hexA(PRI, .7 * pk)); pg.addColorStop(.55, hexA(PRI, .38 * pk)); pg.addColorStop(1, hexA(PRI, 0)); ctx.fillStyle = pg; ctx.fillRect(x - h, feet - h * 1.4, h * 2, h * 1.5);
      for (let k = 0; k < 10; k++) { const ph = (t * .7 + k / 10 + o.seed) % 1, ang = k / 10 * Math.PI * 2 + t * .6, px = x + Math.cos(ang) * w * (.45 + ph * .15), py = feet - h * .05 - ph * h * 1.05; ctx.fillStyle = hexA(k % 3 ? PRI : '#ffffff', (1 - ph) * .85); ctx.beginPath(); ctx.arc(px, py, 2.4 + (1 - ph) * 2.2, 0, Math.PI * 2); ctx.fill(); }
      ctx.globalCompositeOperation = 'lighter'; }
    if (o.pop > 0) { const R = (1 - o.pop) * h * 1.1; ctx.strokeStyle = hexA(r.aura || '#ff4fd8', o.pop); ctx.lineWidth = 4 * o.pop + 1; ctx.beginPath(); ctx.ellipse(x, feet - h * .45, R, R * .9, 0, 0, Math.PI * 2); ctx.stroke(); }
    ctx.restore();
    /* the shadow (smaller in the air) and the wet reflection */
    const air = Math.max(.25, 1 - alt / (H * .35)) * (1 - Math.min(.5, (feet - (y0 + h + alt)) / h * -2)); if (PAINTED) { const sc = (LOOKS[PAINTED] || DAY).sh, sr = w * .36 * air; ctx.save(); ctx.translate(x, feet - 1); ctx.scale(1, .16); const sg = ctx.createRadialGradient(0, 0, 0, 0, 0, sr); sg.addColorStop(0, hexA(sc, .55)); sg.addColorStop(.55, hexA(sc, .3)); sg.addColorStop(1, hexA(sc, 0)); ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(0, 0, sr, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }      // a soft painted shadow
    else { ctx.fillStyle = '#00000070'; ctx.beginPath(); ctx.ellipse(x, feet - 1, w * .3 * air, h * .035 * air, 0, 0, Math.PI * 2); ctx.fill(); }
    if (flying) { const moving = o.mode === 'fly', ax = r.aura || '#ff4fd8'; ctx.save(); ctx.globalCompositeOperation = 'lighter';      /* the aura streams out behind them while they fly */
      for (let k = 0; k < (moving ? 5 : 2); k++) { const len = (moving ? h * 1.4 : h * .4) * (1 - k * .15), yy = y0 + h * (.35 + k * .12), gr = ctx.createLinearGradient(x, 0, x - face * len, 0); gr.addColorStop(0, hexA(ax, .5 - k * .07)); gr.addColorStop(1, hexA(ax, 0)); ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(x - face * len / 2, yy, len / 2, h * .05, 0, 0, Math.PI * 2); ctx.fill(); }
      ctx.restore(); }
    if (im && im.complete && im.naturalWidth) { ctx.save(); ctx.translate(x, 0); ctx.scale(face, 1); if (flying && o.mode === 'fly') { ctx.translate(0, y0 + h * .5); ctx.rotate(.16); ctx.translate(0, -(y0 + h * .5)); } if (PO) { ctx.translate(PO.lx, -PO.jy); ctx.translate(0, feet); ctx.rotate(PO.lean); ctx.scale(1 / Math.sqrt(PO.sq), PO.sq); ctx.translate(0, -feet); } const pic = lit(im), wet = !PAINTED || SHINY.has(PAINTED); if (PO && PO.al < 1) ctx.globalAlpha = Math.max(0, PO.al); ctx.save(); ctx.globalAlpha *= flying ? .05 : PAINTED ? .1 : .14; ctx.translate(0, feet + 1); ctx.scale(1, -.4); const px = im === spA[PO && PO.f] && spA !== sp ? w * A.PAD / 136 : 0, py = px ? h * A.PAD / 188 : 0;      // armed frames carry PAD of extra room on each side; the reflection only on wet streets and shiny floors
      if (wet) ctx.drawImage(pic, -w / 2 - px, -h - py, w + 2 * px, h + 2 * py); ctx.restore(); if (pri) { ctx.save(); ctx.shadowColor = hexA(PRI, pk); ctx.shadowBlur = Math.max(16, h * .2); for (let k = 0; k < 3; k++) ctx.drawImage(pic, -w / 2 - px, y0 - py, w + 2 * px, h + 2 * py); ctx.shadowBlur = Math.max(6, h * .06); ctx.shadowColor = hexA('#ffffff', .9 * pk); ctx.drawImage(pic, -w / 2 - px, y0 - py, w + 2 * px, h + 2 * py); ctx.restore(); } ctx.drawImage(pic, -w / 2 - px, y0 - py, w + 2 * px, h + 2 * py); ctx.restore(); }
    /* special move every 5 seconds (moves.js; Cory, 10 Dec 2026), each on their own clock so they take turns */
    o.mvTxt = null; const MV = window.TK_MOVES; if (o.say) { o.say.t += dt; if (o.say.t > 1.9) o.say = null; else if (o.say.t > 0 && !o.say.hopped) { o.say.hopped = true; if (o.hop <= 0) o.hop = 1; } }
    if (MV && !o.gone && o.s > .9) { TURN.seen.push(o);      // one hero at a time (Cory, 11 Dec 2026): TURN picks whose move it is; the rest answer with their catchphrase
      if (o.go) { o.go = false; if (!o.mv && (!hot || o.ar)) { const m = o.goMove || MV.of(r); o.goMove = null; o.mv = { t: 0, name: m.name, kind: m.kind, col: m.col || r.aura || '#ffd23e', dur: m.dur || (MV.durOf ? MV.durOf(m.kind) : MV.DUR), armed: !!m.armed, fx: m.fx, rps: m.rps || null }; o.say = null; if (o.mode === 'walk') { o.mode = 'idle'; o.timer = 1.6; }
          if (m.kind === 'teleport' && !o.alt) { const span = bR - bL, mid = (bL + bR) / 2, [gl, gr] = lane(o.d, o.base * .16); let tg = bL + bR - o.x; if (Math.abs(tg - o.x) < span * .35) tg = o.x < mid ? bR - span * .12 : bL + span * .12; const opp = o.ar && o.ar.opp; if (opp) tg = opp.x + (opp.x >= o.x ? 1 : -1) * o.base * .9; tg = Math.max(gl, Math.min(gr, tg));      // in the ring he pops up right behind the other fighter      // Instant Transmission to the other side of the screen (Cory, 16 Dec 2026)
            o.mv.D = tg - o.x; o.mv.f0 = face; o.mv.f1 = o.mv.D > 0 ? -1 : 1; } } }
      if (o.mv) { o.mv.t += dt * (o.ar && o.ar.role === 'fight' ? AR_SLOW : 1); const p = o.mv.t / (o.mv.dur || MV.DUR); if (p >= 1) { if (o.mv.D != null) { o.x += o.mv.D; o.tx = o.x; o.dir = o.mv.f1; o.mode = 'idle'; o.timer = Math.max(o.timer || 0, 2); } o.mv = null; } else { const P2 = poseAt(o.mv.kind, p, h, o.mv), up = P2.f === 'raise' || P2.f === 'jump'; MV.draw(ctx, o.mv.fx || o.mv.kind, o.mv.col, p, [x + face * (w * (P2.f === 'thrust' || P2.f === 'punch' ? .5 : .34) + P2.lx), (up ? y0 + h * .12 : y0 + h * .56) - P2.jy], face, h, W, t, [x, feet, o.mv.D != null ? x + o.mv.D : null, o.ar && o.ar.opp ? o.ar.opp.x + nearOff : null]); if (p < (o.mv.rps ? .97 : .8)) o.mvTxt = { txt: o.mv.name, big: !!o.mv.rps, x: x + (o.mv.kind === 'teleport' ? face * P2.lx : 0) }; } } }
    if (o.ar && o.badge) { const by = y0 + h * .02 - (PO ? PO.jy : 0), bxx = x - w * .46 + (o.mv && o.mv.kind === 'teleport' && PO ? face * PO.lx : 0); /* top-left of the head: clear of the move name and the needs-you bubble */ ctx.save(); ctx.fillStyle = '#fffaf0'; ctx.strokeStyle = '#4a2c1a'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.arc(bxx, by, 17, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.font = '20px system-ui, -apple-system, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(RPS[o.badge], bxx, by + 1); ctx.restore(); }      // ✊ ✋ ✌️
    if (o.ko > 0) { ctx.save(); ctx.font = '15px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; for (let k = 0; k < 3; k++) { const a = t * 6 + k * 2.09; ctx.globalAlpha = Math.min(1, o.ko * 2); ctx.fillText('💫', x + Math.cos(a) * w * .38, y0 + h * .1 + Math.sin(a) * h * .06); } ctx.restore(); }
    /* what it is doing */
    const hx = x + w * .3, hy = y0 + h * .06;
    if (wait) bubble(hx, hy, '❗ Needs you', '#ff3b4e', '#ffffff', 13);      /* a chat that needs him says so in words too, like a Terminal window (Cory, 22 Dec 2026: a bare "!" was missed) */
    else if (hold) bubble(hx, hy, SPIN[Math.floor(t * 6) % 4] + ' Waiting' + '...'.slice(0, 1 + Math.floor(t * 2) % 3), '#e4dcff', '#2a1a55', 11);
    else if (work) bubble(hx, hy, (c && c.doing ? clip(c.doing, 24) + ' ' : '') + '•••'.slice(0, 1 + Math.floor(t * 3) % 3), '#ffffff', '#1a1430', 11);
    else if (o.say && o.say.t > 0 && !o.mv) bubble(hx, hy, o.say.txt, '#ffffff', '#3a2214', 11.5);      // answering the hero whose turn it is
    else if (T && !fresh && !hot) bubble(hx, hy, '📝 ' + clip(T.title, 18), '#fff6e6', '#4a2c1a', 10.5);
    else if (fresh && termUnsure(T)) bubble(hx, hy, '❔ Done? check me', '#ffe27a', '#3a2a00', 11);      // 🧹 could not prove its task done (Jam d627ac7f)
    else if (fresh) { bubble(hx, hy, T ? '✓ Can close' : '✓ ready', '#4dff88', '#06240f', 11); for (let k = 0; k < 4; k++) { const a = t * 2 + k * 1.57; ctx.fillStyle = hexA('#fff6a0', .6 + Math.sin(t * 6 + k) * .4); ctx.font = '11px sans-serif'; ctx.fillText('✦', x + Math.cos(a) * w * .55, y0 + h * .35 + Math.sin(a) * h * .22); } }
    /* the name tag: one short line; who they are shows on hover */
    if (o.s > .5 && T && !(hot || fresh || wait || work || hold)) o.tag = null;
    else if (o.s > .5 && T) o.tag = label(x, feet + 5 - alt, clip(animeTag(r), 28), hot || fresh || wait || hold ? (pri && !fresh ? '🔥 High priority · ' : '') + (hot ? clip(T.title, 26) + ' · ' : '') + termSub(T) : null, fresh ? '#4dff88' : wait ? '#ff3b4e' : hold ? '#b9a8ff' : r.aura || '#ff4fd8', hot);
    else if (o.s > .5) o.tag = label(x, feet + 5 - alt, clip(animeTag(r), 28), wait ? r.form + ' · needs you' : hot ? (pri ? '🔥 High priority · ' : '') + (c ? clip(c.title || chatName(c, r), 30) : 'click to chat') : null, r.aura || '#ff4fd8', hot); }

  function drawCard(i, x, y, w, col, hot, title, onWall) { const h = w * 10 / 16, im = thumb(i); cards[i] = { x, y, w, h };
    ctx.save(); if (onWall) { ctx.fillStyle = '#0b0a14'; ctx.fillRect(x + w * .2, y + h, 5, 18); ctx.fillRect(x + w * .8 - 5, y + h, 5, 18); }
    ctx.fillStyle = '#0a0816'; rr(ctx, x - 5, y - 5, w + 10, h + 10, 9); ctx.fill(); ctx.shadowColor = col; ctx.shadowBlur = hot ? 26 : 14; ctx.strokeStyle = col; ctx.lineWidth = hot ? 3 : 2.2; rr(ctx, x - 3, y - 3, w + 6, h + 6, 7); ctx.stroke(); ctx.shadowBlur = 0;
    rr(ctx, x, y, w, h, 5); ctx.clip(); if (im) { const k = Math.max(w / im.naturalWidth, h / im.naturalHeight); ctx.drawImage(im, x + (w - im.naturalWidth * k) / 2, y, im.naturalWidth * k, im.naturalHeight * k); } else { const gr = ctx.createLinearGradient(x, y, x + w, y + h); gr.addColorStop(0, '#2a1d5a'); gr.addColorStop(1, '#0f2a4a'); ctx.fillStyle = gr; ctx.fillRect(x, y, w, h); ctx.fillStyle = '#fff'; ctx.font = '700 13px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillText(clip(title, 22), x + w / 2, y + h / 2); }
    ctx.fillStyle = hexA('#ffffff', .05 + Math.sin(t * 1.3 + i) * .03); ctx.fillRect(x, y, w, h); ctx.restore();
    if (onWall) label(x + w / 2, y + h + 22, clip(title, 24), null, col, hot); }

  function spread(dt) { const L = order.filter(o => !o.gone && o.rect && !(o.alt > .5) && !o.ar);
    for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i], b = L[j], dx = a.x - b.x, dy = (a.feet || 0) - (b.feet || 0), mx = (a.rect.w + b.rect.w) * .55, my = (a.rect.h + b.rect.h) * .32;
      if (Math.abs(dx) >= mx || Math.abs(dy) >= my) continue;
      const sx = dx ? Math.sign(dx) : (Math.random() < .5 ? -1 : 1), sd = a.d === b.d ? (Math.random() < .5 ? -1 : 1) : Math.sign(a.d - b.d), k = 1 - Math.abs(dx) / mx, step = 110 * dt * (.35 + k);
      [[a, 1], [b, -1]].forEach(([o, s]) => { if (hover && hover.slot === o) return; o.x = Math.max(bL, Math.min(bR, o.x + s * sx * step)); o.d = Math.max(0, Math.min(1, o.d + s * sd * dt * .45)); o.td = o.d; if (o.mode === 'walk' && Math.sign(o.tx - o.x) === -s * sx) o.tx = o.x; }); } }
  /* ---------- the ring (Cory, Jam c6919086, 16 Dec 2026) ----------
     "Always have two characters fighting each other and the other characters just watching around them. Whoever the winner is, they leave
     and then come back in. The matches should be really short: a random rock, paper, scissors, but with their special moves."
     A match is one throw each (TK_MOVES.rps: rock = the signature move, paper and scissors = two more of their moves); a draw throws again.
     The winner steps out to the edge of the ring and comes back in; the loser joins the crowd and whoever has waited longest steps in. */
  const AR_SLOW = .38;      /* 17 Dec 2026: ultimates, slower again so the name can be read */      /* Jam 44822a2a: slow the fight down (same one throw per match): ring moves play at half speed and every beat holds longer */
  const RPS = { rock: '✊', paper: '✋', scissors: '✌️' }, BEATS = { rock: 'scissors', paper: 'rock', scissors: 'paper' }, THROWS = ['rock', 'paper', 'scissors'];
  const AR = window.TK_ARENA = { on: false, phase: 'off', t: 0, a: null, b: null, sideA: -1, round: 0, last: {}, spot: {}, crowdKey: '', msg: null, cx: 0, d: .5, gap: 0, base: 120, winner: null, loser: null, outT: 0, results: [], force: null, score: {}, dr: 0, rw: null, win: null };
  /* Jam 701b48e4 (Cory, 17 Dec 2026): "best two out of three, not just best of one, they have to win twice". AR.score counts round wins per fighter key for this matchup;
     a draw throws again (AR.dr = draws in a row, the third is forced to a winner). First to WIN_AT takes the match and gets the big WINS card (winCard). */
  const WIN_AT = 2;
  const canFight = o => !o.gone && o.s > .5 && !o.sb && o.r;
  const nm = o => (o && o.r && o.r.name) || '?';
  function arenaWalk(o, dt, hot) { const g = o.ar;      // walk to this character's spot in the ring and face the fight
    if (!hot && !o.mv) { const dx = g.x - o.x, dd = g.d - o.d, far = Math.abs(dx) > 3 || Math.abs(dd) > .03;
      if (far) { const sp = (g.run ? 190 : 110) * (.85 + o.d * .3), mv = Math.min(Math.abs(dx), sp * dt); if (Math.abs(dx) > 3) o.dir = dx > 0 ? 1 : -1; o.x += Math.sign(dx) * mv; o.d += Math.sign(dd) * Math.min(Math.abs(dd), dt * .9); o.ph += Math.max(mv / (o.base * .2), dt * 4); o.mode = 'walk'; }
      else { o.mode = 'idle'; o.timer = 1; if (g.face) o.dir = g.face; } }
    else if (o.mode === 'walk') o.mode = 'idle';
    if (GR) { const [l, r] = lane(o.d, o.base * .16); o.x = Math.max(l, Math.min(r, o.x)); }      // never off the painted ground
    o.td = o.d; o.tx = o.x; o.blink -= dt; if (o.blink < -.13) o.blink = 2.5 + Math.random() * 4; if (o.hop > 0) o.hop = Math.max(0, o.hop - dt * 2.2); if (o.ko > 0) o.ko = Math.max(0, o.ko - dt); }
  const there = o => o && o.ar && Math.abs(o.ar.x - o.x) <= 6 && Math.abs(o.ar.d - o.d) <= .05 && !o.mv;
  function arenaOff() { Object.keys(slots).forEach(k => { const o = slots[k]; o.ar = null; o.badge = null; o.ko = 0; if (o.mode === 'walk') o.mode = 'idle'; }); Object.assign(AR, { on: false, phase: 'off', a: null, b: null, msg: null, vs: null, win: null, score: {}, dr: 0, rw: null, crowdKey: '' }); }
  function longestWaiting(L, not) { return L.filter(o => !not.includes(o)).sort((x, y) => (AR.last[x.key] ?? -1) - (AR.last[y.key] ?? -1) || (x.key < y.key ? -1 : 1))[0] || null; }
  function setPhase(ph) { AR.phase = ph; AR.t = 0; }
  /* Jam 341deadc (Cory, 18 Dec 2026): "a button to have them do this fight, and another button to say they're just walking around".
     MODE.v 'fight' = the ring above; 'walk' = no ring and no special moves, everyone just strolls. Saved in localStorage 'tokyo-mode'.
     Same Jam: "when it's ready for sign-off and Goku does the Genki Dama, I want everyone circling Goku with their hands raised up" —
     while signoff.js has the Spirit Bomb up (rise/charge/hold, and while he says thank you), the ring stops and every other character
     walks to a spot on an oval around Goku (TK_SBSPOT = his spot mid-ground), faces him and holds the 'raise' pose; their raised hands
     (RALLY.hands) are where the spirit energy streams from. */
  const MODE = window.TK_MODE = { v: localStorage.getItem('tokyo-mode') === 'walk' ? 'walk' : 'fight' };
  const RALLY = window.TK_RALLY = { on: false, key: '', at: {}, hands: [] };
  const isGokuR = r => !!r && r.name === 'Goku' && r.anime === 'Dragon Ball';
  window.TK_SBSPOT = () => { const [l, r] = lane(.5, 0); return { x: (l + r) / 2 + nearOff, y: feetY(.5) }; };
  function rally() { const S = window.TK_SB && window.TK_SB.state, ph = S ? S.phase : 'off'; RALLY.hands = [];
    const on = ph === 'rise' || ph === 'charge' || ph === 'hold' || (ph === 'toss' && S.thrown && !S.thrown.blocked && S.t < 2.4);
    if (!on) { if (RALLY.on) { RALLY.on = false; RALLY.key = ''; RALLY.at = {}; order.forEach(o => { if (o.ar && o.ar.role === 'rally') { o.ar = null; if (o.mode === 'walk') o.mode = 'idle'; } }); } return false; }
    if (AR.on) arenaOff(); RALLY.on = true;
    const L = order.filter(o => !o.gone && o.s > .5 && o.r && !isGokuR(o.r)); order.forEach(o => { if (!L.includes(o) && o.ar) o.ar = null; });
    const [l0, r0] = lane(.5, 0), cx = (l0 + r0) / 2, key = L.map(o => o.key).sort().join(',') + '|' + Math.round(W) + 'x' + Math.round(H) + '|' + Math.round(cx);
    if (key !== RALLY.key && L.length) { RALLY.key = key; RALLY.at = {};
      /* an oval round Goku, open at the back: the bomb hangs over him there and would hide anyone standing behind it (it is drawn last).
         Front half reaches .42 of the ground toward the viewer, back half .26 away. Spots are even along the open arc; the oval widens until everyone fits. */
      const n = L.length, base = L[0].base, cw = base * 136 / 188, rF = .42, rB = .26, R = window.TK_SB && window.TK_SB.radius ? window.TK_SB.radius(W, H, feetY(.5)) : Math.min(H * .42, W * .3);
      const maxA = Math.max(cw * 1.8, Math.min(cx - bL, bR - cx) - cw * .45), rdOf = th => Math.sin(th) >= 0 ? rF : rB;
      const arc = a => { const gap = Math.min(.95, (R + cw * .2) / a), t0 = -Math.acos(gap), t1 = Math.PI + Math.acos(gap);      // from just right of the bomb, round the right side, the front and the left side, to just left of it (back = -π/2)
        const pts = []; for (let i = 0; i <= 96; i++) { const th = t0 + (t1 - t0) * i / 96; pts.push([th, cx + a * Math.cos(th), feetY(.5 + rdOf(th) * Math.sin(th))]); }
        let len = 0; const acc = [0]; for (let i = 1; i < pts.length; i++) { len += Math.hypot(pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]); acc.push(len); } return { pts, acc, len }; };
      let a = Math.max(cw * 1.8, R * .95), A0 = arc(a); while (a < maxA && A0.len < n * cw * 1.02) { a += 8; A0 = arc(a); }
      const thAt = s => { const { pts, acc } = A0; let i = 1; while (i < acc.length - 1 && acc[i] < s) i++; const q = (s - acc[i - 1]) / Math.max(1e-6, acc[i] - acc[i - 1]); return pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * q; };
      const ang = o => { let th = Math.atan2(o.d - .5, (o.x - cx) / a); if (th < A0.pts[0][0]) th += Math.PI * 2; return th; };      // walk to the nearest free spot round the circle, nobody crosses
      L.slice().sort((p, q) => ang(p) - ang(q)).forEach((o, k) => { const th = thAt((k + .5) * A0.len / n), d = Math.max(0, Math.min(1, .5 + rdOf(th) * Math.sin(th))), [gl, gr] = lane(d, o.base * .16), x = Math.max(gl, Math.min(gr, cx + a * Math.cos(th)));
        RALLY.at[o.key] = { x, d, face: x < cx ? 1 : -1, run: true, role: 'rally' }; }); }
    L.forEach(o => { const g = RALLY.at[o.key]; if (g && o.ar !== g) { o.ar = g; o.badge = null; o.ko = 0; } });
    return true; }
  function arena(dt) { const MV = window.TK_MOVES, L = order.filter(canFight);
    if (rally()) return; if (MODE.v === 'walk') { if (AR.on) arenaOff(); return; }      // Jam 341deadc: the sign-off circle first, then 🚶 Walk around = no ring
    if (!MV || !MV.rps || L.length < 2) { if (AR.on) arenaOff(); return; }
    order.forEach(o => { if (!L.includes(o)) { o.ar = null; o.badge = null; } });
    AR.on = true; AR.t += dt; AR.base = L[0].base; AR.gap = AR.base * .95;
    const [gl, gr] = lane(AR.d, AR.base * .16); AR.gl = gl; AR.gr = gr; AR.cx = Math.max(gl + AR.gap + AR.base * .3, Math.min(gr - AR.gap - AR.base * .3, (bL + bR) / 2)); if (gr - gl < AR.gap * 2.6) AR.cx = (gl + gr) / 2;
    if (!L.includes(AR.a) || !L.includes(AR.b) || AR.a === AR.b) {      // first fight, or a fighter left (chat closed, the sign-off alarm took Goku)
      const keep = [AR.a, AR.b].find(o => o && L.includes(o)) || longestWaiting(L, []); AR.a = keep; AR.b = longestWaiting(L, [keep]); AR.sideA = AR.a.x <= AR.b.x ? -1 : 1;
      [AR.a, AR.b].forEach(o => { o.badge = null; o.goMove = null; o.lastTh = null; }); AR.round = 0; AR.msg = null; AR.vs = null; AR.win = null; AR.score = {}; AR.dr = 0; AR.rw = null; AR.winner = null; setPhase('gather'); }
    const a = AR.a, b = AR.b, cx = AR.cx, gap = AR.gap, ringAt = (side, run) => { const [l, r] = lane(AR.d, AR.base * .16); return { x: Math.max(l, Math.min(r, cx + side * gap)), d: AR.d, face: -side, run }; };
    a.ar = Object.assign(ringAt(AR.sideA, true), { opp: b, role: 'fight' }); b.ar = Object.assign(ringAt(-AR.sideA, true), { opp: a, role: 'fight' });
    if (AR.phase === 'exit' && AR.winner === a) { const [l, r] = lane(AR.d, AR.base * .16), ex = Math.max(l, Math.min(r, cx + AR.sideA * (gap + AR.base * 1.5))); a.ar = { x: ex, d: AR.d, face: -AR.sideA, run: true, role: 'out' }; }      // the winner steps out of the ring…
    crowd(L.filter(o => o !== a && o !== b));
    const MVd = window.TK_MOVES;
    if (AR.phase === 'gather') { art(a.r); art(b.r); if ((there(a) && there(b)) || AR.t > 7) { if (AR.round) AR.msg = { txt: 'Again!', t: 0, dur: 1.1 }; else { AR.msg = null; AR.vs = { a, b, t: 0, dur: 2.9 }; } setPhase('ready'); } }
    else if (AR.phase === 'ready') { if (!AR.vs && AR.t > 1.3) throwNow(MVd, a, b, L); }
    else if (AR.phase === 'round') { [a, b].forEach(o => { const other = o === a ? b : a; if (o.wait && !other.go && !other.mv && AR.t > .6) { o.wait = false; o.go = true; } });
      if ((AR.t > .9 && !a.mv && !b.mv && !a.go && !b.go && !a.wait && !b.wait) || AR.t > 24) { a.wait = b.wait = false; result(a, b); } }
    else if (AR.phase === 'result') { if (AR.t > (AR.winner ? 3.7 : AR.rw ? 2.6 : 1.9)) { if (!AR.winner) { const sa = AR.score[a.key] || 0, sb = AR.score[b.key] || 0, rw = AR.rw; a.badge = b.badge = null; AR.rw = null; setPhase('ready'); AR.msg = { txt: !rw ? 'Again!' : sa === WIN_AT - 1 && sb === WIN_AT - 1 ? 'Final round!' : 'Round ' + (sa + sb + 1) + '!', t: 0, dur: 1.2 }; } else next(L); } }
    else if (AR.phase === 'exit') { if (there(a) || AR.t > 5.5) { AR.outT += dt; if (AR.outT > 1 || AR.t > 6.5) { AR.winner = null; setPhase('gather'); } } } }      // …and comes back in
  function throwNow(MVd, a, b, L) { AR.vs = null; const pickT = o => { const c = THROWS.filter(x => x !== o.lastTh); return c[Math.floor(Math.random() * c.length)]; }, f = AR.force; let ta = f ? f[0] : pickT(a), tb = f ? f[1] : pickT(b); AR.force = null;      // Jam 52efdf87: never the same throw (= same move) twice in a row
    if (AR.dr >= 2 && ta === tb && !f) { const c = THROWS.filter(x => x !== ta && x !== b.lastTh); tb = c[Math.floor(Math.random() * c.length)]; }      // a third draw in a row would drag: someone wins
    AR.ta = ta; AR.tb = tb; const first = AR.round % 2 ? b : a;      // 17 Dec 2026: they take turns, one ultimate at a time, so each name can be read
    [[a, ta], [b, tb]].forEach(([o, th]) => { o.badge = th; o.lastTh = th; o.goMove = MVd.rps(o.r, th); o.go = o === first; o.wait = o !== first; o.mode = 'idle'; o.dir = o.ar.face; });
    L.forEach(o => { if (o === a || o === b || Math.random() > .55) return; const fav = Math.random() < .5 ? a : b; o.say = { txt: Math.random() < .5 && MVd.catchOf ? MVd.catchOf(o.r) : 'Go ' + nm(fav) + '!', t: -(.2 + Math.random() * 1.1) }; });
    AR.round++; setPhase('round'); }
  function result(a, b) { const ta = AR.ta, tb = AR.tb; a.badge = ta; b.badge = tb; AR.sideA = a.x <= b.x ? -1 : 1;      // Instant Transmission can swap their sides
    if (ta === tb) { AR.winner = null; AR.rw = null; AR.dr++; AR.msg = { txt: RPS[ta] + ' vs ' + RPS[tb] + ' · draw!', t: 0, dur: 1.8 }; AR.results.push({ a: nm(a), b: nm(b), ta, tb, w: null }); setPhase('result'); return; }
    const w = BEATS[ta] === tb ? a : b, l = w === a ? b : a, tw = w === a ? ta : tb, tl = w === a ? tb : ta; AR.dr = 0; const sw = AR.score[w.key] = (AR.score[w.key] || 0) + 1, sl = AR.score[l.key] || 0, done = sw >= WIN_AT; w.hop = 1; l.ko = done ? 1.6 : .9;
    if (done) { AR.winner = w; AR.loser = l; AR.rw = null; AR.msg = null; AR.win = { w, l, sw, sl, t: 0, dur: 3.5 }; } else { AR.winner = null; AR.rw = w; AR.msg = { txt: RPS[tw] + ' beats ' + RPS[tl] + ' · ' + nm(w) + ' takes the round · ' + sw + '–' + sl, t: 0, dur: 2.4 }; }
    AR.results.push({ a: nm(a), b: nm(b), ta, tb, w: nm(w), score: (AR.score[a.key] || 0) + '-' + (AR.score[b.key] || 0), match: done ? nm(w) : null }); if (AR.results.length > 50) AR.results.shift();
    AR.last[a.key] = AR.last[b.key] = t; setPhase('result'); }
  function next(L) { const w = AR.winner, l = AR.loser, ch = longestWaiting(L, [w, l]) || l;      // the loser joins the crowd; whoever has waited longest steps in
    w.badge = l.badge = null; AR.a = w; AR.b = ch; AR.round = 0; AR.outT = 0; AR.score = {}; AR.dr = 0; AR.rw = null; AR.sideA = w.x <= (ch === l ? l.x : AR.cx) ? -1 : 1; setPhase('exit'); }
  function crowd(C) { const key = C.map(o => o.key).sort().join(','), base = AR.base, cx = AR.cx, g = AR.gap;
    /* Jam 44822a2a: no two characters may ever overlap. A spot is free only if it sits a full character width from every other spot,
       or a full character height in front of / behind it; the ring and the winner's step-out spot stay clear. Spots are fixed for this ring, so nobody shuffles. */
    const gk = [Math.round(cx), Math.round(base), Math.round(g), AR.d, Math.round(bL), Math.round(bR), W, H, C.length].join(',');
    if (AR.spotsKey !== gk) { AR.spotsKey = gk; AR.crowdKey = ''; AR.spots = [];
      for (let f = 1; f > .4 && AR.spots.length < C.length; f -= .12) { const sx = base * 136 / 188 * 1.12 * f, sy = base * 1.02 * f, hit = (p, q) => Math.abs(p.x - q.x) < sx && Math.abs(feetY(p.d) - feetY(q.d)) < sy, spots = [];
        const keep = [-1, 1].map(sd => ({ x: cx + sd * g, d: AR.d })).concat([-1, 1].map(sd => ({ x: cx + sd * (g + base * 1.5), d: AR.d }))), cand = [];
        for (let d = .02; d <= .845; d += .07) { const [l, r] = lane(d, base * .16); for (let x = l + ((cx - l) % (sx / 2)); x <= r; x += sx / 2) cand.push({ x, d, cost: Math.abs(x - cx) / base + Math.abs(d - AR.d) * 2.2 }); }      /* a dense grid: the packing below keeps only spots that touch nobody */
        const bad = c2 => (Math.abs(feetY(c2.d) - feetY(AR.d)) < sy && Math.abs(c2.x - cx) < g * 1.75 + sx * .5) || keep.some(q => hit(c2, q)) || spots.some(q => hit(c2, q));
        /* Jam b9ebbabb (Cory, 17 Dec 2026): "too crowded down here… have them circle around… space them out". The watchers stand evenly round a wide oval that fills
           the ground (top to bottom of where they may stand, side to side). Each next watcher takes the free spot on the oval farthest from everyone already
           placed (the fighters included), so they spread evenly. Anyone the oval can't hold goes to the free spot closest to the oval, never into a block by the fight. */
        const fy = (feetY(.02) + feetY(.845)) / 2, ry = (feetY(.845) - feetY(.02)) / 2, [l0, r0] = lane(AR.d, base * .16), rx = Math.max(g * 1.75 + sx, Math.min(cx - l0, r0 - cx) - sx * .45);
        const off = c2 => Math.abs(Math.hypot((c2.x - cx) / rx, (feetY(c2.d) - fy) / ry) - 1), far = (p, q) => Math.hypot((p.x - q.x) / rx, (feetY(p.d) - feetY(q.d)) / ry), onOval = cand.filter(c2 => { const r = Math.hypot((c2.x - cx) / rx, (feetY(c2.d) - fy) / ry); return r > .8 && r < 1.12 && c2.x > bL + sx * .7 && c2.x < bR - sx * .7; });      /* name tags stay inside the window */
        while (spots.length < C.length) { let best = null, bv = -Infinity; for (const c2 of onOval) { if (bad(c2)) continue; let v = Infinity; for (const q of spots.concat(keep)) v = Math.min(v, far(c2, q)); v -= off(c2) * .5; if (v > bv) { bv = v; best = c2; } } if (!best) break; spots.push({ x: best.x, d: best.d }); }
        cand.sort((p, q) => off(p) - off(q) || p.cost - q.cost); for (const c2 of cand) { if (spots.length >= C.length) break; if (bad(c2)) continue; spots.push({ x: c2.x, d: c2.d }); }
        AR.spots = spots; } }      /* only a tiny window shrinks the gaps */
    const spots = AR.spots.slice(); for (let j = 0; spots.length < C.length; j++) spots.push(spots[j % Math.max(1, AR.spots.length)] || { x: cx, d: .02 });
    if (key !== AR.crowdKey) { AR.crowdKey = key; const free = spots.map((sp, i) => i), pairs = []; AR.spot = {};      // hand out the spots, nearest first, so nobody crosses the ring
      C.forEach(o => free.forEach(i => pairs.push([Math.abs(spots[i].x - o.x) + Math.abs(spots[i].d - o.d) * base * 2 + i * .01, o.key, i]))); pairs.sort((x, y) => x[0] - y[0]);
      const used = new Set(), done = new Set(); pairs.forEach(([, k, i]) => { if (used.has(i) || done.has(k)) return; used.add(i); done.add(k); AR.spot[k] = i; }); }
    C.forEach(o => { const sp = spots[AR.spot[o.key]] || spots[0]; o.ar = { x: sp.x, d: sp.d, face: sp.x < cx ? 1 : -1, run: false, role: 'watch' }; if (o.badge) o.badge = null; }); }
  function ringFloor() { const y = feetY(AR.d), x = AR.cx + nearOff, rx = AR.gap * 1.75, ry = Math.max(10, AR.base * .16); ctx.save(); ctx.setLineDash([10, 8]); ctx.lineWidth = 2.5; ctx.strokeStyle = hexA('#ffd23e', .75); ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = hexA('#ffd23e', .08); ctx.fill(); ctx.restore(); }
  function ringCall(dt) { vsCard(dt); scoreBoard(); winCard(dt); const m = AR.msg; if (!m) return; m.t += dt; if (m.t > m.dur) { AR.msg = null; return; } const k = Math.min(1, m.t * 8), y = feetY(AR.d) - AR.base * 1.5;
    ctx.save(); ctx.globalAlpha = Math.min(1, (m.dur - m.t) * 5); bubble(AR.cx + nearOff, y - (1 - k) * 12, m.txt, '#ffd23e', '#2a1a00', 16); ctx.restore(); }
  /* Jam 44822a2a: "as people come in, cool graphics: Luffy versus Itadori". Two name plates slam in from the sides with each fighter's portrait, a big VS pops in the middle with a flash */
  /* REAL ANIME PICTURES on the VS and WINS cards (Cory, 23 Dec 2026, Jam 01d2c71b): each fighter's own picture from their anime, looked up once on AniList
     (public GraphQL API, open CORS) by anime title + character name, cached in localStorage 'tokyo-art' {"Name|Anime": url | ""}. Nothing is stored in the repo.
     art(r) returns a loaded Image or null; until then (or if nothing matched) the cards keep drawing the chibi sprite. Misses retry after a day. */
  const ART = {}, ART_KEY = 'tokyo-art', ART_Q = 'query($s:String){Page(perPage:3){media(search:$s,type:ANIME,sort:SEARCH_MATCH){title{romaji english} characters(perPage:50,sort:[ROLE,FAVOURITES_DESC]){nodes{name{full alternative} image{large}}}}}}', ART_C = 'query($s:String){Page(perPage:8){characters(search:$s,sort:FAVOURITES_DESC){name{full alternative} image{large} media(perPage:4){nodes{title{romaji english}}}}}}';
  function artCache() { try { return JSON.parse(localStorage.getItem(ART_KEY) || '{}') || {}; } catch (e) { return {}; } }
  function artNorm(x) { return String(x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ou/g, 'o').replace(/uu/g, 'u').replace(/[^a-z0-9]/g, ''); }
  function artHit(c, name) { const want = artNorm(name), all = [c.name.full].concat(c.name.alternative || []).filter(Boolean); if (!want) return false; return all.some(n => artNorm(n) === want || String(n).split(/[\s,.\-]+/).some(t => artNorm(t) === want)) || (name.includes(' ') && all.some(n => name.split(/\s+/).every(t => artNorm(n).includes(artNorm(t))))); }
  async function artGql(query, s) { const res = await fetch('https://graphql.anilist.co', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ query, variables: { s } }) }); if (!res.ok) throw new Error('anilist ' + res.status); return (await res.json()).data; }
  async function artFind(r) { const name = r.name || '', anime = r.anime || '';
    if (anime) { const d = await artGql(ART_Q, anime); for (const m of (d && d.Page && d.Page.media) || []) { const c = ((m.characters && m.characters.nodes) || []).find(c => artHit(c, name)); if (c && c.image && c.image.large) return c.image.large; } }
    const d = await artGql(ART_C, name), list = ((d && d.Page && d.Page.characters) || []).filter(c => artHit(c, name) && c.image && c.image.large), an = artNorm(anime);
    const inAnime = c => ((c.media && c.media.nodes) || []).some(m => [m.title.romaji, m.title.english].some(tt => { const n = artNorm(tt); return n && an && (n.includes(an) || an.includes(n)); }));
    const c = list.find(inAnime) || (anime ? null : list[0]); return c ? c.image.large : ''; }
  function artLoad(k, url) { const im = new Image(); im.crossOrigin = 'anonymous'; im.onload = () => { ART[k].im = im; }; im.onerror = () => { ART[k].im = null; }; im.src = url; }
  function art(r) { if (!r || !r.name || r.img) return null; const k = r.name + '|' + (r.anime || ''); let a = ART[k];
    if (!a) { a = ART[k] = { im: null }; const hit = artCache()[k];
      if (typeof hit === 'string' && hit) artLoad(k, hit);
      else if (!(hit && hit.miss && Date.now() - hit.miss < 864e5)) artFind(r).then(url => { const c = artCache(); c[k] = url || { miss: Date.now() }; try { localStorage.setItem(ART_KEY, JSON.stringify(c)); } catch (e) {} if (url) artLoad(k, url); }).catch(() => { setTimeout(() => { delete ART[k]; }, 60000); }); }
    return a.im && a.im.complete && a.im.naturalWidth ? a.im : null; }
  function artDraw(im, x, y, w, h, fy) { const nw = im.naturalWidth, nh = im.naturalHeight, ar = w / h; let sw = nw, sh = nw / ar; if (sh > nh) { sh = nh; sw = nh * ar; } const sx = (nw - sw) / 2, sy = Math.max(0, Math.min(nh - sh, nh * (fy || 0))); ctx.drawImage(im, sx, sy, sw, sh, x, y, w, h); }
  /* Jam 52efdf87 ("the pictures aren't centered, some are cut off, make it centered and viewable"): the WHOLE picture in a straight gold frame,
     sized to the picture's own shape (AniList portraits are ~2:3), centered on (cx, cy); nothing is clipped by the slanted plate any more */
  function artAspect(im) { return Math.max(.55, Math.min(1.1, im.naturalWidth / im.naturalHeight)); }
  function artFrame(im, cx, cy, fh, col) { const fw = fh * artAspect(im), x = cx - fw / 2, y = cy - fh / 2; ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = 14; ctx.fillStyle = '#ffd23e'; rr(ctx, x - 5, y - 5, fw + 10, fh + 10, 9); ctx.fill(); ctx.shadowBlur = 0;
    ctx.fillStyle = '#fffaf0'; rr(ctx, x - 2, y - 2, fw + 4, fh + 4, 7); ctx.fill(); rr(ctx, x, y, fw, fh, 6); ctx.clip(); ctx.fillStyle = hexA(col || '#2a1a3a', .9); ctx.fillRect(x, y, fw, fh); artDraw(im, x, y, fw, fh, .1); ctx.restore(); return fw; }
  window.TK_ART = { art, find: artFind, cache: artCache, mem: ART };
  function vsCard(dt) { const v = AR.vs; if (!v) return; v.t += dt; if (v.t > v.dur) { AR.vs = null; return; }
    const ease = p => 1 - Math.pow(1 - Math.min(1, Math.max(0, p)), 3), k = ease(v.t / .42), out = Math.min(1, (v.dur - v.t) / .35), Lf = v.a.x <= v.b.x ? v.a : v.b, Rf = Lf === v.a ? v.b : v.a;
    const cx = AR.cx + nearOff, pw = Math.max(170, Math.min(W * .27, 260)), ph = Math.max(74, Math.min(100, H * .12)), sk = ph * .28, cy = Math.max(ph * .5 + 64, feetY(AR.d) - AR.base * 1.5 - ph * .55);
    ctx.save(); ctx.globalAlpha = out;
    const bw = (pw * 2 + 120) * k; ctx.fillStyle = 'rgba(12,6,24,.55)'; ctx.beginPath(); ctx.moveTo(cx - bw / 2 + sk, cy - ph * .62); ctx.lineTo(cx + bw / 2 + sk, cy - ph * .62); ctx.lineTo(cx + bw / 2 - sk, cy + ph * .62); ctx.lineTo(cx - bw / 2 - sk, cy + ph * .62); ctx.closePath(); ctx.fill();
    if (v.t < .6) { ctx.strokeStyle = 'rgba(255,255,255,' + (.6 * (1 - v.t / .6)) + ')'; ctx.lineWidth = 2; for (let n = 0; n < 9; n++) { const yy = cy - ph * .55 + n * ph * 1.1 / 8, len = 60 + (n * 37) % 90, xx = cx + ((n % 2 ? 1 : -1) * (1 - k) * W * .5) + ((n * 53) % 140 - 70); ctx.beginPath(); ctx.moveTo(xx - len, yy); ctx.lineTo(xx + len, yy); ctx.stroke(); } }
    const plate = (o, sd) => { const r = o.r, col = r.aura || '#ff4fd8', x0 = cx + sd * (pw / 2 + 42) + sd * (1 - k) * W * .7, l = x0 - pw / 2, rt = x0 + pw / 2, top = cy - ph / 2, bot = cy + ph / 2;
      ctx.save(); ctx.beginPath(); ctx.moveTo(l + sk, top); ctx.lineTo(rt + sk, top); ctx.lineTo(rt - sk, bot); ctx.lineTo(l - sk, bot); ctx.closePath();
      const gr = ctx.createLinearGradient(sd < 0 ? l : rt, top, sd < 0 ? rt : l, bot); gr.addColorStop(0, hexA(col, .95)); gr.addColorStop(1, 'rgba(20,10,30,.95)'); ctx.fillStyle = gr;
      ctx.shadowColor = col; ctx.shadowBlur = 22; ctx.fill(); ctx.shadowBlur = 0; ctx.lineWidth = 3; ctx.strokeStyle = '#fffaf0'; ctx.stroke(); ctx.clip();
      const pic = art(r);
      const im = pic ? null : sprite(r).stand; if (im && im.complete && im.naturalWidth) { const ih = ph * 2.1, iw = ih * 136 / 188, px = sd < 0 ? l + sk * .2 : rt - sk * .2 - iw, py = top - ph * .06; ctx.save(); if (sd > 0) { ctx.translate(px + iw / 2, 0); ctx.scale(-1, 1); ctx.translate(-(px + iw / 2), 0); } ctx.drawImage(im, px, py, iw, ih); ctx.restore(); }
      const tx = sd < 0 ? rt - sk - 10 : l + sk + 10; ctx.textAlign = sd < 0 ? 'right' : 'left'; ctx.textBaseline = 'alphabetic'; ctx.lineJoin = 'round';
      ctx.font = `italic 900 ${Math.round(ph * .3)}px system-ui, -apple-system, sans-serif`; ctx.lineWidth = 5; ctx.strokeStyle = '#1a0c06'; ctx.strokeText(r.name.toUpperCase(), tx, cy + ph * .04); ctx.fillStyle = '#ffffff'; ctx.fillText(r.name.toUpperCase(), tx, cy + ph * .04);
      ctx.font = `800 ${Math.round(ph * .15)}px system-ui, -apple-system, sans-serif`; ctx.fillStyle = 'rgba(255,250,240,.85)'; ctx.fillText(r.anime || '', tx - sd * sk * .35, cy + ph * .3); ctx.restore();
      if (pic) { const fh = ph * 1.45, fw = fh * artAspect(pic), edge = sd < 0 ? l + ph * .35 : rt - ph * .35; artFrame(pic, edge + sd * fw / 2, cy, fh, col); } };
    plate(Lf, -1); plate(Rf, 1);
    const vt = v.t - .3; if (vt > 0) { const pop = 1 + 1.6 * (1 - ease(vt / .28)), fs = ph * .95;
      if (vt < .5) { ctx.strokeStyle = 'rgba(255,240,170,' + (1 - vt / .5) + ')'; ctx.lineWidth = 6 * (1 - vt / .5) + 1; ctx.beginPath(); ctx.arc(cx, cy, ph * (.4 + vt * 2.4), 0, Math.PI * 2); ctx.stroke(); ctx.fillStyle = 'rgba(255,255,255,' + (.35 * (1 - vt / .5)) + ')'; ctx.fillRect(cx - W, cy - ph * .62, W * 2, ph * 1.24); }
      if (Math.floor(t * 14) % 3 === 0) { ctx.strokeStyle = '#fff6a0'; ctx.lineWidth = 2.2; for (let n = 0; n < 3; n++) { const ang = n * 2.1 + Math.floor(t * 14), r0 = fs * .55; let lx = cx + Math.cos(ang) * r0, ly = cy + Math.sin(ang) * r0 * .7; ctx.beginPath(); ctx.moveTo(lx, ly); for (let q = 0; q < 3; q++) { lx += Math.cos(ang) * fs * .14 + Math.sin(t * 90 + q + n) * 6; ly += Math.sin(ang) * fs * .1 + Math.cos(t * 70 + q) * 6; ctx.lineTo(lx, ly); } ctx.stroke(); } }
      ctx.save(); ctx.translate(cx, cy); ctx.scale(pop, pop); ctx.rotate(-.08); ctx.font = `italic 900 ${Math.round(fs)}px system-ui, -apple-system, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
      ctx.lineWidth = 10; ctx.strokeStyle = '#2a1200'; ctx.strokeText('VS', 0, 2); const vg = ctx.createLinearGradient(0, -fs * .45, 0, fs * .45); vg.addColorStop(0, '#fff6a0'); vg.addColorStop(.5, '#ffd23e'); vg.addColorStop(1, '#ff7a1a'); ctx.fillStyle = vg; ctx.shadowColor = '#ffb000'; ctx.shadowBlur = 24; ctx.fillText('VS', 0, 2); ctx.restore(); }
    ctx.restore(); }
  /* best-of-three score between the two fighters (Jam 701b48e4): ● = a round won, ○ = still to win */
  function scoreBoard() { const a = AR.a, b = AR.b; if (!a || !b || AR.vs || AR.win || !/^(ready|round|result)$/.test(AR.phase)) return;
    const Lf = a.x <= b.x ? a : b, Rf = Lf === a ? b : a, pip = o => { const n = Math.min(WIN_AT, AR.score[o.key] || 0); return '●'.repeat(n) + '○'.repeat(WIN_AT - n); };
    ctx.save(); ctx.globalAlpha = .92; bubble(AR.cx + nearOff, feetY(AR.d) - AR.base * .42, nm(Lf) + '  ' + pip(Lf) + '   ' + pip(Rf) + '  ' + nm(Rf), 'rgba(20,10,34,.82)', '#ffe27a', 13); ctx.restore(); }
  /* Jam 701b48e4: "just like this cool versus, I want the win to look cool like that too: Goku wins, and a big square with his face on it".
     A gold-framed square portrait slams in over spinning light rays, the name + WINS! pops under it, confetti falls, then the winner steps out as before */
  function winCard(dt) { const v = AR.win; if (!v) return; v.t += dt; if (v.t > v.dur) { AR.win = null; return; }
    const ease = p => 1 - Math.pow(1 - Math.min(1, Math.max(0, p)), 3), r = v.w.r, col = r.aura || '#ff4fd8', out = Math.min(1, (v.dur - v.t) / .35), k = ease(v.t / .38);
    const cx = AR.cx + nearOff, S = Math.max(118, Math.min(210, H * .26)), cy = Math.max(S / 2 + 66, feetY(AR.d) - AR.base * 1.2 - S * .5 - 56);
    ctx.save(); ctx.globalAlpha = out;
    ctx.fillStyle = 'rgba(12,6,24,' + (.5 * k) + ')'; ctx.fillRect(0, cy - S * .5 - 30, W, S + 128);
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(t * .5); for (let n = 0; n < 16; n++) { ctx.rotate(Math.PI / 8); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-S * .13, -S * 1.25 * k); ctx.lineTo(S * .13, -S * 1.25 * k); ctx.closePath(); ctx.fillStyle = n % 2 ? 'rgba(255,214,62,.26)' : hexA(col, .24); ctx.fill(); } ctx.restore();
    const pic = art(r), FH = pic ? S * 1.12 : S, FW = pic ? FH * artAspect(pic) : S;      // Jam 52efdf87: the whole picture, frame shaped like it
    const sc = 1 + 1.3 * (1 - k), rot = -.07 * k; ctx.save(); ctx.translate(cx, cy); ctx.scale(sc, sc); ctx.rotate(rot);
    ctx.shadowColor = '#ffc400'; ctx.shadowBlur = 34; ctx.fillStyle = '#ffd23e'; rr(ctx, -FW / 2 - 8, -FH / 2 - 8, FW + 16, FH + 16, 16); ctx.fill(); ctx.shadowBlur = 0;
    ctx.fillStyle = '#fffaf0'; rr(ctx, -FW / 2 - 3, -FH / 2 - 3, FW + 6, FH + 6, 12); ctx.fill();
    rr(ctx, -FW / 2, -FH / 2, FW, FH, 10); ctx.save(); ctx.clip(); const bg = ctx.createRadialGradient(0, S * .1, S * .1, 0, 0, S * .8); bg.addColorStop(0, hexA(col, .95)); bg.addColorStop(1, '#1a0c2e'); ctx.fillStyle = bg; ctx.fillRect(-FW / 2, -FH / 2, FW, FH);
    if (pic) artDraw(pic, -FW / 2, -FH / 2, FW, FH, .1);
    const im = pic ? null : sprite(r).stand; if (im && im.complete && im.naturalWidth) { const nw = im.naturalWidth, nh = im.naturalHeight || nw * 188 / 136, sw = nw * .78, sx = (nw - sw) / 2, sy = nh * .01; ctx.drawImage(im, sx, sy, sw, sw, -S / 2, -S / 2 + S * .04, S, S); }
    if (v.t < .45) { ctx.fillStyle = 'rgba(255,255,255,' + (1 - v.t / .45) + ')'; ctx.fillRect(-FW / 2, -FH / 2, FW, FH); }
    ctx.restore(); ctx.restore();
    const vt = v.t - .32; if (vt > 0) { const pop = 1 + 1.4 * (1 - ease(vt / .26)), fs = Math.max(30, Math.min(56, S * .3)), ty = cy + FH / 2 + fs * .78;
      ctx.save(); ctx.translate(cx, ty); ctx.scale(pop, pop); ctx.rotate(-.05); ctx.font = `italic 900 ${Math.round(fs)}px system-ui, -apple-system, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
      const txt = r.name.toUpperCase() + ' WINS!'; ctx.lineWidth = 10; ctx.strokeStyle = '#2a1200'; ctx.strokeText(txt, 0, 0); const g = ctx.createLinearGradient(0, -fs * .45, 0, fs * .45); g.addColorStop(0, '#fff6a0'); g.addColorStop(.5, '#ffd23e'); g.addColorStop(1, '#ff7a1a'); ctx.fillStyle = g; ctx.shadowColor = '#ffb000'; ctx.shadowBlur = 22; ctx.fillText(txt, 0, 0); ctx.shadowBlur = 0;
      ctx.font = `800 ${Math.round(fs * .3)}px system-ui, -apple-system, sans-serif`; ctx.fillStyle = 'rgba(255,250,240,.92)'; ctx.fillText((r.anime ? r.anime + '  ·  ' : '') + v.sw + '–' + v.sl + ' vs ' + nm(v.l), 0, fs * .72); ctx.restore(); }
    const cols = ['#ffd23e', '#ff4fd8', '#4fd8ff', '#7dff6a', '#ffffff', col]; for (let n = 0; n < 46; n++) { const sx = (n * 0.6180339) % 1, x = cx + (sx - .5) * Math.min(W, S * 5), sp = 90 + (n * 37) % 120, y = cy - S * .9 + ((v.t * sp + n * 23) % (S * 2.4)), a2 = v.t * 4 + n; ctx.save(); ctx.translate(x, y); ctx.rotate(a2); ctx.fillStyle = cols[n % cols.length]; ctx.globalAlpha = out * Math.min(1, v.t * 3); ctx.fillRect(-4, -2, 8, 4); ctx.restore(); }
    ctx.restore(); }
  /* special moves take turns (Cory, 11 Dec 2026): every 5 s the next hero in line does theirs, and everyone else shouts their catchphrase back */
  const TURN = window.TK_TURN = { t: 2, last: '', seen: [], list: [] };
  function turns(dt) { const MV = window.TK_MOVES; TURN.list = TURN.seen; TURN.seen = []; if (!MV || AR.on || RALLY.on || MODE.v === 'walk') return; TURN.t -= dt;      /* no special moves while they circle Goku, or in 🚶 Walk around */ if (TURN.t > 0 || !TURN.list.length) return; TURN.t = MV.EVERY;
    const L = TURN.list.slice().sort((a, b) => a.key < b.key ? -1 : a.key > b.key ? 1 : 0), i = L.findIndex(o => o.key > TURN.last), who = L[i < 0 ? 0 : i]; TURN.last = who.key; who.go = true;
    L.forEach((o, k) => { if (o !== who) o.say = { txt: MV.catchOf ? MV.catchOf(o.r, who.r) : 'Whoa!', t: -(.55 + Math.random() * .9) }; }); }
  function frame(now) { requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000); last = now; t += dt;
    away = B.classList.contains('wb') || B.classList.contains('beside') ? away + dt : 0; if (away > .8) return;
    plan(); arena(dt); turns(dt); smx += (mx - smx) * .05; nearOff = -smx * 22;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.drawImage(far, -FARX - smx * 60, -my * 6, W + FARX * 2, H); ctx.drawImage(near, -NEARX + nearOff, 0, W + NEARX * 2, H);
    /* a sign that flickers now and then */
    flickNext -= dt; if (flickNext <= 0 && signs.length) { flick = { s: signs[Math.floor(Math.random() * signs.length)], left: .25 + Math.random() * .5 }; flickNext = 2 + Math.random() * 5; }
    if (flick) { flick.left -= dt; if (Math.sin(t * 60) > 0) { const s = flick.s; ctx.fillStyle = '#05040cc0'; ctx.fillRect(s.x - NEARX + nearOff, s.y, s.w, s.h); } if (flick.left <= 0) flick = null; }
    /* the frog's place: the ramen shop's lantern says Ask Claude when the cursor is on it */
    /* prototypes on the walls (no chat holds them) */
    cards.length = 0; const wallW = Math.max(130, Math.min(210, W * .12)); let wk = 0;
    F.forEach((f, i) => { if (UI.famAway && UI.famAway(f)) return; const c = live().find(x => x.fam === f.id); if (c) return; const x = W - 60 - wallW - wk * (wallW + 40) + nearOff * .8, y = H * .2 + (wk % 2) * 14; if (x < 20) return; drawCard(i, x, y, wallW, '#2ef2ff', hover && hover.fam === i, f.name, true); wk++; });
    /* the characters */
    if (AR.on) ringFloor(); spread(dt); const front = o => o.d + (o.alt > .5 ? 10 : 0) + (isUsagi(o.r) ? 20 : 0), all = Object.keys(slots).map(k => slots[k]).sort((a, b) => front(a) - front(b));      /* Usagi always in front */ BUBS.length = 0; all.forEach(o => drawChar(o, dt)); if (AR.on) ringCall(dt); all.forEach(o => { o.mvBox = null; }); all.forEach(o => { if (o.mvTxt && !o.gone) moveTxt(o, all); }); if (window.TK_SB) window.TK_SB.after(ctx, dt, t, W, H); Object.keys(slots).forEach(k => { if (slots[k].gone && slots[k].s < .02) delete slots[k]; });
    /* prototypes floating over their chat's character */
    order.forEach(o => { if (!o.c || !o.c.fam || !o.rect) return; const i = F.findIndex(f => f.id === o.c.fam); if (i < 0 || (UI.famAway && UI.famAway(F[i]))) return; const w = Math.max(74, Math.min(118, o.base * .8)), h = w * 10 / 16; o.cx += (o.head[0] - o.cx) * Math.min(1, dt * 5); const ty = o.rect.y - h - 26 + Math.sin(t * .8 + o.seed) * 3; o.cy = o.cy ? o.cy + (ty - o.cy) * Math.min(1, dt * 5) : ty; const x = o.cx - w / 2, y = o.cy; drawCard(i, x, y, w, o.r.aura || '#ff4fd8', hover && (hover.fam === i || hover.slot === o), F[i].name, false); });
    /* a car going by on the road */
    carNext -= dt; if (!car && carNext <= 0 && !SC() && !PAINTED) { const dir = Math.random() < .5 ? 1 : -1; car = { dir, x: dir > 0 ? -260 : W + 260, v: 260 + Math.random() * 180, col: ['#1a1a2a', '#2a1520', '#e8e8f0', '#102030'][Math.floor(Math.random() * 4)] }; }
    if (car) { car.x += car.v * car.dir * dt; const cy = yR + (H - yR) * .28, cw = 210, ch = Math.max(26, (H - yR) * .5); ctx.save(); const hl = car.dir > 0 ? car.x + cw / 2 : car.x - cw / 2, beam = ctx.createLinearGradient(hl, 0, hl + car.dir * 260, 0); beam.addColorStop(0, '#fff6d0aa'); beam.addColorStop(1, '#fff6d000'); ctx.fillStyle = beam; ctx.beginPath(); ctx.moveTo(hl, cy + ch * .4); ctx.lineTo(hl + car.dir * 260, cy + ch * .1); ctx.lineTo(hl + car.dir * 260, cy + ch * 1.1); ctx.closePath(); ctx.fill();
      ctx.fillStyle = car.col; rr(ctx, car.x - cw / 2, cy + ch * .3, cw, ch * .7, 10); ctx.fill(); rr(ctx, car.x - cw * .3, cy, cw * .55, ch * .5, 10); ctx.fill(); ctx.fillStyle = '#9ad4ff55'; rr(ctx, car.x - cw * .26, cy + 4, cw * .47, ch * .3, 6); ctx.fill();
      ctx.fillStyle = '#fff6d0'; ctx.shadowColor = '#fff6d0'; ctx.shadowBlur = 14; ctx.fillRect(hl - car.dir * 8, cy + ch * .42, 8, 5); ctx.fillStyle = '#ff2a2a'; ctx.shadowColor = '#ff2a2a'; const tl = car.dir > 0 ? car.x - cw / 2 : car.x + cw / 2; ctx.fillRect(tl - (car.dir > 0 ? 0 : 6), cy + ch * .42, 6, 5); ctx.restore();
      if (car.x < -400 || car.x > W + 400) { car = null; carNext = 6 + Math.random() * 10; } }
    /* other scenes: sparkles on the water, falling leaves, cursed wisps, gym dust */
    const fx = SC() && SC().fx; if (fx) { ctx.save(); rain.forEach((d, i) => { if (i % 4) return; const ph = (t * .2 * d.v + d.y) % 1;
        if (fx === 'sparkle') { const a = Math.max(0, Math.sin(t * 2.4 * d.v + i)); ctx.globalAlpha = a * .9; ctx.fillStyle = '#fffbe0'; ctx.font = (8 + d.l * .4) + 'px sans-serif'; ctx.fillText('✦', d.x * W, H * .52 + d.y * (yS - H * .52)); }
        else if (fx === 'leaves') { const x = ((d.x + t * .03 * d.v) % 1) * W, y = ph * H; ctx.globalAlpha = .9; ctx.fillStyle = i % 8 ? '#5ac06a' : '#f0b030'; ctx.save(); ctx.translate(x + Math.sin(t + i) * 20, y); ctx.rotate(t * d.v + i); ctx.beginPath(); ctx.ellipse(0, 0, 6, 3, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
        else if (fx === 'wisps') { const x = d.x * W + Math.sin(t * .8 + i) * 18, y = yR - ph * (yR - H * .25); ctx.globalAlpha = (1 - ph) * .7; const gr = ctx.createRadialGradient(x, y, 1, x, y, 10); gr.addColorStop(0, '#d0a0ff'); gr.addColorStop(1, '#6a2aff00'); ctx.fillStyle = gr; ctx.fillRect(x - 10, y - 10, 20, 20); }
        else if (fx === 'bokeh') { const x = d.x * W + Math.sin(t * .15 + i) * 40, y = ((d.y - t * .006 * d.v) % 1 + 1) % 1 * H * .85, R = 6 + d.l * .9, gr = ctx.createRadialGradient(x, y, 0, x, y, R); ctx.globalAlpha = .35 + Math.sin(t * .7 + i) * .2; gr.addColorStop(0, 'rgba(255,240,200,.8)'); gr.addColorStop(1, 'rgba(255,230,170,0)'); ctx.fillStyle = gr; ctx.fillRect(x - R, y - R, R * 2, R * 2); }
        else if (fx === 'dust') { ctx.globalAlpha = .35 + Math.sin(t + i) * .25; ctx.fillStyle = '#fff6d0'; ctx.fillRect(d.x * W + Math.sin(t * .3 + i) * 30, ((d.y + t * .01 * d.v) % 1) * yR, 2, 2); } }); ctx.restore(); }
    /* rain, and its splashes (Tokyo only) */
    if (!fx) { ctx.save(); ctx.strokeStyle = '#a9b8ff'; ctx.lineWidth = 1; rain.forEach(d => { d.y += d.v * dt * 1.1; d.x += dt * .05; if (d.y > 1) { d.y -= 1.05; d.x = Math.random(); if (Math.random() < .5) splash.push({ x: d.x * W, y: yS + Math.random() * (H - yS), a: 1 }); } if (d.x > 1) d.x -= 1; const x = d.x * W, y = d.y * H; ctx.globalAlpha = d.a; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - d.l * .18, y - d.l); ctx.stroke(); });
    ctx.strokeStyle = '#c9d4ff'; for (let k = splash.length - 1; k >= 0; k--) { const s = splash[k]; s.a -= dt * 3; if (s.a <= 0) { splash.splice(k, 1); continue; } ctx.globalAlpha = s.a * .5; ctx.beginPath(); ctx.ellipse(s.x, s.y, (1 - s.a) * 9 + 1, (1 - s.a) * 2.4 + .4, 0, 0, Math.PI * 2); ctx.stroke(); } ctx.restore(); }
    /* a soft vignette */
    { const vg = ctx.createRadialGradient(W / 2, H * .55, Math.min(W, H) * .35, W / 2, H * .55, Math.max(W, H) * .8); vg.addColorStop(0, '#00000000'); vg.addColorStop(1, PAINTED ? (NIGHTP.has(PAINTED) ? '#00000058' : '#5a3a1a26') : SC() && SC().light ? '#5a3a1a30' : SC() && SCENE !== 'shrine' ? '#00000038' : '#000000a0'); ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H); }
    pickTick(); }

  /* ---------- pointing and clicking ---------- */
  let px = -1, py = -1; cv.addEventListener('pointermove', e => { px = e.clientX; py = e.clientY; }); cv.addEventListener('pointerleave', () => { px = py = -1; });
  const inR = (r, x, y, m = 0) => r && x >= r.x - m && x <= r.x + r.w + m && y >= r.y - m && y <= r.y + r.h + m;
  function pickAt(x, y) { if (x < 0) return null;
    for (let i = cards.length - 1; i >= 0; i--) if (inR(cards[i], x, y)) return { fam: i };
    const near1 = order.slice().sort((a, b) => (isUsagi(b.r) - isUsagi(a.r)) || (b.d - a.d)); for (const o of near1) if (!o.gone && (inR(o.rect, x, y) || inR(o.tag, x, y))) return { slot: o };
    if (frogR && inR({ x: frogR.x - NEARX + nearOff, y: frogR.y, w: frogR.w, h: frogR.h }, x, y, 6)) return { frog: true };
    return null; }
  function pickTick() { const h = pickAt(px, py), same = (a, b) => (!a && !b) || (a && b && a.fam === b.fam && a.slot === b.slot && a.frog === b.frog);
    if (!same(h, hover)) { hover = h; cv.style.cursor = h ? 'pointer' : ''; if (h && UI.sfx && !B.classList.contains('wb')) UI.sfx('tick'); if (!h) UI.hide(); }
    if (!hover || menu.classList.contains('on')) return;
    if (hover.fam != null) { const r = cards[hover.fam]; if (r) UI.tip(r.x + r.w / 2, r.y - 8, UI.item('fam', hover.fam)); }
    else if (hover.frog) UI.tip(frogR.x - NEARX + nearOff + frogR.w / 2, frogR.y - 6, UI.item('frog'));
    else if (hover.slot) { const o = hover.slot; if (o.term) UI.tip(o.head[0], o.rect.y - 10, { title: o.term.title, sub: o.term.ask ? '❗ ' + clip(o.term.ask, 170) : o.term.recap ? clip(o.term.recap, 170) : termSub(o.term) });      /* the one thing it needs from him, when it needs something (Jam 70ca1a69) */ else if (o.c) { const k = D.chats.indexOf(o.c); if (k >= 0) UI.tip(o.head[0], o.rect.y - 10, UI.item('chat', k)); } else UI.tip(o.head[0], o.rect.y - 10, { title: o.r.name, sub: o.r.anime + ' · click to start a chat' }); } }
  cv.addEventListener('click', () => { const h = pickAt(px, py); if (!h) return; UI.hide(); if (UI.sfx) UI.sfx('click');
    if (h.fam != null) return UI.open({ kind: 'fam', i: h.fam });
    if (h.frog) return UI.open({ kind: 'frog' });
    if (h.slot.term) return talk(h.slot.term);
    const o = h.slot; if (o.c) return UI.open({ kind: 'chat', id: o.c.id });
    if (window.TK_NEWCARD) return window.TK_NEWCARD(o.r);      // card.js: the Talk card, never the side panel (Cory's Jam efa0103a, 16 Dec 2026)
    pendingChar = o.r.key; const c = UI.newChat({ title: o.r.name, short: o.r.name }); made[c.id] = 1; UI.open({ kind: 'chat', id: c.id }); });
  /* a chat started by clicking a character and then left empty goes away again, so the street does not fill up with blank chats */
  const made = {}; UI.onChat.push(open => { if (open) return; Object.keys(made).forEach(id => { const c = D.chats.find(x => x.id === id); delete made[id]; if (c && c.state === 'idle' && !(c.msgs && c.msgs.length) && !c.queued) { c.state = 'gone'; UI.dropChat(c, false); const k = D.chats.indexOf(c); if (k >= 0) D.chats.splice(k, 1); delete MAP[id]; saveMap(); if (brought[id]) { const j = roster.findIndex(r => r.key === brought[id]); if (j >= 0) { roster.splice(j, 1); saveRoster(); } } } delete brought[id]; }); });
  const brought = {};      // ⌨ Plain Claude chat: the character it brought onto the street leaves again if the chat is closed empty

  /* right-click a character: who they are, open / put away, delete */
  const menu = document.createElement('div'); menu.className = 'tk-menu'; document.body.append(menu); let menuFor = null;
  cv.addEventListener('contextmenu', e => { const h = pickAt(e.clientX, e.clientY); if (!h || !h.slot || !h.slot.c) return; e.preventDefault(); UI.hide(); const c = h.slot.c; menuFor = c;
    menu.innerHTML = nameTag(charOf(MAP[c.id])) + `<b>${esc(c.title)}</b><div class="who">${roster.map(r => `<button type="button" data-who="${esc(r.key)}" title="${esc(r.name)}" aria-pressed="${MAP[c.id] === r.key}">${A.icon(r)}</button>`).join('')}</div>${UI.ctxRows ? UI.ctxRows(c) : ''}<button class="opt del" data-del="1">Delete</button>`;
    menu.style.left = Math.min(e.clientX, innerWidth - 230) + 'px'; menu.style.top = Math.min(e.clientY, innerHeight - 220) + 'px'; menu.classList.add('on'); });
  menu.onclick = e => { const b = e.target.closest('button'); if (!b || !menuFor) return; const c = menuFor;
    if (b.dataset.who) { const other = live().find(x => x !== c && MAP[x.id] === b.dataset.who); if (other) { if (MAP[c.id]) MAP[other.id] = MAP[c.id]; else delete MAP[other.id]; } MAP[c.id] = b.dataset.who; saveMap();      /* taken by another chat: the two swap, never a copy */ menu.querySelectorAll('.who button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); const o = slots[c.id]; if (o) o.pop = 1; UI.rerender(); return; }
    menu.classList.remove('on'); if (b.dataset.ctx !== undefined) { if (!b.disabled && UI.ctxAct) UI.ctxAct(b.dataset.ctx, c); return; }
    if (b.dataset.del) { const go = both => { c.state = 'gone'; UI.dropChat(c, both); delete MAP[c.id]; saveMap(); UI.news(); }; if (c.fam && UI.askDelete) UI.askDelete(c, go); else go(false); } };
  addEventListener('pointerdown', e => { if (!menu.contains(e.target)) menu.classList.remove('on'); });

  /* a Terminal to-do's Talk card (Cory's Jam 70ca1a69, 13 Dec 2026): "I only want to interact in here." Click the character and,
     without leaving Cozeeclaw, see what the window is doing in one line, the ONE thing it needs from you in one line, a few ready
     answers, and a box to type (or 🎤 say) your answer; Send hands it to that window's Claude, which carries on in its own window.
     Claude's last message is underneath, and the old actions (show the window, mark done, close) sit at the bottom. */
  const tdlg = document.createElement('div'); tdlg.className = 'tk-dlg tk-talkdlg'; tdlg.hidden = true; document.body.append(tdlg); let tFor = null, tPoll = null;
  document.head.insertAdjacentHTML('beforeend', `<style>
    .tk-talk { width:min(560px, calc(100vw - 32px)); }
    .tk-talk .nm { display:flex; align-items:center; gap:8px; font-size:13px; color:#d8ceff; } .tk-talk .nm strong { color:#ffd98a; font-size:14px; } .tk-talk .nm svg { width:34px; height:34px; flex:none; }
    .tk-talk h3 { margin:10px 0 4px; font-size:19px; line-height:1.25; }
    .tk-talk .tkt-st { display:inline-block; font-size:11px; font-weight:800; letter-spacing:.8px; text-transform:uppercase; padding:3px 9px; border-radius:999px; background:#ffffff14; color:#b9a8ff; }
    .tk-talk .tkt-st.tkt-need { background:#ff3b4e; color:#fff; } .tk-talk .tkt-st.tkt-ok { background:#1f7a46; color:#d8ffe6; } .tk-talk .tkt-st.tkt-work { background:#3b2a7a; color:#e4dcff; } .tk-talk .tkt-st.tkt-hold { background:#2a2a55; color:#e4dcff; }
    .tk-talk .tkt-row { margin-top:12px; padding:10px 12px; border-radius:14px; background:#ffffff0b; border:1px solid #ffffff14; font-size:14px; line-height:1.45; }
    .tk-talk .tkt-row small { display:block; font-size:11px; font-weight:800; letter-spacing:1.2px; text-transform:uppercase; color:#a99bd6; margin-bottom:3px; }
    .tk-talk .tkt-row.tkt-ask { background:#ff3b4e1c; border-color:#ff3b4e66; font-size:16px; font-weight:700; } .tk-talk .tkt-row.tkt-ask small { color:#ff9aa6; }
    .tk-talk .tkt-row.tkt-wait { opacity:.75; } .tk-talk .tkt-row.tkt-wait::after { content:' …'; }
    .tk-talk .tkt-opts { display:flex; flex-wrap:wrap; gap:7px; margin-top:10px; } .tk-talk .tkt-opts:empty { display:none; }
    .tk-talk .tkt-opts button { all:unset; cursor:pointer; padding:7px 12px; border-radius:999px; border:1px solid #ff7ae0aa; font-size:13px; font-weight:700; color:#ffe1f7; background:#ff4fd814; } .tk-talk .tkt-opts button:hover { background:#ff4fd833; }
    .tk-talk form { display:flex; gap:8px; margin-top:12px; align-items:flex-end; }
    .tk-talk textarea { flex:1; min-width:0; resize:none; min-height:44px; max-height:160px; background:#ffffff0e; border:1px solid #ffffff2a; color:#fff; border-radius:16px; padding:11px 14px; font:600 15px/1.35 var(--body, system-ui); outline:none; } .tk-talk textarea:focus { border-color:#ff7ae0; box-shadow:0 0 0 3px #ff4fd833; }
    .tk-talk .tkt-mic, .tk-talk .tkt-send { all:unset; cursor:pointer; height:44px; border-radius:999px; display:grid; place-items:center; font-weight:800; font-size:15px; flex:none; }
    .tk-talk .tkt-mic { width:44px; background:#ffffff12; border:1px solid #ffffff2a; font-size:19px; } .tk-talk .tkt-mic[aria-pressed=true] { background:#ff3b4e; border-color:#ff3b4e; animation:tkpulse 1s ease-in-out infinite; } @keyframes tkpulse { 50% { box-shadow:0 0 0 6px #ff3b4e44; } }
    .tk-talk .tkt-send { padding:0 18px; background:linear-gradient(#ff5fd9, #c23bd8); color:#fff; } .tk-talk .tkt-send[disabled] { opacity:.45; cursor:default; }
    .tk-talk .tkt-msg { min-height:18px; margin-top:8px; font-size:13px; color:#e4dcff; } .tk-talk .tkt-msg.tkt-err { color:#ff9ab8; }
    .tk-talk details { margin-top:12px; } .tk-talk summary { cursor:pointer; font-size:12px; font-weight:800; letter-spacing:1.2px; text-transform:uppercase; color:#b9a8ff; }
    .tk-talk .tkt-said { margin-top:8px; max-height:240px; overflow:auto; white-space:pre-wrap; font-size:13px; line-height:1.45; color:#ddd5ff; background:#0000002a; border-radius:12px; padding:10px 12px; }
    .tk-talk footer { display:flex; flex-wrap:wrap; gap:6px; margin-top:14px; border-top:1px solid #ffffff14; padding-top:12px; }
    .tk-talk footer button { all:unset; cursor:pointer; font-size:13px; font-weight:700; padding:7px 11px; border-radius:10px; background:#ffffff0c; } .tk-talk footer button:hover { background:#ff4fd822; } .tk-talk footer button.tkt-del { color:#ff7a8a; margin-left:auto; }
    .tk-find .tkt-res { margin-top:12px; display:flex; flex-direction:column; gap:6px; max-height:min(60vh, 520px); overflow:auto; }
    .tk-find .tkt-res button { all:unset; cursor:pointer; display:flex; gap:10px; align-items:flex-start; padding:9px 10px; border-radius:14px; background:#ffffff08; border:1px solid #ffffff12; } .tk-find .tkt-res button:hover, .tk-find .tkt-res button.tkt-on { background:#ff4fd81f; border-color:#ff7ae077; }
    .tk-find .tkt-res svg { width:34px; height:34px; flex:none; border-radius:50%; background:#2a2050; } .tk-find .tkt-res b { display:block; font-size:14px; } .tk-find .tkt-res small { display:block; font-size:12px; color:#c9bdf5; line-height:1.4; margin-top:2px; } .tk-find .tkt-res mark { background:#ff4fd855; color:#fff; border-radius:3px; padding:0 1px; }
    .tkc .tkc-row { display:flex; gap:10px; align-items:flex-start; padding:9px 10px; border-radius:14px; background:#ffffff08; border:1px solid #ffffff12; } .tkc .tkc-row em { display:flex; gap:6px; margin-top:7px; font-style:normal; }
    .tkc .tkc-row em button { all:unset; cursor:pointer; font-size:12px; font-weight:700; padding:5px 10px; border-radius:999px; background:#ffffff14; color:#e4dcff; } .tkc .tkc-row em button.tkc-ok { background:#1f7a46; color:#d8ffe6; } .tkc .tkc-row em button:disabled { opacity:.6; cursor:default; }
    .tk-find .tkt-res i { font-style:normal; font-size:10px; font-weight:800; letter-spacing:.8px; text-transform:uppercase; margin-left:6px; padding:2px 7px; border-radius:999px; background:#ffffff14; color:#b9a8ff; vertical-align:2px; } .tk-find .tkt-res i.tkt-need { background:#ff3b4e; color:#fff; }
  </style>`);
  const termBadge = w => termSent(w) ? ['tkt-ok', '✓ Draft sent · can close'] : termNeeds(w) ? ['tkt-need', 'Needs you'] : w.state === 'working' ? ['tkt-work', 'Working…'] : termHolds(w) ? ['tkt-hold', '⏳ Waiting on a run, not you'] : w.verdict === 'working' ? ['tkt-work', 'Still going'] : termUnsure(w) ? ['tkt-hold', termSub(w)] : termDone(w) ? ['tkt-ok', 'Can close'] : ['', termSub(w)];
  function talk(w, note, csNeed, csAbout) { tFor = w.id; clearTimeout(tPoll); tdlg.dataset.csneed = csNeed || ''; tdlg.dataset.csabout = csAbout || ''; const [cls, lab] = termBadge(w);
    tdlg.innerHTML = `<div class="tk-card tk-talk" role="dialog" aria-label="${esc(w.title)}"><header><div class="nm">${TSPEC[w.id] ? A.icon(TSPEC[w.id]) : ''}<span>${TSPEC[w.id] ? `<strong>${esc(TSPEC[w.id].name)}</strong> · ${esc(TSPEC[w.id].anime)}` : 'Terminal'}</span></div><button type="button" class="x" data-close aria-label="Close">×</button></header>
      <span class="tkt-st ${cls}">${esc(lab)}</span><h3>${esc(w.title)}</h3>
      <div class="tkt-row tkt-wait" id="tksum"><small>What it's doing</small>${esc(w.recap ? clip(w.recap, 170) : 'Reading the window')}</div>
      <div class="tkt-row tkt-ask" id="tkask" hidden><small>Needs from you</small><span></span></div>
      <div class="tkt-opts" id="tkopts"></div>
      <div class="tkt-quick"><button type="button" id="tkneed" title="Ask Claude what it needs from you">❓ ${esc(NEED_Q)}</button><button type="button" class="tkt-chrome" id="tkchrome" hidden title="Bring forward the Chrome tab this Claude used last">🧭 Open its Chrome tab</button></div>
      <form id="tkreply" autocomplete="off"><textarea id="tktext" rows="1" placeholder="Your answer…" aria-label="Your answer" spellcheck="true"></textarea><button type="button" class="tkt-mic" id="tkmic" aria-pressed="false" title="Say it">🎤</button><button type="submit" class="tkt-send" id="tksend">Send</button></form>
      <div class="tkt-msg${note && note.err ? ' tkt-err' : ''}" id="tkmsg2" aria-live="polite">${esc(note ? note.text : '')}</div>
      <details id="tksaid" hidden><summary>What Claude said last</summary><div class="tkt-said"></div></details>
      <footer><button type="button" data-t="show">Open the Terminal window</button>${w.state === 'stopped' && w.sid ? '<button type="button" data-t="resume">▶ Resume Claude there</button>' : ''}${termDone(w) ? '' : '<button type="button" data-t="done">✓ Mark done</button>'}<button type="button" class="tkt-del" data-t="close">✕ Close it</button></footer></div>`;
    tdlg.hidden = false; setTimeout(() => { const t = tdlg.querySelector('#tktext'); if (t) t.focus(); }, 30); loadBrief(w.id); }
  function loadBrief(id, n = 0) { fetch('/api/termbrief?id=' + encodeURIComponent(id)).then(x => x.json()).then(d => { if (tdlg.hidden || tFor !== id) return;
      if (d.error) return say(d.error, true);
      const sum = tdlg.querySelector('#tksum'), ask = tdlg.querySelector('#tkask'), opts = tdlg.querySelector('#tkopts'), said = tdlg.querySelector('#tksaid'), send = tdlg.querySelector('#tksend');
      sum.lastChild.textContent = d.summary || d.recap || 'Nothing said yet.'; sum.classList.toggle('tkt-wait', !!d.pending);
      const w0 = TERMS.find(x => x.id === id); if (w0 && d.verdict && d.verdict !== w0.verdict) { w0.verdict = d.verdict; const [c2, l2] = termBadge(w0), b = tdlg.querySelector('.tkt-st'); if (b) { b.className = 'tkt-st ' + c2; b.textContent = l2; } }      // the summary can turn an ask into a wait
      { const a = tdlg.dataset.csneed || d.ask; ask.hidden = !a; ask.querySelector('small').textContent = 'Needs from you'; ask.querySelector('span').textContent = a || ''; }      /* 💬 opened from a CS triage issue: that issue's ask */ ask.classList.toggle('tkt-wait', !!d.pending);
      if (w0) w0.check = d.check || null;
      if (d.check && d.check.done !== 'yes' && !(d.draft && d.draft.sent === true) && !d.ask) { ask.hidden = false; ask.classList.remove('tkt-wait'); ask.querySelector('small').textContent = d.check.done === 'no' ? 'Main task not done yet?' : 'Not sure the main task is done'; ask.querySelector('span').textContent = (d.check.task ? d.check.task + ': ' : '') + (d.check.why || '') + ' Look, then ✕ Close it if it is done.'; }      /* 🧹 kept it open (Jam d627ac7f) */
      const dr = d.draft; if (w0 && dr) w0.draft = dr;      /* did he already send the Slack draft it asks for? (drafts.py, Jam 5c3062bc) */
      if (dr && dr.sent === true) { ask.hidden = false; ask.classList.remove('tkt-wait'); ask.querySelector('small').textContent = 'Your Slack draft'; ask.querySelector('span').textContent = 'You already sent it' + (dr.when ? ' at ' + dr.when : '') + (dr.where ? ' in ' + dr.where : '') + '. Nothing needed from you.'; const b = tdlg.querySelector('.tkt-st'); if (b) { b.className = 'tkt-st tkt-ok'; b.textContent = '✓ Draft sent · can close'; } }
      else if (dr) say(dr.checked && !dr.pending ? 'Checked Slack at ' + new Date(dr.checked * 1000).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) + ': not sent yet, the draft is still waiting for you. I look again every few minutes.' : 'Checking Slack to see if you already sent it…');
      opts.innerHTML = (d.options || []).map(o => `<button type="button" data-o="${esc(o)}">${esc(o)}</button>`).join('');
      if (d.said) { said.hidden = false; said.querySelector('.tkt-said').textContent = d.said; if (!d.ask) said.open = true; }
      { const nq = tdlg.querySelector('#tkneed'); if (nq) nq.disabled = !d.canReply; }
      { const cb = tdlg.querySelector('#tkchrome'); if (cb) cb.hidden = !d.chrome; }      /* 🧭 the tab it wants him to click in (Jam c9cd66fc) */
      send.disabled = !d.canReply; send.title = d.canReply ? 'Sends your answer to Claude in that window; it carries on there' : (d.state === 'working' ? 'Claude is busy in that window right now' : 'Open the window to answer there');
      if (!d.canReply && d.state === 'working') say('Claude is working in this window right now. You can answer when it stops.');
      if ((d.pending || (d.draft && d.draft.sent !== true && (d.draft.pending || Date.now() / 1000 - d.draft.checked > 60))) && n < 60) tPoll = setTimeout(() => loadBrief(id, n + 1), 2500); }).catch(() => {}); }
  const say = (t, err) => { const m = tdlg.querySelector('#tkmsg2'); if (m) { m.textContent = t || ''; m.classList.toggle('tkt-err', !!err); } };
  function sendReply(text) { const id = tFor, w = TERMS.find(x => x.id === id), send = tdlg.querySelector('#tksend'); text = String(text || '').trim(); if (!text || !id) return say('Type an answer first.', true);
    send.disabled = true; say('Sending…'); stopMic(); if (tdlg.dataset.csabout) text = `About ${tdlg.dataset.csabout}: ${text}`;      /* 💬 the sweep has several issues waiting; say which one */
    fetch('/api/termreply', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, text }) }).then(x => x.json()).then(d => {
      if (d.error) { send.disabled = false; return say(d.error, true); }
      if (UI.sfx) UI.sfx('click'); say('Sent ✓ Claude is on it in its window.'); if (w) { w.state = 'working'; w.verdict = 'working'; w.ask = ''; } const o = slots['term|' + id]; if (o) { o.pop = 1; o.hop = 1; }
      setTimeout(() => { if (tFor === id) tdlg.hidden = true; }, 1100); setTimeout(pollTerms, 2500); }).catch(() => { send.disabled = false; say('Could not reach the helper.', true); }); }
  /* 🎤 say it: the Cozeeclaw app's own speech (the one Record uses), else the browser's, else macOS Dictation (press 🌐 / fn twice).
     makeMic() is shared by the Talk card and the chat panel (Cory's Jam 0c298700, 15 Dec 2026); only one listens at a time. */
  const NATIVE_MIC = !!(window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.meadow); let micOn = null;
  function makeMic(o) { let mic = null; const say = o.say;
    /* Cory (Jam b18f027a, 14 Dec 2026): clicking 🎤 to finish did nothing. Now the last words (the Mac sends them after the stop) still land in the box, and it says whether it heard you */
    function stop(finish) { if (!mic) return; const m = mic; mic = null; if (micOn === api) micOn = null; try { m.stop(finish); } catch (e) {} const b = o.btn(); if (b) b.setAttribute('aria-pressed', 'false'); if (finish) say('Finishing up…'); }
    function heard(words) { if (String(words || '').trim() && o.done) return o.done(String(words).trim());      // 📝 notes.js: the words are sent at once
      if (String(words || '').trim()) { say(o.gotIt || 'Got it ✓ Your words are in the box. Press Send (or Enter) to send them to Claude.'); const t = o.ta(); if (t) t.focus(); }
      else say('I did not catch any words. Click 🎤 and try again, or press 🌐 (fn) twice to dictate.', true); }
    function start() { const ta = o.ta(), b = o.btn(); if (!ta || !b) return; if (micOn && micOn !== api) micOn.stop(); const base = ta.value ? ta.value.replace(/\s*$/, ' ') : ''; let got = '';
      const show = words => { got = words; ta.value = base + words; ta.dispatchEvent(new Event('input', { bubbles: true })); };
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (NATIVE_MIC) { const parts = {}, prev = window.meadowRec, s = { kind: 'native', late: false };
        const restore = () => { if (window.meadowRec === me) window.meadowRec = prev; };
        const end = () => { if (!s.late) return; s.late = false; clearTimeout(s.t); restore(); heard(got); };
        const fail = t => { s.late = false; clearTimeout(s.t); if (mic === s) stop(); restore(); say(t, true); };
        const me = m => { if (mic !== s && !s.late) return prev && prev(m);
          if (m.type === 'speech') { parts[m.part] = m.segs; show(Object.keys(parts).sort((a, c) => a - c).flatMap(k => parts[k]).map(x => x[1]).filter(Boolean).join(' ')); }
          else if (m.type === 'denied') fail('Cozeeclaw is not allowed to use the microphone or speech recognition yet (System Settings › Privacy & Security).');
          else if (m.type === 'error') fail('The Mac could not turn that into words' + (m.msg ? ' (' + m.msg + ')' : '') + '. Try again, or press 🌐 (fn) twice to dictate.');
          else if (m.type === 'done') end();
          else if (m.type !== 'hello' && m.type !== 'started' && prev) prev(m); };
        s.stop = finish => { try { window.webkit.messageHandlers.meadow.postMessage({ type: 'rec', cmd: 'stop' }); } catch (e) {}
          if (finish) { s.late = true; s.t = setTimeout(end, 3500); } else setTimeout(() => { if (mic !== s) restore(); }, 1500); };
        window.meadowRec = me; mic = s;
        try { window.webkit.messageHandlers.meadow.postMessage({ type: 'rec', cmd: 'start' }); } catch (e) { mic = null; restore(); return; } }
      else if (SR) { const r = new SR(), s = { kind: 'web', fin: false }; r.continuous = true; r.interimResults = true; r.lang = 'en-US';
        r.onresult = e => show([...e.results].map(x => x[0].transcript).join(' ')); r.onerror = e => { if (mic === s) stop(); if (e && e.error && e.error !== 'aborted') say('The browser could not listen (' + e.error + '). Press 🌐 (fn) twice to dictate.', true); };
        r.onend = () => { const fin = s.fin || mic === s; if (mic === s) stop(); if (fin) heard(got); };
        s.stop = finish => { s.fin = !!finish; r.stop(); }; mic = s; try { r.start(); } catch (e) { mic = null; return; } }
      else { say('Press 🌐 (or fn) twice to dictate into the box.'); ta.focus(); return; }
      micOn = api; b.setAttribute('aria-pressed', 'true'); say('Listening… click 🎤 again when you are done.'); }
    const api = { start, stop, toggle: () => mic ? stop(true) : start(), get on() { return !!mic; } }; return api; }
  window.TK_MIC = makeMic;      // 📝 Meeting notes (notes.js) records a change to the notes with the same mic
  const talkMic = makeMic({ ta:() => tdlg.querySelector('#tktext'), btn: () => tdlg.querySelector('#tkmic'), say: (t, err) => say(t, err) });
  const stopMic = finish => talkMic.stop(finish);
  /* Cory's Jam 0c298700 (15 Dec 2026): the chat panel (Plain Claude chat and every other chat) gets the same 🎤 as the Talk card, and both get a
     one-tap "What do you need from me?" because he asks it all the time. In the panel it sends like Enter would; on the Talk card it is a ready answer. */
  const NEED_Q = 'What do you need from me?';
  /* 🧭 Open its Chrome tab (Cory's Jam c9cd66fc, 23 Dec 2026: "which Chrome tab? put a button here ... I have so many tabs open"):
     the helper brings forward the tab this Claude used last (chrometabs.show); shared by the Terminal card and card.js */
  function chromeTab(sid, say) { if (!sid) return say('No Claude to find a tab for.', true); if (UI.sfx) UI.sfx('click'); say('Opening its Chrome tab…');
    fetch('/api/chrometab', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sid }) }).then(x => x.json())
      .then(d => say(d.error || (d.reopened ? 'Its tab was closed, so I opened its page again in Chrome ✓' : 'Its Chrome tab is in front ✓' + (d.tabs > 1 ? ` (it used ${d.tabs} tabs; this is the latest)` : '')), !!d.error)).catch(() => say('Could not reach the helper.', true)); }
  window.TK_IN = { chromeTab, made, charOf, assign, makeMic, NEED_Q, mapOf: id => MAP[id], pend: k => { pendingChar = k; }, pop: id => { const o = slots[id]; if (o) { o.pop = 1; o.hop = 1; } }, del: c => { c.state = 'gone'; UI.dropChat(c, false); delete MAP[c.id]; saveMap(); UI.news(); } };      // for card.js
  document.head.insertAdjacentHTML('beforeend', `<style>
    .chat form .tk-cmicw { display:flex; flex:none; }
    .chat form .tk-cmic, .chat form .tk-cmic:hover { all:unset; cursor:pointer; width:44px; height:44px; flex:none; border-radius:50%; display:grid; place-items:center; font-size:19px; background:#ffffff; border:2px solid var(--line, #dfe6da); box-sizing:border-box; transition:transform .2s; }
    .chat form .tk-cmic:hover { transform:scale(1.08); } .chat form .tk-cmic[aria-pressed=true] { background:#ff3b4e; border-color:#ff3b4e; animation:tkpulse 1s ease-in-out infinite; }
    body.dusky .chat form .tk-cmic:not([aria-pressed=true]) { background:#ffffff14; border-color:#ffffff30; }
    .tk-cbar { display:flex; flex-wrap:wrap; align-items:center; gap:6px 10px; padding:6px 12px 0; } .tk-cbar[hidden] { display:none; }
    .tk-cbar .tk-cq { all:unset; cursor:pointer; padding:6px 12px; border-radius:999px; font-size:13px; font-weight:700; background:#fff4c2; border:1px solid #e9c64a; color:#5a4300; } .tk-cbar .tk-cq:hover { background:#ffe98a; } .tk-cbar .tk-cq[hidden] { display:none; }
    .tk-cbar .tk-cnote { font-size:12.5px; color:var(--soft, #5f6b63); } .tk-cbar .tk-cnote.tkt-err { color:#c2334a; } body.dusky .tk-cbar .tk-cnote { color:#c9d2cb; }
    .tk-talk .tkt-quick { display:flex; flex-wrap:wrap; gap:8px; margin-top:10px; } .tk-talk .tkt-quick button.tkt-chrome { background:#ff9d4d; color:#3a1a00; } .tk-talk .tkt-quick button.tkt-chrome:hover { background:#ffb877; } .tk-talk .tkt-quick button[hidden] { display:none; } .tk-talk .tkt-quick button { all:unset; cursor:pointer; padding:7px 13px; border-radius:999px; font-size:13px; font-weight:800; background:#ffd98a; color:#3a2a00; } .tk-talk .tkt-quick button:hover { background:#ffe7ad; } .tk-talk .tkt-quick button[disabled] { opacity:.45; cursor:default; }
  </style>`);
  { const f = document.getElementById('chatf'), i = document.getElementById('chati'), chatEl = document.getElementById('chat'), msgsEl = document.getElementById('msgs');
    if (f && i) { const send = f.querySelector(':scope > button');
      const w = document.createElement('span'); w.className = 'tk-cmicw'; w.innerHTML = '<button type="button" class="tk-cmic" aria-pressed="false" title="Say it" aria-label="Say it">🎤</button>';      // wrapped: part 10 finds Send as the form's first direct <button>
      f.insertBefore(w, send || null);
      const bar = document.createElement('div'); bar.className = 'tk-cbar'; bar.innerHTML = `<button type="button" class="tk-cq" title="Ask Claude what it needs from you">❓ ${esc(NEED_Q)}</button><span class="tk-cnote" aria-live="polite"></span>`; f.parentNode.insertBefore(bar, f);
      const note = bar.querySelector('.tk-cnote'), q = bar.querySelector('.tk-cq'); let noteT = null;
      const sync = () => { q.hidden = !(msgsEl && msgsEl.querySelector('p.me')); bar.hidden = q.hidden && !note.textContent; };      // the question only makes sense once you have asked Claude something
      const cSay = (t, err) => { clearTimeout(noteT); note.textContent = t || ''; note.classList.toggle('tkt-err', !!err); sync(); if (t && !chatMic.on && !/^Listening|^Finishing/.test(t)) noteT = setTimeout(() => { note.textContent = ''; sync(); }, err ? 9000 : 6000); };
      const chatMic = makeMic({ ta: () => i, btn: () => w.firstChild, say: cSay, gotIt: 'Got it ✓ Your words are in the box. Press Enter to send.' });
      w.firstChild.onclick = () => chatMic.toggle();
      f.addEventListener('submit', () => chatMic.stop(), true);
      q.onclick = () => { chatMic.stop(); const draft = i.value; i.value = NEED_Q; f.requestSubmit(); i.value = draft; i.dispatchEvent(new Event('input')); if (UI.sfx) UI.sfx('click'); };
      if (msgsEl) new MutationObserver(sync).observe(msgsEl, { childList: true });
      if (chatEl) new MutationObserver(() => { if (!chatEl.classList.contains('on')) chatMic.stop(); }).observe(chatEl, { attributes: true, attributeFilter: ['class'] });
      sync(); } }
  tdlg.addEventListener('submit', e => { e.preventDefault(); const t = tdlg.querySelector('#tktext'); sendReply(t && t.value); });
  tdlg.addEventListener('input', e => { if (e.target.id === 'tktext') { e.target.style.height = 'auto'; e.target.style.height = Math.min(160, e.target.scrollHeight) + 'px'; } });
  tdlg.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') { stopMic(); tdlg.hidden = true; } else if (e.key === 'Enter' && !e.shiftKey && e.target.id === 'tktext' && !e.isComposing) { e.preventDefault(); sendReply(e.target.value); } });
  tdlg.addEventListener('click', e => { if (e.target === tdlg) { stopMic(); tdlg.hidden = true; return; } const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.close !== undefined) { stopMic(); tdlg.hidden = true; return; }
    if (b.id === 'tkmic') return talkMic.toggle();
    if (b.id === 'tkneed') return b.disabled ? null : sendReply(NEED_Q);
    if (b.id === 'tkchrome') { const w = TERMS.find(x => x.id === tFor); return chromeTab(w && w.sid, say); }
    if (b.dataset.o) return sendReply(b.dataset.o);
    if (!b.dataset.t || !tFor) return; const id = tFor, a = b.dataset.t, w = TERMS.find(x => x.id === id); if (UI.sfx) UI.sfx('click');
    if (a === 'close' || a === 'show') { stopMic(); tdlg.hidden = true; }
    fetch('/api/termact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, act: a }) }).then(x => x.json()).then(d => {
      if (d.error) { if (w) talk(w, { text: d.error, err: true }); return; }
      const o = slots['term|' + id];
      if (a === 'close') { if (o) o.gone = true; TERMS = TERMS.filter(x => x.id !== id); }
      else if (a === 'done' && w) { w.markedDone = true; if (o) o.pop = 1; tdlg.hidden = true; }
      else if (a === 'resume') say('Starting Claude in that window…'); }).catch(() => {}); });

  /* ---------- the hooks the page calls ---------- */
  UI.renderChat = c => { const o = slots[c.id]; if (o && c.state === 'gone') o.gone = true; };
  UI.bloom = id => { const o = slots[id]; if (o) { o.pop = 1; if (o.c) o.c.seen = false; } };
  UI.addPlant = c => { assign(c); plan(); const o = slots[c.id]; if (o) { o.s = .1; o.pop = 1; } };
  UI.stowPlant = id => { const o = slots[id]; if (o) o.gone = true; UI.news(); };
  UI.relabel = () => {};
  UI.plantInfo = id => { const c = D.chats.find(x => x.id === id); if (!c) return null; const r = assign(c); return r ? { svg: A.icon(r) } : null; };
  UI.plantXY = id => { const o = slots[id]; return o && o.head ? [o.head[0], o.head[1]] : null; };
  UI.plantRect = id => { const o = slots[id]; return o && o.rect ? { left: o.rect.x, top: o.rect.y, width: o.rect.w, height: o.rect.h } : null; };
  UI.snap = wide => { try { const k = Math.min(1, (wide || 2000) / cv.width), o = document.createElement('canvas'); o.width = Math.round(cv.width * k); o.height = Math.round(cv.height * k); o.getContext('2d').drawImage(cv, 0, 0, o.width, o.height); return o.toDataURL('image/jpeg', .82); } catch (e) { return ''; } };
  { const open0 = UI.open; UI.open = it => { if (it.kind === 'chat') { const c = D.chats.find(c => c.id === it.id); if (c) { c.seen = true; UI.news(); } } return open0(it); }; }
  UI.frogSay = () => UI.news();

  /* ---------- "+ Add anime" ---------- */
  const dock = document.createElement('div'); dock.className = 'tk-dock'; document.body.append(dock);
  const add = document.createElement('button'); add.className = 'tk-add'; add.type = 'button'; add.textContent = '+ Add anime'; dock.append(add);
  /* Scene: swap the background for a character's home */
  const sceneB = document.createElement('button'); sceneB.className = 'tk-add'; sceneB.type = 'button'; sceneB.textContent = '🎬 Background'; sceneB.title = 'Pick a background from any anime'; dock.append(sceneB);
  const pop = document.createElement('div'); pop.className = 'tk-pop'; document.body.append(pop);
  const sceneList = () => [{ id: 'tokyo', who: 'takemichi', name: 'Rainy Tokyo street' }].concat(Object.entries(window.TK_SCENES || {}).map(([id, v]) => ({ id, who: v.who, name: v.name })));
  function renderPop() { pop.innerHTML = '<b>Background</b>' + sceneList().map(sc => { const who = roster.find(r => r.key === sc.who) || A.STARTERS.find(r => r.key === sc.who); return `<button type="button" data-scene="${sc.id}" aria-pressed="${sc.id === SCENE}">${who ? A.icon(who) : ''}<span>${esc(who ? who.name : sc.name)}<small>${esc(sc.name)}</small></span></button>`; }).join(''); }
  /* 🎬 Background (Cory, 10 Dec 2026): like "+ Add anime" — type an anime, pick one of its places (places.js), see it, use it */
  const bdlg = document.createElement('div'); bdlg.className = 'tk-dlg'; bdlg.hidden = true; document.body.append(bdlg);
  const PL = () => window.TK_PLACES || { byAnime: {}, generic: [] };
  const animeOf = id => (window.TK_SCENES && window.TK_SCENES[id] && window.TK_SCENES[id].anime) || '';
  const placeName = id => id === 'tokyo' ? 'Rainy Tokyo street' : (window.TK_SCENES && window.TK_SCENES[id] ? window.TK_SCENES[id].name : id);
  let bPicks = [];
  function placesFor(v) { const sp = A.fromAnime(v), by = PL().byAnime; if (!sp) return []; const exact = by[sp.anime] || Object.keys(by).map(k => by[k]).find((l, i) => A.esc(Object.keys(by)[i]).toLowerCase() === String(v).toLowerCase()); return exact ? exact : PL().generic; }
  function preview(id) { const c = bdlg.querySelector('#tkbprev'); if (!c) return; const g = c.getContext('2d'), w = c.width, h = c.height, sc = window.TK_SCENES && window.TK_SCENES[id]; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h);
    { const pn = paintOf(id), pi = pn && pimg(pn, () => { if (!bdlg.hidden) preview(id); }); if (pi) { coverPaint(g, pi, w, h); return; } }
    if (!sc) { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#04051a'); gr.addColorStop(1, '#5c2a68'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = '#ff4fd8'; g.font = '900 64px "Hiragino Sans", sans-serif'; g.textAlign = 'center'; g.fillText('Tokyo · rain', w / 2, h / 2 + 20); return; }
    const deep = sc.light || sc.deep, k = { yS: Math.round(h * (deep ? .34 : .62)), yR: Math.round(h * (deep ? .94 : .885)), r: rng(31), frog() {} }; try { sc.far(g, w, h, k); k.r = rng(23); sc.near(g, w, h, k); } catch (e) {} }
  function renderB(msg) { const names = [...new Set(Object.keys(PL().byAnime).concat(A.ANIME_NAMES))].map(n => `<option value="${esc(n)}">`).join(''), cur = SCENE;
    bdlg.innerHTML = `<div class="tk-card tk-small" role="dialog" aria-label="Background"><header><b>Background</b><button type="button" class="x" data-close aria-label="Close">×</button></header>
      <form class="tk-one" id="tkbform" autocomplete="off"><input type="text" id="tkbanime" list="tkbknown" placeholder="Type an anime, like Naruto" maxlength="48" spellcheck="false" aria-label="Anime name"><datalist id="tkbknown">${names}</datalist><select id="tkbplace" aria-label="Which place" hidden></select><button type="submit" class="tk-go">Use</button></form>
      <canvas id="tkbprev" width="960" height="540" style="width:100%;aspect-ratio:16/9;border-radius:14px;margin-top:12px;border:1px solid #ffffff22;display:block"></canvas>
      <div class="tk-msg" aria-live="polite">${msg || 'Now: <b>' + esc(placeName(cur)) + '</b>'}</div>
      <h4>Quick picks</h4><div class="tk-quick">${(PL().quick || ['timechamber', 'leaf', 'island', 'sea', 'shrine', 'gym']).map(id => ({ id, name: placeName(id) + (animeOf(id) ? ' · ' + animeOf(id) : '') })).map(p => `<button type="button" class="tk-q" data-place="${esc(p.id)}" aria-pressed="${p.id === cur}">${esc(p.name)}</button>`).join('')}</div></div>`;
    preview(cur); }
  function updB() { const v = bdlg.querySelector('#tkbanime').value.trim(), sel = bdlg.querySelector('#tkbplace'); bPicks = v.length >= 2 ? placesFor(v) : []; sel.innerHTML = bPicks.map((p, i) => `<option value="${i}">${esc(p.name)}</option>`).join(''); sel.hidden = !bPicks.length; if (bPicks.length) preview(bPicks[0].id); }
  const useScene = id => { SCENE = id; save('tokyo-scene2', SCENE); resize(); if (UI.sfx) UI.sfx('click'); bdlg.hidden = true; };
  bdlg.addEventListener('input', e => { if (e.target.id === 'tkbanime') updB(); });
  bdlg.addEventListener('change', e => { if (e.target.id === 'tkbplace') { const p = bPicks[+e.target.value || 0]; if (p) preview(p.id); } });
  bdlg.addEventListener('submit', e => { e.preventDefault(); if (!bPicks.length) updB(); const p = bPicks[+bdlg.querySelector('#tkbplace').value || 0]; if (p) useScene(p.id); });
  bdlg.addEventListener('click', e => { if (e.target === bdlg) { bdlg.hidden = true; return; } const b = e.target.closest('button'); if (!b) return; if (b.dataset.close !== undefined) bdlg.hidden = true; else if (b.dataset.place) useScene(b.dataset.place); });
  bdlg.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') bdlg.hidden = true; });
  sceneB.onclick = e => { e.stopPropagation(); renderB(); bdlg.hidden = false; setTimeout(() => { const n = bdlg.querySelector('#tkbanime'); if (n) n.focus(); }, 30); };
  pop.onclick = e => { const b = e.target.closest('button[data-scene]'); if (!b) return; SCENE = b.dataset.scene; save('tokyo-scene2', SCENE); renderPop(); resize(); if (UI.sfx) UI.sfx('click'); };
  addEventListener('pointerdown', e => { if (!pop.contains(e.target) && e.target !== sceneB) pop.classList.remove('on'); });
  /* Terminal: a Claude Code chat in Terminal, in this project's folder */
  const termB = document.createElement('button'); termB.className = 'tk-add'; termB.type = 'button'; termB.textContent = '⌨ Terminal'; termB.title = 'Open a Claude chat in Terminal, in this project'; dock.append(termB);
  /* ☀ Daily: Cory's morning routine (from his Jam, 10 Dec 2026): log in once, then each daily prompt in its own Terminal window with Claude running it. The prompts live in ~/.cozeeclaw/daily.json. */
  const dayB = document.createElement('button'); dayB.className = 'tk-add'; dayB.type = 'button'; dayB.textContent = '☀ Daily'; dayB.title = 'Your daily prompts'; dock.insertBefore(dayB, termB);
  const dayPop = document.createElement('div'); dayPop.className = 'tk-pop'; document.body.append(dayPop);
  const runDaily = (which, b) => { const was = b.innerHTML; b.style.opacity = .6; fetch('/api/terminal', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ daily: which }) }).finally(() => { setTimeout(() => { b.style.opacity = ''; b.innerHTML = was; }, 900); }); };
  dayB.onclick = e => { e.stopPropagation(); if (!dayPop.classList.toggle('on')) return; const r = dayB.getBoundingClientRect(); dayPop.style.left = r.left + 'px'; dayPop.innerHTML = '<b>Daily</b><small style="padding:0 9px 8px;display:block;color:#a99bd6">Loading…</small>';
    fetch('/api/daily').then(x => x.json()).then(d => { dayPop.innerHTML = '<b>Daily</b>' + (d.login ? `<button type="button" data-d="login">🔑<span>Log in first<small>${esc(d.loginLabel || 'Sign in to your tools')}</small></span></button>` : '') + d.prompts.map((n, i) => `<button type="button" data-d="${i}">${i + 1}.<span>${esc(n)}<small>Opens its own Terminal with Claude</small></span></button>`).join('') + (d.prompts.length > 1 ? `<button type="button" data-d="all">▶<span>Run all ${d.prompts.length}<small>One Terminal window each</small></span></button>` : ''); }); };
  dayPop.onclick = e => { const b = e.target.closest('button[data-d]'); if (b) runDaily(b.dataset.d, b); };
  addEventListener('pointerdown', e => { if (!dayPop.contains(e.target) && e.target !== dayB) dayPop.classList.remove('on'); });
  /* ⌨ Terminal is a dropdown (Cory's Jam, 11 Dec 2026): each item opens Terminal in the daily.json folder, starts Claude and types the prompt in; he presses Enter. The new window then shows up as a to-do character. Items live in daily.json "menu". */
  const termPop = document.createElement('div'); termPop.className = 'tk-pop'; document.body.append(termPop);
  /* each item shows how it stands (Cory's Jam, 13 Dec 2026): the logins a ✓ or ✕ for signed in or not; the Claude prompts a
     spinner while running, a ✓ once done, and when they last ran. "Run all" starts every prompt at once, Enter pressed. */
  const when = ts => { if (!ts) return ''; const d = new Date(ts * 1000), now = new Date(), y = new Date(now - 864e5); const day = d.toDateString() === now.toDateString() ? 'today' : d.toDateString() === y.toDateString() ? 'yesterday' : d.toLocaleDateString([], { month: 'short', day: 'numeric' }); return day + ' ' + d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }); };
  function termRows(d) { const menu = d.menu || [], n = menu.filter(m => !m.shell).length;
    return '<b>Terminal</b>' + menu.map((m, i) => { let badge = '', sub;
      if (m.checks) { badge = m.signedIn === true ? '<i class="tk-ok" title="Signed in">✓</i>' : m.signedIn === false ? '<i class="tk-no" title="Not signed in">✕</i>' : '<i class="tk-spin" title="Checking"></i>'; sub = m.signedIn === true ? 'Signed in' : m.signedIn === false ? 'Not signed in · click to sign in' : 'Checking…'; }
      else if (m.shell) sub = 'Runs it and presses Enter';
      else { const r = m.run || {}; if (r.running) { badge = '<i class="tk-spin" title="Running"></i>'; sub = 'Running…' + (r.finished ? ' · last done ' + when(r.finished) : ''); } else if (r.finished) { badge = '<i class="tk-ok" title="Done">✓</i>'; sub = 'Done ' + when(r.finished); } else if (r.started) sub = 'Last started ' + when(r.started); else sub = 'Not run yet'; }
      return `<button type="button" data-m="${i}">${esc(m.icon || '▸')}<span>${esc(m.name)}<small>${esc(sub)}</small></span>${badge}</button>`; }).join('')
      + (n > 1 ? `<button type="button" data-m="all" class="tk-all">▶<span>Run all ${n} at once<small>Each in its own window · Enter pressed</small></span></button>` : '')
      + `<button type="button" data-m="plain">⌨<span>Plain Claude chat<small>New character · talk here, in ${esc(PLACE || 'your work folder')}</small></span></button>`; }
  /* ⌨ Plain Claude chat (Cory's Jam 5fc7085b, 14 Dec 2026): no Terminal window. A new character joins the street (someone not out yet, nobody twice),
     its chat opens here, and Claude runs in daily.json's folder with permissions skipped; he talks to it in the chat panel. */
  function plainChat(o) { o = o || {}; const out = new Set(roster.map(idOf).concat([...BAN])); Object.values(TSPEC).forEach(s => out.add(idOf(s)));
    const pick = pool().find(s => !out.has(idOf(s))); let key = null;
    if (pick) { const spec = clone(pick); delete spec.key; const base = spec.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'char'; key = base; let n = 2; while (charOf(key)) key = base + '-' + n++;
      roster.push(Object.assign(spec, { key })); saveRoster(); }
    pendingChar = key; const r = key && charOf(key);
    const c = UI.newChat({ title: o.title || ((PLACE || 'Work') + ' chat'), short: r ? r.name : (o.short || PLACE || 'Work'), home: o.home || 'daily' }); made[c.id] = 1; if (key) brought[c.id] = key;
    UI.open({ kind: 'chat', id: c.id, panel: o.home === 'meet' }); if (UI.sfx) UI.sfx('click');      // Meeting notes keeps its panel + notes pane; everything else gets the Talk card
    setTimeout(() => { const o = slots[c.id] || slots['idle|' + key]; if (o) { o.pop = 1; o.hop = 1; } }, 80); return c; }
  window.TK_PLAIN = plainChat;      // 📝 Meeting notes (notes.js) starts its chat the same way: TK_PLAIN({ title, short, home: 'meet' })
  let termTick = null, PLACE = '';      // PLACE = the work folder's name from daily.json (kept out of the code)
  const termLoad = fresh => fetch('/api/daily' + (fresh ? '?fresh=1' : '')).then(x => x.json()).then(d => { PLACE = d.place || ''; if (termPop.classList.contains('on')) termPop.innerHTML = termRows(d); }).catch(() => {});
  termB.onclick = e => { e.stopPropagation(); clearInterval(termTick); if (!termPop.classList.toggle('on')) return; const r = termB.getBoundingClientRect(); termPop.style.left = r.left + 'px'; termPop.innerHTML = '<b>Terminal</b><small style="padding:0 9px 8px;display:block;color:#a99bd6">Loading…</small>';
    termLoad(true); termTick = setInterval(() => { if (termPop.classList.contains('on')) termLoad(false); else clearInterval(termTick); }, 3000); };
  termPop.onclick = e => { const b = e.target.closest('button[data-m]'); if (!b) return; const m = b.dataset.m, was = b.innerHTML; b.style.opacity = .6; termPop.classList.remove('on');
    if (m === 'plain') { b.style.opacity = ''; return plainChat(); }
    fetch('/api/terminal', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(m === 'all' ? { menuAll: true } : { menu: +m }) }).finally(() => { b.style.opacity = ''; b.innerHTML = was; setTimeout(pollTerms, 2500); }); };
  /* 🧹 Check windows (Cory's Jam, 13 Dec 2026): closes every Terminal window whose task is finished; the ones that need him jump and say so */
  const chkB = document.createElement('button'); chkB.className = 'tk-add'; chkB.type = 'button'; chkB.textContent = '🧹 Check windows'; chkB.title = 'Close only the Terminal windows whose main task is proven done; the unsure ones stay open for you to confirm'; dock.insertBefore(chkB, termB.nextSibling);
  /* Cory's Jam d627ac7f (23 Dec 2026): "before it check windows it closes it… see if the actual main task was done, and if you're not sure don't close it".
     The helper now reads each finished-looking window's main task and closes it only when that is proven done; the rest stay open and are
     listed here so he can look and confirm. "✓ It's done, close it" is his own close, the same as ✕ Close it on the Talk card. */
  const cdlg = document.createElement('div'); cdlg.className = 'tk-dlg'; cdlg.hidden = true; document.body.append(cdlg);
  function checkRows(d) { const un = d.unsure || [], fl = d.failed || [];
    const row = (r, kind) => { const sp = TSPEC[r.id]; return `<div class="tkc-row" data-row="${esc(r.id)}">${sp ? A.icon(sp) : '<svg></svg>'}<span><b>${esc(r.title)}<i class="${kind === 'no' ? 'tkt-need' : ''}">${kind === 'no' ? 'Not done' : kind === 'fail' ? 'Would not close' : 'Not sure'}</i></b>${r.task ? `<small>Task: ${esc(r.task)}</small>` : ''}<small>${esc(r.why || (kind === 'fail' ? 'Terminal kept it open; it may be asking something there.' : ''))}</small>`
      + `<em><button type="button" data-copen="${esc(r.id)}">Look at it</button><button type="button" class="tkc-ok" data-cclose="${esc(r.id)}">✓ It's done, close it</button></em></span></div>`; };
    cdlg.innerHTML = `<div class="tk-card tk-small tk-find tkc" role="dialog" aria-label="Check windows"><header><b>Check windows</b><button type="button" class="x" data-close aria-label="Close">×</button></header>
      <p class="tk-sub">${d.closed ? `Closed ${d.closed}: their main task was done${(d.closedTitles || []).length ? ' (' + esc(d.closedTitles.slice(0, 4).join(', ')) + (d.closedTitles.length > 4 ? '…' : '') + ')' : ''}.` : 'Closed none.'} ${un.length + fl.length ? `Left ${un.length + fl.length} open: I couldn't prove the main task was done. You decide.` : ''}</p>
      <div class="tkt-res">${un.map(r => row(r, r.done === 'no' ? 'no' : 'unsure')).join('') + fl.map(r => row(r, 'fail')).join('')}</div></div>`;
    cdlg.hidden = false; }
  cdlg.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') cdlg.hidden = true; });
  cdlg.addEventListener('click', e => { if (e.target === cdlg) { cdlg.hidden = true; return; } const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.close !== undefined) { cdlg.hidden = true; return; }
    if (b.dataset.copen) { const w = TERMS.find(x => x.id === b.dataset.copen); cdlg.hidden = true; if (w) { const o = slots['term|' + w.id]; if (o) { o.pop = 1; o.hop = 1; } talk(w); } return; }
    if (b.dataset.cclose) { const id = b.dataset.cclose, rw = cdlg.querySelector(`[data-row="${CSS.escape(id)}"]`); b.disabled = true; b.textContent = 'Closing…';
      fetch('/api/termact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, act: 'close' }) }).then(x => x.json()).then(r => {
        if (r.error) { b.disabled = false; b.textContent = '✓ It\'s done, close it'; const sm = rw && rw.querySelector('small:last-of-type'); if (sm) sm.textContent = r.error; return; }
        const o = slots['term|' + id]; if (o) o.gone = true; TERMS = TERMS.filter(x => x.id !== id); if (rw) rw.remove(); if (UI.sfx) UI.sfx('click');
        if (!cdlg.querySelector('.tkc-row')) cdlg.hidden = true; }).catch(() => { b.disabled = false; b.textContent = '✓ It\'s done, close it'; }); } });
  chkB.onclick = () => { if (chkB.disabled) return; chkB.disabled = true; chkB.textContent = '🧹 Checking each task…';
    fetch('/api/termcheck', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }).then(x => x.json()).then(d => {
      const left = (d.unsure || []).length + (d.failed || []).length;
      chkB.textContent = '🧹 ' + [d.closed ? `Closed ${d.closed}` : 'None closed', left ? `${left} to confirm` : '', d.attention ? `${d.attention} need${d.attention === 1 ? 's' : ''} you` : '', d.working ? `${d.working} working` : ''].filter(Boolean).join(' · ');
      (d.closedTitles || []).length && UI.sfx && UI.sfx('click'); if (left) checkRows(d); }).catch(() => { chkB.textContent = '🧹 Could not check'; })
      .finally(() => { pollTerms(); setTimeout(() => { chkB.disabled = false; chkB.textContent = '🧹 Check windows'; }, 5000); }); };
  addEventListener('pointerdown', e => { if (!termPop.contains(e.target) && e.target !== termB) termPop.classList.remove('on'); });
  /* 🔍 Find (Cory's Jam b13006bc, 13 Dec 2026): "which one of my windows is about the QA automation testing failure I just ran?"
     Type plain words; the windows whose title, ⌨ menu item, summary or chat match come up, newest first when you say "just" or "last".
     Click one (or Enter for the top one) to open its Talk card; its character hops on the street so you can spot it. Shortcut: / */
  const findB = document.createElement('button'); findB.className = 'tk-add'; findB.type = 'button'; findB.textContent = '🔍 Find'; findB.title = 'Find a Terminal window by what it is about ( / )'; dock.insertBefore(findB, chkB.nextSibling);
  /* 🔴 Jam (Cory's Jam a95be5b0, 15 Dec 2026): "a button that will go into this window and click on this button, which is Jam… then I choose a window to jam."
     Brings the Chrome window with the Jam extension to the front and presses Jam's toolbar button (jamclick.py); picking what to record stays with him. */
  const jamB = document.createElement('button'); jamB.className = 'tk-add'; jamB.type = 'button'; jamB.textContent = '🔴 Jam'; jamB.title = 'Open Jam in Chrome, then pick the window to record'; dock.insertBefore(jamB, findB.nextSibling);
  jamB.onclick = () => { if (jamB.disabled) return; jamB.disabled = true; jamB.textContent = '🔴 Opening Jam…';
    fetch('/api/jam', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }).then(x => x.json()).then(d => {
      jamB.textContent = d.ok ? '🔴 Pick a window in Jam' : '🔴 ' + (d.error || 'Could not open Jam'); jamB.title = d.ok ? (d.window || '') : (d.error || ''); })
      .catch(() => { jamB.textContent = '🔴 Could not open Jam'; })
      .finally(() => setTimeout(() => { jamB.disabled = false; jamB.textContent = '🔴 Jam'; jamB.title = 'Open Jam in Chrome, then pick the window to record'; }, 6000)); };
  const fdlg = document.createElement('div'); fdlg.className = 'tk-dlg'; fdlg.hidden = true; document.body.append(fdlg); let fSeq = 0, fTimer = null, fRes = [], fOn = 0;
  const markUp = (s, keys) => { let h = esc(s || ''); (keys || []).forEach(k => { if (k.length > 1) h = h.replace(new RegExp('\\b(' + k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '[\\w\'-]*)', 'gi'), '<mark>$1</mark>'); }); return h; };
  function findRows(d) { const box = fdlg.querySelector('.tkt-res'); if (!box) return; fRes = d.results || []; fOn = 0;
    box.innerHTML = fRes.length ? fRes.map((r, i) => { const w = TERMS.find(x => x.id === r.id) || r, sp = TSPEC[r.id], [cls, lab] = termBadge(w);
      return `<button type="button" data-f="${esc(r.id)}" class="${i === 0 ? 'tkt-on' : ''}">${sp ? A.icon(sp) : '<svg></svg>'}<span><b>${markUp(r.title, d.keys)}<i class="${cls}">${esc(lab)}</i></b>${r.run ? `<small>⌨ ${markUp(r.run, d.keys)}</small>` : ''}<small>${markUp(r.snippet, d.keys)}</small>${sp ? `<small style="color:#a99bd6">${esc(sp.name)} · ${esc(sp.anime)}</small>` : ''}</span></button>`; }).join('')
      : `<small style="color:#a99bd6;padding:6px 4px">${TERMS.length ? 'No window matches that. Try fewer or other words.' : 'No Terminal windows are open.'}</small>`; }
  function runFind() { const q = (fdlg.querySelector('#tkfq') || {}).value || '', n = ++fSeq;
    fetch('/api/termsearch?q=' + encodeURIComponent(q)).then(x => x.json()).then(d => { if (n === fSeq && !fdlg.hidden) findRows(d); }).catch(() => {}); }
  function openFind() { fdlg.innerHTML = `<div class="tk-card tk-small tk-find" role="dialog" aria-label="Find a window"><header><b>Find a window</b><button type="button" class="x" data-close aria-label="Close">×</button></header>
      <form class="tk-one" id="tkfform" autocomplete="off"><input type="text" id="tkfq" placeholder="Like: the QA automation failure I just ran" maxlength="200" spellcheck="false" aria-label="What the window is about"></form>
      <div class="tkt-res" aria-live="polite"></div></div>`;
    fdlg.hidden = false; runFind(); setTimeout(() => { const n = fdlg.querySelector('#tkfq'); if (n) n.focus(); }, 30); }
  function pickFound(id) { const w = TERMS.find(x => x.id === id); fdlg.hidden = true; if (!w) return; const o = slots['term|' + id]; if (o) { o.pop = 1; o.hop = 1; } talk(w); }
  findB.onclick = e => { e.stopPropagation(); openFind(); };
  fdlg.addEventListener('input', e => { if (e.target.id === 'tkfq') { clearTimeout(fTimer); fTimer = setTimeout(runFind, 220); } });
  fdlg.addEventListener('submit', e => { e.preventDefault(); if (fRes[fOn]) pickFound(fRes[fOn].id); });
  fdlg.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') { fdlg.hidden = true; return; }
    if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && fRes.length) { e.preventDefault(); fOn = (fOn + (e.key === 'ArrowDown' ? 1 : fRes.length - 1)) % fRes.length; fdlg.querySelectorAll('.tkt-res button').forEach((b, i) => { b.classList.toggle('tkt-on', i === fOn); if (i === fOn) b.scrollIntoView({ block: 'nearest' }); }); } });
  fdlg.addEventListener('click', e => { if (e.target === fdlg) { fdlg.hidden = true; return; } const b = e.target.closest('button'); if (!b) return; if (b.dataset.close !== undefined) fdlg.hidden = true; else if (b.dataset.f) pickFound(b.dataset.f); });
  addEventListener('keydown', e => { if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey) return; const t = e.target; if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return; if (!fdlg.hidden || !tdlg.hidden || document.querySelector('.tk-dlg:not([hidden])')) return; if (document.body.classList.contains('chat-on') || document.body.classList.contains('wb')) return; e.preventDefault(); openFind(); });
  const dlg = document.createElement('div'); dlg.className = 'tk-dlg'; dlg.hidden = true; document.body.append(dlg);
  const known = new Set(), dl = A.ANIME_NAMES.filter(n => !known.has(n) && known.add(n)).map(n => `<option value="${esc(n)}">`).join('');
  /* pick my default six (Cory, Jam db04399e, 16 Dec 2026): a second view of this dialog. six = the draft list while picking (null = the normal Add view); Save writes tokyo-six */
  let six = null;
  const sixId = s => s.name + '|' + s.anime, chipOf = (s, btn) => `<span class="tk-chip">${A.icon(s)}${esc(s.name)} <small>${esc(s.anime)}</small>${btn}</span>`;
  function renderSix(msg) { const chips = six.map((s, i) => chipOf(s, `<button type="button" data-sixrm="${i}" aria-label="Take ${esc(s.name)} out of your six" title="Remove">×</button>`)).join('') + '<span class="tk-slot">empty</span>'.repeat(Math.max(0, 6 - six.length));
    dlg.innerHTML = `<div class="tk-card tk-small" role="dialog" aria-label="Pick your default six"><header><b>Pick your default six</b><button type="button" class="x" data-close aria-label="Close">×</button></header>
      <p class="tk-sub">Reset brings back these six, plus Sailor Moon. Type an anime, pick who, then Add.</p>
      <form class="tk-one" id="tkform" autocomplete="off"><input type="text" id="tkanime" list="tkknown" placeholder="Type an anime, like Bleach" maxlength="48" spellcheck="false" aria-label="Anime name"><datalist id="tkknown">${dl}</datalist><select id="tkwho" aria-label="Which character" hidden></select><button type="submit" class="tk-go">Add</button></form>
      <div class="tk-pv" id="tkprev"></div>
      <div class="tk-msg" id="tkmsg" aria-live="polite">${msg || ''}</div>
      <h4>Your six <small>· ${six.length} of 6</small></h4><div class="tk-cast">${chips}</div>
      <div class="tk-fill">Fill from: <button type="button" class="tk-reset" data-sixstreet>who's on the street now</button> · <button type="button" class="tk-reset" data-sixorig>the original six</button>${six.length ? ` · <button type="button" class="tk-reset" data-sixclear>clear</button>` : ''}</div>
      <footer><button type="button" class="tk-reset" data-sixback>← Back</button><button type="button" class="tk-go" data-sixsave>Save my six</button></footer></div>`; }
  /* Jam 701b48e4: "I want whatever characters are on the screen represented here": every character on the street (chats AND Terminal windows), then the cast still waiting for a chat */
  /* Jam 7d20779d (Cory, 18 Dec 2026): "it says they're on the street now, I don't see them". Since busy-only, "On the street now" = exactly who is drawn (slots not gone);
     the ones with a chat or a Terminal window that are idle are "Resting", the rest of the cast is "Waiting for a chat" */
  function streetCast() { const out = [], seen = new Set();
    Object.values(slots).forEach(o => { if (o.gone || !o.r) return; const k = o.term ? 'term|' + o.term.id : o.r.key; if (seen.has(k)) return; seen.add(k); out.push(o.term ? { r: o.r, w: o.term } : { r: o.r }); });
    const used = claimed(), rest = [], isOut = r => out.some(x => !x.w && x.r.key === r.key);
    roster.forEach(r => { if ((isUsagi(r) || used.has(r.key)) && !isOut(r)) rest.push({ r }); });
    TERMS.forEach(w => { const r = TSPEC[w.id]; if (r && !seen.has('term|' + w.id)) rest.push({ r, w }); });
    return { out, rest, wait: roster.filter(r => !isOut(r) && !rest.some(x => !x.w && x.r.key === r.key)) }; }
  const castChip = (r, w) => `<span class="tk-chip">${A.icon(r)}${esc(r.name)} <small>${esc(r.anime)}${w ? ' · ⌨ ' + esc((w.title || 'Terminal').slice(0, 22)) : ''}</small>${isUsagi(r) ? '<i title="Always in the cast">🌙</i>' : w ? `<button type="button" data-rmterm="${esc(w.id)}" aria-label="Take ${esc(r.name)} off the street" title="Take off the street">×</button>` : `<button type="button" data-rm="${esc(r.key)}" aria-label="Remove ${esc(r.name)}" title="Remove">×</button>`}</span>`;
  function renderDlg(msg) { if (six) return renderSix(msg); const sc = streetCast(), castHtml = sc.out.map(x => castChip(x.r, x.w)).join('') || '<span class="tk-slot">nobody is working right now</span>', restHtml = sc.rest.map(x => castChip(x.r, x.w)).join(''), waitHtml = sc.wait.map(r => castChip(r)).join('');
    dlg.innerHTML = `<div class="tk-card tk-small" role="dialog" aria-label="Add an anime"><header><b>Add an anime</b><button type="button" class="x" data-close aria-label="Close">×</button></header>
      <form class="tk-one" id="tkform" autocomplete="off"><input type="text" id="tkanime" list="tkknown" placeholder="Type an anime, like Bleach" maxlength="48" spellcheck="false" aria-label="Anime name"><datalist id="tkknown">${dl}</datalist><select id="tkwho" aria-label="Which character" hidden></select><button type="submit" class="tk-go">Add</button></form>
      <div class="tk-pv" id="tkprev"></div>
      <div class="tk-msg" id="tkmsg" aria-live="polite">${msg || ''}</div>
      <h4>On the street now <small>· ${sc.out.length} out</small></h4><div class="tk-cast">${castHtml}</div>${restHtml ? `<h4>Resting <small>· ${sc.rest.length} · out when they're working or need you</small></h4><div class="tk-cast">${restHtml}</div>` : ''}${waitHtml ? `<h4>Waiting for a chat <small>· out when they get one</small></h4><div class="tk-cast">${waitHtml}</div>` : ''}
      <footer><button type="button" class="tk-reset" data-reset>${SIX ? 'Reset to my six' : 'Reset to the first six'}</button><button type="button" class="tk-six" data-six>⭐ Pick my default six</button></footer></div>`; }
  /* pick who from the anime (Cory, 10 Dec 2026): typing an anime fills the dropdown with its characters (cast.js), each in their fighting or sport outfit, with a preview */
  let picks = [];
  /* an anime we don't know (Cory's Jam e00b24b1: "samurai champloo… I don't even see the characters"): look up its real cast on AniList
     (main characters first, then the best-loved supporting ones), give each a look of its own, and keep the list so it works offline next time */
  const AL_KEY = 'tokyo-anilist-cast', AL = load(AL_KEY, {}), AL_Q = 'query($s:String){Media(search:$s,type:ANIME,sort:SEARCH_MATCH){title{english romaji} characters(perPage:12,sort:[ROLE,FAVOURITES_DESC]){edges{role node{name{first full} gender}}}}}';
  const alNorm = v => String(v || '').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]/g, '');
  let alTimer = 0, alBusy = '';
  function alCast(v) { const k = alNorm(v); if (!k) return null; const hit = AL[k]; if (hit && hit.list && hit.list.length) return hit.list.map(clone);
    if (hit && hit.none && Date.now() - hit.t < 864e5) return false;      // AniList had nothing for it today: keep the stand-in
    clearTimeout(alTimer); alTimer = setTimeout(() => alFetch(v, k), 450); return null; }
  async function alFetch(v, k) { if (alBusy === k) return; alBusy = k; let list = [];
    try { const d = await artGql(AL_Q, String(v).trim()), m = d && d.Media;
      if (m) { const anime = (m.title && (m.title.english || m.title.romaji) || v).trim(), seen = new Set();
        ((m.characters && m.characters.edges) || []).filter(e => e && e.node && e.role !== 'BACKGROUND').slice(0, 10).forEach(e => { const n = e.node.name || {}; let name = (n.first || n.full || '').trim(); if (!name) return; if (seen.has(name)) name = (n.full || name).trim(); if (seen.has(name)) return; seen.add(name);
          list.push(A.lookOf(name, anime, e.node.gender === 'Female' ? true : e.node.gender === 'Male' ? false : undefined)); }); } }
    catch (e) { alBusy = ''; if (/anilist 404/.test(e.message)) { AL[k] = { none: 1, t: Date.now() }; save(AL_KEY, AL); return updPick(); } const m = dlg.querySelector('#tkmsg'); if (m && alNorm(dlg.querySelector('#tkanime') && dlg.querySelector('#tkanime').value) === k) m.textContent = 'Couldn’t reach AniList to look up the characters. Check the internet and type it again.'; return; }
    alBusy = ''; AL[k] = list.length ? { list, t: Date.now() } : { none: 1, t: Date.now() }; save(AL_KEY, AL);
    const inp = dlg.querySelector('#tkanime'); if (!dlg.hidden && inp && alNorm(inp.value) === k) updPick(); }
  const castFor = v => { const sp = A.fromAnime(v); if (!sp) return []; const list = (window.ANIME_CAST || {})[sp.anime]; if (list && list.length) return list.map(clone);
    if (A.isKnown(v)) return [sp]; const real = alCast(v); return real || [real === false ? sp : Object.assign(sp, { pending: true })]; };
  function showPick() { const sel = dlg.querySelector('#tkwho'), pv = dlg.querySelector('#tkprev'); if (!sel || !pv) return; const p = picks[+sel.value || 0];
    pv.innerHTML = p ? `${A.svg(p, 96, 'stand')}<div><b>${esc(p.name)}</b><small>${esc(p.anime)} · ${esc(p.img ? 'Painted original' : p.beast ? (A.BEASTS[p.beast] || 'Animal') + ' sidekick' : A.OUTFITS[p.outfit] || p.outfit)}</small>${picks.length > 1 ? `<small>${picks.length} characters to pick from</small>` : ''}</div>` : ''; }
  function updPick() { const v = dlg.querySelector('#tkanime').value.trim(), sel = dlg.querySelector('#tkwho'); const was = sel.selectedOptions[0] && sel.selectedOptions[0].textContent;
    picks = v.length >= 2 ? castFor(v) : []; const on = p => six ? isUsagi(p) || six.some(r => sixId(r) === sixId(p)) : roster.some(r => r.name === p.name && r.anime === p.anime), why = p => !six ? ' · on the street' : isUsagi(p) ? ' · always out' : ' · in your six';
    sel.innerHTML = picks.map((p, i) => `<option value="${i}"${on(p) ? ' disabled' : ''}>${esc(p.name)}${on(p) ? why(p) : ''}</option>`).join(''); sel.hidden = !picks.length;
    const keep = picks.findIndex(p => p.name === was && !on(p)), free = picks.findIndex(p => !on(p)); if (keep >= 0) sel.value = String(keep); else if (free >= 0) sel.value = String(free);
    const m = dlg.querySelector('#tkmsg'), wait = picks.length === 1 && picks[0].pending;
    if (m && m.dataset.pick) { m.innerHTML = ''; m.dataset.pick = ''; }      // never leave an old anime's message under a new one (Jam e00b24b1: "Everyone from Rurouni Kenshin…" under Samurai Champloo)
    if (m && wait) { m.innerHTML = `Looking up the characters from <b>${esc(v)}</b>…`; m.dataset.pick = '1'; }
    if (m && picks.length && free < 0 && !wait) m.dataset.pick = '1';
    if (m && picks.length && free < 0 && !wait) m.innerHTML = `Everyone from <b>${esc(picks[0].anime)}</b> is already ${six ? 'in your six' : 'on the street'}. Try another anime.`; showPick(); }
  dlg.addEventListener('input', e => { if (e.target.id === 'tkanime') updPick(); });
  dlg.addEventListener('change', e => { if (e.target.id === 'tkwho') showPick(); });
  const openDlg = () => { six = null; renderDlg(); dlg.hidden = false; setTimeout(() => { const n = dlg.querySelector('#tkanime'); if (n) n.focus(); }, 30); };
  const closeDlg = () => { dlg.hidden = true; };
  add.onclick = openDlg;
  dlg.addEventListener('submit', e => { e.preventDefault(); const v = dlg.querySelector('#tkanime').value.trim(); if (!v) return;
    const sel = dlg.querySelector('#tkwho'); if (!picks.length) updPick(); const spec = picks.length ? clone(picks[+sel.value || 0]) : A.fromAnime(v); if (!spec) return; delete spec.key;
    if (spec.pending) { const m = dlg.querySelector('#tkmsg'); if (m) { m.innerHTML = `Still looking up the characters from <b>${esc(v)}</b>… one second.`; m.dataset.pick = '1'; } return; }      // never add a stand-in named after the show
    if (six) { const say = m => { renderSix(m); openFocus(); };
      if (spec.img) return say('Painted originals can’t be in the six. Pick someone from an anime.');
      if (isUsagi(spec)) return say('Sailor Moon is always on the street, so she doesn’t need a spot.');
      if (six.some(r => sixId(r) === sixId(spec))) return say(`<b>${esc(spec.name)}</b> is already in your six.`);
      if (six.length >= 6) return say('Your six is full. Take someone out (×) to swap them.');
      six.push(spec); return say(`${A.icon(spec)} <b>${esc(spec.name)}</b> is in your six${six.length < 6 ? ` · ${6 - six.length} to go` : '. Press Save my six'}.`); }
    if (roster.some(r => r.name === spec.name && r.anime === spec.anime)) { renderDlg(`<b>${esc(spec.name)}</b> from ${esc(spec.anime)} is already on the street. Pick someone else, or add another anime.`); return openFocus(); }
    const base = spec.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'char'; let key = base, n = 2; while (charOf(key)) key = base + '-' + n++;
    roster.push(Object.assign(spec, { key })); saveRoster(); if (BAN.delete(idOf(spec))) saveBan(); renderDlg(`${A.icon(spec)} <b>${esc(spec.name)}</b> from ${esc(spec.anime)} joined the street.`); openFocus(); setTimeout(() => { const o = slots['idle|' + key]; if (o) o.pop = 1; }, 60); });
  askMore = n => { if (!dlg.hidden) return; renderDlg(`${n === 1 ? 'A chat is' : n + ' chats are'} waiting for a character: everyone on the street already has one, and nobody is used twice. Add another anime.`); dlg.hidden = false; openFocus(); };
  const openFocus = () => setTimeout(() => { const n = dlg.querySelector('#tkanime'); if (n) n.focus(); }, 20);
  dlg.addEventListener('click', e => { if (e.target === dlg) return closeDlg(); const b = e.target.closest('button'); if (!b || b.type === 'submit') return;
    if (b.dataset.close !== undefined) return closeDlg();
    if (b.dataset.rm) { const gone = charOf(b.dataset.rm); if (isUsagi(gone)) return renderDlg('Sailor Moon always stays on the street.'); if (roster.length <= 1) return renderDlg('Keep at least one character on the street.'); roster = roster.filter(r => r.key !== b.dataset.rm); saveRoster(); Object.keys(MAP).forEach(k => { if (MAP[k] === b.dataset.rm) delete MAP[k]; }); saveMap(); if (gone) { BAN.add(idOf(gone)); saveBan(); } return renderDlg(gone ? `<span><b>${esc(gone.name)}</b> left the street.</span>` : ''); }
    if (b.dataset.rmterm) { const w = TERMS.find(x => x.id === b.dataset.rmterm); if (!w) return renderDlg(); const gone = TSPEC[w.id]; if (gone) { BAN.add(idOf(gone)); saveBan(); } delete TSPEC[w.id]; delete TCH[w.id];
      const used = new Set(roster.map(idOf).concat([...BAN])); TERMS.forEach(x => { if (x !== w && TSPEC[x.id]) used.add(idOf(TSPEC[x.id])); }); const nr = termChar(w, used), o = slots['term|' + w.id]; if (o) { o.pop = 1; o.hop = 1; }
      return renderDlg(`${A.icon(nr)}<span><b>${esc(gone ? gone.name : 'They')}</b> left the street. <b>${esc(nr.name)}</b> took the “${esc((w.title || 'Terminal').slice(0, 26))}” window.</span>`); }
    if (b.dataset.reset !== undefined) { roster = firstSix(); pinUsagi(); saveRoster(); roster.forEach(r => BAN.delete(idOf(r))); saveBan(); return renderDlg(SIX ? 'Back to your six, with Sailor Moon.' : 'Back to the first six, with Sailor Moon.'); }
    if (b.dataset.six !== undefined) { six = SIX ? firstSix().map(s => (delete s.key, s)) : []; renderSix(SIX ? 'Your saved six. Swap anyone, then Save.' : 'Pick up to six. Nobody is picked for you.'); return openFocus(); }
    if (!six) return;
    const pool6 = l => { const seen = new Set(); return l.filter(s => s && !s.img && !isUsagi(s) && !seen.has(sixId(s)) && seen.add(sixId(s))).slice(0, 6).map(s => { const c = clone(s); delete c.key; return c; }); };
    if (b.dataset.sixrm !== undefined) { six.splice(+b.dataset.sixrm, 1); return renderSix(); }
    if (b.dataset.sixstreet !== undefined) { six = pool6(roster); return renderSix('Filled from who’s on the street now.'); }
    if (b.dataset.sixorig !== undefined) { six = pool6(A.STARTERS); return renderSix('Filled with the original six.'); }
    if (b.dataset.sixclear !== undefined) { six = []; renderSix('Cleared. Type an anime to start.'); return openFocus(); }
    if (b.dataset.sixback !== undefined) { six = null; return renderDlg(); }
    if (b.dataset.sixsave !== undefined) { if (!six.length) return renderSix('Pick at least one character first.');
      SIX = six.map(sixId); save('tokyo-six', SIX); six = null; return renderDlg(`Saved your six. <b>Reset to my six</b> puts them on the street.`); } });
  addEventListener('keydown', e => { if (!dlg.hidden && e.key === 'Escape') { e.stopImmediatePropagation(); e.preventDefault(); closeDlg(); } }, true);
  dlg.addEventListener('keydown', e => e.stopPropagation());      // typing a name never sets off a shortcut (M, V, F…)

  setTimeout(() => D.chats.forEach(UI.renderChat), 0);
  /* Jam 341deadc: ⚔️ Fight | 🚶 Walk around, under 📋 Tasks and 📝 Meeting notes (top right) */
  (function modeButtons() {
    document.head.insertAdjacentHTML('beforeend', `<style>
      .tk-mode { position:fixed; z-index:9; display:flex; gap:2px; padding:3px; border:1px solid #ffd23e99; background:#120d2acc; border-radius:999px; backdrop-filter:blur(12px); box-shadow:0 0 16px -4px #ffd23e, inset 0 0 12px -6px #ffd23e; }
      .tk-mode button { border:0; background:transparent; color:#fff; font:700 13px/1 var(--body, system-ui); padding:7px 13px; border-radius:999px; cursor:pointer; white-space:nowrap; transition:background .15s, color .15s; }
      .tk-mode button:hover { background:#ffffff1f; }
      .tk-mode button[aria-pressed="true"] { background:#ffd23e; color:#1a1030; }
      .tk-mode[hidden], body.wb .tk-mode, body.beside .tk-mode, body.leaving .tk-mode { display:none !important; }
    </style>`);
    const box = document.createElement('div'); box.className = 'tk-mode'; box.setAttribute('role', 'group'); box.setAttribute('aria-label', 'What the characters do');
    box.innerHTML = '<button type="button" data-mode="fight" title="Two characters fight in the ring, everyone else watches">⚔️ Fight</button><button type="button" data-mode="walk" title="No fights: everyone just walks around">🚶 Walk around</button>';
    document.body.append(box);
    const paint = () => box.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mode === MODE.v)));
    box.addEventListener('click', e => { const b = e.target.closest('button[data-mode]'); if (!b) return; e.stopPropagation(); MODE.v = b.dataset.mode; localStorage.setItem('tokyo-mode', MODE.v); paint(); if (UI.sfx) UI.sfx('click'); });
    function place() { const t = $('tod'), r = t && t.getBoundingClientRect(), mn = document.querySelector('.mn-btn'), m = mn && !mn.hidden && mn.getBoundingClientRect(), tb = document.querySelector('.tt-btn'), q = tb && !tb.hidden && tb.getBoundingClientRect();
      const top = m && m.height ? m.bottom + 8 : q && q.height ? q.bottom + 8 : r && r.height ? r.bottom + 54 : 64, right = r && r.width ? Math.max(12, innerWidth - r.right) : 18;
      box.style.top = top + 'px'; box.style.right = right + 'px'; box.hidden = [...document.querySelectorAll('.mn-pane, .tt-pane')].some(p => !p.hidden); }
    /* 🖥️ HeyGen Computer (Cory, 22 Dec 2026): under ⚔️ Fight | 🚶 Walk around. Starts a new character's chat that makes videos with HeyGen Computer
       (the HeyGen connector Claude already has: video models, files, memory, HyperFrames editing). The box is filled in; he types the idea and sends. */
    document.head.insertAdjacentHTML('beforeend', `<style>
      .tk-hgc { position:fixed; z-index:9; border:1px solid #7fd8ff99; background:#120d2acc; color:#fff; font:700 13px/1 var(--body, system-ui); padding:10px 15px; border-radius:999px; cursor:pointer; white-space:nowrap; backdrop-filter:blur(12px); box-shadow:0 0 16px -4px #7fd8ff, inset 0 0 12px -6px #7fd8ff; transition:background .15s, color .15s; }
      .tk-hgc:hover { background:#7fd8ff; color:#1a1030; }
      .tk-hgc[hidden], body.wb .tk-hgc, body.beside .tk-hgc, body.leaving .tk-hgc { display:none !important; }
    </style>`);
    const hgc = document.createElement('button'); hgc.type = 'button'; hgc.className = 'tk-hgc'; hgc.textContent = '🖥️ HeyGen Computer'; hgc.title = 'New chat that makes a video with HeyGen Computer';
    document.body.append(hgc);
    hgc.addEventListener('click', e => { e.stopPropagation(); const c = plainChat({ title: 'HeyGen Computer', short: 'Computer' });
      setTimeout(() => { const vis = el => el && el.offsetParent !== null, i = [$('tctext'), $('chati')].find(vis); if (!i || !c) return; i.value = 'Use HeyGen Computer (the HeyGen connector) to make this video, and send me the link when it is done: ';
        i.dispatchEvent(new Event('input', { bubbles: true })); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }, 250); });
    const place2 = () => { const r = box.getBoundingClientRect(); hgc.hidden = box.hidden; if (r.height) { hgc.style.top = (r.bottom + 8) + 'px'; hgc.style.right = (innerWidth - r.right) + 'px'; } };
    /* 💬 Slack tags (Cory's Jam 520a78d7, 23 Dec 2026): under 🖥️ HeyGen Computer. "If I am tagged on something in Slack and I haven't
       replied, I want the button to be glowing red and bouncing so that I can review it and reply to it." mentions.py looks every 5 min.
       Click = list of the tags: Open in Slack, ✍️ Draft reply (a new chat drafts it in the thread, never sends), ✓ Done (hide it). */
    document.head.insertAdjacentHTML('beforeend', `<style>
      .tk-sm { position:fixed; z-index:9; border:1px solid #ffffff55; background:#120d2acc; color:#fff; font:700 13px/1 var(--body, system-ui); padding:10px 15px; border-radius:999px; cursor:pointer; white-space:nowrap; backdrop-filter:blur(12px); box-shadow:0 0 12px -6px #fff; transition:background .15s, color .15s; }
      .tk-sm:hover { background:#ffffff26; }
      .tk-sm.hot { border-color:#ff4d5e; background:#d3122bdd; box-shadow:0 0 18px 2px #ff2d45, 0 0 40px 6px #ff2d4588, inset 0 0 10px #ffb3bb88; animation:tkSmBounce 1s ease-in-out infinite, tkSmGlow 1.4s ease-in-out infinite; }
      .tk-sm.hot:hover { background:#ff2d45; animation-play-state:paused; }
      @keyframes tkSmBounce { 0%,100% { transform:translateY(0) } 30% { transform:translateY(-9px) } 50% { transform:translateY(0) } 65% { transform:translateY(-4px) } 80% { transform:translateY(0) } }
      @keyframes tkSmGlow { 0%,100% { box-shadow:0 0 14px 1px #ff2d45, 0 0 30px 4px #ff2d4566 } 50% { box-shadow:0 0 26px 6px #ff2d45, 0 0 60px 14px #ff2d4599 } }
      .tk-sm[hidden], body.wb .tk-sm, body.beside .tk-sm, body.leaving .tk-sm { display:none !important; }
      .tk-smp { position:fixed; z-index:30; width:min(420px, 90vw); max-height:min(70vh, 640px); overflow:auto; background:#120d2af2; color:#fff; border:1px solid #ff4d5e88; border-radius:18px; padding:14px; box-shadow:0 18px 50px -10px #000c, 0 0 24px -8px #ff2d45; backdrop-filter:blur(14px); font:500 13px/1.4 var(--body, system-ui); }
      .tk-smp[hidden] { display:none !important; }
      .tk-smp h4 { margin:0 0 4px; font:800 15px/1.2 var(--body, system-ui); display:flex; align-items:center; gap:8px; }
      .tk-smp h4 span { flex:1; }
      .tk-smp .sub { opacity:.65; font-size:12px; margin-bottom:10px; }
      .tk-smp .it { background:#ffffff12; border:1px solid #ffffff1f; border-radius:12px; padding:10px 11px; margin-top:8px; }
      .tk-smp .who { font-weight:800; } .tk-smp .ch { opacity:.7; font-weight:600; } .tk-smp .ago { opacity:.55; font-size:11.5px; float:right; }
      .tk-smp .tx { margin:5px 0 8px; opacity:.92; word-break:break-word; }
      .tk-smp button { border:1px solid #ffffff40; background:#ffffff14; color:#fff; font:700 12px/1 var(--body, system-ui); padding:7px 10px; border-radius:999px; cursor:pointer; margin-right:6px; }
      .tk-smp button:hover { background:#ffffff30; } .tk-smp button.go { background:#ff2d45; border-color:#ff2d45; } .tk-smp button.go:hover { background:#ff5266; }
      .tk-smp .x { margin:0; padding:5px 9px; }
      .tk-smp .none { padding:18px 4px; text-align:center; opacity:.8; }
      .tk-sm.warm { border-color:#ffd23f; background:#8a6a00dd; box-shadow:0 0 16px 1px #ffc21a, 0 0 34px 4px #ffc21a66, inset 0 0 10px #fff1b388; }
      .tk-sm.warm:hover { background:#b88d00; }
      .tk-smp .it.ag { background:#ffc21a1c; border-color:#ffd23f99; box-shadow:0 0 14px -6px #ffc21a; }
      .tk-smp .agt { display:block; color:#ffd23f; font-weight:800; font-size:12px; margin:-2px 0 8px; }
      .tk-smp button.ag { background:#ffc21a; border-color:#ffc21a; color:#1a1030; } .tk-smp button.ag:hover { background:#ffd84d; }
    </style>`);
    const sm = document.createElement('button'); sm.type = 'button'; sm.className = 'tk-sm'; sm.hidden = true;
    const smp = document.createElement('div'); smp.className = 'tk-smp'; smp.hidden = true; smp.setAttribute('role', 'dialog'); smp.setAttribute('aria-label', 'Slack tags waiting on your reply');
    document.body.append(sm, smp);
    const SM = { data: null }, smEsc = t => String(t == null ? '' : t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
    const smAgo = s => { const m = Math.round((Date.now() / 1000 - (+s || 0)) / 60); return !s ? '' : m < 1 ? 'just now' : m < 60 ? m + ' min ago' : m < 1440 ? Math.round(m / 60) + ' h ago' : Math.round(m / 1440) + ' d ago'; };
    const smItems = () => (SM.data && SM.data.items) || [];
    /* 🤖 Give it to an agent (Cory's Jam 679e2309, 23 Dec 2026): "another button … so I can tell it: verify this is fixed in prod and then reply to
       the thread with the information gathered. Then change this from red to yellow, showing me there is an agent working on this already."
       A tag is taken while its chat is still here and has been sent something (a chat closed empty goes away, and so does the claim).
       Yellow card = an agent has it; the pill is yellow when every tag has an agent, red while any tag still has nobody. */
    const smChat = ts => { const id = SM.data && SM.data.agents && SM.data.agents[ts], c = id && D.chats.find(x => x.id === id);
      return c && c.state !== 'gone' && ((c.msgs && c.msgs.length) || c.queued || c.state === 'working') ? c : null; };
    const smTaken = c => !c ? '' : c.state === 'working' ? 'working on it' : c.state === 'waiting' ? 'needs you' : 'done, check its reply';
    const smSig = () => smItems().map(i => { const c = smChat(i.ts); return i.ts + (c ? c.id + c.state : ''); }).join();
    const smPaint = () => { const l = smItems(), n = l.length, free = l.filter(i => !smChat(i.ts)).length, ag = n - free;
      sm.classList.toggle('hot', free > 0); sm.classList.toggle('warm', n > 0 && free === 0);
      sm.textContent = !n ? '💬 Slack tags ✓' : free ? `💬 ${free} Slack tag${free === 1 ? '' : 's'} to answer` + (ag ? ` · 🤖 ${ag} with an agent` : '') : `🤖 Agent${n === 1 ? ' is' : 's are'} on ${n === 1 ? 'your Slack tag' : 'your ' + n + ' Slack tags'}`;
      sm.title = !n ? 'No Slack tags waiting on your reply' + (SM.data && SM.data.checked ? ' (checked ' + smAgo(SM.data.checked) + ')' : '') : free ? 'You were tagged in Slack and have not replied. Click to review and reply.' : 'An agent chat is working on every tag. Click to see them.';
      SM.sig = smSig(); if (!smp.hidden) smRender(); };
    function smRender() { const d = SM.data || {}, l = smItems();
      smp.innerHTML = `<h4><span>💬 Slack tags waiting on you</span><button type="button" class="x" data-smcheck title="Look in Slack again now">${d.checking ? '⏳' : '↻'}</button><button type="button" class="x" data-smclose title="Close">✕</button></h4>
        <div class="sub">${d.checking ? 'Looking in Slack now…' : d.checked ? 'Checked ' + smAgo(d.checked) : 'Not checked yet'}${d.ok === false ? ' · last look failed, showing the one before' : ''} · people only, last 7 days</div>` +
        (l.length ? l.map(i => { const c = smChat(i.ts); return `<div class="it${c ? ' ag' : ''}" data-ts="${smEsc(i.ts)}"><span class="ago">${smAgo(i.ts)}</span><span class="who">${smEsc(i.from)}</span> <span class="ch">in ${smEsc(i.channel)}</span>
          <div class="tx">${smEsc(i.text)}</div>${c ? `<span class="agt">🤖 ${smEsc(c.short || 'An agent')} is on it · ${smTaken(c)}</span>` : ''}<button type="button" class="go" data-smopen>Open in Slack</button>${c ? '<button type="button" class="ag" data-smshow title="Open the agent chat working on this tag">👀 Show agent</button>' : '<button type="button" data-smagent title="New agent chat with this thread: tell it what to do (for example, verify it is fixed in prod, then reply in the thread)">🤖 Give to agent</button><button type="button" data-smdraft>✍️ Draft reply</button>'}<button type="button" data-smdone title="Hide it: you handled it another way">✓ Done</button></div>`; }).join('')
          : `<div class="none">Nothing waiting. Every tag has your reply. 🎉</div>`); }
    async function smPoll() { try { const r = await fetch('/api/mentions'); if (r.ok) SM.data = await r.json(); } catch (e) {} smPaint(); }
    const smPost = (u, b) => fetch(u, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b || {}) }).catch(() => {});
    sm.addEventListener('click', e => { e.stopPropagation(); if (UI.sfx) UI.sfx('click'); smp.hidden = !smp.hidden; if (!smp.hidden) { smRender(); place3(); } });
    smp.addEventListener('click', e => { e.stopPropagation(); const b = e.target.closest('button'); if (!b) return; const it = b.closest('.it'), ts = it && it.dataset.ts, item = smItems().find(i => i.ts === ts);
      if (b.dataset.smclose !== undefined) { smp.hidden = true; return; }
      if (b.dataset.smcheck !== undefined) { if (SM.data) SM.data.checking = true; smRender(); smPost('/api/mentions/check'); [3, 30, 60, 90].forEach(t => setTimeout(smPoll, t * 1000)); return; }
      if (b.dataset.smopen !== undefined && ts) { smPost('/api/mentions/open', { ts }); return; }
      if (b.dataset.smdone !== undefined && ts) { SM.data.items = smItems().filter(i => i.ts !== ts); smPost('/api/mentions/done', { ts }).then(smPoll); smPaint(); return; }
      if (b.dataset.smshow !== undefined && ts) { const c = smChat(ts); smp.hidden = true; if (c) UI.open({ kind: 'chat', id: c.id }); return; }
      const agent = b.dataset.smagent !== undefined;
      if ((agent || b.dataset.smdraft !== undefined) && item) { smp.hidden = true; const c = plainChat(agent ? { title: 'Slack tag: ' + item.from } : { title: 'Slack reply: ' + item.from, short: 'Reply' });
        if (c) { SM.data.agents = Object.assign({}, SM.data.agents, { [ts]: c.id }); smPost('/api/mentions/agent', { ts, chat: c.id }); }
        setTimeout(() => { const vis = el => el && el.offsetParent !== null, i = [$('tctext'), $('chati')].find(vis); if (!i || !c) return;
          i.value = agent ? `${item.from} tagged me in Slack (${item.channel}) and I have not replied: ${item.link}\nWhat they said: "${item.text}"\nRead the whole thread first, then do what I ask below. When you are done, draft my reply in that thread with slack_send_message_draft, with what you found (lead with the result and the proof). Draft only, never send. Show me the draft here.\nWhat I want done: `
            : `${item.from} tagged me in Slack (${item.channel}) and I have not replied: ${item.link}\nRead the whole thread, then draft my reply in that thread with slack_send_message_draft. Draft only, never send. Show me the draft here. My notes for the reply: `;
          i.dispatchEvent(new Event('input', { bubbles: true })); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }, 250); } });
    addEventListener('keydown', e => { if (!smp.hidden && e.key === 'Escape') { smp.hidden = true; } });
    document.addEventListener('click', e => { if (!smp.hidden && !smp.contains(e.target) && e.target !== sm) smp.hidden = true; });
    const place3 = () => { const r = hgc.getBoundingClientRect(); sm.hidden = hgc.hidden || !(SM.data && SM.data.configured); if (sm.hidden) smp.hidden = true;
      if (r.height) { sm.style.top = (r.bottom + 8) + 'px'; sm.style.right = (innerWidth - r.right) + 'px'; }
      const q = sm.getBoundingClientRect(); if (q.height) { smp.style.top = (q.bottom + 8) + 'px'; smp.style.right = (innerWidth - q.right) + 'px'; } };
    smPoll(); setInterval(smPoll, 30000); setInterval(() => { if (SM.data && smSig() !== SM.sig) smPaint(); }, 1500);      // yellow as soon as the agent chat is sent, red again if it is closed empty
    /* ⬆️ Claude Code update (Cory's Jam 78ea0e2f, 23 Dec 2026): "If update available, run brew upgrade claude-code: I want to see a button
       here that indicates that that's available and to do it right away." ccupdate.py looks hourly; the button shows only while a newer
       version is out (green, glowing). One click runs brew upgrade in the background; open chats keep their version, new chats get the new one. */
    document.head.insertAdjacentHTML('beforeend', `<style>
      .tk-up { position:fixed; z-index:9; border:1px solid #5dff9a; background:#0f7a3cdd; color:#fff; font:700 13px/1 var(--body, system-ui); padding:10px 15px; border-radius:999px; cursor:pointer; white-space:nowrap; backdrop-filter:blur(12px); box-shadow:0 0 16px 1px #2dff7a, 0 0 34px 4px #2dff7a55, inset 0 0 10px #c6ffd988; animation:tkUpGlow 1.6s ease-in-out infinite; transition:background .15s; }
      .tk-up:hover { background:#16a352; animation-play-state:paused; }
      .tk-up.busy { cursor:progress; animation:none; background:#120d2acc; border-color:#5dff9a99; box-shadow:0 0 12px -4px #2dff7a; }
      .tk-up.done { animation:none; background:#120d2acc; border-color:#5dff9a99; box-shadow:0 0 12px -4px #2dff7a; }
      .tk-up.err { animation:none; background:#8a1020dd; border-color:#ff4d5e; box-shadow:0 0 14px -2px #ff2d45; }
      @keyframes tkUpGlow { 0%,100% { box-shadow:0 0 12px 1px #2dff7a, 0 0 26px 3px #2dff7a44 } 50% { box-shadow:0 0 24px 6px #2dff7a, 0 0 54px 12px #2dff7a88 } }
      .tk-up[hidden], body.wb .tk-up, body.beside .tk-up, body.leaving .tk-up { display:none !important; }
    </style>`);
    const up = document.createElement('button'); up.type = 'button'; up.className = 'tk-up'; up.hidden = true; document.body.append(up);
    const UP = { d: null, t: 0 };
    const upShow = () => { const d = UP.d; if (!d) return false; return d.updating || d.available || !!d.error || (d.updated_at && Date.now() / 1000 - d.updated_at < 600); };
    const upPaint = () => { const d = UP.d || {};
      up.classList.toggle('busy', !!d.updating); up.classList.toggle('err', !d.updating && !!d.error); up.classList.toggle('done', !d.updating && !d.error && !d.available);
      up.textContent = d.updating ? '⏳ Updating Claude Code…' : d.error ? '⚠️ Claude Code update failed · retry' : d.available ? `⬆️ Update Claude Code · ${d.latest}` : `✓ Claude Code ${d.updated || d.installed} installed`;
      up.title = d.updating ? 'Running brew upgrade --cask claude-code' : d.error ? 'brew said: ' + d.error + '\nClick to try again.' : d.available ? `You have ${d.installed}. Click to run brew upgrade --cask claude-code now.` : 'Updated. New chats use the new version; open chats keep theirs until restarted.'; };
    async function upPoll() { try { const r = await fetch('/api/ccupdate'); if (r.ok) UP.d = await r.json(); } catch (e) {} upPaint(); place4();
      clearTimeout(UP.t); UP.t = setTimeout(upPoll, UP.d && UP.d.updating ? 3000 : 60000); }
    up.addEventListener('click', async e => { e.stopPropagation(); const d = UP.d; if (!d || d.updating || (!d.available && !d.error)) return; if (UI.sfx) UI.sfx('click');
      d.updating = true; d.error = ''; upPaint(); await smPost('/api/ccupdate/run'); setTimeout(upPoll, 1500); });
    function place4() { const a = [sm, hgc].find(b => !b.hidden && b.getBoundingClientRect().height); up.hidden = !a || !upShow();
      if (!up.hidden) { const r = a.getBoundingClientRect(); up.style.top = (r.bottom + 8) + 'px'; up.style.right = (innerWidth - r.right) + 'px'; } }
    upPoll();
    /* ⌛ Claude tabs in Chrome (Cory's Jam c152dd5e, 23 Dec 2026): "if they are done close them ... or do something that I know they're
       still unsolved or still being worked on". chrometabs.py closes a "✅Claude" group's tab 10 min after it finished; this chip shows the
       "⌛Claude" ones still working (cloud and claude.ai sessions too). Click = bring the next one forward in Chrome. */
    document.head.insertAdjacentHTML('beforeend', `<style>
      .tk-cg { position:fixed; z-index:9; border:1px solid #ffd36b; background:#5a3d00dd; color:#fff; font:700 13px/1 var(--body, system-ui); padding:10px 15px; border-radius:999px; cursor:pointer; white-space:nowrap; backdrop-filter:blur(12px); box-shadow:0 0 12px -2px #ffb300; }
      .tk-cg:hover { background:#7a5400; }
      .tk-cg[hidden], body.wb .tk-cg, body.beside .tk-cg, body.leaving .tk-cg { display:none !important; }
    </style>`);
    const cg = document.createElement('button'); cg.type = 'button'; cg.className = 'tk-cg'; cg.hidden = true; document.body.append(cg);
    const CG = { d: null, i: 0 };
    const cgAge = s => { const m = Math.round((Date.now() / 1000 - s) / 60); return m < 1 ? 'just now' : m < 60 ? m + ' min' : Math.round(m / 6) / 10 + ' h'; };
    const cgPaint = () => { const w = (CG.d && CG.d.working) || [], d = (CG.d && CG.d.done) || [];
      cg.textContent = `⌛ ${w.length} Claude tab${w.length === 1 ? '' : 's'} still working` + (d.length ? ` · ✅ ${d.length} closing soon` : '');
      cg.title = w.map(t => `⌛ ${t.title || t.url} · working, seen ${cgAge(t.since)}`).concat(d.map(t => `✅ ${t.title || t.url} · done, ` + (t.closes_in == null ? 'kept open (you are on it)' : `closes in ${Math.ceil(t.closes_in / 60)} min`))).join('\n') + (w.length ? '\nClick to see the working one in Chrome.' : ''); };
    async function cgPoll() { try { const r = await fetch('/api/chromegroups'); if (r.ok) CG.d = await r.json(); } catch (e) {} cgPaint(); place5(); }
    cg.addEventListener('click', async e => { e.stopPropagation(); const w = (CG.d && CG.d.working) || []; if (!w.length) return; if (UI.sfx) UI.sfx('click');
      const t = w[CG.i++ % w.length]; await smPost('/api/chromegroups/show', { tab: t.tab }); });
    function place5() { const a = [up, sm, hgc].find(b => !b.hidden && b.getBoundingClientRect().height); cg.hidden = !a || !(CG.d && CG.d.working && CG.d.working.length);
      if (!cg.hidden) { const r = a.getBoundingClientRect(); cg.style.top = (r.bottom + 8) + 'px'; cg.style.right = (innerWidth - r.right) + 'px'; } }
    cgPoll(); setInterval(cgPoll, 20000);
    /* 📱 Phone app tests (Cory, 23 Dec 2026): "a button ... for automation testing for iPhone ... if it's going it's going, and have an ETA of
       how long it has left when I click on it and how many bugs are found, and another one to add tests". Under the right-hand stack.
       iostest.py runs the suite on the plugged-in phone; the pill pulses blue while it runs (files done / ETA), red when tests failed.
       Failing tests are "possible bugs": 🔍 opens a chat that checks product bug vs test drift. ➕ Add a test opens a chat to write one. */
    document.head.insertAdjacentHTML('beforeend', `<style>
      .tk-io { position:fixed; z-index:9; border:1px solid #8fb4ff99; background:#120d2acc; color:#fff; font:700 13px/1 var(--body, system-ui); padding:10px 15px; border-radius:999px; cursor:pointer; white-space:nowrap; backdrop-filter:blur(12px); box-shadow:0 0 16px -4px #8fb4ff, inset 0 0 12px -6px #8fb4ff; transition:background .15s; }
      .tk-io:hover { background:#8fb4ff33; }
      .tk-io.run { border-color:#5ab0ff; background:#0f3d7add; animation:tkIoGlow 1.6s ease-in-out infinite; }
      .tk-io.bad { border-color:#ff4d5e; background:#8a1020dd; box-shadow:0 0 16px -2px #ff2d45; }
      .tk-io.good { border-color:#5dff9a99; box-shadow:0 0 14px -4px #2dff7a; }
      @keyframes tkIoGlow { 0%,100% { box-shadow:0 0 12px 1px #2d8bff, 0 0 26px 3px #2d8bff44 } 50% { box-shadow:0 0 22px 5px #2d8bff, 0 0 48px 10px #2d8bff88 } }
      .tk-io[hidden], body.wb .tk-io, body.beside .tk-io, body.leaving .tk-io { display:none !important; }
      .tk-iop { position:fixed; z-index:30; width:min(460px, 92vw); max-height:min(74vh, 700px); overflow:auto; background:#0e1430f2; color:#fff; border:1px solid #5ab0ff88; border-radius:18px; padding:14px; box-shadow:0 18px 50px -10px #000c, 0 0 24px -8px #2d8bff; backdrop-filter:blur(14px); font:500 13px/1.4 var(--body, system-ui); }
      .tk-iop[hidden], body.wb .tk-iop, body.beside .tk-iop { display:none !important; }
      .tk-iop h4 { margin:0 0 4px; font:800 15px/1.2 var(--body, system-ui); display:flex; align-items:center; gap:8px; } .tk-iop h4 span { flex:1; }
      .tk-iop .sub { opacity:.7; font-size:12px; margin-bottom:10px; }
      .tk-iop .big { font:800 22px/1.15 var(--body, system-ui); margin:6px 0 2px; } .tk-iop .big small { font-size:13px; opacity:.7; font-weight:700; }
      .tk-iop .bar { height:8px; border-radius:99px; background:#ffffff1a; overflow:hidden; margin:8px 0 6px; } .tk-iop .bar i { display:block; height:100%; background:linear-gradient(90deg, #2d8bff, #7fd8ff); border-radius:99px; transition:width .6s; }
      .tk-iop .cnt { display:flex; gap:12px; margin:8px 0 4px; font-weight:800; } .tk-iop .cnt .f { color:#ff8090; } .tk-iop .cnt .p { color:#7dffb3; } .tk-iop .cnt .s { opacity:.6; }
      .tk-iop .row { display:flex; flex-wrap:wrap; gap:6px; margin-top:10px; }
      .tk-iop button { border:1px solid #ffffff40; background:#ffffff14; color:#fff; font:700 12px/1 var(--body, system-ui); padding:8px 11px; border-radius:999px; cursor:pointer; }
      .tk-iop button:hover { background:#ffffff30; } .tk-iop button.go { background:#2d8bff; border-color:#2d8bff; } .tk-iop button.go:hover { background:#4f9eff; }
      .tk-iop button.stop { background:#d3122b; border-color:#d3122b; } .tk-iop button:disabled { opacity:.45; cursor:default; }
      .tk-iop .x { margin:0; padding:5px 9px; }
      .tk-iop h5 { margin:14px 0 4px; font:800 12px/1 var(--body, system-ui); letter-spacing:.06em; text-transform:uppercase; opacity:.75; }
      .tk-iop .it { background:#ff2d4514; border:1px solid #ff4d5e55; border-radius:12px; padding:9px 10px; margin-top:7px; }
      .tk-iop .it b { display:block; word-break:break-word; } .tk-iop .it small { display:block; opacity:.6; margin:2px 0 7px; }
      .tk-iop .err { background:#ff2d4522; border:1px solid #ff4d5e88; border-radius:10px; padding:8px 10px; margin-top:8px; }
      .tk-iop select { background:#ffffff14; color:#fff; border:1px solid #ffffff40; border-radius:999px; font:700 12px/1 var(--body, system-ui); padding:7px 9px; }
      .tk-iop select option { color:#000; }
      .tk-iop .ioask { display:flex; gap:6px; margin-top:8px; align-items:flex-end; } .tk-iop .ioask[hidden] { display:none; }
      .tk-iop .ioask textarea { flex:1; min-height:34px; max-height:120px; resize:none; background:#ffffff14; color:#fff; border:1px solid #ffffff40; border-radius:12px; padding:8px 10px; font:500 12px/1.35 var(--body, system-ui); }
      .tk-iop .ioask textarea::placeholder { color:#ffffff88; } .tk-iop button.iochat { background:#7a3cff; border-color:#7a3cff; } .tk-iop button.iochat:hover { background:#9161ff; }
    </style>`);
    const io = document.createElement('button'); io.type = 'button'; io.className = 'tk-io'; io.hidden = true;
    const iop = document.createElement('div'); iop.className = 'tk-iop'; iop.hidden = true; iop.setAttribute('role', 'dialog'); iop.setAttribute('aria-label', 'Phone app tests');
    document.body.append(io, iop);
    const IO = { d: null, t: 0, msg: '' };
    const ioDur = s => { s = Math.max(0, Math.round(+s || 0)); if (s < 60) return s + ' s'; const m = Math.round(s / 60); return m < 60 ? m + ' min' : Math.floor(m / 60) + ' h ' + (m % 60) + ' min'; };
    const ioCount = r => { const t = (r && r.tests) || []; return { p: t.filter(x => x.result === 'passed').length, f: t.filter(x => x.result === 'failed'), s: t.filter(x => x.result === 'skipped').length }; };
    const ioDone = r => ((r && r.files) || []).filter(x => x.end).length;
    const ioLabel = () => (IO.d && IO.d.label) || 'iPhone app';
    const ioPaint = () => { const d = IO.d || {}, r = d.run || {}, c = ioCount(r), n = (r.plan || []).length;
      io.classList.toggle('run', !!r.running); io.classList.toggle('bad', !r.running && c.f.length > 0); io.classList.toggle('good', !r.running && !!r.ended && !c.f.length && c.p > 0);
      io.textContent = r.running ? `📱 Testing ${ioDone(r)}/${n} · ~${ioDur(r.eta)} left` + (c.f.length ? ` · 🐞 ${c.f.length}` : '')
        : r.ended && c.f.length ? `📱 ${ioLabel()} tests · 🐞 ${c.f.length} failing` : r.ended && c.p ? `📱 ${ioLabel()} tests · ✓ ${c.p} passed` : `📱 ${ioLabel()} tests`;
      io.title = r.running ? 'Tests are running on the phone. Click for progress, ETA and failures.' : 'Run the automation tests on the plugged-in iPhone, or add a test';
      if (!iop.hidden) ioRender(); };
    function ioRender() { const d = IO.d || {}, r = d.run || {}, c = ioCount(r), n = (r.plan || []).length, done = ioDone(r), cur = (r.files || []).find(x => !x.end);
      const pct = n ? Math.round(done / n * 100) : 0, areas = d.areas || [];
      const head = `<h4><span>📱 ${esc(ioLabel())} tests</span><button type="button" class="x" data-ioclose title="Close">✕</button></h4>`;
      const state = r.running
        ? `<div class="sub">Running on ${esc(r.device || 'the iPhone')}${r.area ? ' · only ' + esc(r.area) : ' · whole suite'} · started ${ioDur(r.elapsed)} ago</div>
           <div class="big">~${ioDur(r.eta)} <small>left · ${done} of ${n} files done</small></div><div class="bar"><i style="width:${pct}%"></i></div>
           <div class="sub">${cur ? 'Now: ' + esc(cur.spec) : 'Starting the phone…'}</div>`
        : r.ended ? `<div class="sub">Last run ${ioDur(Date.now() / 1000 - r.ended)} ago${r.area ? ' · ' + esc(r.area) : ' · whole suite'} · took ${ioDur(r.ended - r.started)}${r.stopped ? ' · stopped' : ''}</div>`
        : `<div class="sub">No run yet. Plug in the iPhone (unlocked), then run.</div>`;
      const cnt = (r.running || r.ended) ? `<div class="cnt"><span class="f">🐞 ${c.f.length} possible bug${c.f.length === 1 ? '' : 's'}</span><span class="p">✓ ${c.p} passed</span><span class="s">⏭ ${c.s} skipped</span></div>` : '';
      const note = (IO.msg || r.note) ? `<div class="err">${esc(IO.msg || r.note)}</div>` : '';
      const ctl = r.running ? `<div class="row"><button type="button" class="stop" data-iostop>⏹ Stop</button><button type="button" data-iodir>📂 Results folder</button></div>`
        : `<div class="row"><button type="button" class="go" data-iorun>▶ Run all tests</button><select data-ioarea aria-label="Run one area"><option value="">…or one area</option>${areas.map(a => `<option value="${esc(a)}">${esc(a)}</option>`).join('')}</select>${r.dir ? '<button type="button" data-iodir>📂 Results</button>' : ''}</div>`;
      const add = `<div class="row"><button type="button" data-ioadd title="New chat that writes a new test for this suite">➕ Add a test</button>${d.bug_doc ? '<button type="button" data-iodoc title="New chat that reads every bug in the Notion doc and adds a test for each one the suite does not cover yet">📝 Add tests from the Notion doc</button>' : ''}c.f.length && !r.running ? '<button type="button" data-ioall title="New chat that checks every failure: real bug or test to fix">🔍 Check all failures</button>' : ''}</div>`;
      const fails = c.f.length ? `<h5>Failing · product bug or test to fix?</h5>` + c.f.map((t, i) => `<div class="it"><b>${esc(t.name)}</b><small>${esc(t.spec)}</small><button type="button" class="go" data-iochk="${i}">🔍 Check it</button><button type="button" class="iochat" data-iotalk="${i}" title="Talk this failure through with Claude: what the bug is and what to do about it">💬 ${ioChatOf(t) ? 'Back to the chat' : 'Chat'}</button>${t.shot ? `<button type="button" data-ioshot="${esc(t.shot)}">🖼 Screenshot</button>` : ''}<form class="ioask" data-ioask="${i}" hidden><textarea rows="1" placeholder="Ask about it… e.g. what do you think the bug is?" aria-label="Your question about this failure"></textarea><button type="submit" class="iochat">Send</button></form></div>`).join('') : '';
      const keep = [...iop.querySelectorAll('[data-ioask]')].filter(f => !f.hidden).map(f => { const a = f.querySelector('textarea'); return { k: f.dataset.ioask, v: a.value, foc: document.activeElement === a, p: a.selectionStart }; });
      iop.innerHTML = head + state + cnt + note + ctl + add + fails;      // re-drawn on every poll: an open 💬 box keeps what he typed (and the cursor)
      keep.forEach(o => { const f = iop.querySelector(`[data-ioask="${o.k}"]`); if (!f) return; f.hidden = false; const a = f.querySelector('textarea'); a.value = o.v; if (o.foc) { a.focus(); a.setSelectionRange(o.p, o.p); } }); }
    async function ioPoll() { try { const r = await fetch('/api/iostest'); if (r.ok) IO.d = await r.json(); } catch (e) {} ioPaint(); place6();
      clearTimeout(IO.t); IO.t = setTimeout(ioPoll, IO.d && IO.d.run && IO.d.run.running ? 3000 : 30000); }
    const ioChat = (title, text) => { const ch = plainChat({ title, short: 'iPhone tests' });
      setTimeout(() => { const vis = el => el && el.offsetParent !== null, i = [$('tctext'), $('chati')].find(vis); if (!i || !ch) return; i.value = text;
        i.dispatchEvent(new Event('input', { bubbles: true })); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }, 250); };
    /* 💬 Chat on a failing test (Cory's Jam 656880fd, 31 Dec 2026): "a way to click and chat here, just like the chat on a character … what do you think the bug is,
       and then we can talk about it, see what the resolution is". The card opens a small box; his question goes, with the failure's details, to a new character's
       chat that answers on the Talk card and talks it through (nothing fixed or filed until he says). The chat is remembered per test, so 💬 later goes back to it. */
    const IOCH_KEY = 'tk-iochats', ioKey = t => t.spec + ' › ' + t.name;
    const ioChats = (() => { try { return JSON.parse(localStorage.getItem(IOCH_KEY) || '{}') || {}; } catch (e) { return {}; } })();
    const ioChatOf = t => { const id = ioChats[ioKey(t)], c = id && D.chats.find(x => x.id === id && x.state !== 'gone'); return c || null; };
    const ioTalk = (t, q) => { const r = (IO.d && IO.d.run) || {}, suite = (IO.d && IO.d.suite) || 'the suite'; q = String(q || '').trim() || 'What do you think the bug is?';
      const ch = plainChat({ title: 'iPhone chat: ' + t.name.slice(0, 40), short: 'iPhone tests' }); if (!ch) return;
      ioChats[ioKey(t)] = ch.id; try { localStorage.setItem(IOCH_KEY, JSON.stringify(ioChats)); } catch (e) {}
      const text = `Let's talk about this failing ${ioLabel()} test. Suite: ${suite} (WebdriverIO + Appium on the real iPhone).\nTest: ${t.spec} › ${t.name}\nRun folder: ${r.dir || '(run folder)'} (log: run.log, failure screenshots FAIL-*.png there).\nRead the spec, the log and the screenshot first, then answer me in plain words: what the test checks, what went wrong, and whether you think it is a real product bug or the test drifted, with how sure you are. We are talking it through: do not change files, re-run tests, or file anything until I say. Keep answers short.\nMy question: ${q}`;
      setTimeout(() => { const vis = el => el && el.offsetParent !== null, tc = $('tctext'), i = [tc, $('chati')].find(vis); if (!i) return;
        i.value = text; i.dispatchEvent(new Event('input', { bubbles: true }));
        const f = i === tc ? $('tcform') : $('chatf'); if (f && f.requestSubmit) f.requestSubmit(); }, 300); };
    io.addEventListener('click', e => { e.stopPropagation(); if (UI.sfx) UI.sfx('click'); iop.hidden = !iop.hidden; if (!iop.hidden) { IO.msg = ''; ioRender(); place6(); ioPoll(); } });
    iop.addEventListener('change', e => e.stopPropagation());
    const ioAsk = f => { const t = ioCount((IO.d && IO.d.run) || {}).f[+f.dataset.ioask]; if (!t) return; const q = f.querySelector('textarea').value; iop.hidden = true; ioTalk(t, q); };
    iop.addEventListener('submit', e => { const f = e.target.closest('[data-ioask]'); if (!f) return; e.preventDefault(); e.stopPropagation(); ioAsk(f); });
    iop.addEventListener('keydown', e => { const f = e.target.closest && e.target.closest('[data-ioask]'); if (!f) return; e.stopPropagation();
      if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); ioAsk(f); } else if (e.key === 'Escape') { e.preventDefault(); f.hidden = true; } });
    iop.addEventListener('click', async e => { e.stopPropagation(); const b = e.target.closest('button'); if (!b) return; const d = IO.d || {}, r = d.run || {}, suite = d.suite || 'the suite';
      if (b.dataset.ioclose !== undefined) { iop.hidden = true; return; }
      if (b.dataset.iorun !== undefined) { const sel = iop.querySelector('[data-ioarea]'), area = sel ? sel.value : ''; b.disabled = true; b.textContent = '⏳ Starting…';
        const x = await fetch('/api/iostest/run', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ area }) }).then(y => y.json()).catch(() => ({ ok: false, error: 'Cozeeclaw helper did not answer' }));
        IO.msg = x.ok ? '' : (x.error || 'Could not start'); return ioPoll(); }
      if (b.dataset.iostop !== undefined) { b.disabled = true; b.textContent = '⏳ Stopping…'; await smPost('/api/iostest/stop'); return setTimeout(ioPoll, 1500); }
      if (b.dataset.iodir !== undefined) return smPost('/api/iostest/open', { what: 'dir' });
      if (b.dataset.ioshot) return smPost('/api/iostest/open', { what: 'shot', name: b.dataset.ioshot });
      if (b.dataset.ioadd !== undefined) { iop.hidden = true; return ioChat('Add an iPhone test', `Add a new automation test to the ${ioLabel()} suite at ${suite} (WebdriverIO + Appium on the real iPhone). Read its README and a similar spec first, follow the same style and tags, run only the new spec on the phone until it passes, and tell me what it covers. The test I want: `); }
      if (b.dataset.iodoc !== undefined) { iop.hidden = true; return ioChat('iPhone tests from Notion bugs', `Read the bug doc ${d.bug_doc} (Notion) and go through EVERY bug in it. For each one, check whether a test in the ${ioLabel()} suite at ${suite} (WebdriverIO + Appium on the real iPhone) already covers that scenario. For each one that is not covered, write a test that fails while the bug is there and passes once it is fixed: read the suite's README and a similar spec first, follow the same style and tags, and tag tests for bugs that are still open so they show up as possible bugs, not test drift. Run only the new specs on the phone (wait if a run is going). Then give me a table: bug → test (new / already covered / can't automate, and why).`); }
      if (b.dataset.iotalk !== undefined) { const t = ioCount(r).f[+b.dataset.iotalk]; if (!t) return; const c = ioChatOf(t);
        if (c) { iop.hidden = true; return UI.open({ kind: 'chat', id: c.id }); }
        const f = iop.querySelector(`[data-ioask="${b.dataset.iotalk}"]`); if (!f) return; f.hidden = !f.hidden; if (!f.hidden) setTimeout(() => f.querySelector('textarea').focus(), 0); return; }
      const one = b.dataset.iochk, fl = ioCount(r).f;
      if (one !== undefined || b.dataset.ioall !== undefined) { const list = one !== undefined ? [fl[+one]] : fl; iop.hidden = true;
        ioChat(one !== undefined ? 'iPhone fail: ' + list[0].name.slice(0, 40) : 'iPhone failures', `These ${ioLabel()} iPhone tests failed in the run at ${r.dir || '(run folder)'} (log: run.log, failure screenshots FAIL-*.png there). Suite: ${suite}.\n` + list.map(t => `- ${t.spec} › ${t.name}`).join('\n') + `\nFor each one, find out if it is a real product bug or the test needs fixing (look at the screenshot and log, re-run just that spec on the phone). Fix tests that drifted. For real bugs, show me the proof and repro steps; do not file anything without asking me.`); } });
    addEventListener('keydown', e => { if (!iop.hidden && e.key === 'Escape') iop.hidden = true; });
    document.addEventListener('click', e => { if (!iop.hidden && !iop.contains(e.target) && e.target !== io) iop.hidden = true; });
    function place6() { const a = ['.tk-cg', '.tk-up', '.tk-sm', '.tk-hgc'].map(q => document.querySelector(q)).find(b => b && !b.hidden && b.getBoundingClientRect().height); io.hidden = !a || !(IO.d && IO.d.configured); if (io.hidden) iop.hidden = true;
      if (!io.hidden) { const r = a.getBoundingClientRect(); io.style.top = (r.bottom + 8) + 'px'; io.style.right = (innerWidth - r.right) + 'px';
        const q = io.getBoundingClientRect(); iop.style.top = Math.min(q.bottom + 8, innerHeight - 120) + 'px'; iop.style.right = (innerWidth - q.right) + 'px'; } }
    ioPoll();

    /* 🎧 CS triage tracker (Cory's Jam 1c84e60f, 27 Dec 2026): "When I run CS triage I'd like a new button to pop up ... probably up here [top row].
       A window opens with all the customer issues it's triaging ... I want to make sure somebody is working on each, and see the ETA of it being done."
       cstriage.py finds every chat started with the CS triage prompt, its background agents, and (Haiku) the issues; this pill sits after Put away. */
    document.head.insertAdjacentHTML('beforeend', `<style>
      .tk-cs { position:fixed; z-index:9; border:1px solid #ffd27a99; background:#2a1d0dcc; color:#fff; font:700 13px/1 var(--body, system-ui); padding:10px 15px; border-radius:999px; cursor:pointer; white-space:nowrap; backdrop-filter:blur(12px); box-shadow:0 0 16px -4px #ffb84d; }
      .tk-cs:hover { background:#ffb84d33; }
      .tk-cs.run { border-color:#ffb84d; background:#6b3f06dd; animation:tkCsGlow 1.6s ease-in-out infinite; }
      .tk-cs.bad { border-color:#ff4d5e; background:#8a1020dd; box-shadow:0 0 16px -2px #ff2d45; animation:tkCsGlow 1.1s ease-in-out infinite; }
      .tk-cs.good { border-color:#5dff9a99; background:#0d2a1acc; box-shadow:0 0 14px -4px #2dff7a; animation:none; }
      @keyframes tkCsGlow { 50% { box-shadow:0 0 26px 2px #ffb84d; } }
      .tk-cs[hidden], body.wb .tk-cs, body.beside .tk-cs, body.leaving .tk-cs { display:none !important; }
      .tk-csp { position:fixed; z-index:30; width:min(520px, 94vw); max-height:min(76vh, 720px); overflow:auto; background:#1a1208f2; color:#fff; border:1px solid #ffb84d88; border-radius:18px; padding:14px; box-shadow:0 18px 50px -10px #000c, 0 0 24px -8px #ffb84d; backdrop-filter:blur(14px); font:500 13px/1.4 var(--body, system-ui); }
      .tk-csp[hidden], body.wb .tk-csp, body.beside .tk-csp { display:none !important; }
      .tk-csp h4 { margin:0 0 4px; font:800 15px/1.2 var(--body, system-ui); display:flex; align-items:center; gap:8px; } .tk-csp h4 span { flex:1; }
      .tk-csp .sub { opacity:.72; font-size:12px; margin-bottom:8px; }
      .tk-csp .big { font:800 22px/1.15 var(--body, system-ui); margin:6px 0 2px; } .tk-csp .big small { font-size:13px; opacity:.7; font-weight:700; }
      .tk-csp .bar { height:8px; border-radius:99px; background:#ffffff1a; overflow:hidden; margin:8px 0 6px; } .tk-csp .bar i { display:block; height:100%; background:linear-gradient(90deg, #ff9f1a, #ffe07a); border-radius:99px; transition:width .6s; }
      .tk-csp .it { border:1px solid #ffffff22; background:#ffffff0d; border-radius:12px; padding:9px 10px; margin-top:7px; }
      .tk-csp .it.orphan { background:#ff2d4518; border-color:#ff4d5e88; } .tk-csp .it.fin { opacity:.62; } .tk-csp .it.blk { border-color:#ffd27a99; }
      .tk-csp .it b { display:block; word-break:break-word; } .tk-csp .it .k { opacity:.65; font-weight:800; margin-right:6px; }
      .tk-csp .who { margin:4px 0 2px; font-weight:700; } .tk-csp .who.w { color:#7dffb3; } .tk-csp .who.n { color:#ff8090; } .tk-csp .who.o { color:#9fc6ff; }
      .tk-csp .now { opacity:.75; font-size:12px; } .tk-csp .need { color:#ffd27a; font-size:12px; margin-top:3px; }
      .tk-csp .st { display:inline-block; font:800 10px/1 var(--body, system-ui); letter-spacing:.05em; text-transform:uppercase; padding:3px 6px; border-radius:6px; background:#ffffff22; margin-left:6px; vertical-align:2px; }
      .tk-csp .row { display:flex; flex-wrap:wrap; gap:6px; margin-top:7px; }
      .tk-csp button { border:1px solid #ffffff40; background:#ffffff14; color:#fff; font:700 12px/1 var(--body, system-ui); padding:7px 10px; border-radius:999px; cursor:pointer; }
      .tk-csp button:hover { background:#ffffff30; } .tk-csp button.go { background:#e07b00; border-color:#e07b00; } .tk-csp button.go:hover { background:#ff9a1f; }
      .tk-csp .x { margin:0; padding:5px 9px; }
      .tk-csp h5 { margin:12px 0 2px; font:800 12px/1 var(--body, system-ui); letter-spacing:.06em; text-transform:uppercase; opacity:.75; }
      .tk-csp .runs { font-size:12px; opacity:.8; }
    </style>`);
    const cs = document.createElement('button'); cs.type = 'button'; cs.className = 'tk-cs'; cs.hidden = true;
    const csp = document.createElement('div'); csp.className = 'tk-csp'; csp.hidden = true; csp.setAttribute('role', 'dialog'); csp.setAttribute('aria-label', 'CS triage');
    document.body.append(cs, csp);
    const CS = { d: null, t: 0 };
    const csAgo = t => ioDur(Date.now() / 1000 - t);
    const csShown = d => !!d && ((d.items || []).length || (d.runs || []).length) && (d.active || (d.ended && Date.now() / 1000 - d.ended < 1800));
    const csWho = i => i.status === 'blocked' ? ['b', '⏸ Waiting on you'] : i.orphan ? ['n', i.whoState === 'nobody' ? '⚠️ Nobody is working on this' : `⚠️ Nobody: its ${i.who === 'agent' ? 'agent' : 'chat'} ${i.whoState}`]
      : ['drafted', 'closed', 'skipped', 'done'].includes(i.status) ? ['', '✓ Finished' + (i.agent ? ' by agent “' + i.agent + '”' : '')]
      : i.who === 'agent' ? ['w', `🤖 Agent “${i.agent}” · ${i.whoState === 'quiet' ? 'quiet 10+ min, may be stuck' : 'working'}`]
      : i.who === 'chat' ? ['w', `🎧 ${i.run} · ${i.whoState}`] : i.who === 'other' ? ['o', '↗ Another session has it'] : ['n', '⚠️ Nobody is working on this'];
    const csPaint = () => { const d = CS.d || {}, c = d.counts || {}; cs.hidden = !csShown(d) || !cs.dataset.spot; if (cs.hidden) { csp.hidden = true; return; }
      const bad = c.orphan > 0;
      cs.classList.toggle('bad', bad); cs.classList.toggle('run', !bad && !!d.active); cs.classList.toggle('good', !bad && !d.active);
      cs.textContent = d.active ? (d.finding && !c.total ? '🎧 CS triage · finding issues' : `🎧 CS triage · ${c.done || 0}/${c.total || 0} done`) + (d.eta ? ` · ~${ioDur(d.eta)} left` : '') + (bad ? ` · ⚠️ ${c.orphan} with nobody` : '')
        : `🎧 CS triage · ✓ ${c.total || 0} issue${c.total === 1 ? '' : 's'}` + (bad ? ` · ⚠️ ${c.orphan} with nobody` : '') + (c.need ? ` · ${c.need} need you` : '');
      cs.title = 'Customer issues the CS triage sweep is working, who is on each, and the ETA';
      if (!csp.hidden) csRender(); };
    function csRender() { const d = CS.d || {}, c = d.counts || {}, items = d.items || [], runs = d.runs || [];
      const pct = c.total ? Math.round((c.done || 0) / c.total * 100) : 0;
      const head = `<h4><span>🎧 CS triage</span><button type="button" data-csre title="Read the triage chats again now">↻</button><button type="button" class="x" data-csclose title="Close">✕</button></h4>`;
      const st = d.active ? `<div class="big">${d.eta ? '~' + ioDur(d.eta) + ' <small>left' : '<small>working'} · ${c.done || 0} of ${c.total || 0} issues done</small></div><div class="bar"><i style="width:${pct}%"></i></div>`
        + `<div class="sub">${d.finding ? 'Still finding issues in Slack and Linear · ' : ''}ETA = the time Claude said, else how long a triage agent usually takes here (~${ioDur(d.usual || 1500)})</div>`
        : `<div class="sub">Finished ${d.ended ? csAgo(d.ended) + ' ago' : ''} · ${c.total || 0} issues</div>`;
      const rn = `<div class="runs">${runs.map(r => `${r.busy ? '🟢' : r.alive ? '🟡' : '⚪'} <b>${esc(r.name)}</b> · started ${csAgo(r.started)} ago · ${r.agents.filter(a => a.state === 'working').length} agent${r.agents.filter(a => a.state === 'working').length === 1 ? '' : 's'} working · <button type="button" data-csshow="${esc(r.sid)}">🪟 Window</button>`).join('<br>')}</div>`;
      const card = i => { const [k, w] = csWho(i), fin = ['drafted', 'closed', 'skipped', 'done'].includes(i.status);
        return `<div class="it${i.orphan ? ' orphan' : ''}${fin ? ' fin' : ''}${i.status === 'blocked' ? ' blk' : ''}"><b><span class="k">${esc(i.key)}</span>${esc(i.title)}<span class="st">${esc(i.status)}</span></b>`
          + `<div class="who ${k}">${esc(w)}${!fin && i.eta ? ' · ~' + ioDur(i.eta) + ' left' : ''}</div>`
          + (i.now ? `<div class="now">${esc(i.now)}${i.from ? ' · from ' + esc(i.from) : ''}</div>` : '') + (i.need && !fin ? `<div class="need">👉 ${esc(i.need)}</div>` : '')
          + `<div class="row">${i.link ? `<button type="button" data-cslink="${esc(i.link)}">Open ${/linear\.app/.test(i.link) ? 'in Linear' : /jam\.dev/.test(i.link) ? 'Jam' : 'in Slack'}</button>` : ''}${i.orphan ? `<button type="button" class="go" data-csgive="${esc(i.key)}">🤖 Give to an agent</button>` : ''}${fin ? '' : `<button type="button"${i.status === 'blocked' ? ' class="go"' : ''} data-cschat="${esc(i.key)}" title="Answer its Claude right here; it carries on in its window">💬 ${i.status === 'blocked' ? 'Answer it' : 'Chat'}</button>`}<button type="button" data-csshow="${esc(i.sid)}">🪟 Its window</button></div></div>`; };
      const open = items.filter(i => !['drafted', 'closed', 'skipped', 'done'].includes(i.status)), fin = items.filter(i => !open.includes(i));
      csp.innerHTML = head + st + rn + (items.length ? '' : `<div class="sub" style="margin-top:10px">${CS.d && CS.d.reading ? 'Reading the triage chat…' : 'No issues listed yet.'}</div>`)
        + (open.length ? `<h5>Being triaged (${open.length})</h5>` + open.map(card).join('') : '') + (fin.length ? `<h5>Finished (${fin.length})</h5>` + fin.map(card).join('') : ''); }
    async function csPoll() { try { const r = await fetch('/api/cstriage'); if (r.ok) CS.d = await r.json(); } catch (e) {} place7(); csPaint();
      clearTimeout(CS.t); CS.t = setTimeout(csPoll, CS.d && CS.d.active ? 5000 : 20000); }
    cs.addEventListener('click', e => { e.stopPropagation(); if (UI.sfx) UI.sfx('click'); csp.hidden = !csp.hidden; if (!csp.hidden) { csRender(); place7(); csPoll(); } });
    csp.addEventListener('click', async e => { e.stopPropagation(); const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.csclose !== undefined) { csp.hidden = true; return; }
      if (b.dataset.csre !== undefined) { b.textContent = '⏳'; await smPost('/api/cstriage/check'); return setTimeout(csPoll, 1500); }
      if (b.dataset.cslink) return smPost('/api/cstriage/open', { link: b.dataset.cslink });
      /* 💬 Cory's Jam 34523676 (30 Dec 2026): "Waiting on you" needs a chat, not a window: the Talk card for the window running that issue, with the ask already shown. Type (or say) the answer, it goes to that Claude. */
      if (b.dataset.cschat) { const it = (CS.d && CS.d.items || []).find(i => i.key === b.dataset.cschat); if (!it) return;
        const t = await fetch('/api/terms').then(r => r.json()).catch(() => ({})), w0 = ((t && t.windows) || []).find(x => x.sid === it.sid), w = w0 && (TERMS.find(x => x.id === w0.id) || w0);
        csp.hidden = true;
        if (w) { talk(w, { text: `${it.key} · ${it.title}` }, it.need, `${it.key} (${it.title})`); const ask = tdlg.querySelector('#tkask'); if (ask && it.need) { ask.hidden = false; ask.querySelector('span').textContent = it.need; } return; }
        const ch = plainChat({ title: 'CS: ' + (it.key || it.title).slice(0, 30), short: 'CS triage' });      /* its window is gone: a fresh chat with the issue filled in */
        setTimeout(() => { const vis = el => el && el.offsetParent !== null, i = [$('tctext'), $('chati')].find(vis); if (!i || !ch) return;
          i.value = `Pick up this blocked customer issue from the CS triage sweep and run /bug-triaging on it.\n${it.key} · ${it.title}${it.link ? '\n' + it.link : ''}${it.now ? '\nWhere it stood: ' + it.now : ''}${it.need ? '\nIt was waiting on me for: ' + it.need : ''}\nMy answer: `;
          i.dispatchEvent(new Event('input', { bubbles: true })); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }, 250); return; }
      if (b.dataset.csshow) { const t = await fetch('/api/terms').then(r => r.json()).catch(() => ({})), w = ((t && t.windows) || []).find(x => x.sid === b.dataset.csshow);
        if (w) return smPost('/api/termact', { id: w.id, act: 'show' }); b.textContent = 'No window open'; return; }
      const it = (CS.d && CS.d.items || []).find(i => i.key === b.dataset.csgive);
      if (it) { csp.hidden = true; const ch = plainChat({ title: 'CS: ' + (it.key || it.title).slice(0, 30), short: 'CS triage' });
        setTimeout(() => { const vis = el => el && el.offsetParent !== null, i = [$('tctext'), $('chati')].find(vis); if (!i || !ch) return;
          i.value = `Run /bug-triaging on this customer issue. Nobody is working on it right now (the CS triage sweep's ${it.who === 'agent' ? 'agent' : 'chat'} ${it.whoState}).\n${it.key} · ${it.title}${it.link ? '\n' + it.link : ''}${it.now ? '\nWhere it stood: ' + it.now : ''}\nRepro on prod 10x with a Jam, then a Slack DRAFT in the thread (never send). `;
          i.dispatchEvent(new Event('input', { bubbles: true })); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }, 250); } });
    addEventListener('keydown', e => { if (!csp.hidden && e.key === 'Escape') csp.hidden = true; });
    document.addEventListener('click', e => { if (!csp.hidden && !csp.contains(e.target) && e.target !== cs) csp.hidden = true; });
    function place7() { const a = ['away', 'proj'].map(x => $(x)).find(el => el && !el.hidden && el.getBoundingClientRect().width);
      if (!a) { cs.dataset.spot = ''; cs.hidden = true; csp.hidden = true; return; } cs.dataset.spot = '1';
      const r = (a.id === 'proj' && a.firstElementChild ? a.firstElementChild : a).getBoundingClientRect(); cs.style.left = (r.right + 10) + 'px'; cs.style.top = r.top + 'px';
      if (!cs.hidden) { const q = cs.getBoundingClientRect(); cs.style.top = (r.top + (r.height - q.height) / 2) + 'px'; csp.style.top = (q.bottom + 8) + 'px'; csp.style.left = Math.max(8, Math.min(q.left, innerWidth - csp.offsetWidth - 8)) + 'px'; } }
    csPoll();
    paint(); place(); place2(); place3(); place4(); place5(); place6(); place7(); addEventListener('resize', () => { place(); place2(); place3(); place4(); place5(); place6(); place7(); }); setInterval(() => { place(); place2(); place3(); place4(); place5(); place6(); place7(); }, 1000);
  })();
  requestAnimationFrame(frame);
  pollTerms();
  UI.news();
})();
