/* Tokyo world · the anime cast, drawn as cute chibis (big round head, tiny body, big sparkly eyes, soft coloured outlines).
   Every character is made here from a short description (hair, eyes, outfit, extras), so the "+ Add anime" form needs no picture files.
   window.ANIME.svg(spec, size, frame) → an <svg> string. frame: 'stand' | 'a' | 'b' (the two walking steps) | 'blink'.
   window.ANIME.STARTERS → the first cast. window.ANIME.PRESETS → quick picks for the form. */
window.ANIME = (function () {
  const STARTERS = [
    { key: 'goku', name: 'Goku', anime: 'Dragon Ball', hair: 'spikyBig', hairCol: '#1d1b26', eyes: '#2a2a3a', skin: '#ffd9bd', outfit: 'gi', c1: '#ff8f2a', c2: '#2f56c8', extras: ['emblem'], emblem: '悟', face: 'grin', aura: '#ffd84a', fly: true },
    { key: 'naruto', name: 'Naruto', anime: 'Naruto', hair: 'spiky', hairCol: '#ffd23a', eyes: '#2d5f9e', skin: '#ffdcc0', outfit: 'jumpsuit', c1: '#f08a2c', c2: '#2b2624', extras: ['headband', 'whiskers'], face: 'smile', aura: '#ff9a3a' },
    { key: 'luffy', name: 'Luffy', anime: 'One Piece', hair: 'short', hairCol: '#1d1b26', eyes: '#2a2a3a', skin: '#ffd2b0', outfit: 'vest', c1: '#e8333d', c2: '#3a6fd0', extras: ['strawhat', 'scar'], face: 'grin', aura: '#ff5a6a' },
    { key: 'itadori', name: 'Itadori', anime: 'Jujutsu Kaisen', hair: 'undercut', hairCol: '#ff9dbb', eyes: '#9a5a32', skin: '#ffd9bd', outfit: 'uniform', c1: '#262840', c2: '#e04050', extras: ['marks'], face: 'smile', aura: '#5a8aff' },
    { key: 'takemichi', name: 'Takemichi', anime: 'Tokyo Revengers', hair: 'pompadour', hairCol: '#ffdc7a', eyes: '#4a7fe8', skin: '#ffd9bd', outfit: 'coat', c1: '#22222e', c2: '#f0c24e', extras: [], face: 'pout', aura: '#f0c24e' },
    { key: 'ippo', name: 'Ippo', anime: 'Hajime no Ippo', hair: 'short', hairCol: '#3a2a22', eyes: '#3a2a22', skin: '#ffd2b0', outfit: 'boxer', c1: '#e43a3a', c2: '#ffffff', extras: ['gloves'], face: 'determined', aura: '#ff6050' },
  ];
  const PRESETS = [
    { name: 'Ichigo', anime: 'Bleach', hair: 'spiky', hairCol: '#ff922e', eyes: '#8a4a22', skin: '#ffd9bd', outfit: 'robe', c1: '#1e1e28', c2: '#f2f2f2', extras: ['sword'], face: 'determined', aura: '#4a7aff' },
    { name: 'Tanjiro', anime: 'Demon Slayer', hair: 'messy', hairCol: '#5a1e1e', eyes: '#c0403a', skin: '#ffd9bd', outfit: 'haori', c1: '#26a06a', c2: '#1e1e26', extras: ['earrings', 'sword'], face: 'smile', aura: '#5ac0ff' },
    { name: 'Deku', anime: 'My Hero Academia', hair: 'messy', hairCol: '#26704a', eyes: '#30a058', skin: '#ffd9bd', outfit: 'hero', c1: '#3a8a6a', c2: '#1e1e26', extras: ['freckles'], face: 'determined', aura: '#7affa8', fly: true },
    { name: 'Gon', anime: 'Hunter x Hunter', hair: 'spikyBig', hairCol: '#1e2c22', eyes: '#7a4a22', skin: '#ffd9bd', outfit: 'jacket', c1: '#3a9a48', c2: '#22222e', extras: [], face: 'grin', aura: '#8aff7a' },
    { name: 'Eren', anime: 'Attack on Titan', hair: 'long', hairCol: '#4a2e20', eyes: '#30c8a2', skin: '#ffd2b0', outfit: 'jacket', c1: '#a8784a', c2: '#ece6d6', extras: [], face: 'determined', aura: '#ff7a4a' },
    { name: 'Saitama', anime: 'One Punch Man', hair: 'bald', hairCol: '#ffd9bd', eyes: '#2a2a3a', skin: '#ffd9bd', outfit: 'hero', c1: '#f6da48', c2: '#e43a3a', extras: ['cape'], face: 'smile', aura: '#ffe85a' },
    { name: 'Denji', anime: 'Chainsaw Man', hair: 'messy', hairCol: '#f6cc54', eyes: '#d0603a', skin: '#ffd9bd', outfit: 'shirt', c1: '#f6f6f6', c2: '#22222e', extras: ['tie'], face: 'grin', aura: '#ff7a3a' },
    { name: 'Jinwoo', anime: 'Solo Leveling', hair: 'messy', hairCol: '#1e1e2a', eyes: '#8a6aff', skin: '#ffe0c8', outfit: 'coat', c1: '#1e1e2a', c2: '#8a6aff', extras: [], face: 'pout', aura: '#9a6aff' },
  ];
  const HAIRS = { spikyBig: 'Big spikes', spiky: 'Spiky', short: 'Short', messy: 'Messy', undercut: 'Undercut', pompadour: 'Pompadour', long: 'Long', ponytail: 'Ponytail', odango: 'Twin buns', bald: 'Bald', afro: 'Afro' };
  const OUTFITS = { gi: 'Martial arts gi', jumpsuit: 'Ninja jumpsuit', vest: 'Open vest + shorts', uniform: 'High-collar uniform', coat: 'Long gang coat', boxer: 'Boxing trunks', robe: 'Black robe', haori: 'Haori', hero: 'Hero suit', jacket: 'Jacket', shirt: 'Shirt + tie', jersey: 'Sports jersey', trainer: 'Trainer jacket + jeans', sailor: 'Sailor fighter', bare: 'Bare chest + shorts', overalls: 'Overalls', hawaiian: 'Open Aloha shirt', flak: 'Flak vest', cloak: 'Akatsuki cloak', saiyan: 'Saiyan armour', skirt: 'Top + skirt' };
  const EXTRAS = { headband: 'Headband', strawhat: 'Straw hat', gloves: 'Boxing gloves', scar: 'Scar under eye', whiskers: 'Whisker marks', marks: 'Marks under eyes', emblem: 'Chest emblem', sword: 'Sword', cape: 'Cape', earrings: 'Earrings', freckles: 'Freckles', tie: 'Tie', trainercap: 'Trainer cap', pikachu: 'Pikachu on the shoulder', cowboy: 'Cowboy hat', necklace: 'Bead necklace', longnose: 'Long nose', goggles: 'Goggles', antlers: 'Antlers', bluenose: 'Blue nose', chopperhat: 'Pink top hat', tophat: 'Top hat', shades: 'Sunglasses on the head', chain: 'Gold chain', mask: 'Face mask', gourd: 'Sand gourd', lovemark: 'Love mark', turban: 'Turban', dots: 'Forehead dots', scarf: 'Scale scarf', bamboo: 'Bamboo muzzle', tusks: 'Tusks', skull: 'Skull face', neckband: 'Headband round the neck', curlybrow: 'Curly brows' };
  const FACES = { grin: 'Big grin', smile: 'Cat smile', pout: 'Little pout', determined: 'Determined' };

  const shade = (hex, k) => { const n = parseInt(String(hex).replace('#', '').padEnd(6, '0').slice(0, 6), 16); const f = c => Math.max(0, Math.min(255, Math.round(k < 0 ? c * (1 + k) : c + (255 - c) * k))); return '#' + [n >> 16 & 255, n >> 8 & 255, n & 255].map(f).map(v => v.toString(16).padStart(2, '0')).join(''); };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  /* the painted chibi look (Cory's reference, 10 Dec 2026): every shape softly shaded top to bottom, outlined in a warm deep shade of its own colour */
  const lum = fill => { const n = parseInt(String(fill).slice(1, 7), 16); return ((n >> 16 & 255) * .3 + (n >> 8 & 255) * .59 + (n & 255) * .11) / 255; };
  const line = fill => lum(fill) < .2 ? shade(fill, -.5) : shade(fill, -.42);      // v6 soft 3D (Cory's Jam bb06cd9e, 15 Dec 2026: 'like the meadow cat'): a thin line in a deeper tint of the shape's own colour, no dark ink      // v5 (Hoshi's style): a deeper, bolder ink line      // v4 (Cory's painted Naruto): one warm brown ink line on everything
  let DEF = null;
  const gid = fill => { const id = 'tkg' + String(fill).replace('#', ''), dk = lum(fill) < .2; if (DEF && !DEF[id]) DEF[id] = `<radialGradient id="${id}" cx=".4" cy=".34" r=".78" fx=".3" fy=".2"><stop offset="0" stop-color="${shade(fill, dk ? .3 : .42)}"/><stop offset=".38" stop-color="${shade(fill, dk ? .1 : .1)}"/><stop offset=".72" stop-color="${fill}"/><stop offset="1" stop-color="${shade(fill, -.24)}"/></radialGradient>`; return `url(#${id})`; };
  const st = (fill, w = 3.1) => `fill="${gid(fill)}" stroke="${line(fill)}" stroke-width="${(w * .5).toFixed(2)}" stroke-linejoin="round" stroke-linecap="round"`;
  const hash = s => { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) | 0; return h; };
  const rand = seed => () => { seed = (seed * 1664525 + 1013904223) | 0; return ((seed >>> 0) % 1000) / 1000; };
  const HEAD = 'M22 54 C22 24 40 16 60 16 C80 16 98 24 98 54 C98 76 82 87 60 87 C38 87 22 76 22 54 Z';

  /* ---------- hair ---------- */
  const HX = 60;
  const curve = (pts, b) => pts.map((p, i) => { if (!i) return ''; const q = pts[i - 1], dx = p[0] - q[0], dy = p[1] - q[1], L = Math.hypot(dx, dy) || 1; return ` Q${((q[0] + p[0]) / 2 - dy / L * b).toFixed(1)} ${((q[1] + p[1]) / 2 + dx / L * b).toFixed(1)} ${(+p[0]).toFixed(1)} ${(+p[1]).toFixed(1)}`; }).join('');      // swept, curved locks instead of straight zigzags
  const hairLine = h => lum(h) < .2 ? shade(h, -.45) : shade(h, -.4);
  const stH = h => { const id = 'tkh' + String(h).replace('#', ''), dk = lum(h) < .2; if (DEF && !DEF[id]) DEF[id] = `<radialGradient id="${id}" cx=".42" cy=".3" r=".8" fx=".32" fy=".16"><stop offset="0" stop-color="${shade(h, dk ? .34 : .4)}"/><stop offset=".4" stop-color="${shade(h, .08)}"/><stop offset=".75" stop-color="${h}"/><stop offset="1" stop-color="${shade(h, -.26)}"/></radialGradient>`; return `fill="url(#${id})" stroke="${hairLine(h)}" stroke-width="1.3" stroke-linejoin="round" stroke-linecap="round"`; };
  function crown(n, a0, a1, len, jit, r, rx = 42, ry = 38, cy = 47) { const pts = []; for (let i = 0; i <= n * 2; i++) { const a = (a0 + (a1 - a0) * i / (n * 2)) * Math.PI / 180, k = i % 2 ? 1 + len * (1 - jit + r() * jit * 2) : 1; pts.push([HX + Math.cos(a) * rx * k, cy - Math.sin(a) * ry * k]); }
    return `M${HX} ${cy + 22} L${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}` + curve(pts, 2.6) + ' Z'; }
  const CAP = 'M19 62 C17 20 40 11 60 11 C80 11 103 20 101 62';
  const puff = (cx, cy, R, n, b) => { let d = ''; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, x = (cx + R * Math.cos(a)).toFixed(1), y = (cy + R * Math.sin(a)).toFixed(1); if (!i) { d = `M${x} ${y}`; continue; } const m = (i - .5) / n * Math.PI * 2; d += ` Q${(cx + (R + b * 2) * Math.cos(m)).toFixed(1)} ${(cy + (R + b * 2) * Math.sin(m)).toFixed(1)} ${x} ${y}`; } return d + ' Z'; };      // a round, bumpy cloud (Brook's afro)
  const BANGS = {
    spikyBig: [[101, 66], [93, 40], [88, 52], [79, 33], [73, 50], [63, 31], [57, 49], [48, 32], [42, 51], [33, 39], [19, 66]],
    spiky: [[101, 64], [95, 44], [90, 52], [84, 38], [78, 50], [71, 36], [65, 49], [58, 35], [52, 49], [45, 37], [39, 51], [32, 42], [19, 64]],
    short: [[101, 62], [96, 46], [90, 50], [84, 40], [77, 48], [70, 38], [63, 47], [56, 38], [49, 47], [42, 39], [35, 49], [27, 44], [19, 62]],
    messy: [[102, 66], [95, 44], [91, 53], [84, 37], [79, 50], [71, 36], [66, 50], [58, 34], [53, 49], [45, 36], [40, 52], [31, 41], [18, 66]],
    long: [[101, 70], [96, 44], [86, 40], [72, 46], [64, 34], [52, 44], [38, 40], [26, 46], [19, 70]],
    ponytail: [[101, 60], [94, 42], [82, 46], [70, 38], [58, 46], [46, 38], [34, 46], [19, 60]],
    odango: [[101, 62], [96, 44], [86, 48], [76, 38], [66, 48], [60, 40], [54, 48], [44, 38], [34, 48], [24, 44], [19, 62]],
  };
  const FRONT_D = {
    undercut: 'M27 46 C28 24 44 18 60 18 C76 18 92 24 93 46 L86 40 L82 50 L75 38 L69 49 L62 36 L56 49 L49 38 L43 50 L37 40 Z',
    afro: 'M19 60 C15 22 38 8 60 8 C82 8 105 22 101 60 Q97 48 90 46 Q85 38 77 43 Q69 35 60 41 Q51 35 43 43 Q35 38 30 46 Q23 48 19 60 Z',
    pompadour: 'M20 58 C16 30 30 20 44 18 C40 8 52 -4 74 -2 C96 0 108 14 102 26 C98 32 90 30 86 26 C88 36 98 42 101 58 C92 46 80 40 66 41 C50 42 32 46 20 58 Z',
  };
  const frontD = s => { if (s.hair === 'bald') return null; if (FRONT_D[s.hair]) return FRONT_D[s.hair]; const pts = BANGS[s.hair] || BANGS.short; return `${CAP} L${pts[0].join(' ')}${curve(pts, 2.4)} Z`; };
  function hairBack(s, r) { const h = s.hairCol;
    switch (s.hair) {
      case 'spikyBig': return `<path ${stH(h)} d="${crown(7, 196, -16, .62, .25, r)}"/>`;
      case 'spiky': return `<path ${stH(h)} d="${crown(9, 190, -10, .4, .2, r)}"/>`;
      case 'messy': return `<path ${stH(h)} d="${crown(8, 186, -6, .2, .45, r)}"/>`;
      case 'short': return `<path ${stH(h)} d="${crown(6, 168, 12, .1, .5, r)}"/>`;
      case 'undercut': return `<path ${stH(shade(h, -.6))} d="M20 66 C16 24 40 13 60 13 C80 13 104 24 100 66 Z"/><path ${stH(h)} d="${crown(6, 160, 20, .34, .2, r, 34, 34, 40)}"/>`;
      case 'afro': return `<path ${stH(h)} d="${puff(60, 34, 40, 13, 6)}"/>`;
      case 'pompadour': return `<path ${stH(h)} d="M20 64 C16 24 40 14 60 14 C80 14 104 24 100 64 Z"/>`;
      case 'long': return `<path ${stH(h)} d="M18 60 C14 16 42 9 60 9 C78 9 106 16 102 60 L108 128 Q96 134 86 124 L84 82 L36 82 L34 124 Q24 134 12 128 Z"/>`;
      case 'ponytail': return `<path ${stH(h)} d="M92 30 Q122 34 118 74 Q114 98 100 108 Q106 80 92 56 Z"/><path ${stH(h)} d="M20 64 C16 22 40 12 60 12 C80 12 104 22 100 64 Z"/>`;
      case 'odango': return `<path ${stH(h)} d="M32 20 Q2 60 8 132 Q16 144 24 132 Q18 72 40 30 Z"/><path ${stH(h)} d="M88 20 Q118 60 112 132 Q104 144 96 132 Q102 72 80 30 Z"/><circle cx="27" cy="18" r="12.5" ${stH(h)}/><circle cx="93" cy="18" r="12.5" ${stH(h)}/><path ${stH(h)} d="M20 64 C16 24 40 14 60 14 C80 14 104 24 100 64 Z"/>`;      // twin buns with long tails
      default: return '';
    } }
  function hairFront(s) { const h = s.hairCol, hi = shade(h, .55), d = frontD(s);
    if (!d) return `<ellipse cx="46" cy="24" rx="9" ry="4.4" fill="#fff" opacity=".6" transform="rotate(-18 46 24)"/>`;
    const cid = 'tkf' + (hash(d) >>> 0).toString(36); if (DEF) DEF[cid] = `<clipPath id="${cid}"><path d="${d}"/></clipPath>`;
    if (s.hair === 'pompadour') return `<path ${stH(h)} d="${d}"/><path d="M50 6 Q72 -3 95 10 M56 14 Q74 8 90 16" fill="none" stroke="${hi}" stroke-width="2.6" stroke-linecap="round" opacity=".7"/>`;
    const pts = BANGS[s.hair] || (FRONT_D[s.hair] ? [] : BANGS.short), o = [];
    const at = (a, b, t) => [(a[0] + (b[0] - a[0]) * t).toFixed(1), (a[1] + (b[1] - a[1]) * t).toFixed(1)].join(' ');
    pts.slice(1, -1).forEach((p, i) => { const L = pts[i], R = pts[i + 2], top = [60 + (p[0] - 60) * .5, 17];
      if (p[1] > L[1] && p[1] > R[1]) { const sw = (p[0] < 60 ? 1 : -1) * 1.6; o.push(`<path d="M${at(p, top, .62)} Q${(+at(p, top, .38).split(' ')[0] + sw).toFixed(1)} ${at(p, top, .38).split(' ')[1]} ${at(p, top, .16)}" fill="none" stroke="${shade(h, .45)}" stroke-width="2.4" stroke-linecap="round" opacity=".6"/>`); }      // a short light streak on each lock
      else o.push(`<path d="M${p[0]} ${p[1] + 1} L${at(p, top, .42)}" fill="none" stroke="${shade(h, -.5)}" stroke-width="1.4" stroke-linecap="round" opacity=".6"/>`); });      // a short dark parting between locks
    return `<path ${stH(h)} d="${d}"/><g clip-path="url(#${cid})">${o.join('')}<path d="M30 31 Q60 14 90 31" fill="none" stroke="${hi}" stroke-width="6" opacity=".38" filter="url(#tkblur)"/><path d="M38 24 Q48 18 57 17 M66 17 Q74 18 80 21" fill="none" stroke="${shade(h, .7)}" stroke-width="1.6" stroke-linecap="round" opacity=".7"/></g>`; }

  /* ---------- the face ---------- */
  function eyes(s, blink) { const col = s.eyes, o = [], ig = 'tke' + String(col).replace('#', '');
    if (DEF && !DEF[ig]) DEF[ig] = `<linearGradient id="${ig}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${shade(col, -.62)}"/><stop offset=".42" stop-color="${shade(col, -.12)}"/><stop offset="1" stop-color="${shade(col, .5)}"/></linearGradient>`;
    [[44, 61, 1], [76, 61, -1]].forEach(([x, y, k]) => { const ox = x - 9.6 * k, ix = x + 8.8 * k, cp = 'tkeye' + (k > 0 ? 'L' : 'R');
      if (blink) { o.push(`<path d="M${ox} ${y} Q${x} ${y + 6} ${ix} ${y}" fill="none" stroke="#2a1610" stroke-width="2.8" stroke-linecap="round"/>`); return; }
      const white = `M${ix} ${y - 1.2} Q${x - 1 * k} ${y - 12.6} ${ox} ${y - 2.2} C${ox + .4 * k} ${y + 6} ${x - 5 * k} ${y + 9.6} ${x} ${y + 9.6} C${x + 5 * k} ${y + 9.6} ${ix} ${y + 5} ${ix} ${y - 1.2} Z`;
      if (DEF) DEF[cp] = `<clipPath id="${cp}"><path d="${white}"/></clipPath>`;
      o.push(`<path d="${white}" fill="#fffdf8"/><g clip-path="url(#${cp})"><ellipse cx="${x}" cy="${y + 1.2}" rx="7.3" ry="8.9" fill="url(#${ig})" stroke="${shade(col, -.7)}" stroke-width=".7"/><ellipse cx="${x}" cy="${y + 1.2}" rx="4" ry="5.2" fill="${shade(col, -.86)}"/><ellipse cx="${x}" cy="${y + 6}" rx="4.6" ry="2.4" fill="${shade(col, .6)}" opacity=".55" filter="url(#tkblur)"/><path d="M${ox} ${y - 3} Q${x} ${y - 9} ${ix} ${y - 2}" fill="none" stroke="#7a5a4a" stroke-width="2.4" opacity=".25"/></g>`,      // iris, pupil, a warm glow low in the iris, the lid's shadow on the white
        `<ellipse cx="${x - 2.2}" cy="${y - 2.2}" rx="3.3" ry="3.8" fill="#fff"/><circle cx="${x + 2.8}" cy="${y + 4.4}" r="1.6" fill="#fff" opacity=".9"/><circle cx="${x + 3.4}" cy="${y - 3.6}" r=".9" fill="#fff" opacity=".8"/>`,
        `<path d="M${ox - 1.8 * k} ${y - 1} Q${x - 2 * k} ${y - 14.4} ${ix} ${y - 1.6} Q${x - 1 * k} ${y - 10.8} ${ox + 1.4 * k} ${y + 1} Z" fill="#3a2018" stroke="#3a2018" stroke-width=".5" stroke-linejoin="round"/>`,      // heavy upper lid, thickest at the outer corner
        `<path d="M${ox + 1.8 * k} ${y + 4.6} Q${ox + 3.6 * k} ${y + 9.4} ${x + 1 * k} ${y + 9.8}" fill="none" stroke="#4a2a1c" stroke-width="1.1" stroke-linecap="round" opacity=".55"/>`); });
    return o.join(''); }
  /* thick painted brows, drawn over the fringe the way anime does it (Hoshi's look) */
  function brows(s) { const c = shade(s.hairCol, lum(s.hairCol) < .2 ? 0 : -.55), o = [];
    [[44, 61, 1], [76, 61, -1]].forEach(([x, y, k]) => o.push(s.face === 'determined'
      ? `<path d="M${x + 8 * k} ${y - 10.6} L${x - 8.6 * k} ${y - 16.4} Q${x - 9.4 * k} ${y - 13.6} ${x - 7.6 * k} ${y - 13.2} L${x + 7.4 * k} ${y - 8.4} Z" fill="${c}" stroke="${c}" stroke-width="1" stroke-linejoin="round"/>`
      : `<path d="M${x + 7.6 * k} ${y - 12.2} Q${x - 1 * k} ${y - 20.4} ${x - 9 * k} ${y - 15} Q${x - 1 * k} ${y - 16.4} ${x + 7 * k} ${y - 9.8} Z" fill="${c}" stroke="${c}" stroke-width=".8" stroke-linejoin="round"/>`));
    return o.join(''); }
  const SKULL = `<ellipse cx="44" cy="61" rx="8.6" ry="9.6" fill="#1a1216"/><ellipse cx="76" cy="61" rx="8.6" ry="9.6" fill="#1a1216"/><circle cx="46" cy="58.6" r="1.7" fill="#fff" opacity=".55"/><circle cx="78" cy="58.6" r="1.7" fill="#fff" opacity=".55"/><path d="M60 67 Q56.6 71 58.2 73.2 L60 71.8 L61.8 73.2 Q63.4 71 60 67 Z" fill="#1a1216"/><rect x="48" y="76" width="24" height="8" rx="2.4" fill="#fbf8ee" stroke="#3a2a20" stroke-width="1.5"/><path d="M48 80 L72 80 M54 76 L54 84 M60 76 L60 84 M66 76 L66 84" stroke="#3a2a20" stroke-width="1"/>`;      // Brook: a skull, eye sockets, a nose hole and a row of teeth
  function face(s, blink) { const ex = s.extras || [];
    if (ex.includes('skull')) return SKULL;
    const o = [eyes(s, blink)];
    o.push(`<ellipse cx="35.5" cy="72" rx="6.6" ry="4" fill="#ff7a7a" opacity=".45" filter="url(#tkblur)"/><ellipse cx="84.5" cy="72" rx="6.6" ry="4" fill="#ff7a7a" opacity=".45" filter="url(#tkblur)"/><path d="M59 68 Q60 69 61 68" fill="none" stroke="${shade(s.skin, -.35)}" stroke-width="1.3" stroke-linecap="round"/>`);
    if (s.face === 'grin') o.push(`<path d="M51.5 72 Q60 70.6 68.5 72 Q67 83.4 60 83.4 Q53 83.4 51.5 72 Z" fill="#7a2232" stroke="#1e120c" stroke-width="1.7" stroke-linejoin="round"/><path d="M52.6 72.6 Q60 71.4 67.4 72.6 L66.8 75.4 Q60 74.4 53.2 75.4 Z" fill="#fff"/><path d="M55.4 80 Q60 77 64.6 80 Q60 82.6 55.4 80 Z" fill="#ff7a8a"/>`);      // wide open grin, top teeth showing
    else if (s.face === 'smile') o.push(`<path d="M53.5 73.2 Q60 78.4 66.5 73.2" fill="none" stroke="#4a2c1a" stroke-width="1.8" stroke-linecap="round"/>`);
    else if (s.face === 'pout') o.push(`<path d="M57 75.4 Q60 73.2 63 75.4" fill="none" stroke="#2a1a14" stroke-width="1.9" stroke-linecap="round"/>`);
    else o.push(`<path d="M56 75 Q60 73.6 64 75" fill="none" stroke="#2a1a14" stroke-width="2" stroke-linecap="round"/>`);
    if (ex.includes('whiskers')) [0, 1].forEach(sd => [0, 3.6, 7.2].forEach(dy => { const x = sd ? 84 : 36, w = sd ? 7 : -7; o.push(`<path d="M${x} ${65 + dy} L${x + w * 1.3} ${64 + dy * 1.1}" stroke="#3a2418" stroke-width="1.1" stroke-linecap="round"/>`); }));
    if (ex.includes('scar')) o.push(`<path d="M38 71.5 Q44 74.5 50 71.5" fill="none" stroke="#9a4a3a" stroke-width="1.5" stroke-linecap="round"/><path d="M41 70.5 L40.5 74 M44 71.5 L44 75 M47 70.5 L47.5 74" stroke="#9a4a3a" stroke-width="1.1" stroke-linecap="round"/>`);
    if (ex.includes('marks')) o.push(`<path d="M37 71 Q40 73 43 71 M77 71 Q80 73 83 71" fill="none" stroke="#9a4a3a" stroke-width="1.5" stroke-linecap="round"/>`);
    if (ex.includes('sage')) o.push(`<path d="M36 52 Q44 48 52 52 L50 54 Q44 51 38 54 Z M84 52 Q76 48 68 52 L70 54 Q76 51 82 54 Z" fill="#ff8a1a" opacity=".9"/>`);
    if (ex.includes('sukuna')) o.push(`<path d="M36 70 Q41 72.5 46 70 M37 73.6 Q41 75.6 45 73.6 M74 70 Q79 72.5 84 70 M75 73.6 Q79 75.6 83 73.6" fill="none" stroke="#1a1222" stroke-width="1.6" stroke-linecap="round"/><path d="M53 41 L56 45 M67 41 L64 45" stroke="#1a1222" stroke-width="1.6" stroke-linecap="round"/>`);
    if (s.glow && !blink) o.push(`<ellipse cx="44" cy="62" rx="6.4" ry="8" fill="${s.eyes}" opacity=".35"/><ellipse cx="76" cy="62" rx="6.4" ry="8" fill="${s.eyes}" opacity=".35"/>`);
    if (ex.includes('dots')) [[52, 31], [60, 29], [68, 31], [52, 37], [60, 35], [68, 37]].forEach(([x, y]) => o.push(`<circle cx="${x}" cy="${y}" r="1.7" fill="#a0604a"/>`));      // Krillin's six dots
    if (ex.includes('tusks')) o.push(`<path d="M51.5 80 L53 71.5 L56 79.4 Z M64 79.4 L67 71.5 L68.5 80 Z" fill="#fbfbf4" stroke="#4a2c1a" stroke-width="1.2" stroke-linejoin="round"/>`);      // Jinbe's fish-man tusks
    if (ex.includes('bamboo')) o.push(`<path d="M44 73 L20 64 M76 73 L100 64" stroke="#c8282e" stroke-width="1.8" stroke-linecap="round"/><rect x="43" y="69.4" width="34" height="7.4" rx="3.7" fill="#78b85a" stroke="#2e5a22" stroke-width="1.6"/><path d="M53 69.6 L53 76.6 M67 69.6 L67 76.6" stroke="#2e5a22" stroke-width="1.3"/><path d="M46 71.4 L74 71.4" stroke="#c8e8a0" stroke-width="1.2" opacity=".8"/>`);      // Nezuko's bamboo muzzle
    if (ex.includes('bluenose')) o.push(`<ellipse cx="60" cy="68.6" rx="4.6" ry="3.4" fill="#3a6ad8" stroke="#1a2a6a" stroke-width="1.3"/><ellipse cx="58.6" cy="67.6" rx="1.4" ry="1" fill="#fff" opacity=".8"/>`);      // Chopper's blue nose
    if (ex.includes('longnose')) o.push(`<path d="M58 64.6 L93 67 Q97.6 68.6 93 70.6 L58 71.4 Z" fill="${s.skin}" stroke="#3a2214" stroke-width="1.8" stroke-linejoin="round"/><ellipse cx="90" cy="67.8" rx="2.4" ry="1.1" fill="#fff" opacity=".5"/>`);      // Usopp's long nose
    if (ex.includes('freckles')) [[30, 70], [34, 73], [38, 70], [82, 70], [86, 73], [90, 70]].forEach(([x, y]) => o.push(`<circle cx="${x}" cy="${y}" r="1" fill="#a86a4a"/>`));
    return o.join(''); }

  /* poses for special moves (Cory, 10 Dec 2026): arm and leg angles in degrees. 0 = hanging down; for the right arm (the side the character faces) -90 points forward and -170 straight up; for the left arm +90 points back. */
  const POSES = {
    charge: { aL: 60, aR: 75, lL: 14, lR: -14 },        // both hands drawn back to the hip (Kamehameha wind-up)
    thrust: { aL: -70, aR: -88, lL: 18, lR: -10 },      // both hands pushed forward
    punch: { aL: 35, aR: -92, lL: 16, lR: -16 },        // one arm straight out
    raise: { aL: 25, aR: -168, lL: 6, lR: -6 },         // arm up over the head (sword up, ball toss)
    swing: { aL: 30, aR: -55, lL: 20, lR: -20 },        // arm brought down and forward
    kick: { aL: 50, aR: -40, lL: 6, lR: -78 },          // front leg kicked out
    jump: { aL: 160, aR: -160, lL: 28, lR: -28 },       // arms up, legs tucked
    flex: { aL: 128, aR: -128, lL: 12, lR: -12 },       // arms out in a V (power up)
    genki: { aL: 145, aR: -145, lL: 7, lR: -7 },        // both hands up beside the head (straighter hides them behind the big head): giving Goku their energy for the sign-off Spirit Bomb (Jam 341deadc)
  };
  const POSE_NAMES = Object.keys(POSES);

  /* ---------- the body: a little longer, arms hanging, legs that step ---------- */
  function body(s, frame) { const ex = s.extras || [], sk = s.skin, c1 = s.c1, c2 = s.c2, o = [];
    const step = frame === 'a' ? 1 : frame === 'b' ? -1 : 0, legA = 18 * step, armA = 20 * step, PZ = POSES[frame];
    const pants = s.pants || { gi: c1, jumpsuit: c1, vest: c2, uniform: c1, coat: c1, boxer: c1, robe: c1, haori: c2, hero: c1, jacket: c2, shirt: c2, jersey: c1, sailor: s.skin, trainer: '#3a5aa8', bare: c2, overalls: c1, hawaiian: c2, flak: c2, cloak: c1, saiyan: c1, skirt: c2 }[s.outfit] || c2;
    const shoe = s.shoe || { gi: c2, jumpsuit: '#2e3a5e', vest: '#7a5a3a', uniform: '#f4f4f4', coat: '#2e2e3a', boxer: '#f4f4f4', robe: '#2e2e3a', haori: '#2e2e3a', hero: c2, jacket: '#3a3a4a', shirt: '#3a3a4a', jersey: '#f6f6f6', sailor: '#e0303e', trainer: '#e0303e', bare: '#2a2a32', overalls: '#7a5a3a', hawaiian: '#7a5a3a', flak: '#2e3a5e', cloak: '#2e2e3a', saiyan: '#f6f6f6', skirt: '#7a5a3a' }[s.outfit] || '#3a3a4a';
    const sandal = s.outfit === 'jumpsuit' || s.outfit === 'vest' || s.outfit === 'hawaiian' || s.outfit === 'skirt', shorts = s.outfit === 'vest' || s.outfit === 'boxer' || s.outfit === 'jersey' || s.outfit === 'bare' || s.outfit === 'hawaiian' || s.outfit === 'skirt', wraps = s.outfit === 'jumpsuit';
    const leg = (hx, a) => { const d = hx < 60 ? -1 : 1; return `<g transform="rotate(${a} ${hx} 116)">` + (shorts ? `<path ${st(sk)} d="M${hx - 5.5} 120 L${hx - 5} 136 L${hx + 5} 136 L${hx + 5.5} 120 Z"/><path ${st(pants)} d="M${hx - 7.5} 114 L${hx - 7} 128 Q${hx} 130 ${hx + 7} 128 L${hx + 7.5} 114 Z"/>` : `<path ${st(pants)} d="M${hx - 7} 114 L${hx - 6.5} 134 Q${hx} 136 ${hx + 6.5} 134 L${hx + 7} 114 Z"/>`)
      + (s.outfit === 'sailor' ? `<path ${st(shoe)} d="M${hx - 6.8} 123 L${hx + 6.8} 123 L${hx + 6.6} 135 L${hx - 6.6} 135 Z"/><path d="M${hx - 3} 123 L${hx} 127 L${hx + 3} 123" fill="none" stroke="${shade(shoe, -.35)}" stroke-width="1.2"/>` : '')      // tall red boots
      + (wraps ? `<path ${st('#e8e4dc', 1.4)} d="M${hx - 6.4} 128 L${hx + 6.4} 128 L${hx + 6.2} 134 L${hx - 6.2} 134 Z"/><path d="M${hx - 6} 131 L${hx + 6} 131" stroke="#b8b0a4" stroke-width="1"/>` : '')
      + (sandal ? `<path ${st(sk, 1.6)} d="M${hx - 5} 134 L${hx + 5} 134 L${hx + 6 * d + 3 * d} 139 L${hx - 6} 140 Z"/><ellipse cx="${hx + 1.5 * d}" cy="141" rx="8.6" ry="3" ${st(shoe, 1.8)}/><path d="M${hx - 4} 135 L${hx + 4} 138" stroke="${shoe}" stroke-width="2.4" stroke-linecap="round"/>`
        : `<path ${st(shoe)} d="M${hx - 7} 133 L${hx + 6} 133 Q${hx + 6 + 4 * d} 136 ${hx + 5 + 5 * d} 141 L${hx - 7 - 1 * d} 141 Q${hx - 8} 136 ${hx - 7} 133 Z"/>`) + `</g>`; };
    o.push(leg(51, PZ ? PZ.lL : legA), leg(69, PZ ? PZ.lR : -legA));
    const sleeve = { gi: c1, jumpsuit: c2, vest: null, uniform: c1, coat: c1, boxer: null, robe: c1, haori: c1, hero: c1, jacket: c1, shirt: c1, jersey: c1, sailor: null, trainer: '#f6f6f8', bare: null, overalls: null, hawaiian: c1, flak: c2, cloak: c1, saiyan: c1, skirt: null }[s.outfit], shortSleeve = s.outfit === 'gi' || s.outfit === 'jersey' || s.outfit === 'trainer' || s.outfit === 'hawaiian', cuff = { gi: c2, coat: c2, hero: c2, saiyan: '#f6f6f6' }[s.outfit];
    const arm = (sx, a, hold) => { const dir = sx < 60 ? 1 : -1; return `<g transform="rotate(${a + dir * 5} ${sx} 91)"><path ${st(sk)} d="M${sx - 4.6} 92 L${sx - 4.4} 116 L${sx + 4.4} 116 L${sx + 4.6} 92 Z"/>` + (sleeve ? `<path ${st(sleeve)} d="M${sx - 6} 89 Q${sx - 6.6} ${shortSleeve ? 98 : 106} ${sx - 5.6} ${shortSleeve ? 102 : 113} L${sx + 5.6} ${shortSleeve ? 102 : 113} Q${sx + 6.6} ${shortSleeve ? 98 : 106} ${sx + 6} 89 Z"/>` : '')
      + (s.outfit === 'sailor' ? `<ellipse cx="${sx}" cy="91" rx="6.6" ry="5" ${st('#fbfbfd', 1.6)}/><path ${st('#fbfbfd', 1.6)} d="M${sx - 4.8} 104 L${sx - 4.6} 117 L${sx + 4.6} 117 L${sx + 4.8} 104 Z"/><rect x="${sx - 5.2}" y="102" width="10.4" height="3.4" rx="1.6" ${st('#e0303e', 1.2)}/>` : '')      // puff shoulders, long white gloves with red cuffs
      + (cuff ? `<rect x="${sx - 5.4}" y="${shortSleeve ? 108 : 109}" width="10.8" height="5" rx="2.4" ${st(cuff, 1.5)}/>` : '') + (hold || '') + `<circle cx="${sx}" cy="119.4" r="6.3" ${st(s.outfit === 'sailor' || s.outfit === 'saiyan' ? '#fbfbfd' : s.outfit === 'trainer' ? '#3aa04a' : sk)}/>` + (s.outfit === 'trainer' ? `<path d="M${sx - 4.4} 122.6 Q${sx} 127 ${sx + 4.4} 122.6 L${sx + 3.6} 125 Q${sx} 127.8 ${sx - 3.6} 125 Z" fill="${sk}"/>` : '') + `</g>`; };      // Ash: green fingerless gloves
    const torso = (fill, d) => `<path ${st(fill)} d="${d || 'M37 88 Q60 82 83 88 L85 119 Q60 124 35 119 Z'}"/>`;
    const gloves = ex.includes('gloves');
    switch (s.outfit) {
      case 'gi': o.push(torso(c1), `<path ${st(c2, 1.8)} d="M51 85 L60 100 L69 85 Z"/><path d="M60 100 L57 118" stroke="${line(c1)}" stroke-width="1.4" opacity=".6"/><rect x="35.5" y="111" width="49" height="7" rx="3.4" ${st(c2, 1.8)}/>`); break;
      case 'jumpsuit': o.push(torso(c1), `<path ${st(c2)} d="M37 88 Q60 82 83 88 L84.4 103 Q60 108 35.6 103 Z"/><path ${st(c2)} d="M45 77 Q60 73 75 77 L75 91 Q60 95 45 91 Z"/><path d="M47 81 Q60 78 73 81 M47 85 Q60 82 73 85" fill="none" stroke="${shade(c2, .25)}" stroke-width="1.1"/><path d="M60 82 L60 121" stroke="#c8c8d0" stroke-width="1.6"/><rect x="58.4" y="93" width="3.2" height="5" rx="1" fill="#d8d8e0"/><path d="M36 113 Q60 118 84 113" fill="none" stroke="${line(c1)}" stroke-width="1.2" opacity=".5"/>`); break;
      case 'vest': o.push(torso(sk), `<path d="M52 96 Q56 99 59 96 M61 96 Q64 99 68 96" fill="none" stroke="${shade(sk, -.25)}" stroke-width="1.3" stroke-linecap="round"/><path ${st(c1)} d="M36 88 Q45 83 52 85 L50 119 L35 119 Z"/><path ${st(c1)} d="M84 88 Q75 83 68 85 L70 119 L85 119 Z"/><rect x="35" y="111" width="50" height="7" rx="3.4" ${st(s.belt || '#f6cc4a', 1.8)}/>`); break;
      case 'uniform': o.push(torso(c1), `<path ${st(c2)} d="M43 79 Q60 92 77 79 L83 88 Q60 100 37 88 Z"/><circle cx="60" cy="102" r="2" fill="#f0c24e" stroke="#8a6a1a" stroke-width=".8"/><circle cx="60" cy="111" r="2" fill="#f0c24e" stroke="#8a6a1a" stroke-width=".8"/>`); break;
      case 'coat': o.push(torso(c1, 'M37 88 Q60 82 83 88 L88 134 L64 134 L60 112 L56 134 L32 134 Z'), `<path ${st('#f6f6f6', 1.6)} d="M52 85 L60 101 L68 85 Z"/><path d="M38 90 L34 132 M82 90 L86 132 M60 112 L57 133 M60 112 L63 133" stroke="${c2}" stroke-width="2.2" fill="none"/>`); break;
      case 'boxer': o.push(torso(sk), `<path d="M50 98 Q55 101 59 98 M61 98 Q65 101 70 98 M55 106 L65 106 M56 111 L64 111" fill="none" stroke="${shade(sk, -.25)}" stroke-width="1.4" stroke-linecap="round"/>`, `<rect x="35" y="112" width="50" height="5" rx="2.4" ${st(c2, 1.6)}/>`); break;
      case 'robe': o.push(torso(c1, 'M37 88 Q60 82 83 88 L86 132 L34 132 Z'), `<path ${st(c2, 1.6)} d="M52 85 L60 100 L68 85 Z"/><rect x="35.5" y="110" width="49" height="6" rx="3" ${st(s.belt || '#f6f6f6', 1.6)}/>`); break;
      case 'haori': o.push(torso(c2), `<path ${st(c1)} d="M35 88 Q45 83 52 85 L50 128 L32 128 Z"/><path ${st(c1)} d="M85 88 Q75 83 68 85 L70 128 L88 128 Z"/>${s.plain ? '' : `<path d="M35 98 L50 98 M34 108 L50 108 M33 118 L50 118 M70 98 L85 98 M70 108 L86 108 M70 118 L87 118 M42 86 L41 128 M78 86 L79 128" stroke="${c2}" stroke-width="1.6"/>`}`); break;
      case 'hero': o.push(torso(c1), `<rect x="35.5" y="110" width="49" height="7" rx="3.4" ${st(c2, 1.8)}/><circle cx="60" cy="113.5" r="3" fill="#f6da48" stroke="#8a6a1a" stroke-width="1.2"/>`); break;
      case 'jersey': o.push(torso(c1), `<path ${st(c2, 1.6)} d="M51 84 L60 94 L69 84 L66 82 L60 89 L54 82 Z"/><path d="M38 90 L37 118 M82 90 L83 118" stroke="${c2}" stroke-width="2.4"/><text x="60" y="113" font-size="15" font-weight="900" text-anchor="middle" fill="${c2}" stroke="${line(c1)}" stroke-width=".8" font-family="system-ui, sans-serif">${esc(s.num == null ? 10 : s.num)}</text>`); break;      // sports anime: match kit with the player's number
      case 'sailor': o.push(torso(c1, 'M39 88 Q60 82 81 88 L83 112 Q60 116 37 112 Z'), `<path ${st(c2, 1.6)} d="M38 87 Q60 81 82 87 L85 97 Q60 92 35 97 Z"/><path d="M37 94 Q60 89 83 94" fill="none" stroke="#fbfbfd" stroke-width="1.3"/><path ${st(c2, 1.6)} d="M50 84 L60 99 L70 84 Z"/><path ${st('#e0303e', 1.5)} d="M60 99 L47 92 L46 106 Z"/><path ${st('#e0303e', 1.5)} d="M60 99 L73 92 L74 106 Z"/><path ${st('#e0303e', 1.4)} d="M58 100 L52 113 L56 113 L60 104 L64 113 L68 113 L62 100 Z"/><circle cx="60" cy="99" r="3.6" fill="#f6d04a" stroke="#8a6a1a" stroke-width="1"/><path ${st(c2, 1.6)} d="M36 110 L84 110 L91 126 Q60 130 29 126 Z"/><path d="M44 111 L40 127 M52 111 L50 128 M60 111 L60 128 M68 111 L70 128 M76 111 L80 127" stroke="${shade(c2, -.35)}" stroke-width="1.1"/><rect x="36" y="108" width="48" height="3.6" rx="1.6" ${st('#fbfbfd', 1.2)}/>`); break;      // sailor-suit fighter: collar, bow, brooch, pleated skirt
      case 'trainer': o.push(torso(c1), `<path fill="#23232c" d="M54.6 85 L65.4 85 L64.6 120.4 L55.4 120.4 Z"/><path d="M54.6 86 L55.4 120 M65.4 86 L64.6 120" stroke="${line(c1)}" stroke-width="1.4"/><path ${st('#f6f6f8', 1.6)} d="M43 83 Q50 81 55.4 85 L53 95 Z"/><path ${st('#f6f6f8', 1.6)} d="M77 83 Q70 81 64.6 85 L67 95 Z"/><rect x="36" y="113" width="18" height="6" rx="2.6" ${st('#f6f6f8', 1.4)}/><rect x="66" y="113" width="18" height="6" rx="2.6" ${st('#f6f6f8', 1.4)}/>`); break;      // Ash: blue jacket with white short sleeves, collar and hem, open over a black T-shirt
      case 'bare': o.push(torso(sk), `<path d="M52 96 Q56 99 59 96 M61 96 Q64 99 68 96 M55 104 L65 104" fill="none" stroke="${shade(sk, -.25)}" stroke-width="1.3" stroke-linecap="round"/>`); if (s.belt !== 'none') o.push(`<rect x="35" y="111" width="50" height="7" rx="3.4" ${st(s.belt || c1, 1.8)}/>` + (s.buckle ? `<rect x="54" y="109.6" width="12" height="9.8" rx="2" ${st('#f0c24e', 1.3)}/><text x="60" y="117.6" font-size="8" font-weight="900" text-anchor="middle" fill="#5a3a10" font-family="system-ui, sans-serif">${esc(s.buckle)}</text>` : '')); break;      // shirtless, shorts and a belt (Ace, Chopper)
      case 'overalls': o.push(torso(sk), `<path ${st(c1)} d="M43 97 L77 97 L80 120 Q60 124 40 120 Z"/><path d="M45 98 L41 86 M75 98 L79 86" stroke="${line(c1)}" stroke-width="5.6" stroke-linecap="round"/><path d="M45 98 L41 86 M75 98 L79 86" stroke="${c1}" stroke-width="3.4" stroke-linecap="round"/><circle cx="46" cy="99.6" r="1.8" fill="#f0c24e"/><circle cx="74" cy="99.6" r="1.8" fill="#f0c24e"/><rect x="53" y="102" width="14" height="9" rx="2" fill="none" stroke="${line(c1)}" stroke-width="1.2" opacity=".6"/>`); break;      // dungarees over a bare chest (Usopp)
      case 'hawaiian': { const pr = s.print || '#8ad83a', palm = (x, y) => `<path d="M${x} ${y + 5} L${x} ${y} M${x} ${y} Q${x - 4} ${y - 3} ${x - 6} ${y} M${x} ${y} Q${x + 4} ${y - 3} ${x + 6} ${y} M${x} ${y} L${x - 2} ${y - 5} M${x} ${y} L${x + 2} ${y - 5}" fill="none" stroke="${pr}" stroke-width="1.5" stroke-linecap="round"/>`;
        o.push(torso(sk), `<path d="M52 98 Q56 101 59 98 M61 98 Q64 101 68 98 M55 106 L65 106" fill="none" stroke="${shade(sk, -.25)}" stroke-width="1.3" stroke-linecap="round"/><path ${st(c1)} d="M35 88 Q45 82 53 84 L51 121 L34 120 Z"/><path ${st(c1)} d="M85 88 Q75 82 67 84 L69 121 L86 120 Z"/>`, palm(42, 98), palm(44, 113), palm(78, 99), palm(76, 114)); break; }      // open Aloha shirt with palm trees over a bare chest, swim briefs (Franky)
      case 'flak': o.push(torso(c2), `<path ${st(c1)} d="M38 88 Q60 84 82 88 L83 119 Q60 123 37 119 Z"/><path ${st(c1, 2.2)} d="M42 82 Q60 90 78 82 L80 90 Q60 98 40 90 Z"/><rect x="40" y="99" width="12" height="9" rx="1.6" ${st(shade(c1, -.1), 1.4)}/><rect x="68" y="99" width="12" height="9" rx="1.6" ${st(shade(c1, -.1), 1.4)}/><path d="M60 92 L60 120" stroke="${line(c1)}" stroke-width="1.4" opacity=".6"/>`); break;      // padded flak vest over long sleeves (Kakashi, Brock)
      case 'cloak': { const puffs = [[-5, 1.5, 4.6], [0, -1.6, 5.6], [5.4, 1.4, 4.4]], cloud = (x, y) => puffs.map(([dx, dy, r]) => `<circle cx="${x + dx}" cy="${y + dy}" r="${r + 1.6}" fill="#f6f6f6"/>`).join('') + puffs.map(([dx, dy, r]) => `<circle cx="${x + dx}" cy="${y + dy}" r="${r}" fill="${c2}"/>`).join('');
        o.push(torso(c1, 'M37 88 Q60 82 83 88 L88 134 L32 134 Z'), cloud(46, 100), cloud(73, 113), cloud(49, 126), `<path ${st(c1, 2.4)} d="M39 79 Q60 89 81 79 L83 93 Q60 101 37 93 Z"/><path d="M60 92 L60 133" stroke="${shade(c1, .25)}" stroke-width="1.2"/>`); break; }      // Akatsuki cloak: black, red clouds outlined in white, high collar (Itachi)
      case 'saiyan': o.push(torso(c1), `<path ${st('#f6f6f6')} d="M38 89 Q60 84 82 89 L82 109 Q60 114 38 109 Z"/><path ${st('#e8c03a', 1.6)} d="M38 89 Q40 81 50 83 L52 90 Q44 92 38 89 Z"/><path ${st('#e8c03a', 1.6)} d="M82 89 Q80 81 70 83 L68 90 Q76 92 82 89 Z"/><path d="M42 101 Q60 105 78 101" fill="none" stroke="#b8bccc" stroke-width="1.3"/>`); break;      // Saiyan battle armour over a blue bodysuit, white gloves and boots (Vegeta)
      case 'skirt': o.push(torso(c1, 'M39 88 Q60 82 81 88 L83 112 Q60 116 37 112 Z'), s.stripe ? `<path d="M39 94 Q60 90 81 94 M38.6 101 Q60 97 81.4 101 M38 108 Q60 104 82 108" fill="none" stroke="${s.stripe}" stroke-width="3"/>` : '', `<path ${st(c2)} d="M37 107 L83 107 L90 126 Q60 131 30 126 Z"/>`); break;      // striped top and miniskirt (Nami)
      case 'shirt': o.push(torso(c1), `<path ${st('#f6f6f6', 1.5)} d="M52 84 L60 91 L68 84 L66 81 L54 81 Z"/>`); break;
      default: o.push(torso(c1), `<path d="M60 86 L60 121" stroke="${shade(c1, -.3)}" stroke-width="1.8"/><path ${st('#f6f6f6', 1.5)} d="M52 85 L60 93 L68 85 Z"/>`);
    }
    const W = s.armed && PZ ? weaponOf(s) : null;      // the special move uses the weapon: it is in the hand (both hands for twin blades)
    if (!gloves) o.push(arm(32.5, PZ ? PZ.aL : -armA, W === 'twin' || W === 'three' ? held(W, 32.5, s) : ''), arm(87.5, PZ ? PZ.aR : armA, W ? held(W, 87.5, s, true) : ''));
    o.push(`<ellipse cx="60" cy="88" rx="15" ry="4" fill="#000" opacity=".16"/>`);      // the head's soft shadow on the chest
    if (ex.includes('emblem')) o.push(`<circle cx="71" cy="97" r="6" fill="#fff" stroke="${line(c1)}" stroke-width="1.4"/><text x="71" y="100.2" font-size="8" font-weight="900" text-anchor="middle" fill="#1a1222" font-family="'Hiragino Sans', sans-serif">${esc(s.emblem || '武')}</text>`);
    if (ex.includes('necklace')) for (let i = 0; i <= 10; i++) { const a = Math.PI * (.12 + .76 * i / 10); o.push(`<circle cx="${(60 - Math.cos(a) * 15).toFixed(1)}" cy="${(85 + Math.sin(a) * 10).toFixed(1)}" r="2.1" fill="#d8282e" stroke="#6a1018" stroke-width=".8"/>`); }      // Ace's red bead necklace
    if (ex.includes('chain')) o.push(`<path d="M45 86 Q60 104 75 86" fill="none" stroke="#8a6a1a" stroke-width="3.6"/><path d="M45 86 Q60 104 75 86" fill="none" stroke="#f6d04a" stroke-width="2" stroke-dasharray="2.4 1.2"/>`);      // Franky's gold chain
    if (ex.includes('tie')) o.push(`<path ${st('#22222e', 1.2)} d="M58.2 86 L61.8 86 L63.4 106 L60 110 L56.6 106 Z"/>`);
    if (gloves) { const g = (x, y) => `<ellipse cx="${x}" cy="${y}" rx="9.6" ry="10.4" ${st(c1)}/><path d="M${x - 5} ${y - 4.6} Q${x - 1} ${y - 8.4} ${x + 3.4} ${y - 6}" fill="none" stroke="#fff" stroke-width="2.2" opacity=".65" stroke-linecap="round"/><rect x="${x - 7}" y="${y + 7.4}" width="14" height="5.4" rx="2.2" ${st('#f6f6f6', 1.4)}/>`; const bob = step * 2; if (PZ && PZ.aR < -140) o.push(g(44, 72), g(76, 66)); else if (PZ && PZ.aR < -60) o.push(g(46, 101), g(98, 92)); else o.push(g(48, 99 + bob), g(72, 96 - bob)); }      // gloves follow the pose: up, or one jab out front
    return o.join(''); }

  /* ---------- the whole character ---------- */

  /* weapons (Cory, 11 Dec 2026): anyone who fights with a weapon carries it on their back, and holds it in their hand when their special move uses it.
     weaponOf(spec) → 'sword' | 'greatsword' | 'twin' | 'three' | 'staff' | 'hammer' | 'slingshot' | 'chainsaw' | null */
  const WEAPONS = { Zoro: 'three', Inosuke: 'twin', Mikasa: 'twin', Levi: 'twin', Thorfinn: 'twin', Ichigo: 'greatsword', Asta: 'greatsword', Guts: 'greatsword', Inuyasha: 'greatsword',
    Nami: 'staff', Frieren: 'staff', Nobara: 'hammer', Power: 'hammer', Usopp: 'slingshot', Denji: 'chainsaw', Sasuke: 'sword', Trunks: 'sword', Kirito: 'sword', Gintoki: 'sword', Kenshin: 'sword', Meliodas: 'sword', Brook: 'sword' };
  const PAD = 48;
  const weaponOf = s => !s || s.img ? null : s.weapon || WEAPONS[s.name] || ((s.extras || []).includes('sword') ? 'sword' : null);
  const WCOL = { Nami: ['#5ab0ff', '#ffe85a'], Frieren: ['#f2ead0', '#d0303a'], Power: ['#c8202a', '#8a1018'], Nobara: ['#8a5a3a', '#7a8090'] };
  const INK = 'stroke="#4a2c1a" stroke-linejoin="round"';
  /* held in the hand: drawn in the arm's own frame (the hand is at sx,119.4 and the arm points down +y), so it turns with the arm */
  function held(w, sx, s, main) { const blade = (wd, L, col) => `<path fill="${col || '#eef2f8'}" ${INK} stroke-width="1.5" d="M${sx - wd / 2} 127 L${sx - wd / 2 - .3} ${127 + L} Q${sx} ${127 + L + wd * 1.6} ${sx + wd / 2 + .3} ${127 + L} L${sx + wd / 2} 127 Z"/><path d="M${sx + wd / 4} 130 L${sx + wd / 4} ${125 + L}" stroke="#ffffff" stroke-width="1.1" opacity=".8"/>`,
      grip = (L, col) => `<rect x="${sx - 2.4}" y="${121 - L}" width="4.8" height="${L + 4}" rx="1.8" fill="${col || '#2e2e3a'}" ${INK} stroke-width="1.3"/>`, guard = col => `<rect x="${sx - 6.4}" y="123.6" width="12.8" height="3.6" rx="1.6" fill="${col || '#e0c070'}" ${INK} stroke-width="1.3"/>`;
    const [p1, p2] = WCOL[s.name] || [];
    switch (w) {
      case 'greatsword': return grip(8) + guard('#7a7a88') + blade(11, 62, '#d8dde6');
      case 'sword': case 'twin': case 'three': return grip(8) + guard() + blade(w === 'twin' ? 4 : 4.6, w === 'twin' ? 40 : 52);
      case 'staff': return `<rect x="${sx - 2.2}" y="70" width="4.4" height="98" rx="2" fill="${p1 || '#8a5a32'}" ${INK} stroke-width="1.4"/><circle cx="${sx}" cy="172" r="6.4" fill="${p2 || s.aura || '#7ad0ff'}" ${INK} stroke-width="1.4"/><circle cx="${sx - 1.8}" cy="170" r="1.8" fill="#fff" opacity=".85"/>`;
      case 'hammer': return `<rect x="${sx - 2.2}" y="110" width="4.4" height="44" rx="1.8" fill="${p1 || '#8a5a3a'}" ${INK} stroke-width="1.4"/><rect x="${sx - 13}" y="150" width="26" height="15" rx="3" fill="${p2 || '#7a8090'}" ${INK} stroke-width="1.6"/>`;
      case 'slingshot': return `<rect x="${sx - 2}" y="118" width="4" height="18" rx="1.6" fill="#8a5a32" ${INK} stroke-width="1.3"/><path d="M${sx} 134 L${sx - 8} 148 M${sx} 134 L${sx + 8} 148" stroke="#4a2c1a" stroke-width="5" stroke-linecap="round"/><path d="M${sx} 134 L${sx - 8} 148 M${sx} 134 L${sx + 8} 148" stroke="#a8743a" stroke-width="3" stroke-linecap="round"/><path d="M${sx - 8} 148 Q${sx} 156 ${sx + 8} 148" fill="none" stroke="#c83a3a" stroke-width="1.6"/>`;
      case 'chainsaw': return `<rect x="${sx - 6}" y="112" width="12" height="16" rx="3" fill="#ff8a2a" ${INK} stroke-width="1.5"/><rect x="${sx - 4.6}" y="127" width="9.2" height="44" rx="4.4" fill="#c8ccd6" ${INK} stroke-width="1.5"/><path d="M${sx - 4.6} 132 ${Array.from({ length: 9 }, (_, i) => `L${sx - 7.4} ${134 + i * 4.4} L${sx - 4.6} ${136 + i * 4.4}`).join(' ')} M${sx + 4.6} 132 ${Array.from({ length: 9 }, (_, i) => `L${sx + 7.4} ${134 + i * 4.4} L${sx + 4.6} ${136 + i * 4.4}`).join(' ')}" fill="none" stroke="#4a2c1a" stroke-width="1.2"/>`;
    } return ''; }
  /* carried on the back while walking */
  function onBack(w, s) { const [p1, p2] = WCOL[s.name] || [];      // slung diagonally behind the body: the tip shows past one hip, the hilt over the other shoulder
    const sheath = (x1, y1, x2, y2, wd, col, hilt) => { const dx = x2 - x1, dy = y2 - y1, n = Math.hypot(dx, dy), ux = dx / n, uy = dy / n, gx = x2 - ux * 15, gy = y2 - uy * 15;
      return `<path d="M${x1} ${y1} L${gx} ${gy}" stroke="#4a2c1a" stroke-width="${wd + 3.2}" stroke-linecap="round"/><path d="M${x1} ${y1} L${gx} ${gy}" stroke="${col}" stroke-width="${wd}" stroke-linecap="round"/>`
        + `<path d="M${gx - uy * 7} ${gy + ux * 7} L${gx + uy * 7} ${gy - ux * 7}" stroke="#4a2c1a" stroke-width="5.6" stroke-linecap="round"/><path d="M${gx - uy * 6} ${gy + ux * 6} L${gx + uy * 6} ${gy - ux * 6}" stroke="#e0c070" stroke-width="3" stroke-linecap="round"/>`
        + `<path d="M${gx + ux * 3} ${gy + uy * 3} L${x2} ${y2}" stroke="#4a2c1a" stroke-width="6.6" stroke-linecap="round"/><path d="M${gx + ux * 3} ${gy + uy * 3} L${x2} ${y2}" stroke="${hilt || '#2e2e3a'}" stroke-width="4" stroke-linecap="round"/>`; };
    switch (w) {
      case 'sword': return sheath(22, 150, 116, 80, 5, '#2e2e3a');
      case 'greatsword': return sheath(18, 152, 118, 78, 11, '#c8ced8', '#3a3a48');
      case 'twin': return sheath(22, 150, 116, 80, 4.4, '#3a3a48') + sheath(98, 150, 4, 80, 4.4, '#3a3a48');
      case 'three': return sheath(22, 150, 116, 80, 4.6, '#2e2e3a') + sheath(98, 150, 4, 80, 4.6, '#f2f2f6', '#2e2e3a') + sheath(30, 156, 120, 96, 4.6, '#c8282e');
      case 'staff': return `<path d="M20 152 L110 40" stroke="#4a2c1a" stroke-width="6.6" stroke-linecap="round"/><path d="M20 152 L110 40" stroke="${p1 || '#8a5a32'}" stroke-width="4" stroke-linecap="round"/><circle cx="111" cy="38" r="6.4" fill="${p2 || s.aura || '#7ad0ff'}" ${INK} stroke-width="1.5"/>`;
      case 'hammer': return `<path d="M28 146 L106 86" stroke="#4a2c1a" stroke-width="6.4" stroke-linecap="round"/><path d="M28 146 L106 86" stroke="${p1 || '#8a5a3a'}" stroke-width="3.8" stroke-linecap="round"/><rect x="96" y="70" width="26" height="15" rx="3" transform="rotate(-37 109 78)" fill="${p2 || '#7a8090'}" ${INK} stroke-width="1.6"/>`;
    } return ''; }
  const GIRLS = new Set(['Sakura', 'Nami', 'Nobara', 'Nezuko', 'Uraraka', 'Rukia', 'Mikasa', 'Power', 'Erza', 'Cha Hae-in', 'Misty', 'Frieren', 'Usagi']);
  const isGirl = s => s.girl != null ? !!s.girl : GIRLS.has(s.name) && s.anime !== 'Wind Breaker';      // girls are drawn slimmer than the boys (Cory, 11 Dec 2026)
  const IMG = (n, f) => 'worlds/tokyo-world/sprites/' + n + '-' + (f === 'a' || f === 'b' ? f : 'stand') + '.png';      // painted image characters (Cory, 11 Dec 2026): original designs, keyed PNGs in sprites/
  /* animal sidekicks (Cory's Jam e00b24b1, 24 Dec 2026: "you can add animals too… like Momo"): a small round chibi pet sitting at the feet line, same box as everyone else.
     spec.beast = squirrel | dog | corgi | cat | pig | bird | pika; c1 = fur, c2 = belly + muzzle; extras: wings, collar, crescent; fly = floats. */
  const BEASTS = { squirrel: 'Flying squirrel', dog: 'Dog', corgi: 'Corgi', cat: 'Cat', pig: 'Pig', bird: 'Bird', pika: 'Electric mouse' };
  function beast(spec, size, frame) {
    const s = Object.assign({ beast: 'dog', c1: '#c8a07a', c2: '#f6ead8', eyes: '#2a1a14', extras: [] }, spec), k = s.beast, ex = s.extras || [], ink = '#3a2214', st2 = (f, w) => `fill="${f}" stroke="${ink}" stroke-width="${w || 2.2}" stroke-linejoin="round"`;
    const bob = frame === 'a' ? -2.5 : frame === 'b' ? 1.5 : POSES[frame] ? -10 : 0, wag = frame === 'a' ? 8 : frame === 'b' ? -8 : 0, hy = 104 + bob, by = 145 + bob, out = [];
    if (k === 'squirrel') out.push(`<path ${st2(s.c1)} transform="rotate(${wag} 82 150)" d="M78 156 Q112 160 110 124 Q108 96 90 104 Q100 118 92 132 Q86 146 76 146 Z"/><path d="M96 112 Q103 124 96 138" fill="none" stroke="${shade(s.c1, -.25)}" stroke-width="2"/>`);
    if (k === 'cat') out.push(`<path d="M80 158 Q108 154 104 128 Q102 118 96 120" fill="none" stroke="${ink}" stroke-width="9.6" stroke-linecap="round" transform="rotate(${wag} 80 158)"/><path d="M80 158 Q108 154 104 128 Q102 118 96 120" fill="none" stroke="${s.c1}" stroke-width="6" stroke-linecap="round" transform="rotate(${wag} 80 158)"/>`);
    if (k === 'dog') out.push(`<path ${st2(s.c1)} transform="rotate(${wag} 80 152)" d="M78 152 Q98 140 100 122 Q104 134 84 160 Z"/>`);
    if (k === 'pig') out.push(`<path d="M80 152 q10 -2 8 -8 q-2 -5 -6 -1 q-3 4 3 6" fill="none" stroke="${shade(s.c1, -.3)}" stroke-width="2.4" stroke-linecap="round"/>`);
    if (k === 'bird') out.push(`<path ${st2(shade(s.c1, -.15))} d="M74 158 L98 166 L96 156 L102 152 Z"/>`);
    if (k === 'pika') out.push(`<path ${st2('#ffd83a')} transform="rotate(${wag / 2} 80 150)" d="M78 154 L92 144 L86 140 L102 124 L96 120 L110 100 L84 126 L90 130 L74 146 Z"/><path fill="#8a5a2a" d="M78 154 L74 146 L80 148 Z"/>`);
    if (ex.includes('wings')) { const f = frame === 'a' ? -14 : frame === 'b' ? 10 : 0; out.push([[34, -1], [86, 1]].map(([x, d]) => `<path ${st2('#fbfbff', 1.8)} transform="rotate(${f * d} ${x} 132)" d="M${x} 132 Q${x - d * 30} 104 ${x - d * 36} 124 Q${x - d * 26} 126 ${x - d * 30} 138 Q${x - d * 16} 136 ${x} 142 Z"/>`).join('')); }
    if (k === 'squirrel') out.push(`<path ${st2(s.c1, 2)} d="M40 132 Q22 146 30 162 L46 156 Z M80 132 Q98 146 90 162 L74 156 Z"/>`);      // the gliding flaps between front and back paws
    out.push(`<ellipse cx="60" cy="${by}" rx="${k === 'pig' ? 25 : 21}" ry="20" ${st2(s.c1)}/><ellipse cx="60" cy="${by + 4}" rx="12" ry="13" fill="${s.c2}" opacity=".95"/>`);
    out.push(`<ellipse cx="49" cy="${by + 18}" rx="7" ry="4.4" ${st2(s.c1, 1.8)}/><ellipse cx="71" cy="${by + 18}" rx="7" ry="4.4" ${st2(s.c1, 1.8)}/>`);
    if (ex.includes('collar')) out.push(`<path d="M44 ${by - 14} Q60 ${by - 6} 76 ${by - 14}" fill="none" stroke="${s.collar || '#d02a30'}" stroke-width="4.4" stroke-linecap="round"/><circle cx="60" cy="${by - 8}" r="3.4" fill="#f6cf56" stroke="${ink}" stroke-width="1.2"/>`);
    const E = { cat: `M34 ${hy - 14} L32 ${hy - 40} L52 ${hy - 26} Z M86 ${hy - 14} L88 ${hy - 40} L68 ${hy - 26} Z`, corgi: `M34 ${hy - 12} L28 ${hy - 46} L54 ${hy - 26} Z M86 ${hy - 12} L92 ${hy - 46} L66 ${hy - 26} Z`, pig: `M38 ${hy - 18} L34 ${hy - 36} L52 ${hy - 26} Z M82 ${hy - 18} L86 ${hy - 36} L68 ${hy - 26} Z`,
      squirrel: `M36 ${hy - 16} Q30 ${hy - 36} 46 ${hy - 28} Z M84 ${hy - 16} Q90 ${hy - 36} 74 ${hy - 28} Z`, pika: `M38 ${hy - 18} L22 ${hy - 56} L52 ${hy - 26} Z M82 ${hy - 18} L98 ${hy - 56} L68 ${hy - 26} Z` }[k];
    if (E) out.push(`<path ${st2(s.c1)} d="${E}"/>`);
    if (k === 'pika') out.push(`<path fill="#22222a" d="M22 ${hy - 56} L28 ${hy - 42} L31 ${hy - 46} Z M98 ${hy - 56} L92 ${hy - 42} L89 ${hy - 46} Z"/>`);
    out.push(`<ellipse cx="60" cy="${hy}" rx="${k === 'bird' ? 24 : 28}" ry="${k === 'bird' ? 24 : 25}" ${st2(s.c1)}/>`);
    if (k === 'dog') out.push(`<path ${st2(shade(s.c1, -.22))} d="M35 ${hy - 16} Q22 ${hy - 10} 26 ${hy + 12} Q34 ${hy + 10} 38 ${hy - 4} Z M85 ${hy - 16} Q98 ${hy - 10} 94 ${hy + 12} Q86 ${hy + 10} 82 ${hy - 4} Z"/>`);      // floppy ears
    if (ex.includes('crescent')) out.push(`<path d="M56 ${hy - 20} A6 6 0 1 0 64 ${hy - 14} A4.6 4.6 0 1 1 56 ${hy - 20} Z" fill="#f6cf56" stroke="#8a6a1a" stroke-width=".8"/>`);      // Luna and Artemis: the moon on the forehead
    if (s.mark) out.push(`<path d="M44 ${hy - 22} Q60 ${hy - 30} 76 ${hy - 22} Q60 ${hy - 16} 44 ${hy - 22} Z" fill="${s.mark}" opacity=".9"/>`);
    const muz = { dog: 1, corgi: 1, pig: 1, squirrel: 1 }[k];
    if (muz) out.push(`<ellipse cx="60" cy="${hy + 10}" rx="${k === 'pig' ? 11 : 12}" ry="${k === 'pig' ? 8 : 9}" fill="${k === 'pig' ? shade(s.c1, .18) : s.c2}" stroke="${k === 'pig' ? ink : 'none'}" stroke-width="1.6"/>`);
    if (k === 'pig') out.push(`<ellipse cx="56" cy="${hy + 10}" rx="1.8" ry="2.6" fill="${ink}"/><ellipse cx="64" cy="${hy + 10}" rx="1.8" ry="2.6" fill="${ink}"/>`);
    else if (k === 'bird') out.push(`<path ${st2('#f6b02a', 1.6)} d="M54 ${hy + 4} L60 ${hy + 16} L66 ${hy + 4} Z"/>`);
    else out.push(`<ellipse cx="60" cy="${hy + 5}" rx="${k === 'cat' || k === 'pika' ? 2.2 : 3.6}" ry="${k === 'cat' || k === 'pika' ? 1.6 : 2.6}" fill="${ink}"/><path d="M55 ${hy + 10} Q60 ${hy + 14} 60 ${hy + 8} Q60 ${hy + 14} 65 ${hy + 10}" fill="none" stroke="${ink}" stroke-width="1.5" stroke-linecap="round"/>`);
    if (k === 'cat') out.push(`<path d="M30 ${hy + 4} L44 ${hy + 6} M30 ${hy + 10} L44 ${hy + 9} M90 ${hy + 4} L76 ${hy + 6} M90 ${hy + 10} L76 ${hy + 9}" stroke="${ink}" stroke-width="1" opacity=".6"/>`);
    if (k === 'pika') out.push(`<circle cx="38" cy="${hy + 8}" r="5" fill="#f04a3a"/><circle cx="82" cy="${hy + 8}" r="5" fill="#f04a3a"/>`);
    else out.push(`<ellipse cx="40" cy="${hy + 8}" rx="5" ry="3" fill="#ff7a8a" opacity=".4"/><ellipse cx="80" cy="${hy + 8}" rx="5" ry="3" fill="#ff7a8a" opacity=".4"/>`);
    out.push(frame === 'blink' ? `<path d="M42 ${hy - 3} Q48 ${hy + 1} 54 ${hy - 3} M66 ${hy - 3} Q72 ${hy + 1} 78 ${hy - 3}" fill="none" stroke="${ink}" stroke-width="2.2" stroke-linecap="round"/>`
      : [48, 72].map(x => `<ellipse cx="${x}" cy="${hy - 3}" rx="6" ry="7.4" fill="${s.eyes}"/><circle cx="${x - 2}" cy="${hy - 6}" r="2.4" fill="#fff"/><circle cx="${x + 2.2}" cy="${hy - 0.6}" r="1.1" fill="#fff" opacity=".8"/>`).join(''));
    const DEFS = `<filter id="tksoft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.6"/></filter>` + VINYL;
    const inner = `<ellipse cx="60" cy="167" rx="22" ry="4" fill="#3a2a20" opacity=".2" filter="url(#tksoft)"/><g filter="url(#tkvinyl)">${soft(out.join(''))}</g>`, w = size || 120, h = Math.round(w * 188 / 136);
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-8 -14 136 188" width="${w}" height="${h}"><defs>${DEFS}</defs>${inner}</svg>`; }
  function svg(spec, size, frame) { if (spec && spec.beast) return beast(spec, size, frame); if (spec && spec.img) { const w = size || 120, h = Math.round(w * 188 / 136); return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-8 -14 136 188" width="${w}" height="${h}"><image href="${IMG(spec.img, frame)}" x="-8" y="-14" width="136" height="188"/></svg>`; }
    const s = Object.assign({ hair: 'short', hairCol: '#222', eyes: '#222', skin: '#ffd9bd', outfit: 'jacket', c1: '#3a6aff', c2: '#1a1a22', extras: [], face: 'smile' }, spec), ex = s.extras || [], sk = s.skin, r = rand(hash(s.name + s.hair)), back = [], front = [];
    DEF = { tkblur: `<filter id="tkblur" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="1.3"/></filter>`, tksoft: `<filter id="tksoft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.6"/></filter>`, tkvinyl: VINYL };
    if (ex.includes('cape')) back.push(`<path ${st(s.cape || '#fafafa')} d="M34 84 Q10 122 12 158 Q60 164 108 158 Q110 122 86 84 Z"/>`);
    if (ex.includes('gourd')) back.push(`<circle cx="95" cy="114" r="20" ${st('#c8955a')}/><circle cx="99" cy="82" r="12.5" ${st('#c8955a')}/><path d="M84 99 Q96 104 108 96" fill="none" stroke="#8a5a2a" stroke-width="2.4"/><rect x="94" y="64" width="10" height="8" rx="2" ${st('#8a5a3a', 1.6)}/>`);      // Gaara's sand gourd on his back
    const WP = weaponOf(s), inHand = s.armed && POSES[frame];
    if (WP && !inHand) back.push(onBack(WP, s));
    if (WP === 'three' && inHand) front.push(`<path d="M30 77 L112 73" stroke="#4a2c1a" stroke-width="6.4" stroke-linecap="round"/><path d="M30 77 L112 73" stroke="#eef2f8" stroke-width="3.8" stroke-linecap="round"/><rect x="54" y="72" width="12" height="6" rx="2" fill="#2e2e3a" stroke="#4a2c1a" stroke-width="1.2"/>`);      // Zoro: the third sword in his teeth
    if (ex.includes('headband')) back.push(`<path ${st('#2b2624', 2)} d="M95 43 Q114 50 117 74 L109 76 Q107 56 93 50 Z"/><path ${st('#2b2624', 2)} d="M96 46 Q121 60 114 86 L107 82 Q112 62 94 51 Z"/>`);
    back.push(hairBack(s, r));
    const cid = 'tkc' + (hash(s.hair + s.skin) >>> 0).toString(36), fd = frontD(s);
    DEF[cid] = `<clipPath id="${cid}"><path d="${HEAD}"/></clipPath>`;
    const head = `<path ${st(sk)} d="${HEAD}"/><path ${st(sk, 2)} d="M23 58 Q15 57 16 65 Q18 71 25 69 Z"/><path ${st(sk, 2)} d="M97 58 Q105 57 104 65 Q102 71 95 69 Z"/>`
      + `<g clip-path="url(#${cid})"><ellipse cx="99" cy="66" rx="14" ry="24" fill="#e2866a" opacity=".22"/><ellipse cx="60" cy="93" rx="34" ry="8" fill="#e2866a" opacity=".2"/><ellipse cx="35" cy="57" rx="7" ry="9" fill="#fff" opacity=".22"/></g>`
      + (fd ? `<g clip-path="url(#${cid})"><path d="${fd}" fill="#f0a888" opacity=".45" transform="translate(0 5.5)"/></g>` : '');      // the soft shadow the fringe casts on the forehead
    if (ex.includes('earrings')) front.push(`<rect x="13" y="66" width="6" height="10" rx="1.4" fill="#fafafa" stroke="#5a3a3a" stroke-width="1.2"/><rect x="101" y="66" width="6" height="10" rx="1.4" fill="#fafafa" stroke="#5a3a3a" stroke-width="1.2"/>`);
    front.push(hairFront(s), ex.includes('skull') ? '' : brows(s));
    if (ex.includes('headband')) { DEF.tkplate = `<linearGradient id="tkplate" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4f6fa"/><stop offset=".5" stop-color="#c4ccd8"/><stop offset="1" stop-color="#8a94a4"/></linearGradient>`;
      front.push(`<path ${st('#2b2624')} d="M19 38 Q60 25 101 38 L101 49 Q60 36 19 49 Z"/><path fill="url(#tkplate)" stroke="#4a2c1a" stroke-width="2" stroke-linejoin="round" d="M38 31 Q60 27.4 82 31 L82 44 Q60 40.4 38 44 Z"/><circle cx="41.5" cy="34.5" r="1.1" fill="#5a6272"/><circle cx="78.5" cy="34.5" r="1.1" fill="#5a6272"/><circle cx="41.5" cy="40.5" r="1.1" fill="#5a6272"/><circle cx="78.5" cy="40.5" r="1.1" fill="#5a6272"/><circle cx="47" cy="34" r=".9" fill="#5a6272"/><circle cx="73" cy="34" r=".9" fill="#5a6272"/><path d="M56.6 35.6 Q63 33.6 63.4 37.6 Q63.4 40.8 59.2 39.8 Q57 38.8 59 37.2 M63.4 37.6 L67 36.4 M55 39 L54 37" fill="none" stroke="#3a4250" stroke-width="1.4" stroke-linecap="round"/>`); }
    if (ex.includes('tiara')) front.push(`<path d="M30 44 Q60 32 90 44" fill="none" stroke="#8a6a1a" stroke-width="4.4" stroke-linecap="round"/><path d="M30 44 Q60 32 90 44" fill="none" stroke="#f6d04a" stroke-width="2.6" stroke-linecap="round"/><path d="M53 38 L60 27 L67 38 Z" fill="#f6d04a" stroke="#8a6a1a" stroke-width="1.2"/><circle cx="60" cy="35" r="2.8" fill="#e0303e" stroke="#7a1a20" stroke-width=".8"/>`);
    if (ex.includes('strawhat')) front.push(`<ellipse cx="60" cy="26" rx="56" ry="12" ${st('#f6cf56')}/><path ${st('#f6cf56')} d="M31 26 Q30 -6 60 -6 Q90 -6 89 26 Z"/><path ${st('#e8333d', 1.6)} d="M31.4 17 L88.6 17 L89 25 L31 25 Z"/><path d="M16 28 Q60 37 104 28 M40 2 Q60 -4 80 2" fill="none" stroke="#c99a2a" stroke-width="1.3" opacity=".7"/>`);
    if (ex.includes('trainercap')) front.push(`<path ${st('#e0303e')} d="M23 42 Q20 3 60 3 Q100 3 97 42 Z"/><path ${st('#f6f6f8', 1.8)} d="M39 38 Q38 8 60 7 Q82 8 81 38 Z"/><path d="M53.4 29 A7.6 7.6 0 1 1 67.2 31.6" fill="none" stroke="#2fa24a" stroke-width="4.2" stroke-linecap="round"/><path d="M53.4 29 L53 33.6 L58 33.6" fill="none" stroke="#2fa24a" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"/><path ${st('#d02a36')} d="M17 41 Q60 30 103 41 L106 49 Q60 40 14 49 Z"/><path d="M24 40 Q60 31 96 40" fill="none" stroke="#fff" stroke-width="1.2" opacity=".35"/>`);      // Ash's cap: red with a white front panel and the green league mark, brim forward
    if (ex.includes('pikachu')) front.push(PIKA);      // Pikachu riding on his shoulder
    if (ex.includes('mask')) front.unshift(`<g clip-path="url(#${cid})"><path fill="#2a3450" stroke="#141a2a" stroke-width="2" d="M12 65 Q36 60 60 62.4 Q84 60 108 65 L108 100 L12 100 Z"/><path d="M56 67 Q60 63.6 64 67" fill="none" stroke="#141a2a" stroke-width="1.4" stroke-linecap="round"/></g>`);      // Kakashi's mask over his nose and mouth
    if (ex.includes('curlybrow')) front.push(`<path d="M50.6 49.4 q3.6 -1.8 2.4 -4.6 q-2.4 -1.6 -3.6 1.2 M69.4 49.4 q-3.6 -1.8 -2.4 -4.6 q2.4 -1.6 3.6 1.2" fill="none" stroke="${shade(s.hairCol, -.55)}" stroke-width="1.6" stroke-linecap="round"/>`);      // Sanji's curly eyebrows
    if (ex.includes('lovemark')) front.push(`<text x="79" y="47" font-size="9" font-weight="900" text-anchor="middle" fill="#c8282e" stroke="#fff4e8" stroke-width="2.2" paint-order="stroke" font-family="'Hiragino Sans', sans-serif">愛</text>`);      // Gaara's 'love' mark
    if (ex.includes('goggles')) front.push(`<path d="M20 36 Q60 22 100 36" fill="none" stroke="#5a3a22" stroke-width="5" stroke-linecap="round"/>` + [46, 74].map(x => `<circle cx="${x}" cy="30" r="8" fill="#a8d8f0" stroke="#4a3a2a" stroke-width="3"/><path d="M${x - 4} 27 Q${x - 1} 24 ${x + 2} 25" stroke="#fff" stroke-width="1.6" fill="none" stroke-linecap="round"/>`).join(''));      // Usopp's goggles up on his head
    if (ex.includes('shades')) front.push(`<path d="M44 22 Q60 18 76 22" fill="none" stroke="#2a2a32" stroke-width="2"/>` + [42, 78].map(x => `<rect x="${x - 9}" y="18" width="18" height="9.6" rx="4.6" fill="#2a2a3a" stroke="#101018" stroke-width="1.6"/><path d="M${x - 5} 20.6 L${x + 1} 20.6" stroke="#8ab0d0" stroke-width="1.4" stroke-linecap="round"/>`).join(''));      // sunglasses pushed up on the head (Robin, Franky)
    if (ex.includes('turban')) front.push(`<path ${st('#f6f6f6')} d="M20 52 Q14 6 60 4 Q106 6 100 52 Q60 36 20 52 Z"/><path d="M26 40 Q60 26 94 40" fill="none" stroke="#d0d0dc" stroke-width="1.6"/><ellipse cx="60" cy="6" rx="12" ry="6" ${st('#7a3aa8', 2)}/>`);      // Piccolo's turban
    if (ex.includes('scarf')) front.push(`<path ${st('#f6f6f6', 2.4)} d="M32 84 Q60 100 88 84 L90 95 Q60 110 30 95 Z"/><path ${st('#f6f6f6', 2.2)} d="M74 96 L86 122 L76 124 L68 99 Z"/><path d="M38 90 l3 3 l3 -3 M48 94 l3 3 l3 -3 M60 96 l3 3 l3 -3 M72 93 l3 3 l3 -3 M76 104 l3 3 l3 -3" fill="none" stroke="#b8bcc8" stroke-width="1.1"/>`);      // Natsu's scale-pattern scarf
    if (ex.includes('neckband')) { DEF.tkplate = DEF.tkplate || PLATE; front.push(`<path ${st('#2a3466', 2)} d="M34 85 Q60 98 86 85 L87 92 Q60 105 33 92 Z"/><path fill="url(#tkplate)" stroke="#4a2c1a" stroke-width="1.6" d="M51 90.6 Q60 92.4 69 90.6 L69 99 Q60 100.8 51 99 Z"/><path d="M57.4 94 Q62 92.6 62.4 95.4 Q62.4 97.6 59.4 96.9" fill="none" stroke="#3a4250" stroke-width="1.1" stroke-linecap="round"/>`); }      // Hinata wears her forehead protector round her neck
    if (ex.includes('cowboy')) front.push(`<ellipse cx="60" cy="27" rx="54" ry="11" ${st('#f08a2a')}/><path ${st('#f08a2a')} d="M30 27 Q27 -6 50 -4 Q60 4 70 -4 Q93 -6 90 27 Z"/><path d="M31 19 Q60 14 89 19" fill="none" stroke="#c8282e" stroke-width="4.6"/>` + [36, 42, 48, 54, 60, 66, 72, 78, 84].map(x => `<circle cx="${x}" cy="${(18.6 - Math.sin((x - 36) / 48 * Math.PI) * 2.4).toFixed(1)}" r="2.4" fill="#d8282e" stroke="#6a1018" stroke-width=".8"/>`).join('')
      + `<circle cx="47" cy="7" r="5" fill="#5ab0ff" stroke="#2a3a6a" stroke-width="1.2"/><path d="M44.8 5.6 L44.8 6.2 M49.2 5.6 L49.2 6.2 M44.6 9.8 Q47 7.8 49.4 9.8" stroke="#1a2440" stroke-width="1.2" stroke-linecap="round" fill="none"/><circle cx="73" cy="7" r="5" fill="#ffe08a" stroke="#6a4a10" stroke-width="1.2"/><path d="M70.8 5.6 L70.8 6.2 M75.2 5.6 L75.2 6.2 M70.6 8.4 Q73 10.6 75.4 8.4" stroke="#3a2a10" stroke-width="1.2" stroke-linecap="round" fill="none"/>`);      // Ace's orange cowboy hat: red bead band, a sad and a happy face badge
    if (ex.includes('antlers')) front.push(['#4a2c1a', '#a8784a'].map((c, i) => `<path d="M34 22 L16 2 M24 12 L26 -6 M20 7 L6 8 M86 22 L104 2 M96 12 L94 -6 M100 7 L114 8" fill="none" stroke="${c}" stroke-width="${i ? 3.8 : 6.4}" stroke-linecap="round"/>`).join(''));      // Chopper's antlers
    if (ex.includes('chopperhat')) front.push(`<path ${st('#f28ab4')} d="M33 34 L36 -4 Q60 -10 84 -4 L87 34 Z"/><ellipse cx="60" cy="34" rx="40" ry="8" ${st('#f28ab4')}/><path d="M36 22 Q60 18 84 22" fill="none" stroke="#c8507a" stroke-width="3"/><path d="M53 2 L67 14 M67 2 L53 14" stroke="#fafafa" stroke-width="4" stroke-linecap="round"/>`);      // Chopper's pink top hat with the white cross
    if (ex.includes('tophat')) front.push(`<ellipse cx="62" cy="4" rx="30" ry="5.4" ${st('#22222a')}/><path ${st('#22222a')} d="M44 4 L46 -13 L78 -13 L80 4 Z"/><path d="M45 0 L79 0" stroke="#7a3a4a" stroke-width="3"/>`);      // Brook's top hat perched on the afro
    const inner = `<ellipse cx="60" cy="167" rx="30" ry="5" fill="#3a2a20" opacity=".2" filter="url(#tksoft)"/><g filter="url(#tkvinyl)">` + soft(back.join('') + `<g transform="translate(60 84) scale(${isGirl(s) ? .86 : 1.1} 1.44) translate(-60 -84)">` + body(s, frame) + '</g>' + AO + head + face(s, frame === 'blink') + front.join('')) + '</g>', defs = Object.values(DEF).join(''); DEF = null;
    const w = size || 120, h = Math.round(w * 188 / 136), pad = inHand ? PAD : 0;      // a weapon held out needs room around the body: the box grows by PAD on every side (tokyo.js draws it bigger to match)
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-8 - pad} ${-14 - pad} ${136 + pad * 2} ${188 + pad * 2}" width="${Math.round(w * (136 + pad * 2) / 136)}" height="${Math.round(h * (188 + pad * 2) / 188)}"><defs>${defs}</defs>${inner}</svg>`; }
  /* v6 soft 3D (Cory's Jam bb06cd9e, 15 Dec 2026: 'like this cat… very clean, new art style'): a glossy vinyl-toy sheen lit from the top left over every shape,
     a soft contact shadow where the head sits on the body, and every hard-coded dark ink line thinned and faded so nothing reads as an old 2D outline. */
  const VINYL = `<filter id="tkvinyl" x="-10%" y="-10%" width="120%" height="120%" color-interpolation-filters="sRGB"><feGaussianBlur in="SourceAlpha" stdDeviation="2.2" result="b"/><feSpecularLighting in="b" surfaceScale="3.2" specularConstant=".55" specularExponent="22" lighting-color="#ffffff" result="sp"><feDistantLight azimuth="225" elevation="48"/></feSpecularLighting><feComposite in="sp" in2="SourceAlpha" operator="in" result="spi"/><feComposite in="SourceGraphic" in2="spi" operator="arithmetic" k1="0" k2="1" k3=".5" k4="0"/></filter>`;
  const AO = `<ellipse cx="60" cy="89" rx="24" ry="4.5" fill="#2a1a14" opacity=".14" filter="url(#tksoft)"/>`;
  const SOFTINK = /stroke="#(4a2c1a|3a2214|1e120c|160d08|2a1610|100a0e|141a2a|101018|1a2440|3a2a10|6a1018|6a4a10|8a6a1a|5a3a3a|4a3a2a|3a4250|3a2a20)" stroke-width="([\d.]+)"/g;
  const soft = h => h.replace(SOFTINK, (m, c, w) => `stroke="#${c}" stroke-opacity=".55" stroke-width="${(+w * .6).toFixed(2)}"`);
  const PLATE = `<linearGradient id="tkplate" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4f6fa"/><stop offset=".5" stop-color="#c4ccd8"/><stop offset="1" stop-color="#8a94a4"/></linearGradient>`;
  const PIKA = `<g transform="translate(-6 -2)">`
    + `<path fill="#ffd83a" stroke="#6a4a10" stroke-width="1.6" stroke-linejoin="round" d="M14 92 L4 84 L9 82 L1 72 L7 71 L0 60 L13 70 L9 72 L17 80 L13 82 L19 88 Z"/><path fill="#8a5a2a" d="M14 92 L11 89 L17 87 L19 88 Z"/>`      // the lightning tail
    + `<ellipse cx="28" cy="88" rx="10.5" ry="9.4" fill="#ffd83a" stroke="#6a4a10" stroke-width="1.6"/>`
    + `<path fill="#ffd83a" stroke="#6a4a10" stroke-width="1.6" stroke-linejoin="round" d="M20 68 L11 48 L24 63 Z"/><path fill="#22222a" d="M11 48 L15.4 52.6 L13.6 54.4 Z"/>`
    + `<path fill="#ffd83a" stroke="#6a4a10" stroke-width="1.6" stroke-linejoin="round" d="M32 63 L44 47 L37 68 Z"/><path fill="#22222a" d="M44 47 L42.4 53 L40.4 51.6 Z"/>`
    + `<ellipse cx="28" cy="72" rx="12" ry="10.4" fill="#ffd83a" stroke="#6a4a10" stroke-width="1.6"/>`
    + `<circle cx="23.4" cy="70.6" r="2.1" fill="#22222a"/><circle cx="32.6" cy="70.6" r="2.1" fill="#22222a"/><circle cx="24" cy="69.8" r=".8" fill="#fff"/><circle cx="33.2" cy="69.8" r=".8" fill="#fff"/>`
    + `<circle cx="19.4" cy="75.6" r="2.7" fill="#f04a3a"/><circle cx="36.6" cy="75.6" r="2.7" fill="#f04a3a"/><path d="M27 74 L28 75 L29 74 M25.6 76 Q28 78.6 30.4 76" fill="none" stroke="#3a2a10" stroke-width="1" stroke-linecap="round"/>`
    + `<ellipse cx="22.6" cy="93" rx="3.4" ry="2.2" fill="#ffd83a" stroke="#6a4a10" stroke-width="1.2"/><ellipse cx="33.4" cy="93" rx="3.4" ry="2.2" fill="#ffd83a" stroke="#6a4a10" stroke-width="1.2"/></g>`;
  /* a head crop, for the chat's icon in the panel and notes */
  function icon(spec) { return svg(spec).replace(/viewBox="[^"]*"/, spec && spec.beast ? 'viewBox="14 58 92 92"' : 'viewBox="12 4 96 96"').replace(/width="\d+" height="\d+"/, 'width="28" height="28"'); }

  /* ---------- just the anime's name: its main character, already designed ---------- */
  const K = (aliases, name, anime, hair, hairCol, eyes, outfit, c1, c2, extras, face, aura, skin) => ({ aliases, spec: { name, anime, hair, hairCol, eyes, skin: skin || '#ffd9bd', outfit, c1, c2, extras, face, aura } });
  const P = n => PRESETS.find(p => p.name === n);
  const KNOWN = [
    { aliases: ['dragon ball', 'dragonball', 'dbz', 'dragon ball z', 'dragon ball super', 'dragon ball gt', 'dragon ball daima'], spec: STARTERS[0] },
    { aliases: ['naruto', 'naruto shippuden', 'shippuden'], spec: STARTERS[1] },
    { aliases: ['one piece'], spec: STARTERS[2] },
    { aliases: ['jujutsu kaisen', 'jjk'], spec: STARTERS[3] },
    { aliases: ['tokyo revengers'], spec: STARTERS[4] },
    { aliases: ['hajime no ippo', 'ippo', 'fighting spirit'], spec: STARTERS[5] },
    { aliases: ['originals', 'original', 'my characters', 'painted', 'painted originals'], spec: { name: 'Sora', anime: 'Originals', img: 'sora', fly: true, hair: 'messy', hairCol: '#f2f2f6', eyes: '#4ab0e8', skin: '#ffdcc0', outfit: 'gi', c1: '#3aa8a0', c2: '#efe4c8', extras: [], face: 'grin', aura: '#bfe8ff' } },
    { aliases: ['bleach'], spec: P('Ichigo') }, { aliases: ['demon slayer', 'kimetsu no yaiba'], spec: P('Tanjiro') }, { aliases: ['my hero academia', 'boku no hero academia', 'mha', 'bnha'], spec: P('Deku') },
    { aliases: ['hunter x hunter', 'hunter hunter', 'hxh'], spec: P('Gon') }, { aliases: ['attack on titan', 'shingeki no kyojin', 'aot', 'snk'], spec: P('Eren') }, { aliases: ['one punch man', 'opm'], spec: P('Saitama') },
    { aliases: ['chainsaw man', 'csm'], spec: P('Denji') }, { aliases: ['solo leveling'], spec: P('Jinwoo') },
    K(['boruto'], 'Boruto', 'Boruto', 'spiky', '#ffe08a', '#3d9bff', 'jacket', '#2a2a36', '#3a3a4a', ['headband', 'whiskers'], 'grin', '#5ab0ff'),
    K(['death note'], 'Light', 'Death Note', 'short', '#8a5a3a', '#a04030', 'shirt', '#ece6d6', '#3a3a4a', ['tie'], 'pout', '#ff3a3a'),
    K(['fullmetal alchemist', 'fullmetal alchemist brotherhood', 'fma', 'fmab'], 'Edward', 'Fullmetal Alchemist', 'ponytail', '#f2c84a', '#f0b030', 'coat', '#d02a30', '#22222e', [], 'determined', '#ffd23e'),
    K(['spy x family', 'spy family'], 'Loid', 'Spy x Family', 'short', '#f2e4a8', '#4ab0a0', 'jacket', '#2e3442', '#2e3442', ['tie'], 'pout', '#4ab0a0'),
    K(['black clover'], 'Asta', 'Black Clover', 'messy', '#e8ecf0', '#3a9a4a', 'jacket', '#22222e', '#22222e', ['headband', 'sword'], 'grin', '#2a2a2a'),
    K(['blue lock'], 'Isagi', 'Blue Lock', 'short', '#1e2030', '#3a7ad8', 'hero', '#2a4ad8', '#f6f6f6', [], 'determined', '#3a8aff'),
    K(['haikyuu', 'haikyu'], 'Hinata', 'Haikyuu!!', 'messy', '#ff8a2a', '#b06a2a', 'hero', '#22222e', '#ff8a2a', [], 'grin', '#ff8a2a'),
    K(['mob psycho 100', 'mob psycho'], 'Mob', 'Mob Psycho 100', 'short', '#1e1e26', '#2a2a3a', 'uniform', '#1e1e26', '#1e1e26', [], 'pout', '#b06aff'),
    K(['fire force', 'enen no shouboutai'], 'Shinra', 'Fire Force', 'spiky', '#1e1e26', '#d04a2a', 'jacket', '#2a2a36', '#f2c84a', [], 'grin', '#ff6a2a'),
    K(['sword art online', 'sao'], 'Kirito', 'Sword Art Online', 'messy', '#1e1e2a', '#2a2a3a', 'coat', '#1e1e2a', '#5a5a6a', ['sword'], 'pout', '#5a8aff'),
    K(['dr stone', 'dr. stone', 'doctor stone'], 'Senku', 'Dr. Stone', 'spikyBig', '#e8f0e0', '#d03a3a', 'robe', '#e8e2d2', '#7a5a3a', [], 'grin', '#7aff7a'),
    K(['code geass'], 'Lelouch', 'Code Geass', 'messy', '#1e1e2a', '#8a4aff', 'uniform', '#1e1e26', '#f0c24e', [], 'pout', '#d04aff'),
    K(['cowboy bebop'], 'Spike', 'Cowboy Bebop', 'messy', '#2a4a3a', '#5a3a2a', 'jacket', '#3a5aa8', '#2a2a3a', [], 'pout', '#3a8aff'),
    K(['evangelion', 'neon genesis evangelion', 'eva'], 'Shinji', 'Evangelion', 'short', '#3a2a22', '#3a5aa8', 'shirt', '#f6f6f6', '#2a2a3a', [], 'pout', '#8a5aff'),
    K(['yu yu hakusho', 'yuyu hakusho'], 'Yusuke', 'Yu Yu Hakusho', 'pompadour', '#1e1e26', '#3a2a22', 'uniform', '#2a8a4a', '#2a8a4a', [], 'grin', '#3aff9a'),
    K(['kaiju no 8', 'kaiju no. 8', 'kaiju number 8'], 'Kafka', 'Kaiju No. 8', 'short', '#1e2030', '#3a3a5a', 'hero', '#e8ecf0', '#3a3a5a', [], 'smile', '#5affd0'),
    K(['frieren', 'sousou no frieren', 'frieren beyond journeys end'], 'Frieren', 'Frieren', 'long', '#eef0f6', '#3aa080', 'robe', '#f6f6f6', '#c8a84a', ['earrings'], 'pout', '#7affd0'),
    K(['dandadan'], 'Okarun', 'Dandadan', 'messy', '#1e1e26', '#3a3a5a', 'uniform', '#2a2a3a', '#2a2a3a', [], 'pout', '#ff5aa8'),
    K(['sakamoto days'], 'Sakamoto', 'Sakamoto Days', 'short', '#1e1e26', '#2a2a3a', 'shirt', '#f6f6f6', '#3a3a4a', [], 'smile', '#ffd23e'),
    K(['jojo', 'jojos bizarre adventure', 'jojo bizarre adventure', 'jjba'], 'Jotaro', "JoJo's Bizarre Adventure", 'short', '#1e1e26', '#3aa0a0', 'coat', '#1e2040', '#f0c24e', [], 'determined', '#b06aff'),
    K(['pokemon', 'pokémon'], 'Ash', 'Pokémon', 'spiky', '#1e1e2a', '#5a3a2a', 'trainer', '#2f5fc8', '#3a5aa8', ['trainercap', 'pikachu'], 'grin', '#ffd23e'),
    K(['yu gi oh', 'yugioh', 'yu-gi-oh'], 'Yugi', 'Yu-Gi-Oh!', 'spikyBig', '#b02a6a', '#8a3ad8', 'uniform', '#3a3a6a', '#3a3a6a', [], 'determined', '#ffd23e'),
    K(['inuyasha'], 'Inuyasha', 'Inuyasha', 'long', '#f0f0f6', '#f0b030', 'robe', '#c8282e', '#c8282e', ['sword'], 'determined', '#ff5a5a'),
    K(['sailor moon'], 'Usagi', 'Sailor Moon', 'odango', '#ffe08a', '#3a7ad8', 'sailor', '#fbfbfd', '#2a54d8', ['tiara'], 'smile', '#ff8ad8'),
    K(['vinland saga'], 'Thorfinn', 'Vinland Saga', 'ponytail', '#d8b870', '#3a6a8a', 'jacket', '#7a6a5a', '#5a4a3a', ['sword'], 'determined', '#8ab0d0'),
    K(['berserk'], 'Guts', 'Berserk', 'spiky', '#1e1e26', '#3a3a3a', 'coat', '#1e1e26', '#5a5a6a', ['sword', 'scar'], 'determined', '#c8282e'),
    K(['gintama'], 'Gintoki', 'Gintama', 'messy', '#e8ecf0', '#a03a3a', 'robe', '#f6f6f6', '#3a5aa8', ['sword'], 'pout', '#c8d0ff'),
    K(['kuroko no basket', 'kurokos basketball'], 'Kuroko', "Kuroko's Basketball", 'short', '#7ac8f0', '#7ac8f0', 'hero', '#f6f6f6', '#3a5aa8', [], 'pout', '#7ac8f0'),
    K(['tokyo ghoul'], 'Kaneki', 'Tokyo Ghoul', 'messy', '#f0f0f6', '#d03a3a', 'coat', '#1e1e26', '#3a3a4a', [], 'pout', '#ff2a3a'),
    K(['seven deadly sins', 'nanatsu no taizai'], 'Meliodas', 'The Seven Deadly Sins', 'messy', '#f2d06a', '#3a8a3a', 'shirt', '#f6f6f6', '#1e1e26', ['sword'], 'grin', '#3a3a3a'),
    K(['fairy tail'], 'Natsu', 'Fairy Tail', 'spiky', '#ff8aa8', '#3a2a22', 'vest', '#1e1e26', '#f6f6f6', ['scarf'], 'grin', '#ff6a2a'),
    K(['slam dunk'], 'Sakuragi', 'Slam Dunk', 'short', '#e83a2a', '#3a2a22', 'jersey', '#e83a2a', '#f6f6f6', [], 'grin', '#ff4a3a'),
    K(['rurouni kenshin', 'samurai x', 'kenshin'], 'Kenshin', 'Rurouni Kenshin', 'ponytail', '#c8282e', '#7a5aa8', 'robe', '#c83a5a', '#f6f2e2', ['sword', 'scar'], 'smile', '#ff7aa8'),
    K(['initial d'], 'Takumi', 'Initial D', 'short', '#5a3a2a', '#3a2a22', 'shirt', '#f6f6f6', '#3a5aa8', [], 'pout', '#f6f6f6'),
    K(['baki', 'baki hanma'], 'Baki', 'Baki', 'short', '#c83a2a', '#3a2a22', 'boxer', '#2a2a36', '#f6f6f6', [], 'determined', '#ff4a2a'),
    K(['kengan ashura', 'kengan omega'], 'Ohma', 'Kengan Ashura', 'short', '#1e1e26', '#3a3a5a', 'boxer', '#2a2a36', '#f6f6f6', [], 'determined', '#ff3a3a'),
    K(['megalo box', 'megalobox'], 'Joe', 'Megalo Box', 'short', '#1e1e26', '#3a2a22', 'boxer', '#3a6ad8', '#f6f6f6', ['gloves'], 'determined', '#3a8aff'),
    K(['wind breaker'], 'Sakura', 'Wind Breaker', 'undercut', '#f6f6f6', '#3a3a5a', 'jacket', '#1e1e26', '#4a8a4a', [], 'determined', '#4aff8a'),
    K(['blue exorcist', 'ao no exorcist'], 'Rin', 'Blue Exorcist', 'messy', '#1e1e2a', '#3a6ad8', 'uniform', '#2a2a3a', '#c8282e', ['sword'], 'grin', '#3a8aff'),
    K(['mashle'], 'Mash', 'Mashle', 'short', '#1e1e26', '#2a2a3a', 'robe', '#1e1e26', '#f0c24e', [], 'pout', '#ffd23e'),
    K(['re zero', 're:zero', 'rezero'], 'Subaru', 'Re:Zero', 'short', '#1e1e26', '#3a3a3a', 'jacket', '#2a2a3a', '#f0b030', [], 'grin', '#8a5aff'),
    K(['konosuba'], 'Kazuma', 'KonoSuba', 'short', '#5a3a2a', '#3a2a22', 'jacket', '#3a8a4a', '#f6f6f6', [], 'grin', '#4aff8a'),
    K(['slime', 'that time i got reincarnated as a slime', 'tensura'], 'Rimuru', 'That Time I Got Reincarnated as a Slime', 'long', '#8ad0f0', '#f0c24e', 'robe', '#1e1e26', '#f6f6f6', [], 'smile', '#7ad0ff'),
    K(['hells paradise', "hell's paradise", 'jigokuraku'], 'Gabimaru', "Hell's Paradise", 'short', '#2a2a36', '#3a3a5a', 'robe', '#f6f2e2', '#2a2a36', [], 'pout', '#ff8a2a'),
    K(['samurai champloo', 'champloo', 'samurai shampoo'], 'Mugen', 'Samurai Champloo', 'messy', '#1e1e26', '#5a3a2a', 'robe', '#c8282e', '#1e1e26', ['sword'], 'grin', '#ff5a3a', '#d8a07a'),
    K(['assassination classroom'], 'Nagisa', 'Assassination Classroom', 'ponytail', '#4a7ad8', '#3a7ad8', 'shirt', '#f6f6f6', '#2a2a3a', ['tie'], 'smile', '#ffd23e'),
  ];
  ['Shinra', 'Kirito', 'Mob', 'Frieren', 'Rimuru'].forEach(n => { const k = KNOWN.find(k => k.spec.name === n); if (k) k.spec.fly = true; });
  /* can this character fly in their anime? (a cast saved before flying existed is checked against the table) */
  const canFly = r => !!(r && (r.fly || KNOWN.some(k => k.spec.fly && k.spec.name === r.name && k.spec.anime === r.anime)));
  const POWER = {
    'Goku|Dragon Ball': { form: 'Ultra Instinct', hairCol: '#e6eaf6', eyes: '#b8c0d8', aura: '#cfe0ff', face: 'determined', glow: true },
    'Naruto|Naruto': { form: 'Six Paths Sage Mode', eyes: '#ff9a1a', c1: '#ffc83a', c2: '#ff8a1a', extras: ['headband', 'whiskers', 'sage'], aura: '#ffb21a', glow: true },
    'Luffy|One Piece': { form: 'Gear 5', hairCol: '#f6f6fa', eyes: '#ff3a3a', c1: '#f6f6fa', c2: '#f6f6fa', aura: '#ffffff', face: 'grin', glow: true },
    'Itadori|Jujutsu Kaisen': { form: 'Sukuna', eyes: '#d0202a', extras: ['marks', 'sukuna'], face: 'determined', aura: '#ff2a3a', glow: true },
    'Takemichi|Tokyo Revengers': { form: 'Toman Captain', c1: '#f6f6fa', c2: '#f0c24e', face: 'determined', aura: '#5aa0ff', glow: true },
    'Ippo|Hajime no Ippo': { form: 'Dempsey Roll', face: 'determined', aura: '#ff2a2a', glow: true },
    'Ichigo|Bleach': { form: 'Bankai', hair: 'long', hairCol: '#1e1e26', eyes: '#d0202a', aura: '#d0202a', glow: true },
    'Tanjiro|Demon Slayer': { form: 'Sun Breathing', eyes: '#ff5a2a', aura: '#ff6a1a', glow: true },
    'Deku|My Hero Academia': { form: 'Full Cowl 100%', c1: '#1e2a22', eyes: '#7affa8', aura: '#7affa8', glow: true },
    'Gon|Hunter x Hunter': { form: 'Adult Gon', hair: 'long', aura: '#ffd23e', face: 'determined', glow: true },
    'Eren|Attack on Titan': { form: 'Founding Titan', eyes: '#30ffc2', aura: '#ff7a4a', glow: true },
    'Saitama|One Punch Man': { form: 'Serious Mode', face: 'determined', aura: '#ffe85a' },
    'Denji|Chainsaw Man': { form: 'Chainsaw Man', eyes: '#ff3a2a', aura: '#ff3a2a', face: 'grin', glow: true },
    'Jinwoo|Solo Leveling': { form: 'Shadow Monarch', eyes: '#b08aff', c2: '#b08aff', aura: '#8a5aff', glow: true },
    'Frieren|Frieren': { form: 'Full Mana', eyes: '#7affd0', aura: '#7affd0', glow: true },
    'Senku|Dr. Stone': { form: 'Science Mode', aura: '#7aff7a', glow: true },
    'Asta|Black Clover': { form: 'Devil Union', hairCol: '#1e1e26', eyes: '#d0202a', aura: '#3a3a4a', glow: true },
    'Natsu|Fairy Tail': { form: 'Dragon Force', aura: '#ff6a2a', glow: true },
    'Edward|Fullmetal Alchemist': { form: 'Alchemy', aura: '#5ad0ff', glow: true },
  };
  /* their strongest form: the table's look, or for anyone else a golden powered-up version of themselves */
  const powerOf = r => { const p = POWER[r.name + '|' + r.anime] || { form: 'Power Up', aura: '#ffd23e', glow: true, face: 'determined' }; return Object.assign({}, r, p, { key: r.key + '#power', extras: p.extras || r.extras }); };
  const norm = x => String(x || '').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]/g, '');
  const ANIME_NAMES = KNOWN.map(k => k.spec.anime);
  function fromAnime(title) { const n = norm(title); if (!n) return null;
    let hit = KNOWN.find(k => k.aliases.some(a => norm(a) === n) || norm(k.spec.anime) === n);
    if (!hit && n.length >= 3) hit = KNOWN.find(k => k.aliases.concat(k.spec.anime).some(a => { const m = norm(a); return m.startsWith(n) || (m.length >= 4 && n.includes(m)); }));
    if (hit) return JSON.parse(JSON.stringify(Object.assign({}, hit.spec, { key: undefined })));
    /* not one we know: a character with a look of its own, picked from the name so it is the same every time
       (tokyo.js swaps this for the anime's real characters from AniList as soon as they load: Jam e00b24b1) */
    const nice = String(title).trim().replace(/\s+/g, ' '); return lookOf(nice, nice); }
  /* a look of its own for any character name (same every time); girl → long/ponytail/twin-bun hair and drawn slimmer */
  function lookOf(name, anime, girl) { const r = rand(hash(norm(name) + '|' + norm(anime))), pick = a => a[Math.floor(r() * a.length)];
    const extras = ['scar', 'sword', 'headband', 'earrings', 'freckles', 'marks'].filter(() => r() < .14);
    const hair = girl ? pick(['long', 'ponytail', 'odango', 'long']) : null;
    return Object.assign({ name, anime, hair: pick(['spiky', 'messy', 'short', 'spikyBig', 'undercut', 'long', 'ponytail', 'pompadour']), hairCol: pick(['#1e1e2a', '#ffd23a', '#ff8a2a', '#ff9dbb', '#e8ecf0', '#3a6ad8', '#5a1e1e', '#26704a', '#8a5a3a', '#b06aff']), eyes: pick(['#3d9bff', '#c0403a', '#30a058', '#8a6aff', '#9a5a32', '#f0b030']), skin: pick(['#ffd9bd', '#ffd2b0', '#f0c09a', '#d8a07a']),
      outfit: pick(['jacket', 'uniform', 'coat', 'hero', 'robe', 'gi', 'shirt', 'haori']), c1: pick(['#22222e', '#e8333d', '#3a6fd0', '#26a06a', '#ff8a26', '#8a5aff', '#f6f6f6']), c2: pick(['#22222e', '#f0c24e', '#f6f6f6', '#e04050', '#3a3a4a']), extras, face: pick(['grin', 'smile', 'pout', 'determined']), aura: pick(['#ff4fd8', '#2ef2ff', '#ffd23e', '#4dff88', '#ff6a3a', '#8a5aff']) }, girl ? { hair, girl: true } : girl === false ? { girl: false } : {}); }
  /* is this anime one of ours (KNOWN or cast.js), or would fromAnime only invent a stand-in? */
  function isKnown(title) { const sp = fromAnime(title); return !!(sp && (KNOWN.some(k => k.spec.anime === sp.anime) || (window.ANIME_CAST || {})[sp.anime])); }

  return { PAD, weaponOf, IMG, isGirl, POSE_NAMES, STARTERS, PRESETS, HAIRS, OUTFITS, EXTRAS, FACES, KNOWN, ANIME_NAMES, fromAnime, lookOf, isKnown, BEASTS, canFly, powerOf, svg, icon, shade, esc };
})();
