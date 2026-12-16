/* Tokyo world · each character's home scene, painted in the same soft chibi style as the characters
   (smooth gradients, rounded shapes, warm outlines). Tokyo's rainy street itself is drawn in tokyo.js; these are the others.
   Each scene: { who, name, fx (the little things in the air), quiet (no rain sound), far(g, w, H, k), near(g, w, H, k) }.
   k gives: yS / yR (the band the characters walk on), r() (a steady random), frog(x, y, w, h) (where "Ask Claude" is), and helpers. */
window.TK_SCENES = (function () {
  const OL = '#3a2430';
  const grad = (g, y0, y1, stops) => { const gr = g.createLinearGradient(0, y0, 0, y1); stops.forEach(([o, c]) => gr.addColorStop(o, c)); return gr; };
  const ink = (g, w) => { g.lineWidth = w || 2.4; g.strokeStyle = OL; g.lineJoin = 'round'; g.lineCap = 'round'; };
  const rr = (g, x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
  const fillInk = (g, fill, w) => { g.fillStyle = fill; g.fill(); ink(g, w); g.stroke(); };
  /* a soft painted cloud: overlapping circles with one outline around them all */
  function cloud(g, x, y, s, col, line) { const bits = [[0, 0, 1], [-.9, .25, .7], [.9, .25, .75], [-.45, -.35, .7], [.45, -.4, .8], [1.6, .45, .5], [-1.6, .45, .5]];
    g.fillStyle = line || OL; bits.forEach(([dx, dy, k]) => { g.beginPath(); g.arc(x + dx * s, y + dy * s, k * s * .62 + 2.4, 0, Math.PI * 2); g.fill(); });
    g.fillStyle = col || '#fff'; bits.forEach(([dx, dy, k]) => { g.beginPath(); g.arc(x + dx * s, y + dy * s, k * s * .62, 0, Math.PI * 2); g.fill(); });
    g.fillStyle = '#ffffff80'; g.beginPath(); g.ellipse(x - s * .3, y - s * .35, s * .45, s * .2, 0, 0, Math.PI * 2); g.fill(); }
  function blob(g, x, y, rx, ry, col, n, r) { g.beginPath(); for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, k = 1 + (r() - .5) * .25, px = x + Math.cos(a) * rx * k, py = y + Math.sin(a) * ry * k; i ? g.lineTo(px, py) : g.moveTo(px, py); } g.closePath(); fillInk(g, col); }
  function tree(g, x, base, h, leaf, r) { g.fillStyle = '#6a4630'; rr(g, x - h * .05, base - h * .5, h * .1, h * .5, 3); fillInk(g, '#7a5236');
    [[0, -.62, .34], [-.22, -.5, .26], [.22, -.5, .26], [0, -.82, .26]].forEach(([dx, dy, k]) => blob(g, x + dx * h, base + dy * h, k * h, k * h * .85, leaf, 10, r));
    g.fillStyle = '#ffffff30'; g.beginPath(); g.ellipse(x - h * .1, base - h * .8, h * .12, h * .06, -.4, 0, Math.PI * 2); g.fill(); }
  function palm(g, x, base, h, lean) { ink(g, 3); g.strokeStyle = OL; g.lineWidth = h * .075 + 3; g.beginPath(); g.moveTo(x, base); g.quadraticCurveTo(x + lean * h * .3, base - h * .5, x + lean * h * .45, base - h); g.stroke(); g.strokeStyle = '#a8784a'; g.lineWidth = h * .075; g.stroke();
    const tx = x + lean * h * .45, ty = base - h; for (let k = 0; k < 6; k++) { const a = -Math.PI / 2 + (k - 2.5) * .62, len = h * .5; g.beginPath(); g.moveTo(tx, ty); g.quadraticCurveTo(tx + Math.cos(a) * len * .6, ty + Math.sin(a) * len * .6 - h * .12, tx + Math.cos(a) * len, ty + Math.sin(a) * len + h * .18); g.quadraticCurveTo(tx + Math.cos(a) * len * .5, ty + Math.sin(a) * len * .5 + h * .02, tx, ty); fillInk(g, k % 2 ? '#3aa858' : '#48c06a', 2.2); }
    g.fillStyle = '#7a4a2a'; [[-6, 6], [6, 8], [0, 12]].forEach(([dx, dy]) => { g.beginPath(); g.arc(tx + dx, ty + dy, 6, 0, Math.PI * 2); fillInk(g, '#8a5a30', 1.8); }); }
  function lantern(g, x, y, s, col) { const gl = g.createRadialGradient(x, y, 2, x, y, s * 3.4); gl.addColorStop(0, col + 'aa'); gl.addColorStop(1, col + '00'); g.fillStyle = gl; g.fillRect(x - s * 3.4, y - s * 3.4, s * 6.8, s * 6.8);
    g.beginPath(); g.ellipse(x, y, s, s * 1.35, 0, 0, Math.PI * 2); fillInk(g, col, 2); g.strokeStyle = '#00000040'; g.lineWidth = 1; for (let k = -1; k <= 1; k++) { g.beginPath(); g.ellipse(x, y + k * s * .45, s * .96, s * .12, 0, 0, Math.PI * 2); g.stroke(); }
    g.fillStyle = '#2a1a14'; g.fillRect(x - s * .55, y - s * 1.5, s * 1.1, s * .3); g.fillRect(x - s * .55, y + s * 1.25, s * 1.1, s * .3); }
  const text = (g, t, x, y, size, col, weight) => { g.save(); g.font = `${weight || 900} ${size}px "Hiragino Sans", "Hiragino Kaku Gothic ProN", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = col; g.fillText(t, x, y); g.restore(); };

  window.TK_ART = { OL, grad, ink, rr, fillInk, cloud, blob, tree, palm, lantern, text };      // places.js paints with these too
  return {
    /* ---------- Cory's reference (painted chibi Naruto, 10 Dec 2026): a warm parchment backdrop with soft bokeh lights ---------- */
    studio: { who: 'naruto', name: 'Parchment studio', deep: true, fx: 'bokeh', quiet: true, light: true,
      far(g, w, H, k) { const bg = g.createRadialGradient(w * .5, H * .42, H * .1, w * .5, H * .5, Math.max(w, H) * .75); bg.addColorStop(0, '#f6ecd8'); bg.addColorStop(.55, '#eadbbf'); bg.addColorStop(1, '#cdb48e'); g.fillStyle = bg; g.fillRect(0, 0, w, H);
        for (let i = 0; i < 46; i++) { const x = k.r() * w, y = k.r() * H * .78, rad = 14 + k.r() * 60, gl = g.createRadialGradient(x, y, 0, x, y, rad), warm = k.r() < .7; gl.addColorStop(0, warm ? 'rgba(255,236,180,.42)' : 'rgba(255,255,240,.35)'); gl.addColorStop(.7, warm ? 'rgba(255,226,160,.16)' : 'rgba(255,255,240,.12)'); gl.addColorStop(1, 'rgba(255,230,170,0)'); g.fillStyle = gl; g.fillRect(x - rad, y - rad, rad * 2, rad * 2); }
        g.globalAlpha = .05; for (let i = 0; i < w * H / 90; i++) { g.fillStyle = k.r() < .5 ? '#7a5a3a' : '#ffffff'; g.fillRect(k.r() * w, k.r() * H, 1.2, 1.2); } g.globalAlpha = 1; },
      near(g, w, H, k) { const fl = g.createLinearGradient(0, k.yS - 30, 0, H); fl.addColorStop(0, 'rgba(190,160,120,0)'); fl.addColorStop(.25, 'rgba(190,160,120,.18)'); fl.addColorStop(1, 'rgba(150,115,80,.32)'); g.fillStyle = fl; g.fillRect(0, k.yS - 30, w, H - k.yS + 30);
        const lx = w - 90, ly = H * .2; const gl = g.createRadialGradient(lx, ly, 2, lx, ly, 60); gl.addColorStop(0, 'rgba(255,200,120,.55)'); gl.addColorStop(1, 'rgba(255,200,120,0)'); g.fillStyle = gl; g.fillRect(lx - 60, ly - 60, 120, 120);
        g.strokeStyle = '#4a2c1a'; g.lineWidth = 2; g.beginPath(); g.moveTo(lx, 0); g.lineTo(lx, ly - 22); g.stroke(); g.beginPath(); g.ellipse(lx, ly, 17, 23, 0, 0, Math.PI * 2); g.fillStyle = '#f08a2c'; g.fill(); g.stroke();
        g.strokeStyle = '#4a2c1a66'; g.lineWidth = 1; for (let j = -1; j <= 1; j++) { g.beginPath(); g.ellipse(lx, ly + j * 8, 16, 2, 0, 0, Math.PI * 2); g.stroke(); } g.fillStyle = '#2b2624'; g.fillRect(lx - 9, ly - 25, 18, 5); g.fillRect(lx - 9, ly + 20, 18, 5);
        k.frog(lx - 20, ly - 26, 40, 54); } },
    /* ---------- Goku: a little tropical island in the sun ---------- */
    island: { who: 'luffy', anime: 'Dragon Ball', name: 'Kame House', fx: 'sparkle', quiet: true,
      far(g, w, H, k) { g.fillStyle = grad(g, 0, H * .55, [[0, '#5ab8f6'], [.7, '#a8e0ff'], [1, '#e2f6ff']]); g.fillRect(0, 0, w, H);
        const sx = w * .8, sy = H * .14, gl = g.createRadialGradient(sx, sy, 10, sx, sy, H * .25); gl.addColorStop(0, '#fff6c8'); gl.addColorStop(1, '#fff6c800'); g.fillStyle = gl; g.fillRect(sx - H * .25, sy - H * .25, H * .5, H * .5); g.beginPath(); g.arc(sx, sy, H * .045, 0, Math.PI * 2); fillInk(g, '#fff1a0', 2);
        [[.12, .12, 34], [.36, .2, 26], [.58, .09, 30], [.95, .28, 22], [.25, .34, 18]].forEach(([x, y, s]) => cloud(g, w * x, H * y, s, '#ffffff', '#8ab8d8'));
        const hY = H * .5; g.fillStyle = grad(g, hY, k.yS, [[0, '#2aa0d8'], [1, '#62d2e6']]); g.fillRect(0, hY, w, k.yS - hY); g.strokeStyle = '#ffffff70'; g.lineWidth = 2; for (let i = 0; i < 40; i++) { const x = k.r() * w, y = hY + 8 + k.r() * (k.yS - hY - 16); g.beginPath(); g.moveTo(x, y); g.lineTo(x + 10 + k.r() * 18, y); g.stroke(); } },
      near(g, w, H, k) { const hY = H * .5, ix = w * .6, iy = hY + (k.yS - hY) * .6;
        g.beginPath(); g.ellipse(ix, iy, 190, 36, 0, Math.PI, 0); g.closePath(); fillInk(g, '#f6dc98');
        palm(g, ix - 130, iy - 4, 120, -.5); palm(g, ix + 140, iy - 2, 105, .45);
        const hx = ix - 62, hw = 124, hh = 62, hy = iy - 8 - hh; rr(g, hx, hy, hw, hh, 10); fillInk(g, '#ff9fb8'); g.beginPath(); g.moveTo(hx - 16, hy + 6); g.quadraticCurveTo(hx + hw / 2, hy - 46, hx + hw + 16, hy + 6); g.closePath(); fillInk(g, '#e8463e');
        [[hx + 16, hy + 18], [hx + hw - 40, hy + 18]].forEach(([x, y]) => { rr(g, x, y, 24, 20, 8); fillInk(g, '#8ad8ff', 2); }); rr(g, hx + hw / 2 - 12, hy + 26, 24, 36, 8); fillInk(g, '#6a3a2a', 2); k.frog(hx + hw / 2 - 14, hy + 22, 28, 42);
        text(g, 'KAME', hx + hw / 2, hy - 8, 16, '#fff');
        g.fillStyle = grad(g, k.yS, k.yR, [[0, '#fbe8b8'], [1, '#efd090']]); g.beginPath(); g.moveTo(0, k.yS + 8); for (let x = 0; x <= w; x += 40) g.quadraticCurveTo(x + 20, k.yS - 4, x + 40, k.yS + 8); g.lineTo(w, k.yR + 6); g.lineTo(0, k.yR + 6); g.closePath(); g.fill(); ink(g); g.beginPath(); g.moveTo(0, k.yS + 8); for (let x = 0; x <= w; x += 40) g.quadraticCurveTo(x + 20, k.yS - 4, x + 40, k.yS + 8); g.stroke();
        for (let i = 0; i < 14; i++) { const x = k.r() * w, y = k.yS + 14 + k.r() * (k.yR - k.yS - 20); if (i % 3 === 0) { g.save(); g.translate(x, y); g.beginPath(); for (let j = 0; j < 10; j++) { const a = j / 10 * Math.PI * 2 - Math.PI / 2, rad = j % 2 ? 3 : 8; j ? g.lineTo(Math.cos(a) * rad, Math.sin(a) * rad * .7) : g.moveTo(Math.cos(a) * rad, Math.sin(a) * rad * .7); } g.closePath(); fillInk(g, '#ff8a6a', 1.6); g.restore(); } else { g.beginPath(); g.ellipse(x, y, 3, 2, 0, 0, Math.PI * 2); g.fillStyle = '#ffffffaa'; g.fill(); } }
        g.fillStyle = grad(g, k.yR, H, [[0, '#7ae0ea'], [1, '#2ab0d8']]); g.fillRect(0, k.yR + 4, w, H - k.yR); g.strokeStyle = '#ffffff'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, k.yR + 8); for (let x = 0; x <= w; x += 30) g.quadraticCurveTo(x + 15, k.yR + 1, x + 30, k.yR + 8); g.stroke(); } },

    /* ---------- Naruto: the village with its ramen stand ---------- */
    leaf: { who: 'naruto', anime: 'Naruto', name: 'Hidden Leaf Village', fx: 'leaves', quiet: true,
      far(g, w, H, k) { g.fillStyle = grad(g, 0, H * .6, [[0, '#6ab0f0'], [.6, '#bfe0ff'], [1, '#ffe2b8']]); g.fillRect(0, 0, w, H);
        [[.15, .1, 28], [.5, .16, 34], [.82, .08, 24]].forEach(([x, y, s]) => cloud(g, w * x, H * y, s, '#fffaf0', '#9ab8d8'));
        g.beginPath(); g.moveTo(w * .12, H * .62); g.quadraticCurveTo(w * .16, H * .24, w * .32, H * .22); g.lineTo(w * .7, H * .22); g.quadraticCurveTo(w * .86, H * .24, w * .9, H * .62); g.closePath(); fillInk(g, grad(g, H * .22, H * .62, [[0, '#c8a888'], [1, '#9a7a62']]));
        g.strokeStyle = '#7a5a4a80'; g.lineWidth = 2; for (let i = 0; i < 9; i++) { const x = w * (.2 + i * .075); g.beginPath(); g.moveTo(x, H * .26); g.quadraticCurveTo(x + 10, H * .42, x - 6, H * .6); g.stroke(); }
        [['#f2d06a', 'spiky'], ['#e8ecf0', 'long'], ['#f6e8a8', 'tied'], ['#ffd23a', 'spiky']].forEach(([hc, kind], i) => { const fx = w * (.3 + i * .125), fy = H * .4, fr = Math.min(w * .045, H * .075);      /* the four Hokage faces */
          g.save(); g.fillStyle = '#b8987a'; g.beginPath(); g.ellipse(fx, fy, fr, fr * 1.15, 0, 0, Math.PI * 2); fillInk(g, '#c4a486', 2.2);
          g.beginPath(); if (kind === 'long') { g.moveTo(fx - fr * 1.2, fy + fr * .6); g.quadraticCurveTo(fx - fr * 1.2, fy - fr * 1.5, fx, fy - fr * 1.25); g.quadraticCurveTo(fx + fr * 1.2, fy - fr * 1.5, fx + fr * 1.2, fy + fr * .6); g.lineTo(fx + fr * .8, fy - fr * .4); g.lineTo(fx - fr * .8, fy - fr * .4); }
          else { g.moveTo(fx - fr * 1.05, fy - fr * .1); const nn = kind === 'spiky' ? 12 : 6; for (let j = 0; j <= nn; j++) { const a = Math.PI + j / nn * Math.PI, rad = j % 2 ? fr * (kind === 'spiky' ? 1.42 : 1.05) : fr * (kind === 'spiky' ? .98 : 1.2); g.lineTo(fx + Math.cos(a) * rad, fy - fr * .1 + Math.sin(a) * rad * .95); } g.lineTo(fx + fr * .9, fy - fr * .35); g.lineTo(fx - fr * .9, fy - fr * .35); }
          g.closePath(); fillInk(g, '#a88a6c', 2.2); g.strokeStyle = '#6a4e3c'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(fx - fr * .5, fy); g.lineTo(fx - fr * .18, fy + fr * .05); g.moveTo(fx + fr * .18, fy + fr * .05); g.lineTo(fx + fr * .5, fy); g.moveTo(fx - fr * .25, fy + fr * .5); g.quadraticCurveTo(fx, fy + fr * .6, fx + fr * .25, fy + fr * .5); g.stroke(); g.restore(); });
        for (let i = 0; i < 16; i++) blob(g, (i + .5) * w / 16, H * .6 + k.r() * 10, w / 22, 26, i % 2 ? '#3a9a5a' : '#2f8a4e', 9, k.r); },
      near(g, w, H, k) { const base = k.yS; let x = -30;
        while (x < w) { const bw = 120 + k.r() * 90, bh = H * (.14 + k.r() * .14), top = base - bh; rr(g, x, top, bw, bh + 6, 8); fillInk(g, grad(g, top, base, [[0, '#f8ead0'], [1, '#e2cca8']]));
          g.beginPath(); g.moveTo(x - 10, top + 8); g.quadraticCurveTo(x + bw / 2, top - 30 - k.r() * 14, x + bw + 10, top + 8); g.closePath(); fillInk(g, k.r() < .5 ? '#e0603a' : '#d84a3a');
          for (let wx = x + 16; wx < x + bw - 30; wx += 38) { rr(g, wx, top + 26, 22, 20, 9); fillInk(g, '#9ad8f0', 2); } x += bw + 8 + k.r() * 30; }
        { const tx = w * .82, ty = base - H * .34; g.fillStyle = '#6a4a3a'; [-20, 20].forEach(dx => { g.beginPath(); g.moveTo(tx + dx, ty + 40); g.lineTo(tx + dx * 1.4, base); ink(g, 5); g.stroke(); }); rr(g, tx - 36, ty, 72, 50, 14); fillInk(g, '#e8dcc4'); g.beginPath(); g.ellipse(tx, ty + 2, 40, 18, 0, Math.PI, 0); g.closePath(); fillInk(g, '#d8483a'); text(g, 'LEAF', tx, ty + 28, 15, '#d8483a'); }
        tree(g, w * .06, base + 4, 120, '#48b060', k.r); tree(g, w * .44, base + 4, 100, '#3aa058', k.r); tree(g, w * .96, base + 4, 110, '#48b060', k.r);
        { const sx = w * .26, sw = 150, sh = 92, sy = base - sh; rr(g, sx, sy + 30, sw, sh - 30, 6); fillInk(g, '#a8784a'); rr(g, sx - 10, sy, sw + 20, 18, 6); fillInk(g, '#f2e6cc'); for (let i = 0; i < 4; i++) { rr(g, sx + 4 + i * (sw - 8) / 4, sy + 18, (sw - 8) / 4 - 4, 34, 4); fillInk(g, '#d83a3a', 2); text(g, 'SOBA'[i], sx + 4 + (i + .5) * (sw - 8) / 4 - 2, sy + 34, 16, '#fff'); }
          lantern(g, sx - 4, sy + 34, 11, '#ff5a3a'); k.frog(sx - 18, sy + 14, 28, 42); }
        g.fillStyle = grad(g, k.yS, k.yR, [[0, '#e6c89a'], [1, '#d4b080']]); g.fillRect(0, k.yS, w, k.yR - k.yS + 6); ink(g); g.beginPath(); g.moveTo(0, k.yS); g.lineTo(w, k.yS); g.stroke();
        g.fillStyle = '#c8a07a'; for (let i = 0; i < 30; i++) { g.beginPath(); g.ellipse(k.r() * w, k.yS + 10 + k.r() * (k.yR - k.yS - 16), 3 + k.r() * 4, 2, 0, 0, Math.PI * 2); g.fill(); }
        g.fillStyle = grad(g, k.yR, H, [[0, '#5ab868'], [1, '#3a9a52']]); g.fillRect(0, k.yR + 4, w, H - k.yR); ink(g); g.beginPath(); g.moveTo(0, k.yR + 4); g.lineTo(w, k.yR + 4); g.stroke(); for (let x = 6; x < w; x += 14) { g.strokeStyle = '#2a7a40'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, k.yR + 14 + (x % 28 ? 6 : 0)); g.lineTo(x + 3, k.yR + 6); g.stroke(); } } },

    /* ---------- Luffy: on deck at sunset ---------- */
    sea: { who: 'luffy', name: 'Pirate ship', fx: 'sparkle', quiet: true,
      far(g, w, H, k) { g.fillStyle = grad(g, 0, H * .55, [[0, '#6a4aa8'], [.5, '#ff8a7a'], [1, '#ffd28a']]); g.fillRect(0, 0, w, H);
        const hY = H * .5, sx = w * .3; g.beginPath(); g.arc(sx, hY, H * .09, Math.PI, 0); fillInk(g, '#ffb03a', 2); [[.62, .14, 30], [.85, .22, 24], [.12, .2, 22]].forEach(([x, y, s]) => cloud(g, w * x, H * y, s, '#ffc8b0', '#a85a7a'));
        g.strokeStyle = OL; g.lineWidth = 2; [[.5, .2], [.55, .24], [.75, .12]].forEach(([x, y]) => { g.beginPath(); g.moveTo(w * x - 9, H * y); g.quadraticCurveTo(w * x - 4, H * y - 6, w * x, H * y); g.quadraticCurveTo(w * x + 4, H * y - 6, w * x + 9, H * y); g.stroke(); });
        g.fillStyle = grad(g, hY, k.yS, [[0, '#3a5ab0'], [1, '#22387a']]); g.fillRect(0, hY, w, k.yS - hY); g.fillStyle = '#ffc06a'; for (let i = 0; i < 26; i++) { const y = hY + 6 + i * (k.yS - hY) / 26, ww = 70 * (1 - i / 30) + k.r() * 30; g.globalAlpha = .7 - i * .02; g.fillRect(sx - ww / 2 + (k.r() - .5) * 20, y, ww, 3); } g.globalAlpha = 1; },
      near(g, w, H, k) { const mx = w * .74; g.fillStyle = '#7a4a2a'; rr(g, mx - 12, H * .02, 24, k.yS, 6); fillInk(g, grad(g, 0, k.yS, [[0, '#9a6236'], [1, '#6a3e22']]));
        rr(g, mx - 34, H * .06, 68, 26, 6); fillInk(g, '#8a5630');
        g.beginPath(); g.moveTo(mx - 150, H * .16); g.quadraticCurveTo(mx, H * .1, mx + 150, H * .16); g.quadraticCurveTo(mx + 170, H * .34, mx + 150, H * .5); g.quadraticCurveTo(mx, H * .46, mx - 150, H * .5); g.quadraticCurveTo(mx - 130, H * .34, mx - 150, H * .16); fillInk(g, grad(g, H * .1, H * .5, [[0, '#ffffff'], [1, '#ece4d8']]));
        g.fillStyle = '#d8323a'; g.fillRect(mx - 152, H * .3, 304, 12); ink(g, 2); g.strokeRect(mx - 152, H * .3, 304, 12);
        g.strokeStyle = '#5a3a2a'; g.lineWidth = 2; [[-150, .16], [150, .16], [-150, .5], [150, .5]].forEach(([dx, y]) => { g.beginPath(); g.moveTo(mx + dx, H * y); g.lineTo(mx + dx * 1.5, k.yS - 30); g.stroke(); });
        lantern(g, mx + 26, H * .56, 11, '#ffb03a'); k.frog(mx + 12, H * .56 - 20, 28, 40);
        const ry = k.yS - 34; rr(g, -10, ry, w + 20, 10, 4); fillInk(g, '#8a5630'); for (let x = 10; x < w; x += 34) { rr(g, x, ry + 8, 8, 28, 3); fillInk(g, '#7a4a2a', 2); }
        g.fillStyle = grad(g, k.yS, k.yR, [[0, '#c8905a'], [1, '#a8723e']]); g.fillRect(0, k.yS, w, k.yR - k.yS + 6); ink(g); g.beginPath(); g.moveTo(0, k.yS); g.lineTo(w, k.yS); g.stroke(); g.strokeStyle = '#7a4a2a'; g.lineWidth = 1.6; for (let y = k.yS + 18; y < k.yR; y += 18) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); for (let x = (y / 18 % 2) * 60; x < w; x += 120) { g.beginPath(); g.moveTo(x, y - 18); g.lineTo(x, y); g.stroke(); } }
        rr(g, -10, k.yR + 4, w + 20, H - k.yR, 6); fillInk(g, grad(g, k.yR, H, [[0, '#7a4626'], [1, '#4a2a16']])); rr(g, -10, k.yR + 2, w + 20, 10, 4); fillInk(g, '#9a6236');
        [[w * .12, k.yR + 30], [w * .5, k.yR + 34]].forEach(([x, y]) => { for (let i = 3; i > 0; i--) { g.beginPath(); g.ellipse(x, y, i * 9, i * 4, 0, 0, Math.PI * 2); fillInk(g, '#d8b880', 1.6); } }); } },

    /* ---------- Itadori: a cursed shrine at night ---------- */
    shrine: { who: 'itadori', name: 'Cursed shrine', fx: 'wisps', quiet: true,
      far(g, w, H, k) { g.fillStyle = grad(g, 0, H * .6, [[0, '#120a26'], [.6, '#3a1a4a'], [1, '#6a2a4a']]); g.fillRect(0, 0, w, H);
        for (let i = 0; i < 70; i++) { g.fillStyle = '#ffffff'; g.globalAlpha = .3 + k.r() * .6; g.fillRect(k.r() * w, k.r() * H * .4, 1.6, 1.6); } g.globalAlpha = 1;
        const mx = w * .72, my = H * .16, gl = g.createRadialGradient(mx, my, 10, mx, my, H * .22); gl.addColorStop(0, '#ff6a6a55'); gl.addColorStop(1, '#ff6a6a00'); g.fillStyle = gl; g.fillRect(mx - H * .22, my - H * .22, H * .44, H * .44); g.beginPath(); g.arc(mx, my, H * .06, 0, Math.PI * 2); fillInk(g, '#ffd0c0', 2);
        g.beginPath(); g.moveTo(0, H * .6); for (let x = 0; x <= w; x += w / 6) g.quadraticCurveTo(x + w / 12, H * (.38 + k.r() * .1), x + w / 6, H * .6); g.lineTo(w, H); g.lineTo(0, H); fillInk(g, '#22142e'); },
      near(g, w, H, k) { const base = k.yS, tx = w * .5, tw = 300, th = H * .18;
        g.beginPath(); g.moveTo(tx - tw / 2 - 40, base - th); g.quadraticCurveTo(tx, base - th - 70, tx + tw / 2 + 40, base - th); g.quadraticCurveTo(tx, base - th - 30, tx - tw / 2 - 40, base - th); fillInk(g, '#2a2236');
        rr(g, tx - tw / 2, base - th, tw, th, 4); fillInk(g, grad(g, base - th, base, [[0, '#5a3428'], [1, '#3a2218']])); for (let i = 0; i < 5; i++) { rr(g, tx - tw / 2 + 10 + i * (tw - 30) / 4, base - th, 12, th, 3); fillInk(g, '#c8323a', 2); }
        rr(g, tx - 50, base - th + 26, 100, th - 26, 4); fillInk(g, '#ffcf7a55', 2); lantern(g, tx - 80, base - th + 30, 10, '#ff8a3a'); lantern(g, tx + 80, base - th + 30, 10, '#ff8a3a');
        [[w * .16, 1], [w * .84, .85]].forEach(([x, s]) => { const gw = 170 * s, gh = H * .3 * s, top = base - gh; [-1, 1].forEach(d => { rr(g, x + d * gw * .36 - 9 * s, top + 16 * s, 18 * s, gh - 16 * s, 4); fillInk(g, '#d8323a'); });
          g.beginPath(); g.moveTo(x - gw / 2 - 14 * s, top + 10 * s); g.quadraticCurveTo(x, top - 6 * s, x + gw / 2 + 14 * s, top + 10 * s); g.lineTo(x + gw / 2 + 10 * s, top + 22 * s); g.quadraticCurveTo(x, top + 8 * s, x - gw / 2 - 10 * s, top + 22 * s); g.closePath(); fillInk(g, '#2a1a1e'); rr(g, x - gw / 2 + 6, top + 34 * s, gw - 12, 12 * s, 3); fillInk(g, '#d8323a'); });
        [w * .32, w * .68].forEach((x, i) => { const sx = x, sy = base - 70; rr(g, sx - 8, sy + 30, 16, 40, 3); fillInk(g, '#8a8498'); rr(g, sx - 20, sy + 14, 40, 18, 4); fillInk(g, '#a8a2b4'); rr(g, sx - 14, sy - 4, 28, 20, 4); fillInk(g, '#ffd27a'); const gl = g.createRadialGradient(sx, sy + 6, 2, sx, sy + 6, 40); gl.addColorStop(0, '#ffcf7a66'); gl.addColorStop(1, '#ffcf7a00'); g.fillStyle = gl; g.fillRect(sx - 40, sy - 34, 80, 80); g.beginPath(); g.moveTo(sx - 26, sy - 2); g.lineTo(sx, sy - 22); g.lineTo(sx + 26, sy - 2); g.closePath(); fillInk(g, '#8a8498'); if (!i) k.frog(sx - 16, sy - 8, 32, 30); });
        tree(g, w * .04, base + 6, 130, '#ff9ac0', k.r); tree(g, w * .97, base + 6, 120, '#ff8ab4', k.r);
        g.fillStyle = grad(g, k.yS, k.yR, [[0, '#5a5068'], [1, '#463e54']]); g.fillRect(0, k.yS, w, k.yR - k.yS + 6); ink(g); g.beginPath(); g.moveTo(0, k.yS); g.lineTo(w, k.yS); g.stroke(); g.strokeStyle = '#2e2838'; g.lineWidth = 1.6; for (let y = k.yS + 20; y < k.yR; y += 20) for (let x = (y / 20 % 2) * 30; x < w; x += 60) { rr(g, x + 2, y - 18, 56, 16, 4); g.stroke(); }
        g.fillStyle = grad(g, k.yR, H, [[0, '#2e2638'], [1, '#1a1422']]); g.fillRect(0, k.yR + 4, w, H - k.yR); for (let i = 0; i < 90; i++) { g.fillStyle = '#5a5068'; g.beginPath(); g.arc(k.r() * w, k.yR + 8 + k.r() * (H - k.yR), 1.6, 0, Math.PI * 2); g.fill(); } } },

    /* ---------- Ippo: the boxing gym ---------- */
    gym: { who: 'ippo', name: 'Boxing gym', fx: 'dust', quiet: true,
      far(g, w, H, k) { g.fillStyle = grad(g, 0, H, [[0, '#e8d8b8'], [.6, '#d8c4a0'], [1, '#c8b08a']]); g.fillRect(0, 0, w, H);
        for (let x = 40; x < w; x += 260) { rr(g, x, H * .06, 150, 70, 8); fillInk(g, '#2a3a6a'); g.strokeStyle = '#ffffff40'; g.lineWidth = 2; for (let i = 1; i < 3; i++) { g.beginPath(); g.moveTo(x + i * 50, H * .06); g.lineTo(x + i * 50, H * .06 + 70); g.stroke(); } }
        g.fillStyle = grad(g, H * .4, k.yS, [[0, '#7a4a2a'], [1, '#5a3420']]); g.fillRect(0, H * .44, w, k.yS - H * .44); ink(g); g.beginPath(); g.moveTo(0, H * .44); g.lineTo(w, H * .44); g.stroke();
        const posters = [['BOXING', '#d83a3a'], ['FIGHT', '#2a5ad8'], ['CHAMP', '#f0b030'], ['KO!', '#3aa858']]; for (let i = 0; i < 6; i++) { const px = 30 + i * (w / 6), py = H * .2, p = posters[i % 4]; rr(g, px, py, 90, 120, 6); fillInk(g, '#f6f0e2'); rr(g, px + 8, py + 8, 74, 70, 4); fillInk(g, p[1], 2); g.beginPath(); g.arc(px + 45, py + 34, 12, 0, Math.PI * 2); fillInk(g, '#ffd9bd', 1.6); rr(g, px + 33, py + 46, 24, 26, 6); fillInk(g, '#222', 1.6); text(g, p[0], px + 45, py + 98, 15, p[1]); } },
      near(g, w, H, k) { const rx = w * .5, rw = Math.min(w * .5, 560), rtop = k.yS - 60;
        rr(g, rx - rw / 2, k.yS - 40, rw, 40, 4); fillInk(g, grad(g, k.yS - 40, k.yS, [[0, '#3a5ac8'], [1, '#2a3e90']])); text(g, 'GYM', rx, k.yS - 20, 18, '#ffffff');
        [[-1, '#d83a3a'], [1, '#2a5ad8']].forEach(([d, c]) => { rr(g, rx + d * rw / 2 - 8, rtop - 70, 16, 110, 4); fillInk(g, c); });
        ['#d83a3a', '#f6f6f6', '#2a5ad8'].forEach((c, i) => { const y = rtop - 60 + i * 26; g.strokeStyle = OL; g.lineWidth = 7; g.beginPath(); g.moveTo(rx - rw / 2, y); g.lineTo(rx + rw / 2, y); g.stroke(); g.strokeStyle = c; g.lineWidth = 4.4; g.stroke(); });
        [[w * .1, 1], [w * .9, .9]].forEach(([x, s]) => { g.strokeStyle = '#5a5a6a'; g.lineWidth = 3; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H * .3); g.stroke(); rr(g, x - 26 * s, H * .3, 52 * s, 130 * s, 24 * s); fillInk(g, grad(g, H * .3, H * .3 + 130 * s, [[0, '#e04a4a'], [1, '#a82a2a']])); rr(g, x - 27 * s, H * .3 + 20 * s, 54 * s, 8, 3); fillInk(g, '#222', 1.6); });
        { const bx = w * .78, by = H * .12; g.beginPath(); g.arc(bx, by, 26, 0, Math.PI * 2); fillInk(g, grad(g, by - 26, by + 26, [[0, '#ffe08a'], [1, '#c8902a']])); g.beginPath(); g.arc(bx, by, 6, 0, Math.PI * 2); fillInk(g, '#8a5a1a', 1.6); k.frog(bx - 28, by - 28, 56, 56); }
        g.save(); g.globalCompositeOperation = 'lighter'; [w * .3, w * .7].forEach(x => { const gr = g.createLinearGradient(0, 0, 0, k.yR); gr.addColorStop(0, '#fff6d040'); gr.addColorStop(1, '#fff6d000'); g.fillStyle = gr; g.beginPath(); g.moveTo(x - 20, 0); g.lineTo(x + 20, 0); g.lineTo(x + 160, k.yR); g.lineTo(x - 160, k.yR); g.closePath(); g.fill(); }); g.restore();
        g.fillStyle = grad(g, k.yS, k.yR, [[0, '#d89a5a'], [1, '#b8783e']]); g.fillRect(0, k.yS, w, k.yR - k.yS + 6); ink(g); g.beginPath(); g.moveTo(0, k.yS); g.lineTo(w, k.yS); g.stroke(); g.strokeStyle = '#9a6030'; g.lineWidth = 1.4; for (let x = 0; x < w; x += 44) { g.beginPath(); g.moveTo(x, k.yS); g.lineTo(x - 30, k.yR); g.stroke(); }
        g.fillStyle = grad(g, k.yR, H, [[0, '#3a3a52'], [1, '#26263a']]); g.fillRect(0, k.yR + 4, w, H - k.yR); ink(g); g.beginPath(); g.moveTo(0, k.yR + 4); g.lineTo(w, k.yR + 4); g.stroke(); } },
  };
})();
