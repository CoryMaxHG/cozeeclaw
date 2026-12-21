/* Tokyo world · the release sign-off alarm (11 Dec 2026).
   While today's release sign-off is open, at least one other person has signed (17 Dec) and Cory has not approved or blocked it yet (the helper's signoff.py reads the
   day's Slack thread; its settings stay in data/signoff-config.json on this Mac), Goku flies up, shouts "Give me your
   power!" (Jam 341deadc, 18 Dec: with everyone circling him, hands raised — tokyo.js TK_RALLY) and charges a Spirit Bomb bigger than half the screen. Clicking Goku (or the bomb) opens the sign-off page.
   Approved: "Thank you for your energy!", then he throws it. Blocked: he lets it fade.
   tokyo.js calls TK_SB.draw(o, …) for every character (true = "I drew this one") and TK_SB.after(…) once a frame.
   Preview: Shift-click Goku, or open the page with ?sb=1. */
window.TK_SB = (function () {
  const A = window.ANIME, cv = document.getElementById('scene');
  const S = { on: false, phase: 'off', t: 0, x: 0, y: 0, R: 0, home: null, spec: null, rect: null, preview: 0, data: null, parts: [], thrown: null };
  const forced = /[?&]sb=1\b/.test(location.search);
  const THANKS = 2.4;      // seconds Goku says "Thank you for your energy!" before he throws
  const IMG = {};
  const img = (spec, f) => { const k = f; if (!IMG[k]) { IMG[k] = new Image(); IMG[k].src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(A.svg(spec, 240, f)); } return IMG[k]; };
  const gokuSpec = () => S.spec || (S.spec = JSON.parse(JSON.stringify((A.STARTERS || []).find(s => s.name === 'Goku') || {})));
  const isGoku = o => o && o.r && o.r.name === 'Goku' && o.r.anime === 'Dragon Ball';      // a Terminal to-do Goku counts too, so the alarm never adds a second Goku (15 Dec)
  const ez = x => 1 - Math.pow(1 - Math.max(0, Math.min(1, x)), 3);
  const radius = (W, H, gy) => { const h = Math.max(110, Math.min(170, H * .2)); return Math.max(60, Math.min(H * .42, W * .3, (gy - h + H * .1) / 1.92)); };      // the full bomb; tokyo.js keeps the circle out from behind it
  const alarm = () => forced || S.preview > 0 || !!(S.data && S.data.open && !S.data.signed);

  /* the helper's answer, once a minute */
  async function poll() { try { const r = await fetch('/api/signoff'); if (r.ok) S.data = await r.json(); } catch (e) {} }
  poll(); setInterval(poll, 10000);      // local and cheap; the helper does the real Slack look

  let goku = null;      // Goku's slot on the street this frame, if he is there
  function draw(o, dt) { if (!isGoku(o)) return false; goku = o; if (S.phase === 'off') return false;
    o.rect = S.rect || o.rect; o.head = [S.x, S.y - 40];      // hover/click land on where he really is now
    return true; }

  function bubble(g, x, y, txt, sz) { g.save(); g.font = `900 ${sz}px system-ui, -apple-system, sans-serif`; const w = g.measureText(txt).width + 26, h = sz + 18;
    g.fillStyle = '#ffffff'; g.shadowColor = 'rgba(80,140,255,.8)'; g.shadowBlur = 18; g.beginPath(); g.roundRect(x - w / 2, y - h, w, h, h / 2); g.fill(); g.shadowBlur = 0;
    g.beginPath(); g.moveTo(x - 8, y - 1); g.lineTo(x, y + 10); g.lineTo(x + 8, y - 1); g.fill(); g.fillStyle = '#1a2a5a'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, x, y - h / 2); g.restore(); }

  function bomb(g, x, y, R, t, a) { if (R < 2) return; g.save(); g.globalAlpha = a;
    const glow = g.createRadialGradient(x, y, R * .2, x, y, R * 1.5); glow.addColorStop(0, 'rgba(150,210,255,.55)'); glow.addColorStop(1, 'rgba(90,160,255,0)'); g.fillStyle = glow; g.beginPath(); g.arc(x, y, R * 1.5, 0, Math.PI * 2); g.fill();
    const body = g.createRadialGradient(x - R * .25, y - R * .3, R * .05, x, y, R); body.addColorStop(0, '#ffffff'); body.addColorStop(.35, '#d4f0ff'); body.addColorStop(.75, '#6ab8ff'); body.addColorStop(1, '#2a6adf');
    g.fillStyle = body; g.beginPath(); g.arc(x, y, R * (1 + Math.sin(t * 6) * .012), 0, Math.PI * 2); g.fill();
    g.globalCompositeOperation = 'lighter'; g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 2;      // swirling energy on the surface
    for (let k = 0; k < 7; k++) { const a0 = t * (1.2 + k * .17) + k * 1.3, rr = R * (.35 + k * .085); g.beginPath(); g.ellipse(x, y, rr, rr * (.35 + .1 * Math.sin(t + k)), k * .45 + t * .3, a0, a0 + 1.8); g.stroke(); }
    if (Math.floor(t * 9) % 3 === 0) { g.strokeStyle = 'rgba(220,240,255,.9)'; g.lineWidth = 2.2; for (let k = 0; k < 3; k++) { let ang = Math.random() * Math.PI * 2, px = x + Math.cos(ang) * R * .2, py = y + Math.sin(ang) * R * .2; g.beginPath(); g.moveTo(px, py); for (let j = 0; j < 6; j++) { px += Math.cos(ang) * R * .14 + (Math.random() - .5) * R * .12; py += Math.sin(ang) * R * .14 + (Math.random() - .5) * R * .12; g.lineTo(px, py); } g.stroke(); } }
    g.restore(); }

  function after(g, dt, t, W, H) { if (S.preview > 0) S.preview -= dt;
    const want = alarm();
    if (want && (S.phase === 'off' || S.phase === 'toss')) { S.phase = 'rise'; S.t = 0; S.thrown = null; S.home = goku ? [goku.x, goku.feet] : [W * .15, H * .9]; S.x = S.home[0]; S.y = S.home[1]; }
    if (!want && (S.phase === 'rise' || S.phase === 'charge' || S.phase === 'hold')) { S.phase = 'toss'; S.t = 0; S.thrown = { x: S.bx, y: S.by, R: S.R, blocked: !!(S.data && S.data.decision === 'blocked') }; }
    if (S.phase === 'off') return;
    S.t += dt; const spec = goku ? goku.r : gokuSpec(), h = Math.max(110, Math.min(170, H * .2)), w = h * 136 / 188;
    const sp = window.TK_SBSPOT ? window.TK_SBSPOT() : null, gx = sp ? sp.x : W * .5, gy = sp ? sp.y : H * .97, Rmax = radius(W, H, gy);      // Goku's spot (feet): mid-ground so everyone can circle him (Jam 341deadc); the bomb stays huge but never mostly off the top
    let frame = 'jump', say = '';
    if (S.phase === 'rise') { const q = ez(S.t / 1.6); S.x = S.home[0] + (gx - S.home[0]) * q; S.y = S.home[1] + (gy - S.home[1]) * q; frame = 'stand'; if (S.t > 1.6) { S.phase = 'charge'; S.t = 0; } }
    else if (S.phase === 'charge') { S.x = gx; S.y = gy; S.R = Rmax * ez(S.t / 8); say = 'Give me your power!'; if (S.t > 8) { S.phase = 'hold'; S.t = 0; } }
    else if (S.phase === 'hold') { S.x = gx; S.y = gy; S.R = Rmax; say = Math.floor(S.t / 6) % 2 ? ((S.data && S.data.approver ? S.data.approver + '! ' : '') + 'Approve or block the release!') : 'Give me your power!'; }
    else if (S.phase === 'toss') {      // approved: "Thank you for your energy!" with the bomb still up, then he throws it. Blocked: he lets it fade.
      const bl = S.thrown && S.thrown.blocked, T0 = bl ? 0 : THANKS;
      frame = bl ? 'stand' : S.t < T0 ? 'jump' : S.t < T0 + 1 ? 'thrust' : 'stand';
      const back = bl ? 2.4 : 4;      // after the burst he flies home
      say = S.t < T0 + back ? (bl ? 'Release blocked. Saving the energy!' : 'Thank you for your energy!') : '';
      const q = ez((S.t - T0 - back) / 1.2); S.x = gx + (S.home[0] - gx) * q; S.y = gy + (S.home[1] - gy) * q;
      if (S.t > T0 + back + 1.4) { S.phase = 'off'; S.rect = null; return; } }
    const y0 = S.y - h, bx = S.x, by = y0 - S.R * .92 + h * .05;
    S.bx = bx; S.by = by;
    /* spirit energy streaming in from every side while it charges */
    if (S.phase === 'charge' || S.phase === 'hold') { const HD = window.TK_RALLY && window.TK_RALLY.hands; if (S.parts.length < 90) for (let k = 0; k < 3; k++) { if (HD && HD.length && k) { const p0 = HD[Math.floor(Math.random() * HD.length)]; S.parts.push({ x: p0[0], y: p0[1], v: 240 + Math.random() * 200 }); continue; }      // from the raised hands of everyone circling him
      const a = Math.random() * Math.PI * 2, d = Math.max(W, H) * .75; S.parts.push({ x: bx + Math.cos(a) * d, y: by + Math.sin(a) * d, v: 380 + Math.random() * 320 }); } }
    g.save(); g.globalCompositeOperation = window.TK_LIGHTBG ? 'source-over' : 'lighter';
    S.parts = S.parts.filter(p => { const dx = bx - p.x, dy = by - p.y, d = Math.hypot(dx, dy); if (d < S.R * .9 || S.phase === 'toss') return false; p.x += dx / d * p.v * dt; p.y += dy / d * p.v * dt;
      g.strokeStyle = 'rgba(140,210,255,.75)'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - dx / d * 26, p.y - dy / d * 26); g.stroke(); return true; });
    g.restore();
    if (S.thrown && S.thrown.blocked) { const q = ez(S.t / 2); bomb(g, S.thrown.x, S.thrown.y + q * S.thrown.R * .8, S.thrown.R * (1 - q), t, 1 - q * .6); }
    else if (S.thrown) { const T0 = THANKS, tt = S.t - T0;
      if (tt < 0) bomb(g, S.thrown.x, S.thrown.y, S.thrown.R * (1 + Math.sin(t * 9) * .02), t, 1);      // still overhead while he says thank you
      else { const FLY = 2.6, q = Math.min(1, tt / FLY), e = q * q * (3 - 2 * q);      // flies off into the distance, shrinking, then bursts
        const ex = S.thrown.x + e * W * .3, ey = S.thrown.y - e * H * .28, er = S.thrown.R * (1 - e * .88);
        if (tt < FLY) bomb(g, ex, ey, er, t, 1);
        else { const b = (tt - FLY) / 1.2; if (b < 1) { g.save(); g.globalCompositeOperation = window.TK_LIGHTBG ? 'source-over' : 'lighter';      // the burst
          const rr = er + b * Math.max(W, H) * .35; g.globalAlpha = 1 - b; g.strokeStyle = '#bfe6ff'; g.lineWidth = 14 * (1 - b) + 2; g.beginPath(); g.arc(ex, ey, rr, 0, Math.PI * 2); g.stroke();
          const gl = g.createRadialGradient(ex, ey, 0, ex, ey, rr); gl.addColorStop(0, 'rgba(255,255,255,.9)'); gl.addColorStop(1, 'rgba(120,190,255,0)'); g.fillStyle = gl; g.beginPath(); g.arc(ex, ey, rr, 0, Math.PI * 2); g.fill(); g.restore(); } }
        const f = tt < .5 ? (.5 - tt) * 1.2 : tt >= FLY && tt < FLY + .6 ? (FLY + .6 - tt) * .7 : 0;      // flash on the throw, and again on the burst
        if (f > 0) { g.save(); g.fillStyle = `rgba(255,255,255,${f})`; g.fillRect(0, 0, W, H); g.restore(); } } }
    else bomb(g, bx, by, S.R, t, 1);
    /* Goku himself, arms up under it */
    const im = img(spec, frame), ok = im.complete && im.naturalWidth; const im2 = ok ? im : img(spec, 'stand');
    g.save(); g.globalCompositeOperation = 'lighter'; const au = g.createRadialGradient(S.x, S.y - h * .45, 4, S.x, S.y - h * .45, h * .8); au.addColorStop(0, 'rgba(255,220,90,.45)'); au.addColorStop(1, 'rgba(255,220,90,0)'); g.fillStyle = au; g.fillRect(S.x - h, S.y - h * 1.3, h * 2, h * 1.4); g.restore();
    if (im2.complete && im2.naturalWidth) g.drawImage(im2, S.x - w / 2, y0 + Math.sin(t * 3) * 3, w, h);
    S.rect = { x: S.x - w * .45, y: y0, w: w * .9, h };
    if (say) bubble(g, S.x + w * .9, y0 + h * .2, say, S.phase === 'toss' ? 21 : 17);
    if (S.phase !== 'toss') { g.save(); g.font = '800 14px system-ui, -apple-system, sans-serif'; g.textAlign = 'center'; g.fillStyle = window.TK_LIGHTBG ? '#1a2a5a' : '#eaf4ff'; g.fillText(((S.data && S.data.others && S.data.others.length) ? S.data.others.join(', ') + ' signed off · your turn' : 'QA sign-off is open') + ' · click Goku', bx, by + 6); g.restore(); }
  }

  const inR = (r, x, y) => r && x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
  const inBomb = (x, y) => S.phase !== 'off' && S.phase !== 'toss' && Math.hypot(x - S.bx, y - S.by) < S.R;
  /* clicks reach us before tokyo.js does (capture), so a click on Goku never starts a chat while the alarm is on */
  cv.addEventListener('click', e => { const x = e.clientX, y = e.clientY;
    if (e.shiftKey && (inR(goku && goku.rect, x, y) || inR(S.rect, x, y))) { S.preview = 30; e.stopImmediatePropagation(); return; }      // preview for 30 seconds
    if (S.phase === 'off' || S.phase === 'toss') return;
    if (!(inR(S.rect, x, y) || inBomb(x, y))) return; e.stopImmediatePropagation(); e.preventDefault();
    if (S.preview > 0 || forced) { S.preview = 0; return; }      // a preview just ends
    fetch('/api/signoff/open', { method: 'POST' }).catch(() => {}); }, true);
  return { draw, after, state: S, radius };
})();
