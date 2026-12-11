(() => {
const W = 1080, H = 1920, DUR = 18.8;
const ctx = document.getElementById('stage').getContext('2d');

/* ---------- utilidades deterministas ---------- */
const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
const lerp = (a, b, k) => a + (b - a) * k;
const ss = (a, b, v) => { v = cl((v - a) / (b - a)); return v * v * (3 - 2 * v); };
const seg = (t, a, b, e = x => x) => e(cl((t - a) / (b - a)));
const E = { out: x => 1 - Math.pow(1 - x, 3), expo: x => x >= 1 ? 1 : 1 - Math.pow(2, -10 * x), in3: x => x * x * x, io: x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2,
  back: x => 1 + 2.4 * Math.pow(x - 1, 3) + 1.4 * Math.pow(x - 1, 2) };
const G = (() => { const r = rng(7), a = new Float32Array(65536); for (let i = 0; i < 65536; i++) a[i] = r(); return a; })();
const vn = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y); let fx = x - xi, fy = y - yi; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  const g = (a, b) => G[(b & 255) * 256 + (a & 255)]; return lerp(lerp(g(xi, yi), g(xi + 1, yi), fx), lerp(g(xi, yi + 1), g(xi + 1, yi + 1), fx), fy); };
const fbm = (x, y, o = 4) => { let s = 0, a = .5, n = 0; for (let i = 0; i < o; i++) { s += a * vn(x, y); n += a; x = x * 2.03 + 17; y = y * 2.03 + 9; a *= .5; } return s / n; };
const tex = (w, h, f) => { const [c, g] = mk(w, h), im = g.createImageData(w, h), d = im.data; for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) { const p = f(x, y); d[i] = p[0]; d[i + 1] = p[1]; d[i + 2] = p[2]; d[i + 3] = p[3] === undefined ? 255 : p[3]; } g.putImageData(im, 0, 0); return c; };
const lin = (g, x0, y0, x1, y1, st) => { const q = g.createLinearGradient(x0, y0, x1, y1); st.forEach(s => q.addColorStop(s[0], s[1])); return q; };
const rad = (g, x, y, r0, r1, st) => { const q = g.createRadialGradient(x, y, r0, x, y, r1); st.forEach(s => q.addColorStop(s[0], s[1])); return q; };
const rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };

/* ---------- cuarto: texturas ---------- */
const WALL_B = 1372;           // donde empieza el zoclo
const wallOf = (r, g, b) => tex(W, 1440, (x, y) => { const n = fbm(x / 90, y / 90, 4) - .5, f = vn(x / 2.2, y / 2.2) - .5, k = 1 + n * .13 + f * .055; return [r * k, g * k, b * k]; });
const wallA = wallOf(146, 178, 164), wallC = wallOf(226, 160, 84);
const [floorC, fl] = mk(W, 520);
fl.drawImage(tex(W, 520, (x, y) => { const row = Math.floor(Math.pow(y / 520, .72) * 6), n = fbm(x / 150 + row * 31, y / 9 + row * 7, 4) - .5, k = .92 + n * .6 + (G[row * 37] - .5) * .18; return [150 * k, 96 * k, 58 * k]; }), 0, 0);
for (let i = 1; i < 6; i++) { const y = Math.pow(i / 6, 1 / .72) * 520; fl.fillStyle = 'rgba(30,14,6,.55)'; fl.fillRect(0, y, W, 3); fl.fillStyle = 'rgba(255,214,160,.14)'; fl.fillRect(0, y + 3, W, 2); }
{ const r = rng(3); for (let i = 0; i < 6; i++) { const y0 = Math.pow(i / 6, 1 / .72) * 520, y1 = Math.pow((i + 1) / 6, 1 / .72) * 520; for (let j = 0; j < 2; j++) { const x = r() * W; fl.fillStyle = 'rgba(30,14,6,.5)'; fl.fillRect(x, y0, 3, y1 - y0); } } }

/* mancha de humedad: campo de llegada + sales */
const SX = 150, SY = 700, SW = 880, SH = 680, SR = 2, sw = SW / SR, sh = SH / SR;
const stA = new Float32Array(sw * sh), stS = new Float32Array(sw * sh), stM = new Float32Array(sw * sh);
for (let y = 0; y < sh; y++) for (let x = 0; x < sw; x++) {
  const X = x * SR, Y = y * SR, up = (SH - Y) / SH;
  const prof = .3 + .62 * Math.exp(-Math.pow((X - 480) / 215, 2)) + .34 * Math.exp(-Math.pow((X - 170) / 110, 2)) + .25 * Math.exp(-Math.pow((X - 760) / 90, 2));
  const side = Math.max(0, Math.abs(X - SW / 2) / (SW / 2) - .78) * 3.2;
  stA[y * sw + x] = up / prof + (fbm(X / 85, Y / 85, 5) - .5) * .75 + side;
  stS[y * sw + x] = fbm(X / 11 + 50, Y / 11, 3); stM[y * sw + x] = fbm(X / 48 + 9, Y / 48 + 4, 4);
}
const [stC, stG] = mk(sw, sh), stI = stG.createImageData(sw, sh);
const stain = p => { const d = stI.data; for (let i = 0, j = 0; i < stA.length; i++, j += 4) { const q = p - stA[i]; if (q <= -.03 || p <= 0) { d[j + 3] = 0; continue; }
    const body = ss(0, .07, q) * (.42 + .4 * stM[i]) + ss(.35, 1, q) * .14, ed = Math.exp(-Math.pow((q - .025) / .03, 2)) * .62, salt = ss(.6, .74, stS[i]) * ss(.03, .12, q) * (1 - ss(.35, .7, q)) * .85;
    const a = cl(body + ed * .7); let r = lerp(58, 104, ed), g = lerp(64, 78, ed), b = lerp(46, 40, ed);
    r = lerp(r, 238, salt); g = lerp(g, 236, salt); b = lerp(b, 222, salt); d[j] = r; d[j + 1] = g; d[j + 2] = b; d[j + 3] = 255 * cl(Math.max(a, salt)); }
  stG.putImageData(stI, 0, 0); return stC; };

/* descarapelados */
const chips = (() => { const r = rng(21); return [[560, 1120, 74, .0], [690, 1215, 52, .15], [450, 1250, 58, .25], [640, 1010, 36, .4], [330, 1270, 40, .45], [880, 1285, 38, .5], [520, 1010, 26, .6]].map(([x, y, s, d]) => ({ x, y, d, p: Array.from({ length: 13 }, (_, i) => { const a = i / 13 * 6.283, k = s * (.62 + r() * .6); return [Math.cos(a) * k * 1.15, Math.sin(a) * k * .85]; }) })); })();
const plast = tex(260, 260, (x, y) => { const k = .9 + (fbm(x / 22, y / 22, 4) - .5) * .5; return [206 * k, 186 * k, 156 * k]; });
const drawChips = (g, p) => chips.forEach(c => { const k = E.back(cl((p - c.d * .6) / .4)); if (k <= 0) return; g.save(); g.translate(c.x, c.y); g.scale(k, k);
  const path = () => { g.beginPath(); c.p.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.closePath(); };
  path(); g.save(); g.clip(); g.drawImage(plast, -130, -130); g.shadowColor = 'rgba(20,14,8,.95)'; g.shadowBlur = 16; g.shadowOffsetX = 5; g.shadowOffsetY = 9; g.lineWidth = 9; g.strokeStyle = 'rgba(50,40,28,.9)'; path(); g.stroke(); g.restore();
  g.lineWidth = 4; g.strokeStyle = 'rgba(206,228,216,.9)'; path(); g.stroke(); g.restore(); });

/* rodillo */
const pathAt = (pts, t) => { if (t <= pts[0][0]) return [pts[0][1], pts[0][2]]; for (let i = 1; i < pts.length; i++) if (t <= pts[i][0]) { const a = pts[i - 1], b = pts[i], k = E.io((t - a[0]) / (b[0] - a[0])); return [lerp(a[1], b[1], k), lerp(a[2], b[2], k)]; } const z = pts[pts.length - 1]; return [z[1], z[2]]; };
const R1 = [[.1, 900, 1560], [.5, 300, 1345], [.8, 300, 830], [.92, 510, 830], [1.2, 510, 1345], [1.32, 720, 1345], [1.6, 720, 830], [1.72, 910, 830], [2.0, 910, 1345], [2.5, 1500, 1900]];
const R2 = [[15.95, 1500, 1500], [16.2, 120, 1345], [16.45, 120, -60], [16.52, 330, -60], [16.77, 330, 1345], [16.84, 540, 1345], [17.09, 540, -60], [17.16, 750, -60], [17.41, 750, 1345], [17.48, 960, 1345], [17.72, 960, -60], [17.9, 1500, -560]];
const sweep = (g, pts, t, i0, i1, w) => { const t0 = pts[i0][0], t1 = Math.min(t, pts[i1][0]); if (t1 <= t0) return; g.lineWidth = w; g.lineCap = 'butt'; g.lineJoin = 'miter'; g.beginPath(); const a = pathAt(pts, t0); g.moveTo(a[0], a[1]); for (let s = t0; s < t1; s += .01) { const q = pathAt(pts, s); g.lineTo(q[0], q[1]); } const q = pathAt(pts, t1); g.lineTo(q[0], q[1]); g.stroke();
  // extremo a todo lo ancho del rodillo
  g.fillRect(q[0] - w / 2, q[1] - 44, w, 88); for (let i = i0; i <= i1; i++) if (pts[i][0] <= t1) g.fillRect(pts[i][1] - w / 2, pts[i][2] - 44, w, 88); };
const roller = (g, x, y, col) => { g.save(); g.translate(x, y);
  g.save(); g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 34; g.shadowOffsetX = 22; g.shadowOffsetY = 30;
  g.strokeStyle = '#8e979c'; g.lineWidth = 15; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(118, 0); g.lineTo(152, 0); g.lineTo(152, 96); g.lineTo(0, 128); g.lineTo(0, 190); g.stroke();
  rr(g, -26, 182, 52, 260, 24); g.fillStyle = lin(g, -26, 0, 26, 0, [[0, '#7a2f18'], [.35, '#e2703a'], [.6, '#c9582a'], [1, '#6b2612']]); g.fill();
  rr(g, -122, -48, 244, 96, 26); g.fillStyle = col[1]; g.fill(); g.restore();
  g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 4; g.beginPath(); g.moveTo(148, 4); g.lineTo(148, 90); g.stroke();
  rr(g, -122, -48, 244, 96, 26); g.save(); g.clip(); g.fillStyle = lin(g, 0, -48, 0, 48, [[0, col[2]], [.3, col[0]], [.65, col[1]], [1, col[3]]]); g.fillRect(-122, -48, 244, 96);
  const r = rng(5); for (let i = 0; i < 150; i++) { const a = (r() + y / 420 + 40) % 1, yy = Math.cos(a * 3.1416) * -48, xx = -122 + r() * 244; g.fillStyle = r() > .5 ? 'rgba(255,255,255,.16)' : 'rgba(0,0,0,.13)'; g.beginPath(); g.ellipse(xx, yy, 7, 4 * Math.sin(a * 3.1416) + .6, 0, 0, 7); g.fill(); }
  g.restore(); rr(g, 112, -40, 14, 80, 6); g.fillStyle = '#3b3f42'; g.fill(); g.restore(); };
const SAGE = ['#a8cbbc', '#7fa596', '#d3e8de', '#42615a'], OCRE = ['#f0b465', '#cf8a3c', '#ffdca4', '#7d4a1a'];

/* objetos del cuarto */
const frame = g => { g.save(); g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 30; g.shadowOffsetX = 14; g.shadowOffsetY = 20; g.fillStyle = '#4a2c1a'; g.fillRect(560, 480, 330, 240); g.restore();
  g.fillStyle = lin(g, 560, 480, 890, 720, [[0, '#a56a3e'], [.5, '#6d4226'], [1, '#3b2213']]); g.fillRect(560, 480, 330, 240); g.fillStyle = '#efe6d6'; g.fillRect(580, 500, 290, 200);
  g.save(); g.beginPath(); g.rect(606, 522, 238, 156); g.clip(); g.fillStyle = lin(g, 0, 522, 0, 678, [[0, '#f3c58f'], [1, '#e58a5c']]); g.fillRect(606, 522, 238, 156); g.fillStyle = '#fff0cf'; g.beginPath(); g.arc(770, 580, 24, 0, 7); g.fill();
  [['#b55a43', 620, 60], ['#7d3b3a', 645, 40], ['#43262f', 668, 26]].forEach(([c, y, a], i) => { g.fillStyle = c; g.beginPath(); g.moveTo(600, 700); for (let x = 600; x <= 850; x += 6) g.lineTo(x, y - a * (fbm(x / 70 + i * 13, i * 5, 3) - .35)); g.lineTo(850, 700); g.fill(); }); g.restore(); };
const lamp = g => { g.save(); g.shadowColor = 'rgba(0,0,0,.4)'; g.shadowBlur = 26; g.shadowOffsetX = -14; g.shadowOffsetY = 10;
  g.fillStyle = lin(g, 158, 0, 172, 0, [[0, '#5a4226'], [.4, '#e7bd7c'], [1, '#4a3219']]); g.fillRect(158, 760, 13, 860); g.fillStyle = lin(g, 80, 0, 250, 0, [[0, '#4a3219'], [.35, '#d9ab67'], [1, '#3b2613']]); g.beginPath(); g.ellipse(165, 1622, 88, 22, 0, 0, 7); g.fill(); g.restore();
  g.beginPath(); g.moveTo(92, 560); g.lineTo(238, 560); g.lineTo(296, 780); g.quadraticCurveTo(165, 806, 34, 780); g.closePath(); g.fillStyle = lin(g, 34, 0, 296, 0, [[0, '#d98f45'], [.45, '#fff0c9'], [1, '#d08238']]); g.fill();
  g.save(); g.clip(); g.fillStyle = rad(g, 165, 735, 8, 190, [[0, 'rgba(255,255,240,.95)'], [.5, 'rgba(255,232,170,.45)'], [1, 'rgba(255,200,120,0)']]); g.fillRect(0, 540, 330, 270); g.strokeStyle = 'rgba(150,84,30,.17)'; g.lineWidth = 2; for (let i = -8; i <= 8; i++) { g.beginPath(); g.moveTo(165 + i * 9, 556); g.lineTo(165 + i * 16.5, 800); g.stroke(); } g.restore(); };
const blades = (() => { const r = rng(44); return Array.from({ length: 13 }, (_, i) => ({ x: 900 + i * 9, l: 300 + r() * 250, b: (i - 6) * 21 + (r() - .5) * 40, w: 25 + r() * 12, ph: r() * 6, z: r() })).sort((a, b) => a.z - b.z); })();
const plant = (g, t) => { const by = 1500; g.save(); blades.forEach(b => { const sway = Math.sin(t * 1.1 + b.ph) * 7, tx = b.x + b.b + sway, ty = by - b.l, mx = b.x + b.b * .25, my = by - b.l * .5;
    g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 16; g.shadowOffsetX = 8; g.beginPath(); g.moveTo(b.x - b.w * .5, by + 20); g.quadraticCurveTo(mx - b.w, my, tx, ty); g.quadraticCurveTo(mx + b.w, my, b.x + b.w * .5, by + 20); g.closePath();
    g.fillStyle = lin(g, mx - b.w, 0, mx + b.w, 0, [[0, '#c7c069'], [.17, '#4d7a45'], [.5, '#2d5737'], [.84, '#1d3d2a'], [1, '#8f9a4c']]); g.fill(); g.shadowColor = 'transparent';
    g.save(); g.clip(); g.strokeStyle = 'rgba(150,190,130,.22)'; g.lineWidth = 5; for (let y = by; y > ty; y -= 24) { g.beginPath(); g.moveTo(b.x - 130, y + 8); g.quadraticCurveTo(mx, y - 8, b.x + 190, y + 8); g.stroke(); } g.restore(); }); g.restore();
  g.save(); g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 30; g.shadowOffsetX = 14; g.shadowOffsetY = 14; g.beginPath(); g.moveTo(848, 1490); g.lineTo(1062, 1490); g.lineTo(1030, 1690); g.quadraticCurveTo(955, 1712, 880, 1690); g.closePath(); g.fillStyle = lin(g, 848, 0, 1062, 0, [[0, '#f5ead7'], [.4, '#e3d1b4'], [1, '#86694a']]); g.fill(); g.restore();
  g.fillStyle = lin(g, 840, 0, 1070, 0, [[0, '#fff6e6'], [.45, '#ecdcc2'], [1, '#927351']]); rr(g, 838, 1474, 234, 34, 10); g.fill(); };

const [layC, lay] = mk(W, 1440), [mskC, msk] = mk(W, 1440);
const room = (g, t) => {
  const s4 = t > 14;
  g.drawImage(wallA, 0, 0);
  lay.clearRect(0, 0, W, 1440);
  if (!s4) {
    if (t < 2.2) { lay.drawImage(stain(1.0), SX, SY, SW, SH); drawChips(lay, 1); lay.save(); lay.globalCompositeOperation = 'destination-out'; lay.strokeStyle = lay.fillStyle = '#000'; sweep(lay, R1, t, 1, 8, 244); lay.restore(); }
    const p = seg(t, 2.15, 4.3, x => 1 - Math.pow(1 - x, 2)) * 1.1; if (p > 0) { lay.drawImage(stain(p), SX, SY, SW, SH); drawChips(lay, seg(t, 2.9, 4.2)); }
    g.drawImage(layC, 0, 0);
    const wet = 1 - seg(t, 2.0, 3.2); if (wet > 0) { g.save(); g.globalAlpha = .17 * wet; g.strokeStyle = g.fillStyle = '#f1fff8'; g.beginPath(); g.rect(0, 0, W, WALL_B); g.clip(); const [mc, m] = [mskC, msk]; m.clearRect(0, 0, W, 1440); m.strokeStyle = m.fillStyle = '#f1fff8'; sweep(m, R1, t, 1, 8, 244); g.drawImage(mc, 0, 0); g.restore(); }
  } else {
    const p = 1.1 * (1 - seg(t, 15.0, 16.05, E.io)); lay.drawImage(stain(p), SX, SY, SW, SH); drawChips(lay, 1); g.save(); g.globalAlpha = 1; g.drawImage(layC, 0, 0); g.restore();
    if (t > 15.0) { const k = seg(t, 15.0, 15.9); g.save(); g.globalAlpha = k; g.drawImage(wallA, 0, 0); g.restore(); if (p > .02) { g.save(); g.globalAlpha = 1 - k * .3; g.drawImage(stain(p), SX, SY, SW, SH); g.restore(); } }
    if (t > 16.2) { msk.clearRect(0, 0, W, 1440); msk.globalCompositeOperation = 'source-over'; msk.strokeStyle = msk.fillStyle = '#000'; sweep(msk, R2, t, 1, 10, 244); msk.globalCompositeOperation = 'source-in'; msk.drawImage(wallC, 0, 0); msk.globalCompositeOperation = 'source-over'; g.drawImage(mskC, 0, 0); }
  }
  frame(g);
  // zoclo y piso
  g.drawImage(floorC, 0, 1456, W, 520);
  g.fillStyle = lin(g, 0, WALL_B, 0, 1460, [[0, '#fff9ec'], [.12, '#e9dfcb'], [.8, '#d6c8ae'], [1, '#7c6a50']]); g.fillRect(0, WALL_B, W, 88); g.fillStyle = 'rgba(70,50,30,.3)'; g.fillRect(0, WALL_B + 22, W, 3);
  g.fillStyle = lin(g, 0, 1458, 0, 1500, [[0, 'rgba(20,8,2,.6)'], [1, 'rgba(20,8,2,0)']]); g.fillRect(0, 1458, W, 42);
  if (!s4) { if (t > .1 && t < 2.5) { const q = pathAt(R1, t); roller(g, q[0], q[1], SAGE); } }
  // luz de la lámpara
  g.save(); g.globalCompositeOperation = 'multiply'; const li = s4 ? lerp(.8, 1, seg(t, 16.3, 17.6)) : 1; g.fillStyle = rad(g, 240, 800, 60, 1500, [[0, '#fff6e2'], [.28, '#f7dcb4'], [.6, lerp(0, 1, li) > .9 ? '#a98a7c' : '#9c8076'], [1, '#463c52']]); g.fillRect(0, 0, W, H); g.restore();
  if (s4 && t > 16 && t < 17.95) { const q = pathAt(R2, t); roller(g, q[0], q[1], OCRE); }
  g.save(); g.globalCompositeOperation = 'screen'; const fk = 1 + .02 * Math.sin(t * 5.1); g.fillStyle = rad(g, 165, 740, 20, 640 * fk, [[0, 'rgba(255,205,125,.6)'], [.35, 'rgba(255,166,80,.23)'], [1, 'rgba(255,140,60,0)']]); g.fillRect(0, 0, W, H); g.restore();
  // barrera contra la humedad
  if (s4 && t < 17.2) { const k = seg(t, 14.75, 15.35, E.io), o = k * (1 - seg(t, 16.3, 17)); if (o > 0) { g.save(); g.globalCompositeOperation = 'screen'; g.globalAlpha = o; const x1 = W * k; g.fillStyle = lin(g, 0, WALL_B - 120, 0, WALL_B + 60, [[0, 'rgba(90,200,255,0)'], [.62, 'rgba(90,200,255,.55)'], [.67, 'rgba(225,250,255,1)'], [.72, 'rgba(90,200,255,.5)'], [1, 'rgba(90,200,255,0)']]); g.fillRect(0, WALL_B - 120, x1, 180); if (k < 1) { g.fillStyle = rad(g, x1, WALL_B, 2, 150, [[0, 'rgba(255,255,255,1)'], [.2, 'rgba(150,225,255,.8)'], [1, 'rgba(90,200,255,0)']]); g.fillRect(x1 - 150, WALL_B - 150, 300, 300); } g.restore(); } }
  lamp(g); plant(g, t);
};

/* ---------- corte de la pared ---------- */
const WH = 2500, GY = 1750, BX0 = 215, BX1 = 700, PX = 776;
const [cutC, cg] = mk(W, WH);
{ const g = cg, r = rng(12);
  g.fillStyle = lin(g, 0, 0, 0, GY, [[0, '#1b2a44'], [1, '#3f5878']]); g.fillRect(0, 0, BX0, GY);
  g.fillStyle = lin(g, PX, 0, W, 0, [[0, '#ffdca2'], [.45, '#d99f63'], [1, '#8a5738']]); g.fillRect(PX, 0, W - PX, GY);
  g.drawImage(tex(W, WH - GY, (x, y) => { const n = fbm(x / 60, y / 60, 5), f = vn(x / 3, y / 3), k = .55 + n * .7 + (f - .5) * .22 - y / 3200; return [112 * k, 74 * k, 50 * k]; }), 0, GY);
  for (let i = 0; i < 95; i++) { const x = r() * W, y = GY + 40 + r() * 700, a = 8 + r() * 30, b = a * (.55 + r() * .3), q = 70 + r() * 70; g.save(); g.translate(x, y); g.rotate(r() * 3); g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 10; g.shadowOffsetY = 5; g.fillStyle = rad(g, -a * .3, -b * .4, 1, a * 1.3, [[0, `rgb(${q + 70},${q + 52},${q + 34})`], [1, `rgb(${q * .55},${q * .45},${q * .38})`]]); g.beginPath(); g.ellipse(0, 0, a, b, 0, 0, 7); g.fill(); g.restore(); }
  // pasto afuera, piso adentro
  for (let i = 0; i < 70; i++) { const x = r() * BX0, h = 24 + r() * 50; g.strokeStyle = r() > .5 ? '#2f5a3c' : '#467a4a'; g.lineWidth = 5; g.beginPath(); g.moveTo(x, GY + 8); g.quadraticCurveTo(x, GY - h * .6, x + (r() - .5) * 34, GY - h); g.stroke(); }
  g.fillStyle = lin(g, 0, GY - 8, 0, GY + 34, [[0, '#d99a5c'], [.2, '#a8683a'], [1, '#5e3418']]); g.fillRect(PX, GY - 8, W - PX, 40); g.fillStyle = '#8f8a82'; g.fillRect(PX, GY + 32, W - PX, 56);
  // cimiento
  g.save(); g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 30; g.drawImage(tex(730, 130, (x, y) => { const k = .8 + (fbm(x / 26, y / 26, 4) - .5) * .6; return [158 * k, 150 * k, 140 * k]; }), 115, 2240); g.restore();
  // mortero
  g.save(); g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 26; g.drawImage(tex(PX - BX0 + 24, 2240, (x, y) => { const k = .88 + (fbm(x / 14, y / 14, 3) - .5) * .5; return [196 * k, 182 * k, 160 * k]; }), BX0 - 24, 0); g.restore();
  const [bt] = [tex(W, WH, (x, y) => { const n = fbm(x / 34, y / 34, 4), f = vn(x / 2.6, y / 2.6); const v = 128 + (n - .5) * 170 + (f - .5) * 70; return [v, v, v]; })];
  const brick = (x, y, w, h) => { const j = (r() - .5) * 26; g.save(); rr(g, x, y, w, h, 9); g.fillStyle = lin(g, 0, y, 0, y + h, [[0, `rgb(${212 + j},${112 + j * .7},${68 + j * .5})`], [1, `rgb(${164 + j},${76 + j * .6},${46 + j * .4})`]]); g.shadowColor = 'rgba(40,14,4,.7)'; g.shadowBlur = 9; g.shadowOffsetY = 5; g.fill(); g.shadowColor = 'transparent'; g.clip(); g.globalCompositeOperation = 'overlay'; g.globalAlpha = .75; g.drawImage(bt, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    for (let i = 0; i < w * h / 1300; i++) { const px = x + r() * w, py = y + r() * h, a = 2.5 + r() * r() * 13, b = a * (.5 + r() * .4); g.fillStyle = 'rgba(255,190,140,.35)'; g.beginPath(); g.ellipse(px + 1, py + 2.4, a, b, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(58,18,8,.85)'; g.beginPath(); g.ellipse(px, py, a, b, 0, 0, 7); g.fill(); }
    g.fillStyle = 'rgba(255,220,180,.35)'; g.fillRect(x, y, w, 4); g.fillStyle = 'rgba(40,10,0,.35)'; g.fillRect(x, y + h - 6, w, 6); g.restore(); };
  for (let y = 2236 - 122, i = 0; y > -130; y -= 138, i++) { if (i % 2) brick(BX0, y, BX1 - BX0 - 12, 122); else { brick(BX0, y, 230, 122); brick(BX0 + 246, y, BX1 - BX0 - 258, 122); } }
  // aplanado y pintura
  g.drawImage(tex(PX - BX1, GY + 40, (x, y) => { const k = .95 + (fbm(x / 9, y / 9, 3) - .5) * .4; return [228 * k, 210 * k, 180 * k]; }), BX1, 0); g.fillStyle = 'rgba(80,50,20,.4)'; g.fillRect(BX1, 0, 4, GY + 40);
  g.fillStyle = lin(g, PX - 4, 0, PX + 22, 0, [[0, '#5d7f73'], [.5, '#9cc2b2'], [1, '#d4eae0']]); g.fillRect(PX - 4, 0, 26, GY - 8);
  g.fillStyle = lin(g, PX + 22, 0, PX + 58, 0, [[0, '#fff5e2'], [1, '#c9b48f']]); rr(g, PX + 22, GY - 108, 34, 100, [8, 8, 0, 0]); g.fill();
  g.fillStyle = lin(g, 0, 2060, 0, WH, [[0, 'rgba(24,92,150,0)'], [1, 'rgba(30,120,190,.72)']]); g.fillRect(0, 2060, W, WH - 2060);
}
const FX = BX0 - 24, FW = PX + 22 - FX, FY = 250, FH = 2120, fr = 3, fw = Math.floor(FW / fr), fh = Math.floor(FH / fr);
const wA = new Float32Array(fw * fh), wM = new Float32Array(fw * fh);
for (let y = 0; y < fh; y++) for (let x = 0; x < fw; x++) { const X = x * fr, Y = y * fr; wA[y * fw + x] = (FH - Y) + (fbm(X / 80, Y / 110, 5) - .5) * 560; wM[y * fw + x] = fbm(X / 30, Y / 60, 3); }
const [wtC, wtG] = mk(fw, fh), wtI = wtG.createImageData(fw, fh);
const wet = h => { const d = wtI.data; for (let i = 0, j = 0; i < wA.length; i++, j += 4) { const q = h - wA[i]; if (q < -14) { d[j + 3] = 0; continue; } const b = ss(-6, 60, q), e = Math.exp(-Math.pow((q - 12) / 20, 2)); d[j] = lerp(14, 130, e); d[j + 1] = lerp(50 + 34 * wM[i], 212, e); d[j + 2] = lerp(92 + 60 * wM[i], 255, e); d[j + 3] = 255 * cl(b * (.46 + .2 * wM[i]) + e * .5); } wtG.putImageData(wtI, 0, 0); return wtC; };
const frontAt = (x, y, h) => { const i = cl(Math.floor((y - FY) / fr), 0, fh - 1) * fw + cl(Math.floor((x - FX) / fr), 0, fw - 1); return h - wA[i]; };
const [dropC, dg] = mk(96, 96); { const g = dg; g.fillStyle = rad(g, 36, 32, 2, 50, [[0, '#e8fbff'], [.22, '#8fdcff'], [.6, '#2f95e0'], [.9, '#12559e'], [1, '#0d4485']]); g.beginPath(); g.arc(48, 48, 44, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.ellipse(34, 28, 11, 7, -.6, 0, 7); g.fill(); g.strokeStyle = 'rgba(190,240,255,.55)'; g.lineWidth = 4; g.beginPath(); g.arc(48, 48, 39, .5, 2.2); g.stroke(); }
const drop = (g, x, y, r, a = 1) => { g.globalAlpha = a; g.drawImage(dropC, x - r, y - r, r * 2, r * 2); g.globalAlpha = 1; };
const beads = (() => { const r = rng(88); return Array.from({ length: 130 }, () => ({ x: BX0 + 10 + r() * 530, o: r() * 1900, v: 190 + r() * 230, r: 6 + r() * r() * 15, ph: r() * 6, a: 12 + r() * 22 })); })();
const soil = (() => { const r = rng(61); return Array.from({ length: 60 }, () => ({ x: r() < .5 ? r() * 200 : 800 + r() * 280, y: 2020 + r() * 420, r: 7 + r() * 13, o: r(), v: .16 + r() * .2 })); })();
const cut = (g, t) => {
  const cam = lerp(580, 0, seg(t, 5.2, 8.9, E.io)), h = lerp(120, 1640, seg(t, 4.7, 9.1, x => x * x * (3 - 2 * x)));
  g.save(); g.translate(0, -cam); g.drawImage(cutC, 0, 0); g.imageSmoothingQuality = 'high'; g.drawImage(wet(h), FX, FY, FW, FH);
  soil.forEach(s => { const k = (s.o + (t - 4) * s.v) % 1, x = lerp(s.x, s.x < 400 ? BX0 + 40 : BX1 - 30, k * k), y = s.y - k * 50; drop(g, x, y, s.r, Math.sin(k * 3.14) * .95); });
  beads.forEach(b => { const y = 2280 - ((b.o + (t - 4) * b.v) % 1900), X = yy => b.x + Math.sin(yy * .016 + b.ph) * b.a, x = X(y), q = frontAt(x, y, h), a = ss(5, 70, q); if (a <= 0) return;
    g.strokeStyle = `rgba(150,220,255,${.42 * a})`; g.lineWidth = b.r * .9; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); for (let k = 1; k < 6; k++) g.lineTo(X(y + k * 12), y + k * 12); g.stroke(); drop(g, x, y, b.r, a); });
  g.restore();
  g.save(); g.globalCompositeOperation = 'multiply'; g.fillStyle = rad(g, 620, 1080, 300, 1300, [[0, '#ffffff'], [.6, '#d9c8c4'], [1, '#5a4a5a']]); g.fillRect(0, 0, W, H); g.restore();
  g.save(); g.globalCompositeOperation = 'screen'; g.fillStyle = rad(g, 1080, 700, 10, 700, [[0, 'rgba(255,190,110,.42)'], [1, 'rgba(255,160,80,0)']]); g.fillRect(0, 0, W, H); g.restore();
};

/* ---------- macro: sales bajo la pintura ---------- */
const MX = 560, chY = [600, 850, 1110, 1370, 1640];
const [macC, mg] = mk(W, H); const chans = [];
{ const g = mg, r = rng(31);
  g.fillStyle = lin(g, MX, 0, W, 0, [[0, '#7c4b30'], [.5, '#c98a52'], [1, '#e9b676']]); g.fillRect(0, 0, W, H);
  for (let i = 0; i < 16; i++) { const x = 720 + r() * 400, y = r() * H, a = 40 + r() * 110; g.fillStyle = rad(g, x, y, a * .6, a, [[0, `rgba(255,220,150,${.07 + r() * .12})`], [.85, 'rgba(255,220,150,.1)'], [1, 'rgba(255,220,150,0)']]); g.beginPath(); g.arc(x, y, a, 0, 7); g.fill(); }
  g.drawImage(tex(MX, H, (x, y) => { const n = fbm(x / 120, y / 120, 5), m = fbm(x / 16 + 7, y / 16, 3), f = vn(x / 2.4, y / 2.4), k = .5 + n * .62 + (m - .5) * .42 + (f - .5) * .16; return [214 * k, 108 * k, 64 * k]; }), 0, 0);
  for (let i = 0; i < 60; i++) { const x = r() * (MX - 30), y = r() * H, a = 8 + r() * r() * 56, b = a * (.6 + r() * .35), ro = r() * 3; g.save(); g.translate(x, y); g.rotate(ro); g.fillStyle = 'rgba(255,186,132,.5)'; g.beginPath(); g.ellipse(2, 4, a * 1.09, b * 1.1, 0, 0, 7); g.fill(); g.fillStyle = rad(g, a * .1, b * .2, 1, a * 1.05, [[0, '#6a2c18'], [.7, '#3a130a'], [1, '#220804']]); g.beginPath(); g.ellipse(0, 0, a, b, 0, 0, 7); g.fill(); g.restore(); }
  chY.forEach((y, i) => { const p = new Path2D(), y0 = y + 150 + r() * 120, d = `M -60 ${y0} C 90 ${y0 - 130}, 130 ${y + 130}, 270 ${y + 40} S 430 ${y - 60}, ${MX + 46} ${y}`; p.addPath(new Path2D(d)); const el = document.createElementNS('http://www.w3.org/2000/svg', 'path'); el.setAttribute('d', d); const L = el.getTotalLength(), pts = []; for (let k = 0; k <= 160; k++) { const q = el.getPointAtLength(L * k / 160); pts.push([q.x, q.y]); } chans.push({ p, L, pts, w: 60 + (i % 2) * 14 }); });
  chans.forEach(c => { g.lineCap = 'round'; g.strokeStyle = 'rgba(255,186,132,.55)'; g.lineWidth = c.w + 14; g.stroke(c.p); g.strokeStyle = '#2a0c06'; g.lineWidth = c.w + 3; g.stroke(c.p); g.strokeStyle = '#4d1d10'; g.lineWidth = c.w - 16; g.stroke(c.p); });
  const pl = tex(60, H, (x, y) => { const k = .9 + (fbm(x / 13, y / 13, 4) - .5) * .5; return [230 * k, 210 * k, 178 * k]; }); g.save(); g.beginPath(); g.rect(MX, 0, 60, H); chY.forEach(y => { g.moveTo(MX + 60, y - 24); g.rect(MX - 1, y - 24, 62, 48); }); g.clip('evenodd'); g.drawImage(pl, MX, 0); g.restore(); g.fillStyle = 'rgba(70,30,10,.5)'; g.fillRect(MX - 3, 0, 5, H); }
const SF = MX + 60;                                     // cara del aplanado
const crys = (() => { const r = rng(17); return chY.map((y, i) => Array.from({ length: 15 }, (_, k) => ({ a: (k / 14 - .5) * 2.5 + (r() - .5) * .3, l: (70 + r() * 105) * [.82, .95, 1.2, .9, .8][i], w: 15 + r() * 15, d: r() * .5, y: y + (k / 14 - .5) * 120 + (r() - .5) * 20, z: r() })).sort((a, b) => a.z - b.z)); })();
const gi = [10.75, 10.95, 10.5, 11.15, 11.4], grow = (i, t) => seg(t, gi[i], gi[i] + 2.0, E.out);
const crystal = (g, c, k) => { const l = c.l * k, w = c.w * Math.min(1, k * 1.6); g.save(); g.translate(SF - 8, c.y); g.rotate(c.a);
  const t1 = l * .74; g.beginPath(); g.moveTo(0, -w); g.lineTo(t1, -w); g.lineTo(l, -w * .1); g.lineTo(t1, -w * .22); g.lineTo(0, -w * .22); g.fillStyle = '#ffffff'; g.fill();
  g.beginPath(); g.moveTo(0, -w * .22); g.lineTo(t1, -w * .22); g.lineTo(l, -w * .1); g.lineTo(t1, w * .5); g.lineTo(0, w * .5); g.fillStyle = lin(g, 0, 0, l, 0, [[0, '#a9c3d6'], [1, '#e2f1f9']]); g.fill();
  g.beginPath(); g.moveTo(0, w * .5); g.lineTo(t1, w * .5); g.lineTo(l, -w * .1); g.lineTo(t1, w); g.lineTo(0, w); g.fillStyle = lin(g, 0, 0, l, 0, [[0, '#6685a2'], [1, '#a7c3d6']]); g.fill(); g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(0, -w * .22); g.lineTo(t1, -w * .22); g.lineTo(l, -w * .1); g.stroke(); g.restore(); };
const bulge = (y, t) => { let b = 0; chY.forEach((c, i) => b += grow(i, t) * [112, 130, 176, 124, 108][i] * Math.exp(-Math.pow((y - c) / 118, 2))); return b; };
const pieces = [{ a: -40, b: 480 }, { a: 480, b: 730, t: 13.35, v: 120, w: .9 }, { a: 730, b: 960 }, { a: 960, b: 1262, t: 12.75, v: 190, w: 1.5 }, { a: 1262, b: 1500 , t: 13.1, v: 90, w: -1.1 }, { a: 1500, b: 1980 }];
const jag = i => [0, 14, -12, 16, -6].map((v, k) => v * (i % 2 ? 1 : -1) + k);
const film = (g, pc, i, t) => { const T = 30, tb = pc.t ? Math.min(t, pc.t) : t, open = ss(12.35, 12.75, t) * 5; const A = pc.a + (i ? open : 0), B = pc.b - (i < 5 ? open : 0); g.save();
  if (pc.t && t > pc.t) { const d = t - pc.t, cy = (A + B) / 2, cx = SF + bulge(cy, tb) + 20; g.translate(cx + pc.v * d, cy + 900 * d * d + 40 * d); g.rotate(pc.w * d * 1.5); g.translate(-cx, -cy); }
  const L = [], Rr = []; for (let k = 0; k <= 24; k++) { const y = lerp(A, B, k / 24), b = SF + bulge(y, tb); L.push([b, y]); Rr.push([b + T, y]); }
  const ja = i ? jag(i) : [0, 0, 0, 0, 0], jb = i < 5 ? jag(i + 1) : [0, 0, 0, 0, 0];
  g.beginPath(); L.forEach((q, k) => k ? g.lineTo(q[0], q[1] + (k === 24 ? jb[0] : 0)) : g.moveTo(q[0], q[1] + ja[0])); for (let k = 1; k < 4; k++) g.lineTo(L[24][0] + T * k / 4, B + jb[k]); Rr.slice().reverse().forEach((q, k) => g.lineTo(q[0], q[1] + (k === 0 ? jb[4] : k === 24 ? ja[4] : 0))); for (let k = 3; k > 0; k--) g.lineTo(L[0][0] + T * k / 4, A + ja[k]); g.closePath();
  g.shadowColor = 'rgba(30,10,0,.55)'; g.shadowBlur = 34; g.shadowOffsetX = 18; g.shadowOffsetY = 14; g.fillStyle = '#7fa596'; g.fill(); g.shadowColor = 'transparent'; g.save(); g.clip();
  const band = (o, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); L.forEach((q, k) => k ? g.lineTo(q[0] + o, q[1]) : g.moveTo(q[0] + o, q[1] - 30)); g.lineTo(L[24][0] + o, B + 30); g.stroke(); }; band(2, 12, '#efe4cd'); band(T - 3, 6, '#a9cfc0'); g.restore(); g.restore(); };
const crumbs = (() => { const r = rng(91); return Array.from({ length: 46 }, (_, i) => ({ t: [12.75, 13.1, 13.35][i % 3] + r() * .12, y: [1110, 1380, 600][i % 3] + (r() - .5) * 240, vx: 60 + r() * 420, vy: -320 + r() * 260, s: 5 + r() * 15, w: (r() - .5) * 14, c: ['#a8cbbc', '#ffffff', '#e9dcc2'][i % 3 === 0 ? 0 : Math.floor(r() * 3)] })); })();
const macro = (g, t) => {
  g.drawImage(macC, 0, 0);
  // agua avanzando por los canales y evaporándose
  const dry = seg(t, 11.2, 12.8);
  chans.forEach((c, i) => { const k = seg(t, 9.2 + i * .07, 10.7 + i * .07, E.out); g.save(); g.lineCap = 'round'; g.setLineDash([c.L * k, c.L * 2]); g.globalAlpha = 1 - dry * .55; g.strokeStyle = '#1763ab'; g.lineWidth = c.w - 12; g.stroke(c.p); g.strokeStyle = 'rgba(64,164,232,.9)'; g.lineWidth = c.w - 26; g.stroke(c.p); g.translate(0, -9); g.strokeStyle = 'rgba(214,245,255,.55)'; g.lineWidth = 6; g.stroke(c.p); g.restore();
    for (let b = 0; b < 7; b++) { const q = ((b / 7 + (t - 9) * .24 + i * .13) % 1); if (q > k - .03) continue; const p = c.pts[Math.floor(q * 160)]; drop(g, p[0], p[1] + Math.sin(b * 9 + t * 3) * 8, 11 + (b * 7 % 5) * 2.4, (1 - dry * .6) * ss(0, .05, q)); } });
  if (grow(2, t) > 0) pieces.forEach(pc => { const o = pc.t ? 1 - seg(t, pc.t, pc.t + .12) : 1; if (o <= 0) return; g.save(); g.beginPath(); g.moveTo(SF, pc.a); for (let y = pc.a; y <= pc.b; y += 10) g.lineTo(SF + bulge(y, t) + 4, y); g.lineTo(SF + bulge(pc.b, t) + 4, pc.b); g.lineTo(SF, pc.b); g.closePath(); g.globalAlpha = o; g.fillStyle = 'rgb(58,28,18)'; g.fill(); g.restore(); });
  crys.forEach((cs, i) => cs.forEach(c => { const k = seg(t, gi[i] + c.d, gi[i] + c.d + 1.7, E.out); if (k > 0) crystal(g, c, k); }));
  pieces.forEach((p, i) => film(g, p, i, t));
  crumbs.forEach(c => { const d = t - c.t; if (d <= 0) return; g.save(); g.translate(SF + 130 + c.vx * d, c.y + c.vy * d + 900 * d * d); g.rotate(c.w * d); g.fillStyle = c.c; g.beginPath(); g.moveTo(-c.s, -c.s * .5); g.lineTo(c.s * .7, -c.s * .7); g.lineTo(c.s, c.s * .5); g.lineTo(-c.s * .4, c.s * .7); g.fill(); g.restore(); });
  // destellos en las puntas
  g.save(); g.globalCompositeOperation = 'screen'; crys.forEach((cs, i) => cs.forEach((c, j) => { if (j % 4) return; const k = seg(t, gi[i] + c.d, gi[i] + c.d + 1.7, E.out), a = Math.pow(Math.max(0, Math.sin(t * 3.2 + j * 2 + i)), 6) * k; if (a < .05) return; const x = SF - 8 + Math.cos(c.a) * c.l * k, y = c.y + Math.sin(c.a) * c.l * k; g.fillStyle = rad(g, x, y, 0, 46, [[0, `rgba(255,255,255,${a})`], [.25, `rgba(190,230,255,${a * .4})`], [1, 'rgba(160,220,255,0)']]); g.fillRect(x - 46, y - 46, 92, 92); })); g.restore();
  g.save(); g.globalCompositeOperation = 'multiply'; g.fillStyle = rad(g, 700, 1080, 320, 1250, [[0, '#ffffff'], [.6, '#dcc9c0'], [1, '#54404a']]); g.fillRect(0, 0, W, H); g.restore();
  g.save(); g.globalCompositeOperation = 'screen'; g.fillStyle = rad(g, 1100, 900, 10, 760, [[0, 'rgba(255,196,116,.5)'], [1, 'rgba(255,160,80,0)']]); g.fillRect(0, 0, W, H); g.restore();
};

/* ---------- cámara y montaje ---------- */
const view = (fn, t, s, fx, fy, sx, sy, a) => { if (a <= 0) return; ctx.save(); ctx.globalAlpha = 1; ctx.translate(sx, sy); ctx.scale(s, s); ctx.translate(-fx, -fy); fn(ctx, t); ctx.restore(); };
const [bufC, buf] = mk(W, H);
const layer = (fn, t, s, fx, fy, a) => { if (a >= 1) { view(fn, t, s, fx, fy, fx, fy, 1); return; } if (a <= 0) return; buf.setTransform(1, 0, 0, 1, 0, 0); buf.clearRect(0, 0, W, H); buf.translate(fx, fy); buf.scale(s, s); buf.translate(-fx, -fy); fn(buf, t); buf.setTransform(1, 0, 0, 1, 0, 0); ctx.save(); ctx.globalAlpha = a; ctx.drawImage(bufC, 0, 0); ctx.restore(); };
const grain = tex(256, 256, (x, y) => { const v = G[(y * 256 + x) & 65535] * 255; return [v, v, v]; });
const draw = t => {
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = '#14100d'; ctx.fillRect(0, 0, W, H);
  if (t < 4.75) layer(room, t, lerp(1.0, 1.06, t / 4.2) * Math.pow(6, seg(t, 4.05, 4.75, E.in3)), 620, 1130, 1);
  if (t >= 4.5 && t < 9.5) layer(cut, t, lerp(1.0, 1.12, seg(t, 4.5, 5.6, E.expo)) * Math.pow(5, seg(t, 8.85, 9.5, E.in3)), 720, 1000, seg(t, 4.58, 4.75));
  if (t >= 9.25 && t < 14.15) layer(macro, t, lerp(1.0, 1.1, seg(t, 9.25, 10.4, E.expo)) + .05 * seg(t, 10.4, 14), 640, 1080, seg(t, 9.25, 9.5));
  if (t >= 13.95) layer(room, t, lerp(2.3, 1, seg(t, 13.95, 15.0, E.expo)), 620, 1130, seg(t, 13.95, 14.15));
  ctx.fillStyle = lin(ctx, 0, 0, 0, 700, [[0, 'rgba(12,8,10,.8)'], [.55, 'rgba(12,8,10,.5)'], [1, 'rgba(12,8,10,0)']]); ctx.fillRect(0, 0, W, 700);
  const f = Math.floor(t * 30); ctx.save(); ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha = .07; const ox = -(f * 97 % 256), oy = -(f * 57 % 256); for (let y = oy; y < H; y += 256) for (let x = ox; x < W; x += 256) ctx.drawImage(grain, x, y); ctx.restore();
};

/* ---------- subtítulos por palabra ---------- */
const PG = [
  [.0, 2.05, [['Pintas', 0], ['la', .35], ['pared', .5, 1]]],
  [2.1, 3.25, [['y', 2.1], ['la', 2.22], ['mancha', 2.36], ['regresa.', 2.72, 1]]],
  [3.3, 4.5, [['¿Por', 3.3], ['qué?', 3.5]]],
  [4.8, 6.1, [['El', 4.8], ['agua', 4.95, 1], ['del', 5.3], ['suelo', 5.45]]],
  [6.15, 7.95, [['sube', 6.15], ['por', 6.5], ['los', 6.68], ['poros', 6.84, 1], ['del', 7.2], ['ladrillo.', 7.36]]],
  [8.0, 9.3, [['Como', 8.0], ['en', 8.26], ['una', 8.38], ['servilleta.', 8.54, 1]]],
  [9.6, 10.5, [['Al', 9.6], ['secarse,', 9.75]]],
  [10.55, 12.0, [['deja', 10.55], ['sales', 10.85, 1], ['que', 11.25], ['crecen', 11.42]]],
  [12.05, 13.95, [['y', 12.05], ['levantan', 12.2, 1], ['la', 12.55], ['pintura.', 12.7]]],
  [14.35, 15.9, [['Primero', 14.35], ['corta', 14.75], ['la', 15.02], ['humedad.', 15.16, 1]]],
  [16.1, 19, [['Luego', 16.1], ['pinta.', 16.45, 1]]],
];
const caps = document.getElementById('caps'), tl = gsap.timeline({ paused: true });
const proxy = { t: 0 };
tl.to(proxy, { t: DUR, duration: DUR, ease: 'none', onUpdate: () => draw(proxy.t) }, 0);
PG.forEach(([a, b, ws], n) => {
  const pg = document.createElement('div'); pg.className = 'pg'; pg.id = 'pg' + n; pg.setAttribute('data-layout-allow-overlap', ''); caps.appendChild(pg);
  if (a === 0) gsap.set(pg, { visibility: 'visible' }); else tl.set(pg, { visibility: 'visible' }, a);
  if (b < DUR) tl.set(pg, { visibility: 'hidden' }, b);
  ws.forEach(([w, t, k], i) => { const s = document.createElement('span'); s.className = 'w' + (k ? ' k' : ''); s.textContent = w; pg.appendChild(s); pg.appendChild(document.createTextNode(' '));
    if (t > 0) tl.fromTo(s, { opacity: 0 }, { opacity: 1, duration: .12, ease: 'power2.out' }, t);
    if (k) { const u = document.createElement('i'); s.appendChild(u); tl.fromTo(u, { scaleX: 0 }, { scaleX: 1, duration: .3, ease: 'expo.out' }, t + .1); }
    else if (ws[i + 1]) tl.to(s, { opacity: .72, duration: .15, ease: 'power2.out' }, Math.max(t + .17, ws[i + 1][1])); });
});
draw(0);
window.__timelines = window.__timelines || {};
window.__timelines.main = tl;
})();
