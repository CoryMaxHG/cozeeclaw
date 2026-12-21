/* Cozeeclaw page · part 11 of 13 · Smooth moves, the hooks the 3D meadow calls (UI), notes, and picking up new folders.
   The files in this folder are joined in name order into ONE script (the helper serves it as /cozeeclaw/page.js). Together they are the body of a single function,
   so a name made in one part can be used in any other, and the order of the files matters. Edit the part that owns what you are changing. */
  /* Any change to where the prototype sits (chat opening, full screen, Code/Figma/Both) happens in one smooth move:
     the frame jumps to its new place at once and is slid there visually, so the prototype inside never has to re-lay itself out frame by frame. */
  let gliding = false, figPause = 0;
  function glide(fn) { if (gliding || !frame.classList.contains('on') || B.classList.contains('leaving') || B.classList.contains('instant')) { const was = gliding; gliding = true; try { const o = fn(); fitBp(); return o; } finally { gliding = was; } }
    gliding = true; const a = frame.getBoundingClientRect(); B.classList.add('gliding'); let out; try { out = fn(); fitBp(); } finally { gliding = false; }
    const b = frame.getBoundingClientRect(); figPause = Date.now() + 400; if (typeof figSync === 'function') figSync();
    if (Math.abs(a.left - b.left) + Math.abs(a.top - b.top) + Math.abs(a.width - b.width) + Math.abs(a.height - b.height) > 2) frame.animate([{ transform: flip(a, b) }, { transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.22,.8,.24,1)' });
    setTimeout(() => { B.classList.remove('gliding'); if (typeof figSync === 'function') figSync(); }, 410); return out; }
  const UI = window.UI = {
    onChat: [], rerender: () => renderThread(),
    item(kind, i) {
      if (kind === 'fam') { const f = F[i], st = ['waiting', 'working', 'done'].find(s => D.chats.some(c => c.fam === f.id && c.state === s));
        return { kind, i, img: i ? f.thumb : '', title: f.name, sub: `${f.date} · ${plural(f.versions.length, 'version')}${st ? ' · chat ' + STATE[st] : ''}` }; }
      if (kind === 'chat') { const c = D.chats[i]; const busy = c.state === 'working', secs = busy && c.started ? Math.max(0, Math.round(Date.now() / 1000 - c.started)) : 0, took = secs >= 60 ? Math.floor(secs / 60) + 'm ' + (secs % 60) + 's' : secs + 's'; return { kind, id: c.id, title: c.title, bar: busy && !LIVE ? c.step / c.of : null, wilt: c.wilt || 0, busy: busy && LIVE, time: busy && LIVE && c.started ? took : '', sub: busy && LIVE ? (c.doing || 'Working') : c.state === 'waiting' && LIVE ? 'Waiting for you' : LIVE && c.wilt > 0 ? c.wiltWhy : '' }; }      /* a real chat can't know how far along it is, so it says what it is doing and for how long instead of drawing a made-up bar */
      if (kind === 'new') return { kind, i, title: 'New chat', sub: 'Click to start' };
      return { more: { kind, title: 'Older prototypes', sub: 'Click to see them all' }, board: { kind, title: "What's next", sub: plural(D.next.length, 'open item') }, notes: { kind, title: 'Notes', sub: 'Working notes, hand-off, synopsis' }, frog: { kind, title: 'Ask Claude', sub: 'Click to chat' } }[kind];
    },
    tip(x, y, it) { const h = `${it.img ? `<img src="${it.img}" alt="">` : ''}${it.title}${it.busy ? '<div class="tbar going"><i></i></div>' : it.bar != null ? `<div class="tbar"><i style="width:${Math.round(it.bar * 100)}%"></i></div>` : ''}${it.busy ? '<small>Working · <span data-time></span></small>' : it.sub ? `<small>${String(it.sub).replace(/&/g, '&amp;').replace(/</g, '&lt;')}</small>` : ''}`; if (tip.dataset.h !== h) { tip.innerHTML = h; tip.dataset.h = h; } const tm = tip.querySelector('[data-time]'); if (tm && tm.textContent !== (it.time || '')) tm.textContent = it.time || '';      /* the moving bar means "still going"; only the clock is refreshed, so the bar never restarts */ tip.style.left = x + 'px'; tip.style.top = y + 'px'; tip.classList.add('on'); },
    hide() { tip.classList.remove('on'); },
    chat(open, th, focus) { if (wb !== null && open !== chat.classList.contains('on') && !gliding) return glide(() => UI.chat(open, th, focus));
      if (th && th !== thread) { drafts[thread] = $('chati').value; thread = th; $('chati').value = drafts[th] || ''; renderAtts(); } renderThread(); chat.classList.toggle('on', open); B.classList.toggle('chat-on', open); if (open) sawWait(chatOf(thread)); UI.onChat.forEach(f => f(open && wb === null)); if (open && (wb === null || focus)) setTimeout(() => $('chati').focus({ preventScroll: true }), 350); else if (wb !== null) $('chati').blur(); },      // beside a prototype, the chat box only takes the keyboard when you click in it (or the chat button); V leaves the cursor alone
    open(it) {
      if (it.kind === 'frog') return UI.chat(!(chat.classList.contains('on') && thread === 'frog'), 'frog');
      if (it.kind === 'fam') return enter(it.i);
      if (it.kind === 'chat') { const c = chatOf(it.id); if (c.fam) return enter(F.findIndex(f => f.id === c.fam), c.ver); sfx('click'); return UI.chat(true, c.id); }
      if (it.kind === 'new') return UI.chat(true, 'n|' + it.i);
      note(it.kind === 'more' ? 'Would list every older prototype' : `Would open → ${it.title}`);
    },
  };
  /* notes: anything you need to know arrives in the top-right corner. Click one to go there; × puts it away. */
  const put = {};
  /* a chat whose reply asked her something stays 'waiting for you' until she answers, but its ! (and the plant's wobble and yellow glow) is only for a reply she has not opened yet.
     Once she has looked, it quiets down. Remembered per reply in this browser (by the time the reply finished), so a reload does not bring the ! back; the next question does (her ask, 27 Nov 2026) */
  const sawW = (() => { try { return JSON.parse(localStorage.getItem('cozy-saw-wait') || '{}') || {}; } catch (e) { return {}; } })();
  function waitNew(c) { return !!c && c.state === 'waiting' && sawW[c.id] !== (c.at || 0); }
  function sawWait(c) { if (!waitNew(c)) return; sawW[c.id] = c.at || 0; try { localStorage.setItem('cozy-saw-wait', JSON.stringify(sawW)); } catch (e) {} if (UI.news) UI.news(); }
  UI.waitNew = waitNew; UI.sawWait = sawWait;      // the Talk card marks a reply as seen too (tokyo card.js)
  UI.news = () => { const box = $('notes'), go = id => () => UI.open({ kind: 'chat', id }), list = [];
    D.chats.forEach(c => { if (waitNew(c)) list.push({ k: 'w-' + c.id, id: c.id, t: `${c.title} needs you`, go: go(c.id) }); });
    D.chats.forEach(c => { if (c.state === 'done' && !c.seen) list.push({ k: 'd-' + c.id, id: c.id, t: `${c.title} is ready`, go: go(c.id) }); });
    list.push({ k: 'hello', t: D.greeting, go: () => UI.chat(true, 'frog') });
    const want = list.filter(u => !put[u.k]); [...box.children].forEach(el => { if (!want.some(u => u.k === el.dataset.k)) el.remove(); });
    want.forEach(u => { if ([...box.children].some(el => el.dataset.k === u.k)) return; const pl = u.id && UI.plantInfo && UI.plantInfo(u.id), el = document.createElement('div'); el.className = 'ncard'; el.dataset.k = u.k;
      el.innerHTML = (pl ? pl.svg || plantSvg(pl.kind, pl.css) : FROG) + '<span></span><button aria-label="Put away">×</button>'; el.children[1].textContent = u.t;
      el.onclick = e => { if (e.target.tagName === 'BUTTON') { put[u.k] = 1; el.remove(); } else u.go(); }; box.append(el); }); };
  UI.iconFor = id => { const pl = UI.plantInfo && UI.plantInfo(id); return pl ? pl.svg || plantSvg(pl.kind, pl.css) : FROG; };
  UI.recapOf = recapOf;      /* the newest recap of a chat, for its bubble out on the meadow (the function lives with the chat's drawing in part 10) */
  UI.newChat = o => { const c = adopt(Object.assign({ id: 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), title: 'New chat', short: 'New', state: 'idle', msgs: [] }, o)); c.seen = true; D.chats.push(c); J('/api/new', { chat: c }); if (UI.addPlant) UI.addPlant(c); return c; };
  UI.saveChat = (c, fields) => { Object.assign(c, fields); if (LIVE) J('/api/update', { id: c.id, fields }); };
  UI.dropChat = (c, both) => { if (LIVE) J('/api/delete', { id: c.id, proto: !!both }); if (thread === c.id) UI.chat(false, 'frog'); };
  /* deleting a chat that has a prototype asks first: the prototype too (its folder goes to the Mac's Trash, so it can be put back), only the chat, or nothing */
  UI.askDelete = (c, go) => { const old = document.getElementById('delq'); if (old) old.remove(); const f = F.find(x => x.id === c.fam), d = document.createElement('div'); d.id = 'delq'; d.className = 'delq';
    d.innerHTML = '<div><button type="button" class="x" data-k="no" aria-label="Cancel">×</button><b>Delete the prototype too?</b><p></p><span class="row"><button type="button" data-k="chat">Keep it</button><button type="button" class="red" data-k="both">Delete it</button></span></div>';
    d.querySelector('p').textContent = `The chat goes either way. “${f ? f.name : c.title}” can stay here, or go to the Trash with it.`;
    const close = () => { d.remove(); removeEventListener('keydown', key, true); }, key = e => { if (e.key === 'Escape') { e.stopImmediatePropagation(); e.preventDefault(); close(); } };
    d.onclick = e => { const b = e.target.closest('button'); if (e.target === d) return close(); if (!b) return; close(); if (b.dataset.k !== 'no') go(b.dataset.k === 'both'); }; addEventListener('keydown', key, true); document.body.append(d); };      // a chat that is open when its plant is deleted closes with it, so it is not left sitting on the meadow
  if (LIVE) setInterval(() => fetch('/api/state?p=' + PK).then(r => r.json()).then(st => { if (st.arts && JSON.stringify(st.arts) !== JSON.stringify(ARTS)) { ARTS = st.arts; if (typeof renderArts === 'function') renderArts(); } st.chats.forEach(s => { const c = s.id === 'project' ? project : D.chats.find(x => x.id === s.id); if (c && c !== project) { c.at = s.at || c.at || 0; c.born = s.born || c.born || 0; c.used = s.used || c.used || 0; c.win = s.win || c.win || 0; c.ceil = s.ceil || c.ceil || 0; c.squeezed = s.squeezed || 0; const wv = wiltOf(c); c.wilt = wv.w; c.wiltWhy = wv.why; } if (!c || c.state === 'gone' || (s.msgs.length < c.msgs.length && (s.epoch || 0) === (c.epoch || 0)) || String(c.askSig).startsWith('demo')) return;
      const sig = () => c.msgs.length + '|' + (c.partial || '').length + '|' + c.state + '|' + c.doing + '|' + c.title + '|' + c.queued + '|' + (c.steps || []).length + '|' + (c.epoch || 0) + '|' + Math.round((c.used || 0) / 20000) + '|' + (c.earlier || []).length, was = c.state, before = sig();
      Object.assign(c, { msgs: s.msgs, state: s.state, partial: s.partial || '', doing: s.doing || '', title: c.namedAt > Date.now() - 5000 ? c.title : s.title, short: c.namedAt > Date.now() - 5000 ? c.short : s.short, fam: s.fam || c.fam, session: s.session, queued: Math.max(s.queued || 0, c.qHold > Date.now() ? c.queued || 0 : 0), /* qHold: a message she just sent may not have reached the helper yet; its 'waiting' bar is not taken away for a few seconds (part 10) */ steps: s.steps || [], started: s.started, at: s.at || 0, born: s.born || 0, used: s.used || 0, win: s.win || 0, epoch: s.epoch || 0, earlier: (s.earlier || []).map((e, i) => Object.assign({}, e, { msgs: (c.earlier || [])[i] && c.earlier[i].when === e.when ? c.earlier[i].msgs : undefined })) }); if (viewing && viewing.id === c.id && !(c.earlier[viewing.i] || {}).msgs) viewing = null; const aw = JSON.stringify(s.ask || null); if (aw !== (c.askSig || 'null')) { c.askSig = aw; if (s.ask) { c.ask = s.ask; c.ai = 0; c.ans = []; } else delete c.ask; if (thread === c.id || (c === project && thread === 'frog')) renderThread(); } if (sig() === before) return;
      if (c !== project && was !== c.state) UI.renderChat(c);
      if (was === 'working' && c.state !== 'working' && wb !== null && c.fam === F[wb.f].id) { if (commenting()) { reloadHeld = true; note('The prototype changed. It will refresh once your comments are sent.'); } else protoFresh(); }      // show the change without a manual refresh; not while she is in the middle of commenting (part 5)
      else if (was === 'working' && c.state !== 'working' && wb === null && kept && kept.f === c.fam) kept.stale = true;      /* its page is kept hidden (part 12): refresh it when she steps back in */
      if (was === 'working' && c.state !== 'working' && c.fam) freshThumb(F.findIndex(f => f.id === c.fam));
      if (was === 'working' && c.state !== 'working') { const looking = chat.classList.contains('on') && chatOf(thread) === c; c.seen = looking; if (looking) sawWait(c); chime(); if (c !== project) { UI.renderChat(c); if (!looking) UI.bloom(c.id); } document.title = `✿ ${c.short} ${c.state === 'waiting' ? 'needs you' : 'is ready'}`; setTimeout(() => { document.title = D.label + ' · Cozeeclaw'; }, 6000); }
      if (chatOf(thread) === c && chat.classList.contains('on')) renderThread(); }); }).catch(() => {}), 1000);
  /* new folders are pulled in on their own: a new version becomes a new tab (and opens, if you are inside that prototype); a new prototype appears on the meadow */
  if (LIVE) setInterval(() => fetch('/api/families?p=' + PK).then(r => r.json()).then(d => { const fams = d.families, sig = JSON.stringify(fams.map(x => [x.id, x.versions.map(v => v.id), (x.options || []).map(o => o.slug + o.mtime)])), prevSig = window.famSig; if ((!fams.length && !F.length) || sig === window.famSig) return; window.famSig = sig;      /* a project's LAST prototype being deleted must be noticed too (it used to stay on screen: 18 Nov 2026) */
      if (fams.length !== F.length || fams.some((x, i) => x.id !== F[i].id)) { const born = fams.find(x => !F.some(f => f.id === x.id));
        fetch('/api/state?p=' + PK).then(r => r.json()).then(st => { const own = born && st.chats.find(c => c.fam === born.id), mine = own && chat.classList.contains('on') && thread === own.id, openFree = chat.classList.contains('on') && chatOf(thread) && !chatOf(thread).fam && thread !== 'frog';
          if (born && !own && (openFree || st.chats.some(c => c.state === 'working' && !c.fam && !c.hidden)) && (window.famWait = (window.famWait || 0) + 1) < 8) { window.famSig = prevSig; return; }      // the chat that made it hasn't been linked yet: look again in a moment
          window.famWait = 0;      // the chat you are in just made this prototype: step into it together
          const go = () => { if (mine) sessionStorage.setItem('meadow-wb', JSON.stringify({ p: PK, f: born.id, v: born.versions[0].id, full: false, hash: '' })); location.reload(); };
          if ((wb === null || mine) && !$('chati').value.trim()) go(); else note('A new prototype is in your folder <u>Show it</u>', go); }).catch(() => {}); return; }
      fams.forEach((x, i) => { const f = F[i], had = f.versions.map(v => v.id), fresh = x.versions.filter(v => !had.includes(v.id)); f.versions = x.versions; if (UI.relabel) UI.relabel();
        const hadO = (f.options || []).map(o => o.slug + o.mtime), demoO = window.optDemo && i === 0, newO = demoO ? null : (x.options || []).find(o => !hadO.includes(o.slug + o.mtime)); if (!demoO) f.options = x.options || []; renderExp();
        if (wb !== null && wb.f === i) { if (fresh.length) load(show(i, fresh[0].id)); else if (newO && optOwn(f, newO)) openOpts(newO.slug, op && op.slug === newO.slug ? op.id : null); else if (op) renderOpts(); else if (f.versions.some(v => v.id === wb.v)) show(i, wb.v); else load(show(i, f.versions[0].id)); } if (fresh.length) freshThumb(i); }); renderThread(); }).catch(() => {}), 3000);
  function note(html, onClick) { toast.innerHTML = html; toast.onclick = onClick || null; toast.classList.add('on'); clearTimeout(tT); tT = setTimeout(() => toast.classList.remove('on'), onClick ? 6000 : 2200); }

