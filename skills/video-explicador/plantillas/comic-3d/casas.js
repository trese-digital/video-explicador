import * as THREE from 'three';

const W = 1080, H = 1920, DUR = 19.6, SAMPLES = 10;

/* ---------- utilidades ---------- */
const cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, k) => a + (b - a) * k;
const seg = (t, a, b, e = x => x) => e(cl((t - a) / (b - a)));
const io = x => x < .5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2, out = x => 1 - (1 - x) ** 3, inn = x => x * x;
const back = x => x <= 0 ? 0 : 1 + 2.4 * (x - 1) ** 3 + 1.4 * (x - 1) ** 2;
const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const NG = (() => { const r = rng(5), a = new Float32Array(65536); for (let i = 0; i < a.length; i++) a[i] = r(); return a; })();
const vn = (x, y, m = 256) => { const X = Math.floor(x), Y = Math.floor(y), a = x - X, b = y - Y, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b), q = (i, j) => NG[(((j % m) + m) % m) * 256 + (((i % m) + m) % m)]; return lerp(lerp(q(X, Y), q(X + 1, Y), u), lerp(q(X, Y + 1), q(X + 1, Y + 1), u), v); };
const C = h => new THREE.Color(h);

/* ---------- escena base ---------- */
const canvas = document.getElementById('stage');
const R = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true });
R.setPixelRatio(1); R.setSize(W, H, false); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap; R.toneMapping = THREE.NoToneMapping;
const S = new THREE.Scene(), cam = new THREE.PerspectiveCamera(40, W / H, .3, 260);
const mkLight = (c, i, size, e) => { const l = new THREE.DirectionalLight(C(c), i); l.castShadow = true; l.shadow.mapSize.set(size, size); Object.assign(l.shadow.camera, { left: -e, right: e, top: e, bottom: -e, near: 1, far: 80 }); l.shadow.bias = -.0005; l.shadow.normalBias = .02; l.shadow.radius = 1.5; S.add(l, l.target); return l; };
const sun = mkLight('#fff1d6', 2.75, 4096, 15), sky = mkLight('#dcecff', .95, 1024, 16); sun.target.position.set(1, 0, -3); sky.target.position.set(1, 0, -3);
S.add(new THREE.AmbientLight(C('#eaf0ff'), 1.45));

const noiseTex = (f, size = 512) => { const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d'), im = g.createImageData(size, size); for (let y = 0, i = 0; y < size; y++) for (let x = 0; x < size; x++, i += 4) { const v = cl(f(x / size, y / size)) * 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; } g.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const T = {
  muro: noiseTex((u, v) => { const a = vn(u * 64, v * 64, 64), b = vn(u * 64 + .55, v * 64 + .55, 64), c = vn(u * 8, v * 8, 8); return .95 + (a - b) * .12 + (c - .5) * .07; }),
  tierra: noiseTex((u, v) => .86 + (vn(u * 16, v * 16, 16) - .5) * .22 + (vn(u * 128, v * 128, 128) - .5) * .2),
  madera: noiseTex((u, v) => .86 + (vn(u * 4, v * 64, 64) - .5) * .18),
  piso: noiseTex((u, v) => .92 + (vn(u * 64, v * 64, 64) - .5) * .16),
};
const mat = (c, tx) => new THREE.MeshLambertMaterial({ color: C(c), map: tx ? T[tx] : null });
const INI = C('#8fc7b4'), FIN = C('#e58467');
const M = { blanco: mat('#f7f1e4', 'muro'), zoclo: mat('#8a5f52', 'muro'), losa: mat('#d9d4c8', 'piso'), puerta: mat('#7a4527', 'madera'), reja: mat('#2c2a2c'), vidrio: mat('#8fb9cf'), cortina: mat('#f3e6cf'), tinaco: mat('#efe4cc'), tapa: mat('#2b2d33'), tierra: mat('#c9a36f', 'tierra'), pasto: mat('#7fb45a', 'tierra'), banqueta: mat('#cfcbc2', 'piso'), calle: mat('#73777d', 'tierra'), block: mat('#b9b9b4', 'muro'), gris: mat('#a9a39a', 'muro'), madera: mat('#b98450', 'madera'), letrero: mat('#fff8e8'), rojo: mat('#d8341f'), hoja: mat('#4f9a45'), hoja2: mat('#6bb352'), metal: mat('#a7afb4'), vecino: mat('#efe0b8', 'muro'), vecino2: mat('#cfd8dc', 'muro'), tinta: new THREE.MeshBasicMaterial({ color: C('#2a1510') }) };
let uid = 1; const ids = [];
const metros = g => { const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i)); const q = ay > ax && ay > az ? [p.getX(i), p.getZ(i)] : ax > az ? [p.getZ(i), p.getY(i)] : [p.getX(i), p.getY(i)]; uv[i * 2] = q[0] / 2; uv[i * 2 + 1] = q[1] / 2; } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g; };
const add = (g, geo, m, x = 0, y = 0, z = 0, sh = true, id = 0) => { const o = new THREE.Mesh(m.map ? metros(geo) : geo, m); o.position.set(x, y, z); o.castShadow = sh; o.receiveShadow = true; o.userData.id = id || uid++; g.add(o); ids.push(o); return o; };
const bx = (g, m, x, y, z, w, h, d, id) => add(g, new THREE.BoxGeometry(w, h, d), m, x, y + h / 2, z, true, id);
const cyl = (g, m, x, y, z, r0, r1, h, n = 24) => add(g, new THREE.CylinderGeometry(r1, r0, h, n), m, x, y + h / 2, z);

/* cielo */
{ const c = document.createElement('canvas'); c.width = 2048; c.height = 1024; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 180, 0, 520); gr.addColorStop(0, '#5fa6e0'); gr.addColorStop(.75, '#aed6f1'); gr.addColorStop(1, '#dcecf3'); g.fillStyle = gr; g.fillRect(0, 0, 2048, 1024);
  const im = g.getImageData(0, 150, 2048, 350), d = im.data; for (let y = 0, i = 0; y < 350; y++) for (let x = 0; x < 2048; x++, i += 4) { const n = vn(x / 128, y / 40, 16) * .55 + vn(x / 64, y / 20, 32) * .28 + vn(x / 16, y / 7, 128) * .17, k = cl((n - .56) / .12) * .85 * cl(y / 60) * cl((350 - y) / 60); for (let q = 0; q < 3; q++) d[i + q] = lerp(d[i + q], 252, k); } g.putImageData(im, 0, 150);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.SphereGeometry(120, 48, 32), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, depthWrite: false })); m.renderOrder = -10; m.name = 'cielo'; m.rotation.y = 2.1; S.add(m); }
const cielo = S.getObjectByName('cielo');

/* suelo */
const plano = (m, x0, z0, x1, z1, y) => bx(S, m, (x0 + x1) / 2, y - .2, (z0 + z1) / 2, x1 - x0, .2, z1 - z0);
plano(M.tierra, -60, -60, 60, 3.4, -.03); plano(M.banqueta, -60, 3.4, 60, 4.9, .05); plano(M.calle, -60, 4.9, 60, 60, -.06);
for (let i = -14; i < 14; i++) bx(S, M.calle, i * 2 + 1, -.1, 4.14, .02, .152, 1.5);
[-2.35, 2.35].forEach(x => { plano(M.pasto, x - .65, .12, x + 2.2, 3.35, .0); plano(M.losa, x - 1.8, .0, x - .75, 3.4, .02); for (let i = 1; i < 4; i++) bx(S, M.gris, x - 1.275, .012, i * .85, 1.05, .014, .03); });
/* bardas y vecinos */
bx(S, M.block, -4.75, 0, -10.2, .15, 2.1, 6.4); bx(S, M.block, 4.75, 0, -10.2, .15, 2.1, 6.4); bx(S, M.block, 0, 0, -10.2, .15, 2.1, 6.4); bx(S, M.block, 0, 0, -13.4, 9.6, 2.1, .15);
[[-7.9, M.vecino], [24, M.vecino2]].forEach(([x, m]) => { bx(S, m, x, 0, -3.6, 5.6, 3.1, 7); bx(S, M.blanco, x, 3.1, -3.6, 5.8, .16, 7.2); bx(S, M.blanco, x, 1.0, -.06, 1.8, 1.35, .16); bx(S, M.vidrio, x, 1.1, .0, 1.6, 1.15, .1); });
bx(S, M.vecino, -5, 0, -18, 6, 4.4, 5); bx(S, M.vecino2, 4, 0, -18.5, 8, 3.6, 5);

/* ---------- casa tipo ---------- */
const casa = () => { const g = new THREE.Group(); S.add(g); const mb = new THREE.MeshLambertMaterial({ color: INI.clone(), map: T.muro });
  const cuerpo = bx(g, mb, 0, 0, -3.5, 4.4, 5.6, 7);
  const fg = new THREE.PlaneGeometry(4.4, 5.6, 1, 1); fg.translate(0, 2.8, 0); const mf = new THREE.MeshLambertMaterial({ color: FIN.clone(), map: T.muro }); const cara = add(g, fg, mf, 0, 0, .006, false, cuerpo.userData.id);
  bx(g, M.zoclo, 0, 0, .03, 4.44, .3, .08); bx(g, M.blanco, 0, 2.82, .05, 4.5, .16, .14); bx(g, M.blanco, 0, 5.55, -3.5, 4.62, .24, 7.22);
  const ventana = (x, y, w, h, rejas) => { bx(g, M.blanco, x, y - .1, .05, w + .24, h + .2, .12); bx(g, M.vidrio, x, y, .08, w, h, .08); bx(g, M.cortina, x - w * .33, y + .02, .1, w * .3, h - .04, .06); bx(g, M.cortina, x + w * .33, y + .02, .1, w * .3, h - .04, .06); bx(g, M.reja, x, y, .13, .05, h, .04); bx(g, M.blanco, x, y - .2, .12, w + .36, .1, .26);
    if (rejas) { const n = Math.round(w / .19); for (let i = 0; i <= n; i++) bx(g, M.reja, x - w / 2 + i * w / n, y - .02, .2, .028, h + .04, .028); bx(g, M.reja, x, y + h * .25, .2, w + .06, .03, .03); bx(g, M.reja, x, y + h * .75, .2, w + .06, .03, .03); } };
  ventana(.75, 1.5, 1.7, .95, true); ventana(.75, 3.75, 1.7, 1.2, false); ventana(-1.3, 3.75, .85, 1.2, false);
  bx(g, M.blanco, -1.28, 0, .05, 1.2, 2.3, .12); bx(g, M.puerta, -1.28, .04, .09, .96, 2.12, .1); [[.22, .75], [1.12, .8]].forEach(([y, h]) => [-.22, .22].forEach(d => bx(g, M.puerta, -1.28 + d, y, .13, .32, h, .05))); add(g, new THREE.SphereGeometry(.045, 14, 10), M.metal, -.9, 1.05, .19); bx(g, M.blanco, -1.28, 2.34, .32, 1.5, .1, .66);
  bx(g, M.losa, -1.28, 0, .3, 1.2, .1, .5); bx(g, M.reja, -.42, 1.75, .07, .13, .26, .12);
  cyl(g, M.losa, -1.0, 5.6, -3.2, .75, .75, .16); cyl(g, M.tinaco, -1.0, 5.76, -3.2, .58, .58, 1.15, 32); [.25, .55, .85].forEach(y => cyl(g, M.tinaco, -1.0, 5.76 + y, -3.2, .605, .605, .05, 32)); cyl(g, M.tinaco, -1.0, 6.91, -3.2, .58, .26, .22, 32); cyl(g, M.tapa, -1.0, 7.13, -3.2, .25, .25, .09);
  const le = new THREE.Group(); le.position.set(1.35, 0, 2.5); g.add(le); bx(le, M.madera, -.5, 0, 0, .07, 1.25, .07); bx(le, M.madera, .5, 0, 0, .07, 1.25, .07); const tab = new THREE.Group(); tab.position.set(-.5, 1.3, .06); le.add(tab); const lt = bx(tab, M.letrero, .5, -.72, 0, 1.3, .66, .05);
  const cv = document.createElement('canvas'); cv.width = 520; cv.height = 264; const q = cv.getContext('2d'); q.fillStyle = '#fff8e8'; q.fillRect(0, 0, 520, 264); q.fillStyle = '#cf2f1b'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.font = '800 124px Archivo'; q.fillText('SE', 260, 72); q.fillText('VENDE', 260, 192); const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; const p = new THREE.Mesh(new THREE.PlaneGeometry(1.28, .64), new THREE.MeshLambertMaterial({ map: tx })); p.position.set(.5, -.39, .03); p.receiveShadow = true; p.userData.id = lt.userData.id; tab.add(p); ids.push(p);
  const rod = new THREE.Group(); g.add(rod); const ro = add(rod, new THREE.CylinderGeometry(.2, .2, 1.5, 24), mat('#f0a087'), 0, 0, .3); ro.rotation.z = Math.PI / 2; bx(rod, M.metal, .86, -.02, .3, .2, .05, .05); bx(rod, M.metal, .95, -.6, .3, .05, .6, .05); bx(rod, M.metal, .48, -.62, .3, 1, .05, .05); bx(rod, M.madera, 0, -2.3, .3, .1, 1.7, .1);
  return { g, mb, cara, mf, tab, rod, le }; };

/* plantas (una sola malla por mata) */
const mata = (g, x, z, n, h, s, m) => { const r = rng(s), v = []; for (let i = 0; i < n; i++) { const a = r() * 6.28, d = .12 + r() * .3 * h, hh = h * (.6 + r() * .5), w = .03 + .035 * h, px = Math.cos(a), pz = Math.sin(a), bxx = px * .06, bz = pz * .06, mx = bxx + px * d * .45, mz = bz + pz * d * .45, tx = bxx + px * d * 1.5, tz = bz + pz * d * 1.5; const L = [[bxx - pz * w, 0, bz + px * w], [bxx + pz * w, 0, bz - px * w], [mx - pz * w * 1.3, hh * .62, mz + px * w * 1.3], [mx + pz * w * 1.3, hh * .62, mz - px * w * 1.3], [tx, hh, tz]]; [[0, 1, 2], [1, 3, 2], [2, 3, 4], [2, 1, 0], [2, 3, 1], [4, 3, 2]].forEach(f => f.forEach(k => v.push(...L[k]))); } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); q.computeVertexNormals(); return add(g, q, m, x, 0, z); };
const A = casa(), B = casa();
[A, B].forEach((c, k) => { mata(c.g, -.35, .75, 12, .62, 3 + k, M.hoja); mata(c.g, 2.0, 1.7, 10, .5, 9 + k, M.hoja2); });
{ const r = rng(77); for (let i = 0; i < 34; i++) { const x = -4.5 + r() * 9, z = .5 + r() * 2.7; if (Math.abs(Math.abs(x + (x < 0 ? 2.35 : -2.35) + 1.27)) < .65) continue; mata(S, x, z, 5, .16 + r() * .1, 100 + i, M.hoja2); } for (let i = 0; i < 26; i++) { const p = add(S, new THREE.IcosahedronGeometry(.04 + r() * .07, 0), M.gris, -4.6 + r() * 9.2, 0, -7.6 - r() * 5.4); p.rotation.set(r() * 3, r() * 3, 0); } }
[[-9.5, -1], [8.4, -14.5]].forEach(([x, z], i) => { cyl(S, M.puerta, x, 0, z, .16, .1, 2.2, 10); [[0, 2.9, 0, 1.15], [.8, 2.5, .3, .8], [-.7, 2.6, -.2, .85]].forEach(q => add(S, new THREE.IcosahedronGeometry(q[3], 2), i % 2 ? M.hoja2 : M.hoja, x + q[0], q[1] + .3, z + q[2])); });

/* ---------- flecha de "vale menos" ---------- */
const fle = (() => { const s = new THREE.Shape(); [[-.42, 1.7], [.42, 1.7], [.42, .85], [.95, .85], [0, -.25], [-.95, .85], [-.42, .85]].forEach((p, i) => i ? s.lineTo(...p) : s.moveTo(...p)); s.closePath(); const o = add(S, new THREE.ExtrudeGeometry(s, { depth: .36, bevelEnabled: false }), M.rojo); return o; })();

/* ---------- daño 1: humedad y pintura ---------- */
const hum = (() => { const w = 440, h = 250, mw = 4.4, mh = 2.5, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; const AA = new Float32Array(w * h), N1 = new Float32Array(w * h), N2 = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const X = x / w * mw - 2.2, up = (1 - y / h) * mh, pf = .42 + 1.55 * Math.exp(-(((X - .85) / 1.05) ** 2)), n = vn(x / 30, y / 30) * .55 + vn(x / 13, y / 13) * .28 + vn(x / 5, y / 5) * .17; AA[y * w + x] = up / pf + (n - .5) * .75; N1[y * w + x] = n; N2[y * w + x] = vn(x / 4 + 40, y / 4) * .6 + vn(x / 9, y / 9 + 70) * .4; }
  const im = g.createImageData(w, h), m = new THREE.Mesh(new THREE.PlaneGeometry(mw, mh), new THREE.MeshLambertMaterial({ map: tx, transparent: true, depthWrite: false })); m.position.set(0, mh / 2, .012); m.receiveShadow = true; m.renderOrder = 2; B.g.add(m);
  return p => { m.visible = p > 0; if (!m.visible) return; const d = im.data; for (let i = 0, j = 0; i < AA.length; i++, j += 4) { const q = p * 1.15 - AA[i], ed = Math.exp(-(((q - .035) / .035) ** 2)), b = cl(q / .06), s = cl((N2[i] - .6) / .07) * cl(q / .12) * cl((.75 - q) / .25); let r = lerp(104, 74, ed), gg = lerp(66, 36, ed), bb = lerp(52, 22, ed); r = lerp(r, 250, s); gg = lerp(gg, 247, s); bb = lerp(bb, 238, s); d[j] = r; d[j + 1] = gg; d[j + 2] = bb; d[j + 3] = 255 * cl(Math.max(b * (.5 + .34 * N1[i]), ed * .8 * (q > -.02 ? 1 : 0), s)); } g.putImageData(im, 0, 0); tx.needsUpdate = true; }; })();
const lascas = (() => { const r = rng(8); return [[1.95, .72, .34, 5.5], [-.28, .66, .3, 5.75], [1.1, .62, .3, 5.95], [.35, .72, .33, 6.25], [1.98, 1.65, .25, 6.55], [-.32, 1.4, .22, 6.8]].map(([x, y, s, t]) => { const pts = Array.from({ length: 12 }, (_, i) => { const a = i / 12 * 6.283, k = s * (.72 + r() * .42); return [Math.cos(a) * k * 1.15, Math.sin(a) * k * .85]; }); const sh = new THREE.Shape(); pts.forEach((p, i) => i ? sh.lineTo(...p) : sh.moveTo(...p)); sh.closePath();
  const hueco = add(B.g, new THREE.ShapeGeometry(sh), M.gris, x, y, .016, false); hueco.renderOrder = 3; const piv = new THREE.Group(); piv.position.set(x, y + s * .7, .03); B.g.add(piv); const geo = new THREE.ShapeGeometry(sh); geo.translate(0, -s * .7, 0); const f = add(piv, geo, new THREE.MeshLambertMaterial({ color: FIN.clone().lerp(C('#ffd9c8'), .18), side: THREE.DoubleSide })); return { hueco, piv, f, x, y, s, t, g: r() }; }); })();

/* ---------- daño 2: grieta ---------- */
const grieta = (() => { const r = rng(19), main = [[-.14, 3.5], [-.27, 3.34], [-.22, 3.2], [-.42, 3.05], [-.38, 2.93], [-.56, 2.77], [-.53, 2.63], [-.69, 2.5], [-.66, 2.38], [-.8, 2.26]], ram = [[[-.42, 3.05], [-.62, 3.1], [-.74, 3.02]], [[-.56, 2.77], [-.4, 2.66], [-.36, 2.52]], [[-.22, 3.2], [-.04, 3.12], [.06, 3.16]]], out = []; const tira = (p, w0, w1, t0, dt) => { for (let i = 0; i < p.length - 1; i++) { const a = p[i], b = p[i + 1], k0 = lerp(w0, w1, i / (p.length - 1)), k1 = lerp(w0, w1, (i + 1) / (p.length - 1)), dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([a[0] + nx * k0, a[1] + ny * k0, 0, a[0] - nx * k0, a[1] - ny * k0, 0, b[0] + nx * k1, b[1] + ny * k1, 0, a[0] - nx * k0, a[1] - ny * k0, 0, b[0] - nx * k1, b[1] - ny * k1, 0, b[0] + nx * k1, b[1] + ny * k1, 0], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], 3)); const m = new THREE.Mesh(g, M.tinta.clone()); m.material.side = THREE.DoubleSide; m.position.z = .128; m.userData.id = 900; B.g.add(m); ids.push(m); out.push({ m, t: t0 + i * dt }); } }; tira(main, .042, .022, 8.9, .07); ram.forEach((p, i) => tira(p, .02, .004, 9.15 + i * .12, .07));
  const polvo = Array.from({ length: 26 }, () => { const q = main[Math.floor(r() * main.length)], o = add(B.g, new THREE.IcosahedronGeometry(.015 + r() * .035, 0), r() > .5 ? M.blanco : M.gris, 0, 0, 0); return { o, x: q[0] + (r() - .5) * .1, y: q[1], t: 8.95 + r() * .9, vx: (r() - .5) * .6, vz: .3 + r() * .7, w: r() * 8 }; });
  return { out, polvo }; })();

/* ---------- daño 3: cuarto de atrás ---------- */
const cuarto = (() => { const g = new THREE.Group(); g.position.set(0, 0, -7); B.g.add(g); const p = [], r = rng(4), add1 = (x, y, z, w, d, f) => p.push({ o: bx(g, M.block, x, y, z, w - .015, .225, d - .015), y: y + .1125, f, s: r() });
  for (let f = 0; f < 10; f++) { const y = f * .24, of = f % 2 ? .25 : 0; for (let x = -1.7; x < 1.9; x += .5) { const a = Math.max(-1.7, x - of), b = Math.min(1.9, x + .5 - of); if (b - a > .05 && !(f < 9 && a > .35 && b < 1.4)) add1((a + b) / 2, y, -3.0, b - a, .18, f); } for (let z = -2.9; z < 0; z += .5) [-1.61, 1.81].forEach(x => { const a = Math.max(-2.9, z - of), b = Math.min(0, z + .5 - of); if (b - a > .05 && !(f > 3 && f < 8 && x > 0 && a > -2.1 && b < -.75)) add1(x, y, (a + b) / 2, .18, b - a, f); }); }
  const techo = bx(g, M.losa, .1, 2.42, -1.5, 3.9, .16, 3.3), var_ = []; [[-1.5, -2.8], [1.7, -2.8], [-1.5, -.3], [1.7, -.3]].forEach(([x, z]) => [0, .08].forEach(d => var_.push(cyl(g, M.zoclo, x + d, 2.55, z + d, .014, .014, .6, 6)))); const pta = bx(g, M.metal, .875, 0, -3.02, .98, 2.1, .08); return { p, techo, var_, pta }; })();

/* ---------- números finales ---------- */
const PINS = [[.95, .5, .35, 17.2], [-.75, 3.3, .3, 17.5], [1.75, 2.75, -8.7, 17.8]].map((p, i) => { const d = document.createElement('div'); d.className = 'pin'; d.id = 'pin' + i; d.innerHTML = `<span>${i + 1}</span>`; document.getElementById('pins').appendChild(d); return { d, p }; });

/* ---------- tubería: color + contorno de tinta, promediados ---------- */
const mkRT = (type, depth = true, f = THREE.LinearFilter) => new THREE.WebGLRenderTarget(W, H, { type, depthBuffer: depth, minFilter: f, magFilter: f });
const rt = mkRT(THREE.HalfFloatType), rg = mkRT(THREE.FloatType, true, THREE.NearestFilter), acc = mkRT(THREE.FloatType, false, THREE.NearestFilter);
const idm = new Map(), gm = id => new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { id: { value: id } }, vertexShader: 'varying vec3 n;varying float d;void main(){n=normalMatrix*normal;vec4 p=modelViewMatrix*vec4(position,1.);d=-p.z;gl_Position=projectionMatrix*p;}', fragmentShader: 'varying vec3 n;varying float d;uniform float id;void main(){vec3 q=normalize(n);gl_FragColor=vec4(q.xy,id,d);}' });
ids.forEach(o => { const k = o.userData.id; if (!idm.has(k)) idm.set(k, gm(k)); o.userData.gm = idm.get(k); o.userData.cm = o.material; });
const qs = new THREE.Scene(), qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), vs = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
const mAdd = new THREE.ShaderMaterial({ uniforms: { t: { value: rt.texture }, g: { value: rg.texture }, n: { value: 1 } }, vertexShader: vs, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, depthTest: false, depthWrite: false, toneMapped: false,
  fragmentShader: `varying vec2 v;uniform sampler2D t,g;uniform float n;
  float e(vec4 a,vec4 b,vec4 c){float m=min(a.w,min(b.w,c.w));float id=step(.5,abs(a.z-b.z)+abs(a.z-c.z));float nn=step(.35,length(a.xy-b.xy)+length(a.xy-c.xy));float dd=step(.02,abs(b.w+c.w-2.*a.w)/m);return max(max(id*.9,nn*.75),dd);}
  void main(){vec2 p=vec2(1./1080.,1./1920.);vec4 a=texture2D(g,v);float k=0.;k=max(k,e(a,texture2D(g,v+p*vec2(1.15,0.)),texture2D(g,v-p*vec2(1.15,0.))));k=max(k,e(a,texture2D(g,v+p*vec2(0.,1.15)),texture2D(g,v-p*vec2(0.,1.15))));
  k*=mix(1.,.45,smoothstep(14.,40.,a.w));vec3 c=texture2D(t,v).rgb;c=mix(c,vec3(.018,.009,.006),k*.92);gl_FragColor=vec4(c/n,1.);}` });
const mOut = new THREE.ShaderMaterial({ uniforms: { t: { value: acc.texture } }, vertexShader: vs, depthTest: false, depthWrite: false, toneMapped: false, fragmentShader: 'varying vec2 v;uniform sampler2D t;void main(){vec3 c=texture2D(t,v).rgb;c=mix(c,1.-exp(-(c-.75)/.25)*.25,step(.75,c));gl_FragColor=vec4(mix(c*12.92,1.055*pow(max(c,vec3(.0031308)),vec3(1./2.4))-.055,step(.0031308,c)),1.);}' });
const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mAdd); quad.frustumCulled = false; qs.add(quad);
const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
const SD = new THREE.Vector3(-.52, .8, .62).normalize(), v3 = new THREE.Vector3();

/* ---------- cámara: un solo viaje ---------- */
const K = [ // t, posición, mirada
  [0, [.9, 3.4, 17.5], [0, 3.9, 0]], [1.15, [1.4, 4.2, 24.5], [0, 4.5, 0]], [3.0, [1.9, 4.3, 23], [.25, 4.4, 0]], [4.55, [3.9, 1.5, 6.3], [3.0, 1.45, 0]], [8.35, [3.3, 1.2, 5.3], [3.0, 1.3, 0]], [9.05, [1.1, 2.95, 4.7], [1.95, 3.1, 0]], [11.6, [1.5, 3.2, 4.1], [1.95, 3.1, 0]],
  [12.35, [9.6, 10.5, .5], [2.6, 3.4, -4.6]], [13.15, [9.9, 9.4, -19.2], [2.6, 2.6, -8.4]], [15.35, [8.4, 8.8, -19.8], [2.6, 2.6, -8.4]], [16.0, [19, 12, -7], [2.8, 3.4, -5]], [16.8, [17.9, 12.6, 13.4], [2.5, 4.3, -3.7]], [DUR, [17.0, 11.9, 13.9], [2.5, 4.3, -3.7]]];
const curva = (t, j, c) => { let i = 0; while (i < K.length - 2 && t > K[i + 1][0]) i++; const a = K[i], b = K[i + 1], h = b[0] - a[0], s = cl((t - a[0]) / h); const der = k => { if (k === 0 || k === K.length - 1) return 0; const d0 = (K[k][j][c] - K[k - 1][j][c]) / (K[k][0] - K[k - 1][0]), d1 = (K[k + 1][j][c] - K[k][j][c]) / (K[k + 1][0] - K[k][0]); return d0 * d1 <= 0 ? 0 : 2 * d0 * d1 / (d0 + d1); }; const s2 = s * s, s3 = s2 * s; return (2 * s3 - 3 * s2 + 1) * a[j][c] + (s3 - 2 * s2 + s) * h * der(i) + (-2 * s3 + 3 * s2) * b[j][c] + (s3 - s2) * h * der(i + 1); };

const draw = t => {
  // casa -> dos casas
  const sp = seg(t, .3, 1.0, back); A.g.position.x = -2.35 * sp; B.g.position.x = 2.35 * sp; A.g.position.z = -.02; const sq = 1 + .05 * Math.sin(seg(t, .3, 1.1) * Math.PI); [A, B].forEach(c => c.g.scale.set(2 - sq, sq, 1)); A.g.visible = t > .3;
  // "vale menos"
  const fk = seg(t, 2.2, 2.6, inn), rb = Math.abs(Math.sin(seg(t, 2.6, 3.0) * Math.PI)) * .35 * (1 - seg(t, 2.6, 3.0)); fle.visible = t > 2.2 && t < 3.5; fle.position.set(2.9, lerp(13, 6.35, fk) + rb + seg(t, 3.1, 3.45, inn) * 9, -.4); fle.rotation.y = .25;
  const cu = seg(t, 2.55, 3.3); B.tab.rotation.z = t < 2.55 ? 0 : -1.15 * (1 - Math.exp(-cu * 5) * Math.cos(cu * 11));
  { const c = seg(t, 3.45, 3.95); B.le.rotation.x = c <= 0 ? 0 : 1.53 * (c < .7 ? (c / .7) ** 2 : 1 - .08 * Math.sin((c - .7) / .3 * Math.PI)); }
  // rodillos: cambia la pintura de las dos
  const py = seg(t, 3.2, 4.0, io) * 5.6; [A, B].forEach(c => { c.cara.visible = py > .01; c.cara.scale.y = Math.max(.001, py / 5.6); c.mb.color.copy(INI).lerp(FIN, seg(t, 3.75, 4.0)); c.rod.visible = t > 3.1 && t < 4.3; c.rod.position.set(Math.sin(seg(t, 3.2, 4.0) * 15) * 1.25, t < 4.0 ? Math.max(.25, py) : 5.6 + seg(t, 4.0, 4.3, inn) * 5, 0); });
  // humedad
  hum(seg(t, 4.75, 7.4, out)); lascas.forEach(l => { l.hueco.visible = t > l.t; l.piv.visible = t > l.t - .55; const a = seg(t, l.t - .55, l.t + .15, inn), d = Math.max(0, t - l.t - .15), ty = l.y + l.s * .7, y = Math.max(.05, ty - 4.9 * d * d), cae = y <= .05; l.piv.position.set(l.x + (l.g - .5) * .3 * Math.min(d, .5), y, .03 + Math.min(d, .55) * .9); l.piv.rotation.set(-a * .75 - (cae ? .82 : Math.min(d, .5) * 1.6), cae ? l.g : 0, (l.g - .5) * Math.min(d, .5) * 3); });
  // grieta
  grieta.out.forEach(q => { q.m.visible = t > q.t; }); grieta.polvo.forEach(q => { const d = t - q.t; q.o.visible = d > 0 && d < 1.2; if (d > 0) { q.o.position.set(q.x + q.vx * d, q.y - 3.2 * d * d, .14 + q.vz * d); q.o.rotation.set(q.w * d, q.w * d * .7, 0); } });
  // cuarto de atrás
  cuarto.p.forEach(q => { const t0 = 12.15 + q.f * .1 + q.s * .09, k = seg(t, t0, t0 + .24, inn); q.o.visible = k > 0; q.o.position.y = q.y + (1 - k) * 3.4; }); { const k = seg(t, 13.2, 13.5, inn); cuarto.techo.visible = k > 0; cuarto.techo.position.y = 2.5 + (1 - k) * 3; cuarto.var_.forEach(v => { v.visible = t > 13.5; }); cuarto.pta.visible = t > 13.1; }
  // cámara
  const sh = t > 8.95 && t < 9.5 ? (1 - seg(t, 8.95, 9.5)) * .035 : 0; cam.position.set(curva(t, 1, 0) + Math.sin(t * 71) * sh, curva(t, 1, 1) + Math.cos(t * 83) * sh, curva(t, 1, 2)); cam.lookAt(curva(t, 2, 0), curva(t, 2, 1), curva(t, 2, 2)); cam.updateMatrixWorld(); cielo.position.copy(cam.position);

  R.autoClear = false; R.setClearColor(0x000000, 0); R.setRenderTarget(acc); R.clear(); mAdd.uniforms.n.value = SAMPLES;
  for (let i = 0; i < SAMPLES; i++) {
    const r = Math.sqrt(halton(i + 1, 2)) * .03, g = halton(i + 1, 3) * 6.283; v3.set(SD.x + Math.cos(g) * r, SD.y, SD.z + Math.sin(g) * r).normalize(); sun.position.set(1, 0, -3).addScaledVector(v3, 38); const y = Math.sqrt(1 - .9 * halton(i + 1, 5)), q = halton(i + 1, 7) * 6.283, s = Math.sqrt(1 - y * y); sky.position.set(1 + s * Math.cos(q) * 38, y * 38, -3 + s * Math.sin(q) * 38);
    cam.setViewOffset(W, H, halton(i + 1, 2) - .5, halton(i + 1, 3) - .5, W, H);
    R.setRenderTarget(rt); R.setClearColor(0x000000, 0); R.clear(); R.render(S, cam);
    ids.forEach(o => { o.material = o.userData.gm; }); cielo.visible = false; const dm = humMesh.visible; humMesh.visible = false; R.shadowMap.autoUpdate = false; R.setRenderTarget(rg); R.setClearColor(new THREE.Color(0, 0, 0), 1); R.clear(); R.render(S, cam); R.shadowMap.autoUpdate = true; humMesh.visible = dm; cielo.visible = true; ids.forEach(o => { o.material = o.userData.cm; });
    quad.material = mAdd; R.setRenderTarget(acc); R.render(qs, qc);
  }
  cam.clearViewOffset(); R.setRenderTarget(null); quad.material = mOut; R.render(qs, qc);
  PINS.forEach(q => { const k = seg(t, q.p[3], q.p[3] + .35); q.d.style.visibility = k > 0 ? 'visible' : 'hidden'; if (!k) return; v3.set(q.p[0] + 2.35, q.p[1], q.p[2]).project(cam); q.d.style.transform = `translate(${((v3.x * .5 + .5) * W).toFixed(2)}px,${((-v3.y * .5 + .5) * H).toFixed(2)}px) scale(${back(k).toFixed(3)})`; });
};
const humMesh = B.g.children.find(o => o.isMesh && o.renderOrder === 2);

/* ---------- textos ---------- */
const PG = [
  [0, 1.7, [['Estas', 0], ['dos', 0], ['casas', .2], ['son', .75], ['iguales', .95, 'v']]],
  [1.75, 3.1, [['pero', 1.75], ['una', 1.98], ['vale', 2.2], ['menos', 2.45, 'r']]],
  [3.15, 4.6, [['No', 3.15], ['es', 3.3], ['por', 3.45], ['la', 3.58], ['pintura', 3.7]]],
  [4.65, 6.2, [['Esta', 4.65], ['mancha', 4.85], ['es', 5.25], ['humedad', 5.4, 'a']]],
  [6.25, 8.5, [['y', 6.25], ['dice', 6.4], ['que', 6.65], ['falta', 6.8], ['mantenimiento', 7.1, 'r']]],
  [8.75, 10.15, [['Esta', 8.75], ['grieta', 8.95, 'r'], ['en', 9.35], ['diagonal', 9.47]]],
  [10.2, 11.9, [['puede', 10.2], ['venir', 10.45], ['de', 10.7], ['la', 10.8], ['estructura', 10.95, 'r']]],
  [12.05, 13.55, [['Y', 12.05], ['este', 12.2], ['cuarto', 12.45, 'a'], ['de', 12.8], ['atrás', 12.95]]],
  [13.6, 15.5, [['no', 13.6, 'r'], ['sale', 13.85], ['en', 14.12], ['las', 14.25], ['escrituras', 14.4, 'r']]],
  [15.65, 16.75, [['Antes', 15.65], ['de', 15.95], ['vender', 16.05]]],
  [16.8, 99, [['revisa', 16.8], ['estas', 17.15], ['tres', 17.45, 'r'], ['cosas', 17.75]]],
];
const build = async () => {
  await document.fonts.load('800 96px Archivo'); await document.fonts.ready;
  const box = document.getElementById('caps'), tl = gsap.timeline({ paused: true }), px = { t: 0 };
  // los letreros se pintan con la fuente ya cargada
  [A, B].forEach(c => c.tab.children.forEach(o => { const m = o.userData.cm; if (m && m.map && m.map.image && m.map.image.width === 520) { const g = m.map.image.getContext('2d'); g.fillStyle = '#fff8e8'; g.fillRect(0, 0, 520, 264); g.fillStyle = '#cf2f1b'; g.font = '800 124px Archivo'; g.fillText('SE', 260, 72); g.fillText('VENDE', 260, 192); m.map.needsUpdate = true; } }));
  tl.to(px, { t: DUR, duration: DUR, ease: 'none', onUpdate: () => draw(px.t) }, 0);
  PG.forEach(([a, b, ws], n) => { const d = document.createElement('div'); d.className = 'pg'; d.id = 'pg' + n; d.setAttribute('data-layout-allow-overlap', ''); box.appendChild(d); if (a === 0) gsap.set(d, { visibility: 'visible' }); else tl.set(d, { visibility: 'visible' }, a); if (b < DUR) tl.set(d, { visibility: 'hidden' }, b); ws.forEach(([w, t, k]) => { const s = document.createElement('span'); s.className = 'w ' + (k || ''); s.textContent = w; d.append(s, ' '); if (t > 0) tl.fromTo(s, { opacity: 0 }, { opacity: 1, duration: .07, ease: 'power2.out' }, t); }); });
  tl.fromTo('#doc', { opacity: 0, y: 700, rotation: 14 }, { opacity: 1, y: 0, rotation: 4, duration: .5, ease: 'back.out(1.3)' }, 13.6);
  tl.fromTo('#falta', { opacity: 0 }, { opacity: 1, duration: .12, ease: 'power2.out' }, 14.35); tl.fromTo('#duda', { opacity: 0, scale: .3, transformOrigin: '50% 50%' }, { opacity: 1, scale: 1, duration: .3, ease: 'back.out(2)' }, 14.5);
  tl.to('#doc', { opacity: 0, y: 700, rotation: 12, duration: .35, ease: 'power3.in' }, 15.3);
  draw(0); window.__timelines = window.__timelines || {}; window.__timelines.main = tl;
};
window.__hf = window.__hf || {}; window.__hf.buildReady = window.__hf.buildReady || {}; window.__hf.buildReady.casas = build();
