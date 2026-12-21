/* Cozeeclaw page · part 12 of 13 · Stepping into and out of a prototype, full screen, and keeping your place on refresh.
   The files in this folder are joined in name order into ONE script (the helper serves it as /cozeeclaw/page.js). Together they are the body of a single function,
   so a name made in one part can be used in any other, and the order of the files matters. Edit the part that owns what you are changing. */
  /* ---- workbench: step into one prototype; its versions are the tabs ---- */
  const flip = (from, to) => `translate(${from.left - to.left}px,${from.top - to.top}px) scale(${from.width / to.width},${from.height / to.height})`;
  /* the version you were last looking at is remembered per prototype, so stepping back in (or reopening the app) lands on it, not on V1 (her note, 9 Dec 2026) */
  const lastVers = () => { try { return JSON.parse(localStorage.getItem('meadow-lastver')) || {}; } catch (e) { return {}; } };
  function rememberVer(fid, vid) { try { const m = lastVers(); m[PK + '|' + fid] = vid; localStorage.setItem('meadow-lastver', JSON.stringify(m)); } catch (e) {} }
  const lastVer = fi => F[fi] && lastVers()[PK + '|' + F[fi].id];
  function show(fi, vid) { if (op) { op = null; renderOpts(); } setTimeout(renderExp, 0); const f = F[fi], v = f.versions.find(x => x.id === vid) || f.versions[0], c = chatFor(f.id, v.id); wb = { f: fi, v: v.id }; rememberVer(f.id, v.id);
    frame.style.backgroundImage = `url(${(f.thumbs && f.thumbs[v.id]) || f.thumb})`; $('wbopen').href = via(f.url(v.id));
    const dot = x => { if (true) return ''; const xc = chatFor(f.id, x.id); return xc && DOTC[xc.state] ? `<b style="--c:${DOTC[xc.state]}"></b>` : ''; };
    $('wbtabs').innerHTML = `<span class="famname">${f.name}</span>` + f.versions.map(x => `<button data-v="${x.id}" ${x.design ? `data-gd="${esc(x.design)}"` : ""} ${x.name ? `data-tip="${esc(x.name)}" aria-label="${esc(x.code + ": " + x.name)}"` : ""} aria-pressed="${x.id === v.id}">${x.code}${dot(x)}</button>`).join('');      /* a prototype with one version shows its version pill too (V1), so the bar reads the same everywhere (her note, 19 Nov 2026) */
    $('wbback').textContent = '←'; $('wbback').setAttribute('aria-label', 'Back to the meadow');      /* just the arrow (her call, 11/16): the prototype's name is already at the top of the chat, so it is not repeated here */
    $('dkver').innerHTML = f.versions.map(x => `<option value="${x.id}" ${x.id === v.id ? 'selected' : ''}>${x.code}${x.name ? ' · ' + x.name : ''}</option>`).join('');
    const stowed = !c && UI.famAway && UI.famAway(f); if (stowed) B.dataset.awayfam = 1; else delete B.dataset.awayfam;
    UI.chat(B.classList.contains('full') || B.dataset.view === 'both' ? chat.classList.contains('on') : !stowed, c ? c.id : `p|${f.id}|${v.id}`); setView(B.dataset.view || 'code'); return { f, v }; }
  /* opened through the local helper (http://localhost:8600/cozeeclaw/), the prototype counts as part of this page, so its keys can be heard here */
  const via = u => location.protocol.indexOf('http') ? u : u.replace(/^http:\/\/localhost:(\d+)\//, '/p/$1/').replace(/^file:\/\//, '/f');
  /* Listen to one page of the prototype: notice when it moves to another screen, and pass Cozeeclaw's keys (C, T, Esc…) up so they work wherever she last clicked.
     It also listens to any page inside that page (a phone layout shown as a frame), now and whenever one appears or reloads. */
  function listenIn(w) { try { const d = w.document, soon = () => { scrCheck(); requestAnimationFrame(scrCheck); setTimeout(scrCheck, 50); setTimeout(scrCheck, 140); };
      if (!d.__ml) { d.__ml = 1; ['click', 'keyup', 'pointerup'].forEach(t => d.addEventListener(t, soon, true));
        const hook = f => { if (f.__mh) return; f.__mh = 1; const go = () => { try { if (f.contentDocument && f.contentWindow.location.href !== 'about:blank') { gateOf(f.contentWindow).set(B.classList.contains('marking')); listenIn(f.contentWindow); soon(); if (w === ifr.contentWindow) themeOpt(ifr); } } catch (e) {} }; f.addEventListener('load', go); go(); };
        d.querySelectorAll('iframe').forEach(hook); new MutationObserver(l => l.forEach(x => x.addedNodes.forEach(n => { if (n.tagName === 'IFRAME') hook(n); else if (n.querySelectorAll) n.querySelectorAll('iframe').forEach(hook); }))).observe(d.documentElement, { childList: true, subtree: true }); }
      if (!w.__ml) { w.__ml = 1; if (w === ifr.contentWindow) w.addEventListener('resize', () => setTimeout(() => themeOpt(ifr), 500)); w.addEventListener('popstate', soon); w.addEventListener('hashchange', () => { closePop(true); drawMarks(); }); w.addEventListener('keydown', e => { const t = e.target, typing = t && (/INPUT|TEXTAREA|SELECT/.test(t.tagName) || t.isContentEditable); if (e.metaKey || e.ctrlKey || e.altKey || (typing && e.key !== 'Escape')) return;
          if (e.key === 'Escape' || isAnyKey(e.key))      /* the shortcuts in keys.js */ { e.preventDefault(); e.stopPropagation(); window.dispatchEvent(new KeyboardEvent('keydown', { key: e.key })); } }, true); } } catch (err) {} }
  function listenInside() { recHook(); themeOpt(ifr); try { gateOf(ifr.contentWindow).set(B.classList.contains('marking')); } catch (e) {} listenIn(ifr.contentWindow); setTimeout(() => orientFrame(ifr, true), 450); }
  let loadT = 0;
  function load({ f, v }, again) { clearTimeout(loadT); const ok = () => { try { return ifr.contentDocument.body.children.length > 0; } catch (e) { return !LIVE; } };
    ifr.onload = () => { if (!ok() && !again && wb !== null) return load({ f, v }, true); clearTimeout(loadT); ifr.classList.add('ready'); listenInside(); };
    loadT = setTimeout(() => { if (wb === null) return; if (!again) load({ f, v }, true); else ifr.classList.add('ready'); }, 6000); if (!B.classList.contains('instant')) ifr.classList.remove('ready'); let u = via(f.url(v.id)); if (backTo) { u = u.split('#')[0] + backTo; backTo = ''; } ifr.src = u; }
  function freshThumb(fi, again) { if (!LIVE || !F[fi]) return; const f = F[fi], u = '/thumb?u=' + encodeURIComponent(location.origin + via(f.url(f.versions[0].id))) + '&t=' + Date.now(); const im = new Image(); im.onload = () => { f.thumb = u; if (f.thumbs) f.thumbs[f.versions[0].id] = u; UI.setThumb(fi, u); }; im.onerror = () => { if (!again) setTimeout(() => freshThumb(fi, true), 10000); }; im.src = u; }
  /* a browser refresh keeps you where you were: same prototype, same version, same screen, full screen or not */
  let backTo = '';
  let restoring = true;      /* where you are is written down the moment it changes and once a second, not only as the page closes: the Mac app does not always give the page a last word on refresh */
  /* also kept for the next time the app opens (her ask, 16 Dec 2026: close the window on a Figma file + its chat, reopen, see them again). Closing the Mac app's window quits it,
     which empties sessionStorage, so a copy goes in localStorage (OPEN_KEY), with what the window was showing: Code / Figma / Side by side, and the chat open with no prototype. */
  const OPEN_KEY = 'cozy-open-' + PK;
  function saveWb() { if (restoring) return; try { const chatOn = chat.classList.contains('on');
      if (wb === null) { sessionStorage.removeItem('meadow-wb'); return chatOn ? localStorage.setItem(OPEN_KEY, JSON.stringify({ p: PK, chat: thread })) : localStorage.removeItem(OPEN_KEY); }
      let hash = ''; try { hash = protoIf.contentWindow.location.hash; } catch (e) {} const o = { p: PK, f: F[wb.f].id, v: wb.v, full: B.classList.contains('full'), hash, view: B.dataset.view || '' };
      sessionStorage.setItem('meadow-wb', JSON.stringify(o)); localStorage.setItem(OPEN_KEY, JSON.stringify(o)); } catch (e) {} }
  addEventListener('beforeunload', saveWb); addEventListener('pagehide', saveWb); setInterval(saveWb, 1000);
  let leaveT = 0, leaveEnd = null;
  /* stepping out of a prototype and back in lands on the screen you left (her ask, 16 Dec 2026). The page is not thrown away on the way out: it stays loaded, hidden, its videos and sounds paused,
     so coming back to the same prototype and version shows it exactly as it was (screen, scroll, what was typed), even on screens with no address of their own. Only the last one is kept.
     A screen that does have its own address (#…) is also written down per version (cozy-lastpage), so it comes back after the page was dropped, e.g. the app was reopened. */
  let kept = null;
  const lastPages = () => { try { return JSON.parse(localStorage.getItem('cozy-lastpage')) || {}; } catch (e) { return {}; } };
  function hush(w, out = []) { try { w.document.querySelectorAll('video,audio').forEach(m => { if (!m.paused) { out.push(m); try { m.pause(); } catch (e) {} } }); w.document.querySelectorAll('iframe').forEach(f => { try { hush(f.contentWindow, out); } catch (e) {} }); } catch (e) {} return out; }
  function reuseKept(cur) { const k = kept; kept = null; if (!k || k.f !== cur.f.id || k.v !== cur.v.id || protoIf.getAttribute('src') === 'about:blank' || ifr !== protoIf) return false;
    clearTimeout(loadT); backTo = ''; frame.style.backgroundImage = 'none'; ifr.classList.add('ready');
    if (k.stale) { try { protoIf.contentWindow.location.reload(); } catch (e) { protoIf.src = protoIf.src; } } else { k.paused.forEach(m => { try { m.play().catch(() => {}); } catch (e) {} }); listenInside(); } return true; }
  function enter(fi, vid, instant) { if (wb !== null || !F[fi]) return; if (leaveEnd) { clearTimeout(leaveT); leaveEnd(); } const from = UI.famRect(fi); B.classList.add('wb'); frame.classList.add('on'); const cur = show(fi, vid || lastVer(fi)); fitBp(); setTimeout(fitBp, 0);
    if (reuseKept(cur)) { if (from && !instant) { frame.animate([{ transform: flip(from, frame.getBoundingClientRect()), borderRadius: '60px' }, { transform: 'none', borderRadius: '22px' }], { duration: 560, easing: 'cubic-bezier(.2,.85,.25,1)' }); sfx('open'); } return; }
    if (protoIf.getAttribute('src') !== 'about:blank' && ifr === protoIf) { protoIf.classList.remove('ready'); protoIf.src = 'about:blank'; }      /* a different prototype or version: the kept page goes */
    if (!backTo) backTo = lastPages()[PK + '|' + cur.f.id + '|' + cur.v.id] || '';
    if (instant) { frame.style.backgroundImage = 'none'; ifr.classList.add('ready'); }
    if (!from || instant) return load(cur); const to = frame.getBoundingClientRect();
    frame.animate([{ transform: flip(from, to), borderRadius: '60px' }, { transform: 'none', borderRadius: '22px' }], { duration: 560, easing: 'cubic-bezier(.2,.85,.25,1)' }); sfx('open'); setTimeout(() => load(cur), 580); }      /* the sound of stepping in (part 13) is timed to this zoom */
  function leave() { if (wb === null) return; if (rec) { clearInterval(rec.tick); clearInterval(rec.sample); clearTimeout(rec.giveUp); rec = null; native({ type: 'rec', cmd: 'stop' }); B.classList.remove('recing'); $('wbrec').lastChild.textContent = 'Record'; } setMark(false); setInspect(false); if (op) { op = null; renderOpts(); } delete B.dataset.view; freshThumb(wb.f);
    try { let h = ''; try { h = protoIf.contentWindow.location.hash; } catch (e) {} const m = lastPages(), key = PK + '|' + F[wb.f].id + '|' + wb.v; if (h && h !== '#') m[key] = h; else delete m[key]; localStorage.setItem('cozy-lastpage', JSON.stringify(m)); } catch (e) {}
    kept = ifr === protoIf ? { f: F[wb.f].id, v: wb.v, stale: protoStale, paused: [] } : null; const fi = wb.f, now = frame.getBoundingClientRect(), wasFull = B.classList.contains('full'), scene = $('scene'); let to = wasFull ? null : UI.famRect(fi);
    if (to) { const k = new DOMMatrix(getComputedStyle(scene).transform).a || 1, cx = innerWidth / 2, cy = innerHeight / 2;
      to = { left: cx + (to.left - cx) / k, top: cy + (to.top - cy) / k, width: to.width / k, height: to.height / k }; }
    /* from full screen the meadow is completely hidden, so it is put back sharp and still first, then the prototype simply fades away over it: nothing heavy moves, so nothing flickers */
    if (wasFull) { scene.style.transition = 'none'; }
    frame.style.left = now.left + 'px'; if (!wasFull) Object.assign(frame.style, { top: now.top + 'px', right: 'auto', bottom: 'auto', width: now.width + 'px', height: now.height + 'px', margin: '0', boxSizing: 'border-box' });      /* held exactly where it is, at the size it is, so it leaves from there with no jump to another layout first */
    frame.style.transition = 'none'; frame.style.willChange = 'transform, opacity'; B.classList.remove('wb'); B.classList.add('leaving'); wb = null; UI.chat(false);
    const dur = wasFull ? 320 : to ? 560 : 280, keys = wasFull ? [{ opacity: 1 }, { opacity: 0 }] : to ? [{ transform: 'none', borderRadius: '22px', opacity: 1 }, { opacity: 1, offset: .9 }, { transform: flip(to, now), borderRadius: '60px', opacity: 0 }] : [{ opacity: 1 }, { opacity: 0 }];
    frame.animate(keys, { duration: dur, easing: wasFull ? 'ease-in-out' : to ? 'cubic-bezier(.75,0,.8,.15)' : 'ease', fill: 'forwards' }); const anim = frame.getAnimations(); clearTimeout(loadT);
    leaveEnd = () => { leaveEnd = null; anim.forEach(a => a.cancel()); frame.classList.remove('on'); ifr.classList.remove('ready'); if (kept && ifr === protoIf) kept.paused = hush(protoIf.contentWindow); else { kept = null; ifr.src = 'about:blank'; } Object.assign(frame.style, { left: '', top: '', right: '', bottom: '', width: '', height: '', margin: '', boxSizing: '' }); frame.style.transition = ''; frame.style.willChange = ''; scene.style.transition = '';
      chat.style.transition = 'none'; B.classList.remove('full', 'bare'); place(); void chat.offsetWidth; chat.style.transition = ''; B.classList.remove('leaving'); }; leaveT = setTimeout(leaveEnd, dur + 10); }
  /* in full screen the frog button can be dragged anywhere; its controls and the chat follow it */
  const dock = $('dock'), fb = $('dkfrog'); let dk = null, drag = null; try { dk = JSON.parse(localStorage.getItem('gh-dock')); } catch (e) {}
  function place() { if (!B.classList.contains('full')) { dock.style.cssText = ''; ['left', 'right', 'top', 'bottom', 'height'].forEach(k => { chat.style[k] = ''; }); return; }
    const W = innerWidth, H = innerHeight, x = Math.max(165, Math.min(W - 35, dk ? dk.x * W : W - 43)), y = Math.max(35, Math.min(H - 35, dk ? dk.y * H : H - 43)), flip = x < 470, up = y > H / 2;
    dock.style.left = 'auto'; dock.style.right = (W - x - 27) + 'px'; dock.style.bottom = (H - y - 27) + 'px';
    chat.style.left = flip ? Math.max(12, x - 27) + 'px' : 'auto'; chat.style.right = flip ? 'auto' : Math.max(12, W - x - 27) + 'px';
    chat.style.height = Math.min(600, (up ? y - 27 : H - y - 27) - 24) + 'px'; chat.style.top = up ? 'auto' : (y + 39) + 'px'; chat.style.bottom = up ? (H - y + 39) + 'px' : 'auto'; }
  let dragged = false; dock.addEventListener('pointerdown', e => { const btn = e.target.closest('.dock-frog'); if (!btn) return; const r = fb.getBoundingClientRect(); drag = { x: e.clientX, y: e.clientY, moved: false, btn, ox: r.left + r.width / 2 - e.clientX, oy: r.top + r.height / 2 - e.clientY }; B.classList.add('grab'); e.preventDefault(); });   // grab any of the three buttons to move the whole group
  addEventListener('pointermove', e => { if (!drag || (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 6)) return; drag.moved = true; dock.classList.add('moving'); B.classList.add('moving'); dk = { x: (e.clientX + drag.ox) / innerWidth, y: (e.clientY + drag.oy) / innerHeight }; place(); });
  addEventListener('pointerup', () => { if (!drag) return; const moved = drag.moved, btn = drag.btn; drag = null; B.classList.remove('moving', 'grab'); if (moved) { dragged = true; setTimeout(() => { dragged = false; }, 0); try { localStorage.setItem('gh-dock', JSON.stringify(dk)); } catch (e) {} } else if (btn === fb) UI.chat(!chat.classList.contains('on'), null, true); else btn.click(); });
  dock.addEventListener('click', e => { if (dragged || e.isTrusted) { e.stopPropagation(); e.preventDefault(); } }, true);      // a drag never counts as a press; presses are sent on release above
  fb.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); UI.chat(!chat.classList.contains('on')); } });
  dock.addEventListener('pointerleave', () => { if (!drag) dock.classList.remove('moving'); });
  addEventListener('resize', place);
  function full(on) { if (wb === null) return; ifr.blur(); window.focus(); glide(() => { B.classList.toggle('full', on); B.classList.remove('bare'); place(); UI.chat(!on); });
    if (!on) chat.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, easing: 'ease-out' }); }
  /* F: the layout she works in most. The chat sits docked on the left and the prototype fills all the space beside it (the Fill size), top bar still there.
     From full screen, or with the chat closed, F brings that layout back. Pressed again while already in it, F returns the prototype to the size it had before. */
  let fWas = null;
  function splitFill() { if (wb === null) return; const wasFull = B.classList.contains('full'), chatOff = !chat.classList.contains('on'), filled = !bp && !vhNow;
    const sized = !B.classList.contains('opting') && !B.classList.contains('stating') && !B.classList.contains('pairing') && B.dataset.view !== 'figma';      /* experiments, the states page and Figma already use the whole space; their size is left alone */
    const size = (w, h) => { zoom = 1; bp = w; try { localStorage.setItem('meadow-bp', bp); } catch (err) {} fitBp(); setVh(h); };
    glide(() => { if (wasFull) full(false); else if (chatOff) UI.chat(true);
      if (!sized) return; if (!filled) { fWas = { w: bp, h: vhNow }; size(0, 0); } else if (!wasFull && !chatOff && fWas) { const s = fWas; fWas = null; size(s.w, s.h); } }); }
  /* F now (her ask, 17 Dec 2026): the prototype fills the space edge to edge (the Fill size), top bar and chat left as they are; F again goes back to the size before.
     From full screen it comes back out to the filled view. (Before: F also opened the chat on the left, splitFill above; then for an hour F was full screen.) */
  function fillToggle() { if (wb === null) return; const wasFull = B.classList.contains('full'), filled = !bp && !vhNow;
    const sized = !B.classList.contains('opting') && !B.classList.contains('stating') && !B.classList.contains('pairing') && B.dataset.view !== 'figma';
    const size = (w, h) => { zoom = 1; bp = w; try { localStorage.setItem('meadow-bp', bp); } catch (err) {} fitBp(); setVh(h); };
    glide(() => { if (wasFull) full(false); if (!sized) return; if (!filled) { fWas = { w: bp, h: vhNow }; size(0, 0); } else if (!wasFull && fWas) { const s = fWas; fWas = null; size(s.w, s.h); } }); }
  $('wbback').onclick = $('dkback').onclick = leave;
  $('wbtabs').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (op) { closeOpts(); if (b.dataset.v !== wb.v) load(show(wb.f, b.dataset.v)); return; } if (b.dataset.v !== wb.v) load(show(wb.f, b.dataset.v)); };      /* picking a version while in an experiment takes you back to the prototype */
  $('dkver').onchange = e => load(show(wb.f, e.target.value));
  /* "Start a chat" on a prototype that was put away makes its chat right then, so it is back in the world as a plant (or anemone, or spirit) even if nothing is typed */
  $('wbchat').onclick = () => { if (LIVE && B.dataset.awayfam && thread.startsWith('p|')) { const fid = thread.split('|')[1], f = F.find(x => x.id === fid); if (f) { const c = UI.newChat({ fam: fid, title: f.name, short: f.name.split(' ')[0], ctx: f.ctx ? f.ctx('').replace(/\/$/, '') : '' }); thread = c.id; delete B.dataset.awayfam; return UI.chat(true, c.id, true); } } UI.chat(!chat.classList.contains('on'), null, true); };
  $('wbfull').onclick = () => { full(true); note('Full screen. Press Esc to come back.'); };      /* nothing floats over the prototype there, so the way out is said once */ $('dkexit').onclick = () => full(false);

  /* Double-click an empty spot along the top of the page = fill the screen (the Mac app's window), double-click again = back to the size before. Like a Mac title bar.
     Only in the Mac app; buttons, fields, links and anything that already used the double-click are left alone. */
  document.addEventListener('dblclick', e => { if (e.defaultPrevented || e.clientY > 56 || !(window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.meadow)) return;
    if (e.target.closest && e.target.closest('button, a, input, textarea, select, label, [contenteditable], [role="button"], .pill, #chat, #sidev, iframe')) return;
    e.preventDefault(); window.webkit.messageHandlers.meadow.postMessage({ type: 'zoom' }); });
