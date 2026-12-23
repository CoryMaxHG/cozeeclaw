/* Tokyo world · the Talk card for EVERY character (Cory's Jam efa0103a, 16 Dec 2026): "I never want to see this side menu. I always want
   to see the menu like this, no matter. Every time it's going to open up here and give me this information here."
   A Terminal to-do already opened a centered Talk card (tokyo.js talk()). Now a character whose chat lives inside Cozeeclaw, and a
   character with no chat yet, open the same card instead of the side chat panel: who it is, a badge, what the chat is doing in one line,
   the one thing it needs from him, ready answers, a box to type (or 🎤 say) the answer, and what Claude said last.
   Send goes through the chat box itself (closed), so queued messages, question cards and /commands work as they did in the panel.
   The side panel opens only from the card's "Open the full chat" (and Meeting notes, which has its notes pane beside the panel).
   Loaded after tokyo.js and notes.js; uses window.TK_IN from tokyo.js. */
(function () {
  const D = window.DATA, UI = window.UI, A = window.ANIME, IN = window.TK_IN; if (!D || !UI || !A || !IN) return;
  const esc = A.esc, $ = id => document.getElementById(id);
  const clip = (s, n) => (s = String(s || '').replace(/\s+/g, ' ').trim()).length > n ? s.slice(0, n - 1) + '…' : s;
  const chatOf = id => D.chats.find(c => c.id === id);
  const strip = t => String(t || '').split('\n\n‹context›')[0].replace(/```(questions|view|recap)[ \t]*\n[\s\S]*?```/g, '').trim();
  const lastOf = (c, me) => { for (let i = (c.msgs || []).length - 1; i >= 0; i--) { const m = c.msgs[i]; if (m[0] === me && String(m[1] || '').trim()) return String(m[1]); } return ''; };
  const recapIn = t => { const m = [...String(t || '').matchAll(/```recap[ \t]*\n([\s\S]*?)```/g)]; return m.length ? m[m.length - 1][1].trim() : ''; };
  const askQ = c => c && c.ask && (c.ai || 0) < c.ask.length ? c.ask[c.ai || 0] : null;
  const fmt = s => s < 60 ? `${s}s` : `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, '0')}s`;
  /* until the helper's one-liner lands (or when the helper is older than /api/chatbrief): the same guess terminals.py makes */
  const ASKS = /\?\s*(\*\*)?\s*$|\bwant me to\b|\bshould i\b|\bshall i\b|\bwould you like\b|\bdo you want\b|\blet me know\b|\bwhich (one|option)\b|\byour call\b|\bdecision for you\b|\bconfirm\b|\bapprove\b|\bneeds? (you|your)\b|\bwaiting (on|for) you\b|\bcan you\b|\bcould you\b|\btell me\b|\breply with\b|\bsay the word\b|\bblocked on\b|\byou need to\b|\byou('ll| will) need\b|\bfor you to\b|\byour (ok|approval|answer|decision|login|sign-in)\b|\bplease (run|type|click|sign|log|approve|check|send)\b|\bi need you\b/i;
  const unmd = t => String(t || '').replace(/\[([^\]]+)\]\((?:https?:)?[^)\s]*\)/g, '$1');      // [text](link) reads as text
  function guess(c, said) { said = unmd(said); const sents = said.split(/(?<=[.?!])\s+|\n+/).map(x => x.replace(/[*_`#>]+/g, '').replace(/^[\s\-•]+/, '').trim()).filter(x => x.length > 3);
    const rc = recapIn(lastOf(c, 0)); return { summary: clip(rc ? rc.split('\n')[0].replace(/^[\s\-•*]+/, '') : sents[0] || c.title, 170), ask: clip(sents.slice(-14).reverse().find(x => ASKS.test(x)) || '', 190), options: [] }; }

  const dlg = document.createElement('div'); dlg.className = 'tk-dlg tk-talkdlg tk-chatcard'; dlg.hidden = true; document.body.append(dlg);
  let cid = null, who = null, tick = null, brief = null, bSig = '', bTry = 0, bTimer = null, saidOpened = false;
  const q = s => dlg.querySelector(s);
  const say = (t, err) => { const m = q('#tcmsg'); if (m) { m.textContent = t || ''; m.classList.toggle('tkt-err', !!err); } };
  const mic = IN.makeMic({ ta: () => q('#tctext'), btn: () => q('#tcmic'), say });

  function render() { const c = cid && chatOf(cid), r = c ? IN.assign(c) : who;
    dlg.innerHTML = `<div class="tk-card tk-talk" role="dialog" aria-label="${esc(c ? c.title : r ? r.name : 'Chat')}"><header><div class="nm">${r ? A.icon(r) : ''}<span>${r ? `<strong>${esc(r.name)}</strong> · ${esc(r.anime)}` : 'Claude'}</span></div><button type="button" class="x" data-close aria-label="Close">×</button></header>
      <span class="tkt-st" id="tcst"></span><h3 id="tch"></h3>
      <div class="tkt-row" id="tcsum"><small>What it's doing</small><span></span></div>
      <div class="tkt-row tkt-ask" id="tcask" hidden><small>Needs from you</small><span></span></div>
      <div class="tkt-opts" id="tcopts"></div>
      <div class="tkt-quick" id="tcq" hidden><button type="button" id="tcneed" title="Ask Claude what it needs from you">❓ ${esc(IN.NEED_Q)}</button><button type="button" class="tkt-chrome" id="tcchrome" hidden title="Bring forward the Chrome tab this Claude used last">🧭 Open its Chrome tab</button></div>
      <form id="tcform" autocomplete="off"><textarea id="tctext" rows="1" aria-label="Your answer" spellcheck="true"></textarea><button type="button" class="tkt-mic" id="tcmic" aria-pressed="false" title="Say it">🎤</button><button type="submit" class="tkt-send" id="tcsend">Send</button></form>
      <div class="tkt-msg" id="tcmsg" aria-live="polite"></div>
      <details id="tcsaid" hidden><summary>What Claude said last</summary><div class="tkt-said"></div></details>
      <footer id="tcfoot"></footer></div>`; }

  function fill() { const c = cid && chatOf(cid); if (cid && (!c || c.state === 'gone')) return close();
    const empty = !c || (!(c.msgs || []).length && c.state !== 'working'), busy = !!c && c.state === 'working', qn = askQ(c);
    const said = c ? strip(busy && c.partial ? c.partial : lastOf(c, 0)) : '';
    if (c && !busy && said) wantBrief(c, said);
    const b = c && !busy && said ? (brief && brief.sig === bSig ? brief : guess(c, said)) : null;
    const ask = qn ? qn.q + (qn.multi ? ' Pick any.' : '') : b ? b.ask : '', opts = qn ? qn.opts.map(o => o[0]) : b ? b.options || [] : [];
    const [cls, lab] = empty ? ['', 'New chat'] : busy ? ['tkt-work', 'Working…'] : (qn || c.state === 'waiting' || ask) ? ['tkt-need', 'Needs you'] : ['tkt-ok', 'Done'];
    const st = q('#tcst'); st.className = 'tkt-st ' + cls; st.textContent = lab;
    q('#tch').textContent = c ? c.title : who ? who.name : 'New chat';
    const sum = q('#tcsum'); sum.lastChild.textContent = empty ? 'Nothing yet. Type (or 🎤 say) what you want to work on and press Send.' : busy ? (c.doing || 'Thinking') + (c.started ? ' · ' + fmt(Math.max(0, Math.round(Date.now() / 1000 - c.started))) : '') : (b && b.summary) || 'Finished its reply.';
    sum.classList.toggle('tkt-wait', !!(c && !busy && said && b && b.pending));
    const ak = q('#tcask'); ak.hidden = !ask; ak.lastChild.textContent = ask;
    const ob = q('#tcopts'), oh = opts.map(o => `<button type="button" data-o="${esc(o)}">${esc(o)}</button>`).join(''); if (ob.dataset.h !== oh) { ob.innerHTML = oh; ob.dataset.h = oh; }
    q('#tcq').style.display = empty || busy ? 'none' : '';
    q('#tcchrome').hidden = !(b && b.chrome);      /* 🧭 the tab it wants him to click in (Jam c9cd66fc) */      // .tkt-quick is display:flex, which beats [hidden]
    const sd = q('#tcsaid'), sx = sd.querySelector('.tkt-said'); sd.hidden = !said; if (sx.textContent !== said) sx.textContent = said; if (said && !ask && !saidOpened) { sd.open = true; saidOpened = true; }
    q('#tctext').placeholder = empty ? 'What should Claude work on?' : busy ? 'Claude is working. Your message waits its turn…' : 'Your answer…';
    const fh = (c ? '<button type="button" data-a="full" title="The whole conversation, in the side panel">Open the full chat</button>' : '') + (busy ? '<button type="button" data-a="stop">■ Stop Claude</button>' : '') + (c ? '<button type="button" class="tkt-del" data-a="del">✕ Delete chat</button>' : '');
    const ft = q('#tcfoot'); if (ft.dataset.h !== fh) { ft.innerHTML = fh; ft.dataset.h = fh; } ft.style.display = fh ? '' : 'none'; }

  /* the helper's one-line summary (terminals.chat_brief, the same haiku pass as the Terminal card), once per reply */
  function wantBrief(c, said) { const s = c.id + '|' + said.length + '|' + said.slice(-200); if (s === bSig) return; bSig = s; brief = null; bTry = 0; clearTimeout(bTimer); getBrief(c.id, s); }
  function getBrief(id, s) { const c = chatOf(id); if (!c || s !== bSig || dlg.hidden) return;
    fetch('/api/chatbrief', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, sid: c.session || '', title: c.title, recap: recapIn(lastOf(c, 0)), mine: strip(lastOf(c, 1)), said: strip(lastOf(c, 0)) }) })
      .then(x => x.ok ? x.json() : null).then(d => { if (!d || s !== bSig) return; brief = Object.assign(d, { sig: s }); fill(); if (d.pending && ++bTry < 30) bTimer = setTimeout(() => getBrief(id, s), 2500); }).catch(() => {}); }

  function show() { saidOpened = false; brief = null; bSig = ''; render(); fill(); dlg.hidden = false; clearInterval(tick); tick = setInterval(() => { if (!dlg.hidden) fill(); }, 1000); setTimeout(() => { const t = q('#tctext'); if (t) t.focus(); }, 30); }
  function openCard(c) { cid = c.id; who = null; show(); }
  function newCard(r) { cid = null; who = r; show(); }
  function close(keep) { mic.stop(); dlg.hidden = true; clearInterval(tick); clearTimeout(bTimer); const id = cid; cid = null; who = null;
    if (!keep && id && IN.made[id]) UI.chat(false); }      // a chat started from a character and left empty goes away again (tokyo.js 'made')

  function send(text) { text = String(text || '').trim(); if (!text) return say('Type an answer first.', true);
    const i = $('chati'), f = $('chatf'); if (!i || !f) return say('Could not reach the chat box.', true);
    let c = cid && chatOf(cid); if (!c && who) { IN.pend(who.key); c = UI.newChat({ title: who.name, short: who.name }); cid = c.id; who = null; render(); }
    if (!c) return; const was = c.state === 'working'; delete IN.made[c.id]; mic.stop();
    UI.chat(document.body.classList.contains('chat-on'), c.id);      // points the (closed) chat box at this chat; nothing opens, an open panel stays open
    i.value = text; f.requestSubmit(); if (i.value === text) i.value = '';
    const t = q('#tctext'); if (t) { t.value = ''; t.style.height = 'auto'; setTimeout(() => t.focus(), 0); }
    say(was ? 'Sent ✓ It waits its turn; Claude reads it when this reply is done.' : 'Sent ✓ Claude is on it.'); IN.pop(c.id); saidOpened = false; fill(); }

  dlg.addEventListener('submit', e => { e.preventDefault(); const t = q('#tctext'); send(t && t.value); });
  dlg.addEventListener('input', e => { if (e.target.id === 'tctext') { e.target.style.height = 'auto'; e.target.style.height = Math.min(160, e.target.scrollHeight) + 'px'; } });
  addEventListener('keydown', e => { if (e.key === 'Escape' && !dlg.hidden && !dlg.contains(e.target)) { e.stopImmediatePropagation(); close(); } }, true);      // Esc closes it wherever the focus is
  dlg.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') close(); else if (e.key === 'Enter' && !e.shiftKey && e.target.id === 'tctext' && !e.isComposing) { e.preventDefault(); send(e.target.value); } });
  dlg.addEventListener('click', e => { if (e.target === dlg) return close(); const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.close !== undefined) return close();
    if (b.id === 'tcmic') return mic.toggle();
    if (b.id === 'tcneed') return send(IN.NEED_Q);
    if (b.id === 'tcchrome') { const c = cid && chatOf(cid); return IN.chromeTab && IN.chromeTab(c && c.session, say); }
    if (b.dataset.o) return send(b.dataset.o);
    const a = b.dataset.a, c = cid && chatOf(cid); if (!a || !c) return; if (UI.sfx) UI.sfx('click');
    if (a === 'full') { close(true); return open0({ kind: 'chat', id: c.id, panel: true }); }
    if (a === 'stop') { const i = $('chati'), f = $('chatf'); if (!i || !f) return; UI.chat(document.body.classList.contains('chat-on'), c.id); const keep = i.value; i.value = ''; f.requestSubmit(); i.value = keep; return say('Stopping Claude…'); }      // an empty Send while working = Stop (part 13)
    if (a === 'del') { if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = '✕ Click again to delete'; return; } close(true); IN.del(c); } });      // two clicks, no browser dialog

  /* every way into a chat (character click, the notes in the corner, 🔍 Find, ⌨ Plain Claude chat) lands on the card; { panel: true } still opens the panel */
  const open0 = UI.open; UI.open = it => { if (it && it.kind === 'chat' && !it.panel) { const c = chatOf(it.id); if (c && !c.fam && c.state !== 'gone') { c.seen = true; if (UI.sawWait) UI.sawWait(c); UI.news(); return openCard(c); } } return open0(it); };
  UI.onChat.push(open => { if (open && !dlg.hidden) close(true); });      // the panel opened some other way: the card steps aside
  window.TK_NEWCARD = newCard; window.TK_CARD = { open: openCard, close, get id() { return cid; } };      // TK_CARD for headless checks
})();
