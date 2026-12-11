import * as THREE from 'three';
import { RoundedBoxGeometry } from './assets/RoundedBoxGeometry.js';

const W = 1080, H = 1920, DUR = 10.5, HW = 2.1, TH = 0.16;
const SAMPLES = 24;                       // pasadas de luz por cuadro (sombras suaves)

/* ---------- utilidades ---------- */
const cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, k) => a + (b - a) * k;
const seg = (t, a, b, e = x => x) => e(cl((t - a) / (b - a)));
const io = x => x < .5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2;
const out = x => 1 - (1 - x) ** 3;
const back = x => x <= 0 ? 0 : 1 + 2.1 * (x - 1) ** 3 + 1.1 * (x - 1) ** 2;
const C = h => new THREE.Color(h);

/* ---------- PLANO: única fuente de datos (metros) ---------- */
const PLAN = {
  muros: [
    { o: 'x', c: 0, a: 0, b: 8, v: [['vent', 3.8, 4.4], ['vent', 5.7, 7.3]] },
    { o: 'x', c: 12, a: 0, b: 8, v: [['vent', .9, 2.9], ['pta', 3.6, 4.6], ['vent', 5.5, 7.2]] },
    { o: 'z', c: 0, a: 0, b: 12, v: [['vent', 4.5, 5.7], ['vtal', 8.1, 11.1]] },
    { o: 'z', c: 8, a: 0, b: 12, v: [['vent', 7.6, 8.8]] },
    { o: 'x', c: 6.4, a: 0, b: 3.3, v: [] },
    { o: 'x', c: 6.4, a: 4.9, b: 8, v: [] },
    { o: 'z', c: 3.3, a: 0, b: 6.4, v: [['pta', 4.9, 5.8]] },
    { o: 'z', c: 4.9, a: 0, b: 6.4, v: [['pta', 4.9, 5.8]] },
    { o: 'x', c: 2.7, a: 3.3, b: 4.9, v: [['pta', 3.7, 4.5]] },
  ],
  cuartos: [['RECÁMARA', 1.65, 4.4], ['RECÁMARA', 6.45, 4.4], ['BAÑO', 4.1, 1.2, .8], ['ESTANCIA', 2.0, 9.2], ['COCINA', 6.1, 8.1], ['COCHERA', 6.35, 14.9]],
};

/* ---------- escena ---------- */
const canvas = document.getElementById('stage');
const R = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true });
R.setPixelRatio(1); R.setSize(W, H, false); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap; R.toneMapping = THREE.NoToneMapping;
const S = new THREE.Scene(), cam = new THREE.PerspectiveCamera(22, W / H, 5, 160);
const mkLight = (int, size, ext) => { const l = new THREE.DirectionalLight(0xffffff, int); l.castShadow = true; l.shadow.mapSize.set(size, size); Object.assign(l.shadow.camera, { left: -ext, right: ext, top: ext, bottom: -ext, near: 1, far: 70 }); l.shadow.bias = -.00025; l.shadow.normalBias = .008; l.shadow.radius = 2; l.target.position.set(4, 0, 8); S.add(l, l.target); return l; };
const sun = mkLight(1.5, 2048, 13), sky = mkLight(1.3, 1024, 14);
S.add(new THREE.AmbientLight(0xffffff, .85));

const std = (c, o = {}) => new THREE.MeshLambertMaterial({ color: C(c), ...o });
const M = { muro: std('#f6f5f1'), tapa: std('#24384b'), madera: std('#d9b98e'), clay: std('#f3f1ec'), gris: std('#c9ced0'), oscuro: std('#3a4650'), azul: std('#5f86b8'), verde: std('#9db59a'), pasto: std('#b9cbaa'), losa: std('#dedfdb'), mosaico: std('#d5dfe2'), barro: std('#cf8a5e'), arbol: std('#a9c19d'), vidrio: new THREE.MeshBasicMaterial({ color: C('#a7d3ea'), transparent: true, opacity: .42, depthWrite: false }), auto: std('#c94b34'), negro: std('#2a3138') };
const add = (g, geo, mat, x, y, z, sh = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = sh; m.receiveShadow = true; g.add(m); return m; };
const bx = (g, mat, x, y, z, w, h, d, r = .04) => add(g, r ? new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01)) : new THREE.BoxGeometry(w, h, d), mat, x, y + h / 2, z);

/* piso general */
const suelo = add(S, new THREE.PlaneGeometry(260, 260), std('#0d2340'), 4, -.1, 8, false); suelo.rotation.x = -Math.PI / 2;
const NAVY = C('#0c2747'), CLARO = C('#dfe4e3');

/* ---------- trazo del plano ---------- */
const trazos = [], lineMat = (c = '#ffffff', op = 1) => new THREE.MeshBasicMaterial({ color: C(c), transparent: true, opacity: op, depthWrite: false });
const linea = (x0, z0, x1, z1, w, t0, t1, mat) => { const L = Math.hypot(x1 - x0, z1 - z0), g = new THREE.PlaneGeometry(L, w); g.translate(L / 2, 0, 0); g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, mat.clone()); m.position.set(x0, .02, z0); m.rotation.y = -Math.atan2(z1 - z0, x1 - x0); m.renderOrder = 3; S.add(m); trazos.push({ m, t0, t1, op: mat.opacity }); return m; };
const fino = lineMat('#ffffff', .92), tenue = lineMat('#9ec7f0', .75), reja = lineMat('#5f93c8', .16), cota = lineMat('#7fc4ff', .95);
for (let i = -12; i <= 20; i++) linea(i, -14, i, 32, .025, -1, -.5, reja);
for (let i = -14; i <= 32; i++) linea(-12, i, 20, i, .025, -1, -.5, reja);

/* muros: huella plana -> volumen */
const muros = [];
PLAN.muros.forEach((w, n) => {
  const t0 = -.35 + n * .17, t1 = t0 + .75, at = u => t0 + (t1 - t0) * (u - w.a) / (w.b - w.a), rise = 3.3 + (w.o === 'x' ? w.c : (w.a + w.b) / 2) * .055 + n * .03;
  const pieza = (a, b, y0, y1, tapa, vidrio) => { const L = b - a, geo = new THREE.BoxGeometry(w.o === 'x' ? L + .012 : TH, 1, w.o === 'x' ? TH : L + .012); geo.translate(0, .5, 0); const m = new THREE.Mesh(geo, vidrio ? M.vidrio : M.muro); const p = w.o === 'x' ? [(a + b) / 2, w.c] : [w.c, (a + b) / 2]; m.position.set(p[0], 0, p[1]); if (vidrio) m.scale[w.o === 'x' ? 'z' : 'x'] = .3; m.castShadow = !vidrio; m.receiveShadow = !vidrio; S.add(m);
    let tp = null; if (tapa) { tp = new THREE.Mesh(new THREE.BoxGeometry(w.o === 'x' ? L + .004 : TH + .004, .03, w.o === 'x' ? TH + .004 : L + .004), M.tapa); tp.position.set(p[0], 0, p[1]); tp.castShadow = true; tp.receiveShadow = true; S.add(tp); }
    muros.push({ m, tp, y0: y0 === 0 ? -.12 : y0, y1, rise }); };
  const ex = (u, e) => (u === w.a || u === w.b) ? u + e * TH / 2 : u;        // empalme de esquinas
  const solido = (a, b) => { pieza(ex(a, -1), ex(b, 1), 0, HW, true); w.o === 'x' ? linea(ex(a, -1), w.c, ex(b, 1), w.c, TH, at(a), at(b), fino) : linea(w.c, ex(a, -1), w.c, ex(b, 1), TH, at(a), at(b), fino); };
  let u = w.a;
  w.v.forEach(([tipo, a, b]) => { solido(u, a); u = b;
    if (tipo !== 'pta') { const s0 = tipo === 'vtal' ? .12 : .75, s1 = tipo === 'vtal' ? 1.9 : 1.75; pieza(a, b, 0, s0, false); pieza(a, b, s1, HW, true); pieza(a, b, s0, s1, false, true); [-.07, 0, .07].forEach(d => w.o === 'x' ? linea(a, w.c + d, b, w.c + d, .028, at(a), at(b), fino) : linea(w.c + d, a, w.c + d, b, .028, at(a), at(b), fino)); }
    else { const r = b - a, s = w.o === 'x' ? -1 : (w.c < 4 ? -1 : 1), k = 14; let prev = null; // hoja + arco
      for (let i = 0; i <= k; i++) { const g = i / k * Math.PI / 2, q = w.o === 'x' ? [a + Math.cos(g) * r, w.c + s * Math.sin(g) * r] : [w.c + s * Math.sin(g) * r, a + Math.cos(g) * r]; if (prev) linea(prev[0], prev[1], q[0], q[1], .026, 1.35 + i * .03, 1.4 + i * .03, tenue); prev = q; }
      w.o === 'x' ? linea(a, w.c, a, w.c + s * r, .045, 1.25, 1.5, fino) : linea(w.c, a, w.c + s * r, a, .045, 1.25, 1.5, fino);
      const hoja = w.o === 'x' ? [a, w.c + s * r / 2, .05, r] : [w.c + s * r / 2, a, r, .05]; const g = new THREE.BoxGeometry(hoja[2], 1, hoja[3]); g.translate(0, .5, 0); const m = new THREE.Mesh(g, M.madera); m.position.set(hoja[0], 0, hoja[1]); m.castShadow = m.receiveShadow = true; S.add(m); muros.push({ m, y0: 0, y1: HW * .93, rise: rise + .25 }); } });
  solido(u, w.b);
});

/* cotas y nombres */
[[0, -1.1, 8, -1.1], [-1.1, 0, -1.1, 12]].forEach(([x0, z0, x1, z1]) => { linea(x0, z0, x1, z1, .04, 1.3, 1.9, cota); const h = z0 === z1; [[x0, z0], [x1, z1]].forEach(([x, z]) => { linea(x - .17, z + .17, x + .17, z - .17, .05, 1.5, 1.6, cota); h ? linea(x, z - .3, x, z + .8, .025, 1.4, 1.6, cota) : linea(x - .3, z, x + .8, z, .025, 1.4, 1.6, cota); }); });
linea(4.95, 12.1, 4.95, 16.4, .03, 1.5, 1.9, tenue); linea(7.75, 12.1, 7.75, 16.4, .03, 1.5, 1.9, tenue); linea(4.95, 16.4, 7.75, 16.4, .03, 1.7, 2.0, tenue);
const letreros = []; const letrero = (txt, x, z, al, t0, color = '#ffffff', rot = 0) => { const c = document.createElement('canvas'), g = c.getContext('2d'), f = '700 96px Archivo'; g.font = f; g.letterSpacing = '6px'; const w = Math.ceil(g.measureText(txt).width) + 24; c.width = w; c.height = 128; g.font = f; g.letterSpacing = '6px'; g.fillStyle = color; g.textBaseline = 'middle'; g.fillText(txt, 12, 68); const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; const m = new THREE.Mesh(new THREE.PlaneGeometry(al * w / 128, al).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false })); m.position.set(x, .03, z); m.rotation.y = rot; m.renderOrder = 4; S.add(m); letreros.push({ m, t0 }); };

/* ---------- pisos interiores y lote ---------- */
const pisos = []; const piso = (mat, x0, z0, x1, z1, y = -.004, t0 = 2.9) => { const mm = mat.clone(); mm.transparent = true; const m = add(S, new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2), mm, (x0 + x1) / 2, y, (z0 + z1) / 2, false); pisos.push({ m, t0 }); return m; };
const maderaTex = (() => { const c = document.createElement('canvas'); c.width = 512; c.height = 512; const g = c.getContext('2d'); let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 8; i++) { let y = -r() * 200; while (y < 512) { const L = 170 + r() * 160, k = r(); g.fillStyle = `rgb(${214 + k * 20},${184 + k * 20},${144 + k * 20})`; g.fillRect(i * 64, y, 64, L); g.fillStyle = 'rgba(120,84,48,.35)'; g.fillRect(i * 64, y, 64, 2); y += L; } g.fillStyle = 'rgba(120,84,48,.35)'; g.fillRect(i * 64, 0, 2, 512); } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; })();
const mosTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#dfe7e9'; g.fillRect(0, 0, 128, 128); g.strokeStyle = '#b4c2c6'; g.lineWidth = 4; g.strokeRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; })();
const conTex = (t, rx, ry) => { const k = t.clone(); k.repeat.set(rx, ry); k.needsUpdate = true; return new THREE.MeshLambertMaterial({ map: k }); };
piso(M.losa, -1, -1, 9, 17.2, -.06);
piso(conTex(maderaTex, 4, 3.2), 0, 0, 8, 6.4); piso(conTex(maderaTex, 4, 2.8), 0, 6.4, 8, 12);
piso(conTex(mosTex, 4, 6.5), 3.3, 0, 4.9, 2.7, .002); piso(conTex(mosTex, 6.5, 6), 5.0, 6.4, 8, 9.2, .002);
piso(M.pasto, -.8, 12.2, 3.3, 17, -.03); piso(std('#eceae4'), 3.5, 12.1, 4.7, 17.2, -.03); piso(std('#cfd3d2'), 4.95, 12.1, 7.75, 17.2, -.03);

/* ---------- muebles: cada grupo nace en su base ---------- */
const muebles = []; const grupo = (x, z, t0, f, rot = 0) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; f(g); S.add(g); muebles.push({ g, t0 }); return g; };
const cama = col => g => { bx(g, M.madera, 0, .05, 0, 1.6, .22, 2.05, .05); bx(g, M.clay, 0, .25, 0, 1.52, .24, 1.95, .1); bx(g, col, 0, .3, .32, 1.6, .24, 1.36, .1); bx(g, M.clay, -.38, .46, -.72, .62, .15, .38, .07); bx(g, M.clay, .38, .46, -.72, .62, .15, .38, .07); bx(g, M.madera, 0, 0, -1.04, 1.7, .95, .09, .04); };
const buro = g => { bx(g, M.madera, 0, 0, 0, .42, .46, .4, .03); add(g, new THREE.CylinderGeometry(.1, .14, .2, 20), M.clay, 0, .68, 0); add(g, new THREE.CylinderGeometry(.02, .02, .14, 8), M.oscuro, 0, .52, 0); };
grupo(1.2, 2.9, 3.75, cama(M.azul), Math.PI / 2); grupo(.38, 1.78, 3.95, buro); grupo(.38, 4.02, 4.0, buro);
grupo(6.45, 1.2, 3.85, cama(M.verde)); grupo(5.32, .4, 4.05, buro); grupo(7.58, .4, 4.1, buro);
grupo(7.62, 4.6, 4.1, g => { bx(g, M.clay, 0, 0, 0, .55, 1.75, 2.1, .03); bx(g, M.gris, -.28, .05, 0, .015, 1.65, .02, 0); });
grupo(1.4, 6.02, 4.05, g => { bx(g, M.clay, 0, 0, 0, 2.2, 1.75, .55, .03); });
grupo(4.1, 1.35, 4.15, g => { bx(g, M.clay, -.45, 0, -.95, .4, .38, .5, .12); bx(g, M.clay, -.45, .34, -1.16, .42, .36, .17, .05); bx(g, M.madera, .45, 0, -1.0, .5, .68, .42, .03); add(g, new THREE.CylinderGeometry(.17, .13, .1, 24), M.clay, .45, .73, -1.0); });
grupo(1.9, 9.1, 4.2, g => { bx(g, std('#e7dccb'), 0, .005, 0, 2.5, .025, 2.7, .01); });
grupo(1.9, 10.5, 4.3, g => { bx(g, M.azul, 0, .1, 0, 2.2, .32, .85, .09); bx(g, M.azul, 0, .3, .34, 2.2, .5, .22, .09); bx(g, M.azul, -1.02, .12, 0, .2, .5, .88, .08); bx(g, M.azul, 1.02, .12, 0, .2, .5, .88, .08); bx(g, M.clay, -.6, .42, .16, .42, .34, .16, .07); });
grupo(1.9, 9.2, 4.4, g => { bx(g, M.madera, 0, .28, 0, 1.05, .07, .6, .03); [[-.44, -.22], [.44, -.22], [-.44, .22], [.44, .22]].forEach(p => bx(g, M.oscuro, p[0], 0, p[1], .05, .3, .05, .01)); });
grupo(1.9, 6.75, 4.35, g => { bx(g, M.madera, 0, .08, 0, 2.0, .38, .4, .03); bx(g, M.negro, 0, .58, -.08, 1.35, .78, .05, .02); bx(g, M.negro, 0, .44, -.08, .3, .16, .12, .02); });
grupo(5.95, 10.55, 4.45, g => { bx(g, M.madera, 0, .68, 0, 1.5, .07, .95, .04); bx(g, M.oscuro, 0, 0, 0, .12, .7, .12, .02); bx(g, M.oscuro, 0, 0, 0, .7, .04, .5, .02); [[-.4, -.82, 0], [.4, -.82, 0], [-.4, .82, Math.PI], [.4, .82, Math.PI]].forEach(p => { const s = new THREE.Group(); s.position.set(p[0], 0, p[1]); s.rotation.y = p[2]; bx(s, M.clay, 0, .4, 0, .44, .07, .44, .03); bx(s, M.clay, 0, .45, -.2, .44, .45, .06, .03); [[-.17, -.17], [.17, -.17], [-.17, .17], [.17, .17]].forEach(q => bx(s, M.madera, q[0], 0, q[1], .04, .42, .04, .01)); g.add(s); }); add(g, new THREE.SphereGeometry(.13, 20, 14), M.barro, 0, .82, 0); });
grupo(6.45, 6.8, 4.25, g => { bx(g, M.clay, -.28, 0, 0, 1.95, .86, .6, .02); bx(g, M.oscuro, -.28, .86, 0, 2.0, .05, .64, .015); bx(g, M.gris, -.8, .905, 0, .55, .02, .38, .01); bx(g, M.negro, .2, .905, 0, .55, .02, .48, .01); bx(g, M.gris, 1.1, 0, .03, .72, 1.8, .68, .05); });

/* exterior */
const auto = grupo(6.35, 14.75, 5.0, g => { bx(g, M.auto, 0, .26, 0, 1.66, .5, 3.7, .2); bx(g, M.negro, 0, .66, .18, 1.42, .46, 1.95, .2); bx(g, M.auto, 0, 1.02, .22, 1.3, .12, 1.45, .06); [[-.78, -1.15], [.78, -1.15], [-.78, 1.15], [.78, 1.15]].forEach(p => { const q = add(g, new THREE.CylinderGeometry(.3, .3, .2, 28), M.negro, p[0], .3, p[1]); q.rotation.z = Math.PI / 2; const c = add(g, new THREE.CylinderGeometry(.16, .16, .22, 20), M.gris, p[0], .3, p[1]); c.rotation.z = Math.PI / 2; }); bx(g, M.clay, -.56, .48, -1.83, .3, .12, .06, .03); bx(g, M.clay, .56, .48, -1.83, .3, .12, .06, .03); }, Math.PI);
grupo(6.35, 14.6, 4.5, g => { [[-1.38, -2.2], [1.38, -2.2], [-1.38, 2.2], [1.38, 2.2]].forEach(p => bx(g, M.oscuro, p[0], 0, p[1], .1, 2.15, .1, .01)); for (let i = 0; i < 9; i++) bx(g, M.madera, 0, 2.2, -2.25 + i * .5625, 2.95, .09, .09, .01); [-1.38, 1.38].forEach(x => bx(g, M.oscuro, x, 2.1, 0, .1, .1, 4.6, .01)); });
const arbol = (x, z, r, t0) => grupo(x, z, t0, g => { add(g, new THREE.CylinderGeometry(.07, .1, 1.1, 10), M.madera, 0, .5, 0); add(g, new THREE.IcosahedronGeometry(r, 4), M.arbol, 0, 1 + r * .75, 0); add(g, new THREE.IcosahedronGeometry(r * .66, 4), M.arbol, r * .62, .85 + r * .7, r * .3); });
arbol(.9, 14.4, .85, 4.6); arbol(-2.7, 10.2, .95, 4.7); arbol(-2.4, 2.2, .8, 4.75); arbol(10.6, 3.4, .95, 4.7); arbol(10.8, 10.6, .85, 4.8); arbol(2.3, 16.1, .5, 4.75);
[[-.35, 12.7], [.35, 12.65], [1.1, 12.7], [1.85, 12.65], [2.6, 12.7]].forEach((p, i) => grupo(p[0], p[1], 4.5 + i * .05, g => add(g, new THREE.IcosahedronGeometry(.32, 3), M.verde, 0, .22, 0)));

/* ---------- eventos: luz y humedad ---------- */
const SUNDIR = new THREE.Vector3(-.7, 1.05, .8).normalize();
const haz = (() => { const p = []; const a = [[0, .12, 8.1], [0, .12, 11.1], [0, 1.9, 11.1], [0, 1.9, 8.1]], f = a.map(q => { const k = q[1] / SUNDIR.y; return [q[0] - SUNDIR.x * k, .012, q[2] - SUNDIR.z * k]; }); const quad = (A, B, D, E) => p.push(...A, ...B, ...D, ...A, ...D, ...E); quad(a[3], a[2], f[2], f[3]); quad(a[0], a[1], f[1], f[0]); quad(a[1], a[2], f[2], f[1]); quad(a[0], a[3], f[3], f[0]); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: C('#ffcf6b'), transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false })); S.add(m);
  const g2 = new THREE.BufferGeometry(); const q = []; [[0, 1, 2], [0, 2, 3]].forEach(t => t.forEach(i => q.push(...f[i]))); g2.setAttribute('position', new THREE.Float32BufferAttribute(q, 3)); const m2 = new THREE.Mesh(g2, new THREE.MeshBasicMaterial({ color: C('#ffd067'), transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false })); m2.position.y = .02; S.add(m2); return { m, m2 }; })();
const hum = (() => { const w = 256, h = 160, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, G = Float32Array.from({ length: 4096 }, r); const vn = (x, y) => { const X = Math.floor(x), Y = Math.floor(y), a = x - X, b = y - Y, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b), q = (i, j) => G[((j & 63) << 6) + (i & 63)]; return lerp(lerp(q(X, Y), q(X + 1, Y), u), lerp(q(X, Y + 1), q(X + 1, Y + 1), u), v); };
  const A = new Float32Array(w * h), N = new Float32Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const up = 1 - y / h, e = Math.abs(x / w - .5) * 2, n = vn(x / 26, y / 26) * .6 + vn(x / 11, y / 11) * .28 + vn(x / 4, y / 4) * .12; A[y * w + x] = up / (1.02 - e * e * .55) + (n - .5) * .5 + Math.max(0, e - .78) * 3; N[y * w + x] = n; }
  const im = g.createImageData(w, h); const m = new THREE.Mesh(new THREE.PlaneGeometry(2.9, HW * .97), new THREE.MeshLambertMaterial({ map: tx, transparent: true, depthWrite: false })); m.position.set(1.65, HW * .485, TH / 2 + .012); m.receiveShadow = true; S.add(m);
  return p => { m.visible = p > 0; if (p <= 0) return; for (let i = 0, j = 0; i < A.length; i++, j += 4) { const q = p * .92 - A[i], ed = Math.exp(-(((q - .03) / .035) ** 2)), b = cl(q / .07); im.data[j] = lerp(150, 112, ed); im.data[j + 1] = lerp(146, 78, ed); im.data[j + 2] = lerp(104, 40, ed); im.data[j + 3] = 255 * cl(b * (.5 + .45 * N[i]) + ed * .5 * (q > -.03 ? 1 : 0)); } g.putImageData(im, 0, 0); tx.needsUpdate = true; }; })();

/* ---------- etiquetas ancladas ---------- */
const MAS = '<circle cx="26" cy="26" r="26" fill="#23a06a"/><path d="M26 14v24M14 26h24" stroke="#fff" stroke-width="6" stroke-linecap="round"/>', MEN = '<circle cx="26" cy="26" r="26" fill="#e0503a"/><path d="M14 26h24" stroke="#fff" stroke-width="6" stroke-linecap="round"/>';
const TAGS = [{ p: [6.35, 2.35, 14.4], t: 5.75, txt: 'Cochera', ic: MAS, dx: -.5, h: 120 }, { p: [.75, .05, 8.9], t: 6.95, txt: 'Luz natural', ic: MAS, dx: -.3, h: 150 }, { p: [1.65, 1.0, .1], t: 8.15, txt: 'Humedad', ic: MEN, dx: -.5, h: 130 }];
const tagBox = document.getElementById('tags'), capBox = document.getElementById('caps');
TAGS.forEach((q, i) => { const d = document.createElement('div'); d.className = 'tag'; d.id = 'tag' + i; d.innerHTML = `<div class="stem" style="height:${q.h}px"></div><div class="dot"></div><div class="pill" style="bottom:${q.h - 4}px" data-layout-allow-overlap><svg viewBox="0 0 52 52" aria-hidden="true">${q.ic}</svg><span>${q.txt}</span></div>`; tagBox.appendChild(d); q.el = d; });

/* ---------- acumulación de luz ---------- */
const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 0 }), acc = new THREE.WebGLRenderTarget(W, H, { type: THREE.FloatType, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
const qs = new THREE.Scene(), qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), vs = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
const mAdd = new THREE.ShaderMaterial({ uniforms: { t: { value: rt.texture }, n: { value: 1 } }, vertexShader: vs, fragmentShader: 'varying vec2 v;uniform sampler2D t;uniform float n;void main(){gl_FragColor=vec4(texture2D(t,v).rgb/n,1.);}', blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, depthTest: false, depthWrite: false, toneMapped: false });
const mOut = new THREE.ShaderMaterial({ uniforms: { t: { value: acc.texture } }, vertexShader: vs, fragmentShader: 'varying vec2 v;uniform sampler2D t;void main(){vec3 c=texture2D(t,v).rgb;c=mix(c,1.-exp(-(c-.7)/.3)*.3,step(.7,c));vec3 s=mix(c*12.92,1.055*pow(max(c,vec3(.0031308)),vec3(1./2.4))-.055,step(.0031308,c));float d=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5;gl_FragColor=vec4(s+d/255.,1.);}', depthTest: false, depthWrite: false, toneMapped: false });
const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mAdd); quad.frustumCulled = false; qs.add(quad);
const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
const SUNU = new THREE.Vector3().crossVectors(SUNDIR, new THREE.Vector3(0, 1, 0)).normalize(), SUNV = new THREE.Vector3().crossVectors(SUNDIR, SUNU);

/* ---------- cámara ---------- */
const pose = t => {
  const k = seg(t, 2.55, 4.7, io), dr = seg(t, 2.55, DUR), f1 = seg(t, 5.2, 6.2, io) * (1 - seg(t, 9.2, 10.2, io));
  return { el: lerp(89.7, 50, k), az: lerp(0, 19, k) + dr * 7, d: lerp(64, 69, k) - f1 * 2 + lerp(1.2, 0, seg(t, 0, 2.6, out)), tx: lerp(3.75, 3.55, k), tz: lerp(5.0, 4.9, k), };
};
const D = Math.PI / 180, v3 = new THREE.Vector3();
const navyWhite = C('#ffffff'), tapaC = C('#24384b');

const draw = t => {
  const p = pose(t), e = p.el * D, a = p.az * D;
  cam.position.set(p.tx + Math.cos(e) * Math.sin(a) * p.d, Math.sin(e) * p.d, p.tz + Math.cos(e) * Math.cos(a) * p.d); cam.up.set(-Math.sin(a) * 1, 0, -Math.cos(a)); if (p.el < 80) cam.up.set(0, 1, 0); cam.lookAt(p.tx, 0, p.tz);
  const m = seg(t, 2.6, 3.45, io);                              // plano -> maqueta
  suelo.material.color.copy(NAVY).lerp(CLARO, m); M.tapa.color.copy(navyWhite).lerp(tapaC, seg(t, 2.7, 3.5));
  trazos.forEach(l => { const k = seg(t, l.t0, l.t1, out), o = l.op * (1 - seg(t, 2.65, 3.2)); l.m.visible = k > 0 && o > .003; l.m.scale.x = Math.max(k, .0001); l.m.material.opacity = o; });
  letreros.forEach(l => { const o = seg(t, l.t0, l.t0 + .25) * (1 - seg(t, 2.55, 2.95)); l.m.visible = o > 0; l.m.material.opacity = o; });
  muros.forEach(w => { const k = t < 2.7 ? 0 : Math.max(.03, back(seg(t, w.rise, w.rise + .85))), y0 = w.y0 * k, h = (w.y1 - w.y0) * k; w.m.visible = k > .002; w.m.position.y = y0; w.m.scale.y = Math.max(h, .001); if (w.tp) { w.tp.visible = k > .002; w.tp.position.y = y0 + h; } });
  pisos.forEach(q => { const o = seg(t, q.t0, q.t0 + .7); q.m.visible = o > 0; q.m.material.opacity = o; });
  muebles.forEach(q => { const k = back(seg(t, q.t0 + .4, q.t0 + .9)); q.g.visible = k > 0; if (q.g !== auto) q.g.scale.setScalar(Math.max(k, .001)); });
  auto.visible = t > 5.0; auto.position.z = lerp(27, 14.75, seg(t, 5.0, 5.85, out)); auto.scale.setScalar(1);
  const lz = seg(t, 6.75, 7.35, out), lz2 = lz * (1 - .45 * seg(t, 8.1, 8.8)); haz.m.material.opacity = .2 * lz2; haz.m2.material.opacity = .5 * lz2; hum(seg(t, 7.85, 9.1, out));
  const N = t < 2.7 ? 8 : SAMPLES; R.setRenderTarget(acc); R.setClearColor(0x000000, 0); R.clear(); R.autoClear = false; mAdd.uniforms.n.value = N;
  for (let i = 0; i < N; i++) {
    const u = halton(i + 1, 2), w = halton(i + 1, 3), r = Math.sqrt(u) * .085, g = w * Math.PI * 2;
    v3.copy(SUNDIR).addScaledVector(SUNU, Math.cos(g) * r).addScaledVector(SUNV, Math.sin(g) * r).normalize(); sun.position.set(4, 0, 8).addScaledVector(v3, 34);
    const y = Math.sqrt(1 - .92 * halton(i + 1, 5)), q = halton(i + 1, 7) * Math.PI * 2, s = Math.sqrt(1 - y * y); sky.position.set(4 + s * Math.cos(q) * 34, y * 34, 8 + s * Math.sin(q) * 34); 
    cam.setViewOffset(W, H, halton(i + 1, 2) - .5, halton(i + 1, 3) - .5, W, H);
    R.setRenderTarget(rt); R.clear(); R.render(S, cam);
    quad.material = mAdd; R.setRenderTarget(acc); R.render(qs, qc);
  }
  cam.clearViewOffset(); R.setRenderTarget(null); quad.material = mOut; R.render(qs, qc); R.autoClear = true;
  cam.updateMatrixWorld();
  TAGS.forEach(q => { const k = seg(t, q.t, q.t + .45), b = back(k); q.el.style.visibility = k > 0 ? 'visible' : 'hidden'; if (!k) return; v3.set(...q.p).project(cam); const x = (v3.x * .5 + .5) * W, y = (-v3.y * .5 + .5) * H; q.el.style.transform = `translate(${x.toFixed(2)}px,${y.toFixed(2)}px)`; const [st, dot, pill] = q.el.children; st.style.transform = `scaleY(${seg(t, q.t, q.t + .25, out)})`; dot.style.transform = `scale(${b})`; const kk = seg(t, q.t + .12, q.t + .45); pill.style.opacity = cl(kk * 2.5); pill.style.transform = `translateX(${q.dx * 100}%) scale(${lerp(.8, 1, back(kk))})`; });
};

/* ---------- textos ---------- */
const PG = [
  [0, 2.6, 'claro', [['Todo', 0], ['avalúo', 0], ['empieza', .3], ['con', .75], ['un', .9], ['plano', 1.02, 'k']]],
  [3.25, 5.3, '', [['Luego', 3.25], ['se', 3.5], ['ve', 3.62], ['la', 3.78], ['casa', 3.9], ['completa', 4.15, 'k']]],
  [5.45, 99, '', [['Y', 5.45], ['qué', 5.6], ['le', 5.78], ['suma', 5.95, 'mas'], ['', 0, 'br'], ['o', 7.9], ['le', 8.02], ['resta', 8.15, 'menos'], ['valor', 8.5]]],
];
const build = async () => {
  await Promise.all([document.fonts.load('700 96px Archivo'), document.fonts.load('500 40px Archivo')]);
  PLAN.cuartos.forEach(([n, x, z, k = 1], i) => letrero(n, x, z, .5 * k, 1.45 + i * .08));
  letrero('8 m', 4, -1.55, .58, 1.8, '#9fd4ff'); letrero('12 m', -1.6, 6, .58, 1.8, '#9fd4ff', Math.PI / 2);
  const tl = gsap.timeline({ paused: true }), px = { t: 0 };
  tl.to(px, { t: DUR, duration: DUR, ease: 'none', onUpdate: () => draw(px.t) }, 0);
  PG.forEach(([a, b, cls, ws], n) => { const d = document.createElement('div'); d.className = 'pg ' + cls; d.id = 'pg' + n; capBox.appendChild(d); if (a === 0) gsap.set(d, { visibility: 'visible' }); else tl.set(d, { visibility: 'visible' }, a); if (b < DUR) tl.set(d, { visibility: 'hidden' }, b);
    ws.forEach(([w, t, k]) => { const s = document.createElement('span'); s.className = 'w ' + (k || ''); s.textContent = w; d.append(s, ' '); if (t > 0) tl.fromTo(s, { opacity: 0 }, { opacity: 1, duration: .14, ease: 'power2.out' }, t); }); });
  draw(0); window.__timelines = window.__timelines || {}; window.__timelines.main = tl;
};
window.__hf = window.__hf || {}; window.__hf.buildReady = window.__hf.buildReady || {};
window.__hf.buildReady.maqueta = build();
