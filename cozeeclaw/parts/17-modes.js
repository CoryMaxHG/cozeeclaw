/* Cozeeclaw page · part 17 · Model and mode for a chat: which Claude answers (Fable, Opus, Sonnet) and how (Normal, Plan first, Deep research).
   The files in this folder are joined in name order into ONE script (the helper serves it as /cozeeclaw/page.js). Together they are the body of a single function,
   so a name made in one part can be used in any other, and the order of the files matters. Edit the part that owns what you are changing.
   ---- "Model and mode" in the chat's ⋯ menu (part 4) opens a small card (#cmmenu, under the ⋯) with two lists. Nothing sits beside the chat box: she asked for the
   box to keep its full width (2026-11-17). Model: stays on that chat until she changes it (the helper keeps it as the chat's
   "model" and passes --model). Mode: Plan first stays on until she presses Build this plan under a plan (the helper runs that message with --permission-mode plan);
   Deep research is for the next message only (the helper runs it with --effort max and research instructions, MODE_RULES in serve.py). Shift+Tab in the chat box
   steps through the modes, as in her terminal; typed shortcuts /fable /opus /sonnet /plan /research /normal do the same (cmSlash, below). Only while a mode is on, a small green tag (#cmode) sits inside the chat box above her words ("Plan first ×"); a click turns the mode off.
   Each reply says which mode / model made it (modeTag), and a plan reply gets a Build this plan button that sends "go ahead" in the normal mode.
   `var`, not const: part 10 calls modeHook while the page is still starting, before this part has run. ---- */
  var CM_MODELS = [['fable', 'Fable', 'The strongest'], ['opus', 'Opus', 'Strong too, a different take'], ['sonnet', 'Sonnet', 'Quicker, uses less'], ['gpt-6.3-astra', 'GPT-6.3 Astra', 'ChatGPT’s, a different maker']];      /* GPT-6.3 Astra (17 Dec 2026, her ask) runs through ChatGPT’s Codex with her ChatGPT sign-in (codex_turn in serve.py) */
  /* her default model (27 Nov 2026): a chat she has not picked a model for runs on it. Set with "Make default" on a model in this card; the helper keeps it (data/prefs.json, /api/prefs)
     and passes it as --model. Before, an unpicked chat said Fable here but really ran on her terminal default (Opus), so she kept switching every new chat by hand. */
  var cmDef = 'opus';
  if (LIVE) fetch('/api/prefs').then(r => r.ok ? r.json() : null).then(j => { if (j && j.default_model) { cmDef = j.default_model; drawMode(); } }).catch(() => {});
  function setDefault(id) { cmDef = id; J('/api/prefs', { default_model: id }); note('New chats start on ' + (CM_MODELS.find(m => m[0] === id) || CM_MODELS[0])[1] + ' now'); drawMode(); }
  var CM_MODES = [['', 'Normal', 'Does the work'], ['plan', 'Plan first', 'Looks and thinks, changes nothing, comes back with a plan'], ['research', 'Deep research', 'Searches widely, reads the sources, links them. Next message only']];
  var cmPick = {}, cmMode = {};      /* by chat id (or the prototype thread "p|…" before its chat exists): the model she picked here, and the mode that is on */
  /* the model picks are also kept in this browser (24 Nov 2026): the page reloads now and then, and a pick held only in the page was lost each time, putting the chat back on Fable */
  try { for (let n = 0; n < localStorage.length; n++) { const key = localStorage.key(n); if (key && key.startsWith('cozy-model-')) cmPick[key.slice(11)] = localStorage.getItem(key); } } catch (e) {}
  function cmKey() { const c = typeof chatOf === 'function' ? chatOf(thread) : null; return c ? c.id : thread; }
  /* a model pick is saved on the chat straight away (24 Nov 2026): it used to live only in this page until her next message, so a reload in between (reopening the app) quietly put the chat back on Fable. A reply already running keeps the model it started with; the next one uses the pick */
  function pickModel(k, id) { cmPick[k] = id; try { localStorage.setItem('cozy-model-' + k, id); } catch (e) {} const c = typeof chatOf === 'function' ? chatOf(thread) : null; if (c && c.id === k) { c.model = id; if (LIVE) J('/api/update', { id: c.id, fields: { model: id } }); } }
  function cmModel(k, c) { return (k in cmPick ? cmPick[k] : (c && c.model)) || cmDef; }      /* '' (never picked, or an old 'Fable = default' pick) = her default */
  function modeTag(at) { if (!CM_MODELS || !at) return ''; const md = CM_MODES.find(m => m[0] && m[0] === at.mode), ml = CM_MODELS.find(m => m[0] && m[0] === at.model); return (md ? ' · ' + md[1] : '') + (ml ? ' · ' + ml[1] : ''); }
  function drawMode() { if (!CM_MODELS) return; const b = $('cmode'), k = cmKey(), c = typeof chatOf === 'function' ? chatOf(thread) : null, mo = cmMode[k] || '', ml = cmModel(k, c);
    { const tg = $('cmtag'); if (tg) tg.textContent = (CM_MODELS.find(m => m[0] === ml) || CM_MODELS[0])[1]; }      /* the little tag at the top of the chat saying which model answers it (her ask, 18 Nov 2026); a click opens the same Model and mode card as the ⋯ menu */
    const md = CM_MODES.find(m => m[0] === mo) || CM_MODES[0]; b.hidden = !mo; b.firstChild.textContent = mo ? md[1] : '';
    b.title = md[1] + ' is on. Click to turn it off (Shift+Tab switches the mode)';
    const row = (grp, [id, label, note], cur) => `<button type="button" data-g="${grp}" data-id="${id}" aria-pressed="${id === cur}"><b>${label}${grp !== 'model' ? '' : id === cmDef ? '<i class="cmdef">Default</i>' : `<i class="cmset" data-def="${id}" title="New chats start on ${label}">Make default</i>`}</b><small>${note}</small></button>`;      /* the default model wears a quiet Default tag; any other shows Make default while pointed at */
    $('cmmenu').innerHTML = '<h6>Model</h6>' + CM_MODELS.map(m => row('model', m, ml)).join('') + '<h6>Mode</h6>' + CM_MODES.map(m => row('mode', m, mo)).join(''); }
  function modeNow() { const k = cmKey(), c = typeof chatOf === 'function' ? chatOf(thread) : null, mo = cmMode[k] || '';      /* the few words beside "Model and mode" in the ⋯ menu */
    return (mo ? (mo === 'plan' ? 'Plan · ' : 'Research · ') : '') + (CM_MODELS.find(m => m[0] === cmModel(k, c)) || CM_MODELS[0])[1]; }
  function openModes() { drawMode(); setTimeout(() => $('cmmenu').classList.add('on'), 0); }      /* a moment later: the click that asked for the card also closes every open menu */
  function modeHook(c, list) { if (!CM_MODELS) return; drawMode();
    const last = list && list[list.length - 1];      /* under the newest reply, when it is a plan and nothing is running: one click builds it */
    if (!(LIVE && c && last && last[0] === 0 && last[2] && last[2].mode === 'plan' && c.state !== 'working' && !(c.ask && c.ai < c.ask.length))) return;
    const bar = document.createElement('div'); bar.className = 'planbar'; bar.innerHTML = '<button type="button">Build this plan</button>';
    bar.firstChild.onclick = () => { cmMode[c.id] = ''; drawMode(); ask('Go ahead and build the plan.', []); }; msgs.append(bar); }
  function sendOpts(c, k0) { const k = c.id, mo = cmMode[k] || cmMode[k0] || '', o = { mode: mo };
    if (k in cmPick || k0 in cmPick) o.model = k in cmPick ? cmPick[k] : cmPick[k0];      /* only sent once she has picked: otherwise the chat keeps what it had */
    if (k0 !== k) { if (k0 in cmPick) { cmPick[k] = cmPick[k0]; try { localStorage.setItem('cozy-model-' + k, cmPick[k]); localStorage.removeItem('cozy-model-' + k0); } catch (e) {} } cmMode[k] = cmMode[k0] || ''; delete cmPick[k0]; delete cmMode[k0]; }
    if (mo === 'research') cmMode[k] = '';      /* deep research is for one message; plan first stays until she builds the plan */
    setTimeout(drawMode, 0); return o; }
  /* ---- typed shortcuts: /fable /opus /sonnet switch the model for this chat, /plan /research /normal the mode. Part 13 lists them first in the slash menu
     (picking one switches at once and empties the box) and runs cmSlash before sending, so "/research what changed in Veo" switches and sends the rest. ---- */
  var CM_SLASH = [['fable', 'Fable answers this chat'], ['opus', 'Opus answers this chat'], ['sonnet', 'Sonnet answers this chat'], ['astra', 'GPT-6.3 Astra (ChatGPT) answers this chat'], ['plan', 'Plan first: looks, changes nothing, comes back with a plan'], ['research', 'Deep research, for the next message'], ['normal', 'Back to the normal mode']];
  function cmSlash(text) { const m = /^\/(fable|opus|sonnet|astra|plan|research|normal)(?:\s+([\s\S]*))?$/i.exec(text || ''); if (!m) return null;      /* null = not a shortcut; otherwise the words after it */
    const w = m[1].toLowerCase(), k = cmKey();
    if (w === 'plan' || w === 'research' || w === 'normal') { cmMode[k] = w === 'normal' ? '' : w; note(w === 'plan' ? 'Plan first is on' : w === 'research' ? 'Deep research is on for your next message' : 'Back to normal'); }
    else { pickModel(k, w === 'astra' ? 'gpt-6.3-astra' : w); note((CM_MODELS.find(x => x[0] === cmPick[k]) || CM_MODELS[0])[1] + ' answers this chat now'); }
    drawMode(); return (m[2] || '').trim(); }
  { const b = $('cmode'), menu = $('cmmenu');
    b.onclick = () => { cmMode[cmKey()] = ''; drawMode(); $('chati').focus(); }; if ($('cmtag')) $('cmtag').onclick = e => { e.stopPropagation(); if (menu.classList.contains('on')) menu.classList.remove('on'); else openModes(); };      /* the tag in the chat box: one click and the mode is off */
    addEventListener('click', e => { if (!(e.target.closest && e.target.closest('#cmmenu'))) menu.classList.remove('on'); }); addEventListener('blur', () => menu.classList.remove('on'));
    addEventListener('keydown', e => { if (e.key === 'Escape' && menu.classList.contains('on')) { menu.classList.remove('on'); e.stopImmediatePropagation(); } }, true);
    menu.onclick = e => { const d = e.target.closest('[data-def]'); if (d) { e.stopPropagation(); setDefault(d.dataset.def); return; } const r = e.target.closest('[data-g]'); if (!r) return; const k = cmKey(); if (r.dataset.g === 'model') pickModel(k, r.dataset.id); else cmMode[k] = r.dataset.id; menu.classList.remove('on'); drawMode(); $('chati').focus(); };
    $('chati').addEventListener('keydown', e => { if (e.key !== 'Tab' || !e.shiftKey || e.isComposing) return; e.preventDefault(); const k = cmKey(), i = CM_MODES.findIndex(m => m[0] === (cmMode[k] || '')); cmMode[k] = CM_MODES[(i + 1) % CM_MODES.length][0]; drawMode(); });
    drawMode(); }
