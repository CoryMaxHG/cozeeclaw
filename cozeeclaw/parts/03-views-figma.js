/* Cozeeclaw page · part 3 of 13 · Code / Figma / Both, and placing the real Figma view.
   The files in this folder are joined in name order into ONE script (the helper serves it as /cozeeclaw/page.js). Together they are the body of a single function,
   so a name made in one part can be used in any other, and the order of the files matters. Edit the part that owns what you are changing. */
  /* ---- Code · Figma · Both ---- */
  /* a prototype's Figma page is something Cozeeclaw keeps about that prototype (the helper sends it as "figma"), so it follows the prototype when it is renamed */
  const figUrl = () => (wb !== null && F[wb.f].figma) || '', figEmbed = () => { const u = figUrl().replace('//www.figma.com/', '//embed.figma.com/'); return u + (u.includes('?') ? '&' : '?') + 'embed-host=meadow'; };
  const NATIVE = !!(window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.meadow); let figLast = '';
  function figSync() { if (!NATIVE) return; const v = B.dataset.view, on = wb !== null && (v === 'figma' || v === 'both') && !B.classList.contains('leaving') && Date.now() >= figPause && !document.querySelector('.wbbar .expmenu.on, #recask.on'), r = $('wbfig').getBoundingClientRect();      /* the Mac app's Figma view sits above everything on the page, so it steps aside while any top-bar menu is open (it would cover the menu) and comes back when the menu closes */
    const menu = wb !== null && (v === 'figma' || v === 'both') && !B.classList.contains('leaving') && r.width > 40 && !!document.querySelector('.wbbar .expmenu.on, #recask.on');      /* hidden only for a menu: the app leaves a picture of the file under the menu (figFrozen), so the file doesn't go blank */
    const msg = on && r.width > 40 ? { type: 'figma', show: true, url: figUrl(), x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) } : menu ? { type: 'figma', show: false, freeze: true } : { type: 'figma', show: false }, key = JSON.stringify(msg);
    if (key !== figLast) { figLast = key; if (!menu) figThaw(); window.webkit.messageHandlers.meadow.postMessage(msg); } }
  /* the picture of the Figma file shown while a top-bar menu is open (15 Dec 2026): sits exactly where the file is, under the bar's menus, and goes once the real file is back */
  let figShot = null, figThawT = 0;
  window.figFrozen = url => { clearTimeout(figThawT); const r = $('wbfig').getBoundingClientRect(); if (!figShot) { figShot = document.createElement('div'); figShot.style.cssText = 'position:fixed;z-index:10;pointer-events:none;border-radius:14px;background:#1e1e1e center/100% 100% no-repeat'; document.body.appendChild(figShot); }
    Object.assign(figShot.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', backgroundImage: 'url(' + url + ')', display: 'block' }); };
  function figThaw() { clearTimeout(figThawT); if (figShot) figThawT = setTimeout(() => { figShot.style.display = 'none'; figShot.style.backgroundImage = ''; }, 250); }
  if (NATIVE) setInterval(figSync, 120);
  function setView(v) { const has = wb !== null && F[wb.f].figma; if (!has) v = 'code'; if (v === 'figma') { if (B.classList.contains('marking')) setMark(false); if (B.classList.contains('inspecting')) setInspect(false); } if (v === 'code') delete B.dataset.view; else B.dataset.view = v; $('wbview').style.display = wb !== null ? '' : 'none';      /* the Figma button always shows: without a link its menu is the box to paste one */
    document.querySelectorAll('#vwmenu [data-go]').forEach(b => b.setAttribute('aria-current', b.dataset.go === v)); $('wbfigb').setAttribute('aria-pressed', v !== 'code'); const fig = $('wbfig'); if (v !== 'code' && !NATIVE && !fig.getAttribute('src')) fig.src = figEmbed(); figSync();
    if (wb !== null) { const f = F[wb.f]; $('wbopen').href = v === 'figma' ? figUrl() : via(f.url(wb.v)); $('wbopen').textContent = '↗'; $('wbopen').title = v === 'figma' ? 'Open in Figma' : 'Open in a new tab'; $('wbopen').setAttribute('aria-label', $('wbopen').title); }
    if (v === 'figma') setMark(false); drawMarks(); if (v === 'both' && chat.classList.contains('on')) UI.chat(false); }
  /* Code is simply how a prototype opens. The small Figma button in the top bar opens a three-row menu: Code, Figma, Side by side. The click that opens it also closes every other menu (their own listeners), so it is switched on a moment later. */
  $('wbview').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.id === 'figedit') { e.stopPropagation(); return figForm(true); }
    if (!b.dataset.go) { const m = $('vwmenu'), was = m.classList.contains('on'); setTimeout(() => { m.classList.toggle('on', !was); if (!was) figForm(!figUrl()); }, 0); return; } if (typeof op !== 'undefined' && op) closeOpts(); glide(() => setView(b.dataset.go)); };
  /* Linking a Figma page: with no link the menu is just the paste box; with one, "Figma link · Change" under the three rows opens the same box, filled in, with Remove.
     Saved by the helper with the prototype (/api/famfigma), so it follows a rename. Clicks inside the box must not reach the page's close-every-menu listener (part 13). */
  function figForm(on) { const m = $('vwmenu'), i = $('figurl'); m.dataset.s = on ? 'form' : ''; $('figmsg').textContent = ''; if (!on) return; i.value = figUrl(); $('figdrop').hidden = !figUrl(); $('figsave').textContent = figUrl() ? 'Save' : 'Link'; setTimeout(() => { i.focus(); i.select(); }, 30); }
  function figSave(url) { if (wb === null) return; const f = F[wb.f]; url = url.trim();
    if (url && !/^https:\/\/(www\.)?figma\.com\/(design|file|proto|board|slides)\/\S+$/.test(url)) return void ($('figmsg').textContent = 'That is not a Figma link. Copy it from Figma with Share → Copy link.');
    $('figmsg').textContent = 'Saving…'; fetch('/api/famfigma', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ p: PK, fam: f.id, figma: url }) }).then(r => r.json()).then(d => {
      if (!d.ok) return void ($('figmsg').textContent = 'That link did not save. Try copying it again.');
      f.figma = d.figma; $('wbfig').removeAttribute('src'); figLast = ''; $('vwmenu').classList.remove('on'); figForm(false); glide(() => setView(d.figma ? 'figma' : 'code')); }).catch(() => { $('figmsg').textContent = 'That link did not save. Is Cozeeclaw\'s helper running?'; }); }
  $('figform').addEventListener('click', e => e.stopPropagation());
  $('figform').onsubmit = e => { e.preventDefault(); figSave($('figurl').value); }; $('figdrop').onclick = () => figSave('');
  $('figurl').onkeydown = e => { if (e.key !== 'Escape') e.stopPropagation(); };
  new MutationObserver(() => { if (!$('vwmenu').classList.contains('on') && $('figform').contains(document.activeElement)) document.activeElement.blur(); }).observe($('vwmenu'), { attributes: true, attributeFilter: ['class'] });      /* however the menu closes (Esc, a click away), the cursor must not stay in the hidden box, or Esc and the shortcut keys would think she is typing */
  /* Side by side: the divider between code and Figma can be dragged. It sits on the white seam; dragging sets how wide the code side is (kept, as a share of the space, in this browser),
     double-click goes back to half and half, and picking a size in the top bar hands the width back to that size. Neither side gets narrower than 240px.
     While dragging, the prototype and Figma pages do not get the pointer, and the click at the end does not reach the page's close-every-menu listener (part 13). */
  { const sp = $('wbsplit'), fr = $('wbframe'), inner = () => fr.clientWidth, clampW = w => Math.round(Math.max(240, Math.min(inner() - 240, w)));
    let share = null; try { const v = parseFloat(localStorage.getItem('meadow-split')); if (v > 0 && v < 1) share = v; } catch (e) {}
    const apply = () => { if (share === null || inner() < 520) { delete B.dataset.split; B.style.removeProperty('--split'); } else { B.dataset.split = 1; B.style.setProperty('--split', clampW(share * inner()) + 'px'); } },
      place = () => { if (B.dataset.view !== 'both') return; apply(); sp.style.left = (ifr.offsetLeft + ifr.offsetWidth - 3) + 'px'; },
      keep = () => { try { share === null ? localStorage.removeItem('meadow-split') : localStorage.setItem('meadow-split', share.toFixed(4)); } catch (e) {} };
    let drag = null;
    sp.addEventListener('pointerdown', e => { if (e.button) return; e.preventDefault(); e.stopPropagation(); sp.setPointerCapture(e.pointerId); drag = { x: e.clientX, w: ifr.offsetWidth }; B.classList.add('splitting'); });
    sp.addEventListener('pointermove', e => { if (!drag) return; share = clampW(drag.w + e.clientX - drag.x) / inner(); place(); figSync(); });
    const end = () => { if (!drag) return; drag = null; B.classList.remove('splitting'); keep(); place(); figSync(); drawMarks(); };
    sp.addEventListener('pointerup', end); sp.addEventListener('pointercancel', end); sp.addEventListener('lostpointercapture', end);
    sp.addEventListener('click', e => e.stopPropagation()); sp.addEventListener('dblclick', e => { e.stopPropagation(); share = .5; keep(); place(); figSync(); setTimeout(drawMarks, 30); });
    $('wbsize').addEventListener('click', e => { if (e.target.closest('button')) { share = null; keep(); apply(); setTimeout(place, 400); } });
    new ResizeObserver(place).observe(ifr); new ResizeObserver(place).observe(fr); new MutationObserver(place).observe(B, { attributes: true, attributeFilter: ['data-view', 'data-bp'] }); }
  /* ---- To Figma: copy the prototype screen exactly as it is right now, as Figma layers, then ⌘V in Figma (her ask, 30 Nov 2026: code beside Figma, what I see into Figma in a minute).
     Figma's own capture script (the one /proto-to-figma uses) reads the live page — whatever screen, panel, theme and size is showing — and in its clipboard mode needs no Figma sign-in.
     It runs inside the prototype's page for one moment: icons painted through an SVG mask (which Figma would bring over as solid squares) become their real SVG in their colour,
     and are put back the moment the copy is made. Its own little toolbar is kept hidden. The Mac app puts the copy on the clipboard (a page is only allowed to after a click it can still feel, and the capture takes a few seconds). */
  let figCapSrc = null;
  const figCapJs = () => figCapSrc || (figCapSrc = fetch('https://mcp.figma.com/mcp/html-to-design/capture.js', { cache: 'no-cache' }).then(r => { if (!r.ok) throw new Error('capture script ' + r.status); return r.text(); }).catch(e => { figCapSrc = null; throw e; }));
  async function figIcons(w, d) { const undo = [];
    for (const el of [...d.body.querySelectorAll('*')]) { if (!(el instanceof w.HTMLElement) || !el.offsetWidth || !el.offsetHeight) continue; const cs = w.getComputedStyle(el), m = (cs.webkitMaskImage || cs.maskImage || '').match(/url\(["']?(.*?)["']?\)/); if (!m) continue;
      let txt; try { txt = await (await w.fetch(m[1])).text(); } catch (e) { continue; } const svg = new w.DOMParser().parseFromString(txt, 'image/svg+xml').documentElement; if (!svg || svg.nodeName !== 'svg') continue;
      const color = cs.backgroundColor, W = el.offsetWidth, H = el.offsetHeight; undo.push({ el, style: el.getAttribute('style'), html: el.innerHTML });
      svg.setAttribute('width', W); svg.setAttribute('height', H); svg.removeAttribute('style'); svg.removeAttribute('preserveAspectRatio');
      svg.querySelectorAll('*').forEach(n => ['fill', 'stroke'].forEach(a => { const v = n.getAttribute(a); if (v && v !== 'none' && !v.startsWith('url(')) n.setAttribute(a, color); }));
      if (svg.getAttribute('fill') !== 'none') svg.setAttribute('fill', color); if (svg.getAttribute('stroke') && svg.getAttribute('stroke') !== 'none') svg.setAttribute('stroke', color);
      el.style.webkitMask = 'none'; el.style.mask = 'none'; el.style.background = 'none'; el.style.width = W + 'px'; el.style.height = H + 'px'; el.textContent = '';
      const node = d.importNode(svg, true); node.style.display = 'block'; el.appendChild(node); }
    return () => undo.reverse().forEach(u => { u.el.innerHTML = u.html; if (u.style === null) u.el.removeAttribute('style'); else u.el.setAttribute('style', u.style); }); }
  let figT = 0;
  async function figCopy() { const btn = $('wbtofig'); if (wb === null || btn.dataset.s === 'busy') return; clearTimeout(figT); const lab = btn.querySelector('span'); btn.dataset.s = 'busy'; lab.textContent = 'Copying…';
    let w, d, back = () => {}, cb = null, had = null, hf = null; const done = ok => { btn.dataset.s = ok ? 'ok' : 'no'; lab.textContent = ok ? 'Copied · ⌘V in Figma' : 'Did not copy'; figT = setTimeout(() => { delete btn.dataset.s; lab.textContent = ''; }, ok ? 4000 : 3000); };
    try { w = ifr.contentWindow; d = w.document; const src = await figCapJs();
      if (!d.getElementById('figcap-hide')) { const st = d.createElement('style'); st.id = 'figcap-hide'; st.textContent = '#__figma_capture_toolbar_host__{display:none!important}'; d.head.appendChild(st); }
      if (!(w.figma && w.figma.captureForDesign)) { const s = d.createElement('script'); s.textContent = src; d.head.appendChild(s); }
      back = await figIcons(w, d);
      let fail = () => {}; const got = new Promise((res, rej) => { fail = rej; const t = setTimeout(() => rej(new Error('the copy took too long')), 45000);
        const take = async items => { clearTimeout(t); try { res(await (await items[0].getType('text/html')).text()); } catch (e) { rej(e); } };
        cb = w.navigator.clipboard; if (cb) { had = Object.prototype.hasOwnProperty.call(cb, 'write') ? cb.write : null; cb.write = take; } else Object.defineProperty(w.navigator, 'clipboard', { value: { write: take }, configurable: true }); });
      hf = d.hasFocus; d.hasFocus = () => true;      /* the capture waits for its page to have focus before it copies; the click was on Cozeeclaw's bar, not in the prototype */
      w.figma.captureForDesign({ selector: 'body' }).then(r => { if (r && r.success === false) fail(new Error(r.error || 'capture failed')); }, fail);
      const html = await got;
      if (NATIVE) window.webkit.messageHandlers.meadow.postMessage({ type: 'figcopy', html });
      else await navigator.clipboard.write([new ClipboardItem({ 'text/html': new Blob([html], { type: 'text/html' }) })]);
      done(true);
    } catch (e) { console.warn('[to figma]', e); done(false); note(NATIVE ? 'That screen did not copy. Try again in a moment.' : 'Copying for Figma works in the Cozeeclaw app.'); }
    finally { try { back(); } catch (e) {} try { const h = d && d.getElementById('__figma_capture_toolbar_host__'); if (h) h.remove(); } catch (e) {} try { if (cb) { if (had) cb.write = had; else delete cb.write; } if (hf !== null) delete d.hasFocus; } catch (e) {} } }
  $('wbtofig').onclick = figCopy;
