/* Cozeeclaw's keyboard shortcuts, all in one place.

   To change a shortcut, change its letter below (one key, lower case), then reload Cozeeclaw.
   The shortcut guide (press ? or click the ? key in the bottom-right corner) and the tooltips follow by themselves.
   Pick keys nothing else uses: two shortcuts on the same key would both fire. */
window.KEYS = {
  mute:    'm',   // mute or unmute nature sounds and music
  chat:    'v',   // on a prototype: show or hide the chat
  fill:    'f',   // on a prototype: fill the space edge to edge (F again: the size before)
  comment: 'c',   // on a prototype: comment
  tokens:  't',   // on a prototype: inspect tokens (hold ⌥ to measure)
  record:  'r',   // on a prototype: record voice and clicks (Mac app only)
  guide:   '?',   // open the shortcut guide
};

/* ---- nothing below needs changing to change a key ---- */
(() => {
  const K = window.KEYS, label = n => { const k = K[n] || ''; return k.length === 1 ? k.toUpperCase() : k; };
  /* does this key press mean that shortcut? (no ⌘ / Control / Option held: those belong to the Mac and the browser) */
  window.isKey = (e, n) => !!(e && e.key && K[n]) && e.key.toLowerCase() === K[n] && !e.metaKey && !e.ctrlKey && !e.altKey;
  window.keyLabel = label;
  window.isAnyKey = k => !!k && Object.values(K).includes(String(k).toLowerCase());      /* the prototype's frame passes these up to the page (part 12) */

  /* tooltips: a button with data-key="mute" gets " (M)" at the end of its tooltip, and data-keycap="mute" shows the letter itself */
  document.querySelectorAll('[data-key]').forEach(el => { if (el.title) el.title += ' (' + label(el.dataset.key) + ')'; });
  document.querySelectorAll('[data-keycap]').forEach(el => { el.textContent = label(el.dataset.keycap); });

  /* the guide: what it lists, in three groups. The letters come from KEYS above; the rest are fixed keys */
  const G = [
    ['Anywhere', [['Mute sounds and music', 'mute'], ['Close or go back', '|Esc'], ['Remove the chat you’re pointing at', '|Delete']]],
    ['On a prototype', [['Show or hide the chat', 'chat'], ['Prototype fills the space · F again for the size before', 'fill'], ['Comment on the prototype for Claude', 'comment'], ['Record voice and clicks for Claude', 'record'], ['Inspect the prototype\'s tokens · hold ⌥ to measure', 'tokens']]],
    ['In the chat', [['Send · new line', '|↵|⇧↵'], ['Send now, while it’s working', '|⌃↵'], ['Switch mode', '|⇧Tab'], ['Commands', '|/']]],
  ];
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const caps = k => (k[0] === '|' ? k.slice(1).split('|') : [label(k)]).map(c => '<b>' + esc(c) + '</b>').join('');
  const btn = document.createElement('button'), card = document.createElement('div');
  btn.className = 'kgbtn'; btn.id = 'kgbtn'; btn.setAttribute('aria-label', 'Keyboard shortcuts'); btn.setAttribute('aria-expanded', 'false'); btn.title = 'Keyboard shortcuts'; btn.dataset.key = 'guide'; btn.title += ' (' + label('guide') + ')'; btn.textContent = '?';
  card.className = 'kgcard'; card.id = 'kgcard'; card.setAttribute('role', 'dialog'); card.setAttribute('aria-label', 'Keyboard shortcuts');
  card.innerHTML = '<h3>Keyboard shortcuts</h3>' + G.map(([h, rows]) => '<h6>' + esc(h) + '</h6>' + rows.map(([t, k]) => '<div class="kgrow"><span>' + esc(t) + '</span><span class="kgk">' + caps(k) + '</span></div>').join('')).join('')
    + '<p class="kgfoot">Press <b>' + esc(label('guide')) + '</b> any time to open this. Change any letter in <code>cozeeclaw/keys.js</code>.</p>';
  document.body.append(btn, card);
  const open = on => { card.classList.toggle('on', on); btn.setAttribute('aria-pressed', on); btn.setAttribute('aria-expanded', on); };
  btn.onclick = e => { e.stopPropagation(); open(!card.classList.contains('on')); };
  card.onclick = e => e.stopPropagation();
  addEventListener('click', () => { if (card.classList.contains('on')) open(false); });
  /* listened for before anything else on the page (this file loads first), so Esc closes the guide and does nothing more */
  addEventListener('keydown', e => { const t = e.target, typing = t && t.tagName && (/INPUT|TEXTAREA|SELECT/.test(t.tagName) || t.isContentEditable);
    if (e.key === 'Escape' && card.classList.contains('on')) { e.preventDefault(); e.stopImmediatePropagation(); open(false); }
    else if (!typing && !e.repeat && e.key && e.key.toLowerCase() === K.guide && !e.metaKey && !e.ctrlKey && !e.altKey) { e.preventDefault(); open(!card.classList.contains('on')); } }, true);
  window.keyGuide = open;
})();
