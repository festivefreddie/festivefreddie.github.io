// The walkable part: builds the lobby and the rooms in 3D and moves the visitor about.
import * as THREE from './vendor/three.module.min.js';

const PINK = '#d98c9e';
const STYLES = {
  home:     {lamp:1.25, wall:'#88817f', dim:.56, floor:'planks', shine:.16, frame:'#1a1817', ink:'#f8f1ec', fog:'#2a2623'},
  light:    {lamp:.3, wall:'#dcd8d4', dim:.84, floor:'stone', shine:.16, frame:'#141314', ink:'#1a1819', fog:'#a8a4a1'},
  masters:  {lamp:1.25, wall:'#716a6a', dim:.58, floor:'check',  shine:.24, frame:'#8b8480', ink:'#f8f1ec', fog:'#211d1c', carved:true},
  silk:     {lamp:1.25, wall:'#877f80', dim:.56, floor:'dark',   shine:.3,  frame:'#171414', ink:'#f8f1ec', fog:'#272222'},
  workshop: {lamp:1, wall:'#938d8a', dim:.57, floor:'stone', shine:.12, frame:'#201e1d', ink:'#f8f1ec', fog:'#2b2725'},
  night:    {lamp:1.3, wall:'#5b5354', dim:.54, floor:'dark',  shine:.34, frame:'#322d2b', ink:'#f8f1ec', fog:'#181414'},
  shop:     {lamp:1.25, wall:'#8d8480', dim:.58, floor:'planks', shine:.2, frame:'#1a1817', ink:'#f8f1ec', fog:'#2a2422'},
  lobby:    {lamp:1.25, wall:'#8b8483', dim:.5, floor:'check', shine:.3, frame:'#1a1819', ink:'#f8f1ec', fog:'#1d1918'},
};
const GAP = 2.3, HANG = 1.78, TALL = 1.55;

/* ---------- drawn surfaces ---------- */
let seed = 7;
const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
function paper(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
// Charcoal strokes that wrap at the edges, so the building looks drawn too.
function hatch(g, w, h, n, alpha, slant = 1.1) {
  for (let i = 0; i < n; i++) {
    const x = rnd() * w, y = rnd() * h, l = 20 + rnd() * 90, a = slant + (rnd() - .5) * .35;
    g.strokeStyle = rnd() < .62 ? `rgba(12,10,11,${alpha * rnd()})` : `rgba(255,250,247,${alpha * .7 * rnd()})`;
    g.lineWidth = .6 + rnd() * 1.6;
    g.beginPath();
    for (const ox of [0, -w]) for (const oy of [0, -h]) {
      g.moveTo(x + ox, y + oy); g.lineTo(x + ox + Math.cos(a) * l, y + oy + Math.sin(a) * l);
    }
    g.stroke();
  }
}
const cache = new Map();
const once = (k, f) => cache.get(k) ?? cache.set(k, f()).get(k);

const wallPaper = style => once('w' + style, () => {
  const t = paper(1024, 1024, (g, w, h) => {          // 4 m x 4 m
    g.fillStyle = STYLES[style].wall; g.fillRect(0, 0, w, h);
    if (style === 'home') for (const flip of [0, 1]) {            // wool, woven so quietly it reads as one tone
      g.save(); if (flip) { g.translate(w, 0); g.rotate(Math.PI / 2); }
      for (let x = 0; x < w; x += 256) { g.fillStyle = 'rgba(14,11,10,.09)'; g.fillRect(x, 0, 128, h); }
      g.restore();
    }
    if (style === 'masters') for (let r = 0; r < 8; r++) for (let c = 0; c < 9; c++) {   // damask
      g.save(); g.translate(c * 128 - (r % 2) * 64, r * 128 + 64); g.strokeStyle = 'rgba(10,8,8,.16)'; g.lineWidth = 3;
      for (const q of [1, .55]) { g.beginPath(); g.moveTo(0, -74 * q); g.bezierCurveTo(20 * q, -34 * q, 62 * q, -28 * q, 62 * q, 0); g.bezierCurveTo(62 * q, 28 * q, 20 * q, 34 * q, 0, 74 * q); g.bezierCurveTo(-20 * q, 34 * q, -62 * q, 28 * q, -62 * q, 0); g.bezierCurveTo(-62 * q, -28 * q, -20 * q, -34 * q, 0, -74 * q); g.stroke(); }
      g.restore();
    }
    if (style === 'silk') for (let x = 0; x < w; x++) { const s = Math.sin(x / w * Math.PI * 32) * .5 + Math.sin(x / w * Math.PI * 12 + 1) * .3; g.fillStyle = s > 0 ? `rgba(255,248,246,${s * .12})` : `rgba(8,6,7,${-s * .26})`; g.fillRect(x, 0, 1, h); }
    if (style === 'workshop') for (let r = 0; r < 8; r++) {         // wide boards
      const o = (rnd() - .5) * .1; g.fillStyle = o < 0 ? `rgba(10,8,7,${-o})` : `rgba(255,246,238,${o})`; g.fillRect(0, r * 128, w, 128); g.fillStyle = 'rgba(8,6,6,.45)'; g.fillRect(0, r * 128, w, 3);
      for (let k = 0; k < 9; k++) { g.strokeStyle = `rgba(15,12,11,${.05 + rnd() * .1})`; g.lineWidth = 1 + rnd() * 1.5; const y = r * 128 + 14 + rnd() * 104; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w * .3, y + 7, w * .6, y - 7, w, y); g.stroke(); }
    }
    if (style === 'night') for (let x = 0; x < w; x += 256) {       // tall padded leather panels
      const l = g.createLinearGradient(x, 0, x + 256, 0); l.addColorStop(0, 'rgba(6,4,4,.6)'); l.addColorStop(.09, 'rgba(6,4,4,.05)'); l.addColorStop(.32, 'rgba(255,240,230,.1)'); l.addColorStop(.9, 'rgba(6,4,4,.1)'); l.addColorStop(1, 'rgba(6,4,4,.6)'); g.fillStyle = l; g.fillRect(x, 0, 256, h);
    }
    hatch(g, w, h, ({light:2600, night:900, workshop:1600})[style] ?? 3600, .06);
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(.25, .25);
  return t;
});
const floorPaper = kind => once('f' + kind, () => {
  const t = paper(1024, 1024, (g, w, h) => {
    g.fillStyle = {planks:'#4a4446', stone:'#8b8683', check:'#4b4648', dark:'#2c2725'}[kind]; g.fillRect(0, 0, w, h);
    if (kind === 'planks') for (let x = 0; x < 16; x++) for (let y = -1; y < 3; y++) { const o = (x * 197) % 341; g.fillStyle = `rgba(${rnd() < .5 ? '0,0,0' : '255,245,240'},${rnd() * .18})`; g.fillRect(x * 64, y * 341 + o, 62, 339); g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(x * 64 + 62, 0, 2, h); g.fillRect(x * 64, y * 341 + o, 64, 2); }
    if (kind === 'stone') { g.fillStyle = 'rgba(0,0,0,.35)'; for (let i = 0; i < 1024; i += 256) { g.fillRect(i, 0, 2, h); g.fillRect(0, i, w, 2); } }
    if (kind === 'check') for (let x = 0; x < 4; x++) for (let y = 0; y < 4; y++) if ((x + y) % 2) { g.fillStyle = '#857e7c'; g.fillRect(x * 256, y * 256, 256, 256); }
    hatch(g, w, h, 2600, .22, .1);
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(.25, .25);
  return t;
});
// Lamplight: warm, widest around the drawing itself, gone before it reaches the floor.
const poolTex = () => once('pool', () => paper(256, 256, (g, w, h) => {
  const d = g.createImageData(w, h), edge = Math.exp(-3.2);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const u = x / w * 2 - 1, v = (y / h - .42) / (y / h < .42 ? .42 : .58), a = Math.max(0, (Math.exp(-3.2 * (u * u + v * v)) - edge) / (1 - edge)) ** .8 * 255;
    d.data.set([a, a * .95, a * .9, 255], (y * w + x) * 4);
  }
  g.putImageData(d, 0, 0);
}));
const spillTex = () => once('spill', () => paper(128, 4, (g, w, h) => { const l = g.createLinearGradient(0, 0, w, 0); l.addColorStop(0, '#2c2622'); l.addColorStop(.35, '#3a322d'); l.addColorStop(1, '#000'); g.fillStyle = l; g.fillRect(0, 0, w, h); }));
const fadeTex = () => once('fade', () => paper(4, 128, (g, w, h) => {
  const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, 'rgba(0,0,0,0)'); l.addColorStop(.6, 'rgba(0,0,0,.12)'); l.addColorStop(1, 'rgba(0,0,0,.45)');
  g.fillStyle = l; g.fillRect(0, 0, w, h);
}));
const shadowTex = () => once('shadow', () => paper(128, 128, g => { g.filter = 'blur(9px)'; g.fillStyle = 'rgba(0,0,0,.85)'; g.fillRect(20, 20, 88, 88); }));
const paneTex = () => once('pane', () => paper(256, 512, (g, w, h) => {
  g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.filter = 'blur(5px)'; g.fillStyle = '#c9c2bd';
  for (let r = 0; r < 4; r++) for (let c = 0; c < 2; c++) g.fillRect(26 + c * 106, 24 + r * 118, 94, 106);
}));
const silkTex = () => once('silk', () => { const t = paper(512, 512, (g, w, h) => { g.fillStyle = PINK; g.fillRect(0, 0, w, h); hatch(g, w, h, 1500, .16, 1.5); }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; });
// Doorways are wide round arches.
function arch(dw, dh, grow = 0) {
  const q = dw / 2, R = q + grow, s = dh - q, pts = [[-R, .001], [-R, s]];
  for (let k = 1; k < 48; k++) { const t = Math.PI * (1 - k / 48); pts.push([Math.cos(t) * R, s + Math.sin(t) * R]); }
  return [...pts, [R, s], [R, .001]].map(p => new THREE.Vector2(...p));
}
const bulbTex = () => once('bulb', () => paper(64, 64, (g, w) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, '#fffaf2'); r.addColorStop(.2, '#fff0dc'); r.addColorStop(.3, '#8a7460'); r.addColorStop(.6, '#2a2019'); r.addColorStop(1, '#000'); g.fillStyle = r; g.fillRect(0, 0, w, w); }));
const beamTex = () => once('beam', () => paper(4, 128, (g, w, h) => { const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, '#2c2826'); l.addColorStop(.5, '#110f0e'); l.addColorStop(1, '#000'); g.fillStyle = l; g.fillRect(0, 0, w, h); }));
// Coffers, brighter toward the daylight at the top. Twelve sides, two coffers across each.
const domeTex = () => once('dome', () => paper(2048, 1024, (g, w, h) => {
  const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, '#a79d98'); l.addColorStop(.35, '#6d6562'); l.addColorStop(1, '#4b4443'); g.fillStyle = l; g.fillRect(0, 0, w, h);
  for (let c = 0; c < 24; c++) for (let r = 0; r < 6; r++) { const x = (c + .5) * w / 24, y = (r + .5) * h / 6; for (const [k, a] of [[1, .28], [.74, .3], [.5, .32]]) { const a2 = 34 * k, b2 = 68 * k; g.fillStyle = `rgba(14,10,10,${a})`; g.fillRect(x - a2, y - b2, a2 * 2, b2 * 2); g.fillStyle = 'rgba(255,240,228,.3)'; g.fillRect(x - a2, y + b2 - 4, a2 * 2, 4); } }
  hatch(g, w, h, 2600, .14);
}));
const roundFloor = () => once('round', () => paper(2048, 2048, (g, w) => {
  const c = w / 2, rings = [0, .36, .44, .53, .635, .76, .9, .94, 1]; g.fillStyle = '#3a3433'; g.fillRect(0, 0, w, w);
  for (let k = 1; k < 8; k++) for (let i = 0; i < 48; i++) { const a = (i + (k % 2 ? 0 : 1)) * Math.PI / 24; if (i % 2 || k === 6) continue; g.fillStyle = '#a79e9a'; g.beginPath(); g.arc(c, c, rings[k + 1] * c, a, a + Math.PI / 24); g.arc(c, c, rings[k] * c, a + Math.PI / 24, a, true); g.fill(); }
  g.strokeStyle = '#b9afaa'; g.lineWidth = 6; for (const q of [.9, .94]) { g.beginPath(); g.arc(c, c, q * c, 0, 7); g.stroke(); }
  hatch(g, w, w, 4200, .16, .1);
}));
const RULES = ['Please sit. The bench was built for two.', 'The doors are wide on purpose.', 'Please do not touch the drawings.', 'Take your time.'];
const MULTIPLY_LIGHT = {transparent:true, depthWrite:false, fog:false, blending:THREE.CustomBlending, blendSrc:THREE.DstColorFactor, blendDst:THREE.OneFactor};

function words(lines, w, h, scale = 200, align = 'left', card) {        // lines: [text, size in m, font, colour, y in m]
  return paper(Math.round(w * scale), Math.round(h * scale), g => {
    if (card) { g.fillStyle = card; g.fillRect(0, 0, w * scale, h * scale); }
    g.textAlign = align; g.textBaseline = 'alphabetic';
    const x = align === 'left' ? 2 : w * scale / 2;
    for (const [text, size, font, colour, y] of lines) {
      let px = size * scale; g.font = font.replace('$', px);
      for (let wide; (wide = g.measureText(text).width) > w * scale - 6;) { px *= .99 * (w * scale - 6) / wide; g.font = font.replace('$', px); }   // letters widen as they shrink, so check again
      g.fillStyle = colour; g.fillText(text, x, y * scale);
    }
  });
}
const SERIF = "500 $px Fraunces, Georgia, serif", SANS = "400 $px 'Work Sans', Arial, sans-serif";

/* ---------- the gallery ---------- */
export class Gallery {
  constructor(canvas, museum, on) {
    this.m = museum; this.on = on; this.canvas = canvas;
    this.r = new THREE.WebGLRenderer({canvas, antialias:true, powerPreference:'high-performance'});
    this.r.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.cam = new THREE.PerspectiveCamera(58, 1, .05, 120); this.cam.rotation.order = 'YXZ';
    this.yaw = this.pitch = 0; this.keys = new Set(); this.move = null; this.active = false;
    this.calm = matchMedia('(prefers-reduced-motion: reduce)');
    this.atlas = new THREE.Texture();
    this.ready = new THREE.TextureLoader().loadAsync('atlas.jpg').then(t => { this.atlas = t; t.colorSpace = THREE.SRGBColorSpace; });
    this.bitmaps = new THREE.ImageBitmapLoader().setOptions({imageOrientation:'flipY', ...(matchMedia('(pointer: coarse)').matches && {resizeWidth:600, resizeQuality:'high'})});
    new ResizeObserver(() => this.fit()).observe(canvas.parentElement);
    this.input(); this.fit();
    this.tick = this.tick.bind(this);
  }

  /* building */
  begin(style) {
    this.scene?.traverse(o => { o.geometry?.dispose(); for (const m of [o.material].flat()) if (m) { if (m.map?.userData.own) m.map.dispose(); m.dispose(); } });
    this.job = (this.job ?? 0) + 1;
    this.scene = new THREE.Scene(); this.st = STYLES[style];
    this.scene.background = new THREE.Color(this.st.fog);
    this.g = new THREE.Group(); this.hits = []; this.arts = []; this.stands = []; this.blocks = []; this.doors = []; this.round = 0; this.at = null;
  }
  add(geo, mat, x, y, z, ry = 0, rx = 0) { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.rotation.set(rx, ry, 0); this.g.add(o); return o; }
  basic(o) { return new THREE.MeshBasicMaterial(o); }
  // A wall in metres with door holes: [centre, width, height]
  wall(w, h, x, z, ry, holes = [], style = this.style) {
    const s = new THREE.Shape([[-w / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]].map(p => new THREE.Vector2(...p)));
    for (const [c, dw, dh] of holes) s.holes.push(new THREE.Path(arch(dw, dh).map(p => p.setX(p.x + c))));
    this.add(new THREE.ShapeGeometry(s), this.basic({map:wallPaper(style), color:new THREE.Color().setScalar(this.st.dim)}), x, 0, z, ry);
    const off = new THREE.Vector3(Math.sin(ry), 0, Math.cos(ry)).multiplyScalar(.012), ao = () => this.basic({map:fadeTex(), transparent:true, depthWrite:false, fog:false});
    this.add(new THREE.PlaneGeometry(w, .9), ao(), x + off.x, .45, z + off.z, ry);
    const top = this.add(new THREE.PlaneGeometry(w, 1.5), ao(), x + off.x, h - .75, z + off.z, ry); top.rotation.z = Math.PI;
  }
  pool(x, y, z, ry, w, h, times = this.st.lamp) {
    for (let i = 0; i < times; i++) this.add(new THREE.PlaneGeometry(w, h), this.basic({map:poolTex(), color:new THREE.Color().setScalar(Math.min(1, times - i) ** 2.2), ...MULTIPLY_LIGHT}), x + Math.sin(ry) * (.02 + i * .003), y, z + Math.cos(ry) * (.02 + i * .003), ry);
  }
  // Lamplight on a wall that leaves the doorway itself alone, so the drawing inside keeps its darks.
  halo(x, y, z, ry, w, h, dw, dh) {
    const s = new THREE.Shape([[-w / 2, .02], [w / 2, .02], [w / 2, y + h / 2], [-w / 2, y + h / 2]].map(p => new THREE.Vector2(...p))); s.holes.push(new THREE.Path(arch(dw, dh, .1).map(p => p.setY(Math.max(.03, p.y)))));
    const geo = new THREE.ShapeGeometry(s), p = geo.attributes.position, uv = geo.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + .5, (p.getY(i) - y) / h + .5);
    this.add(geo, this.basic({map:poolTex(), ...MULTIPLY_LIGHT}), x + Math.sin(ry) * .02, 0, z + Math.cos(ry) * .02, ry);
  }
  thumb(i) {
    const t = this.atlas.clone(), {cols, rows} = this.m; t.userData.own = true;
    t.repeat.set(1 / cols, 1 / rows); t.offset.set(i % cols / cols, 1 - (Math.floor(i / cols) + 1) / rows); t.needsUpdate = true;
    return t;
  }
  // The picture that fills in a moment later: a drawing by number, or a book cover by address.
  cover(c) { if (typeof c === 'number') return this.thumb(c); const t = paper(4, 4, g => { g.fillStyle = '#4a4241'; g.fillRect(0, 0, 4, 4); }); t.userData.own = true; return t; }
  hang(i, x, z, ry, scale = 1) {
    const w = this.m.works[i], ratio = w.w / w.h, h = Math.min(TALL, 1.5 / ratio) * scale, wd = h * ratio, st = this.st, b = st.carved ? .11 : .05;
    const n = [Math.sin(ry), Math.cos(ry)], at = d => [x + n[0] * d, z + n[1] * d];
    const put = (geo, mat, d, y = HANG) => { const [px, pz] = at(d); return this.add(geo, mat, px, y, pz, ry); };
    this.pool(x, HANG - .1, z, ry, 3.2 * scale, 3.8);
    put(new THREE.PlaneGeometry(wd + .55, h + .55), this.basic({map:shadowTex(), transparent:true, depthWrite:false, fog:false}), .03, HANG - .07);
    const side = this.basic({color:new THREE.Color(st.frame).multiplyScalar(.6)}), face = this.basic({color:st.frame});
    const frame = put(new THREE.BoxGeometry(wd + b * 2, h + b * 2, .07), [side, side, face, side, face, side], .05);
    if (st.carved) put(new THREE.BoxGeometry(wd + b, h + b, .03), this.basic({color:'#3a3536'}), .08);
    put(new THREE.PlaneGeometry(wd + .03, h + .03), this.basic({color:'#cfc5bd', fog:false}), st.carved ? .097 : .087);   // a pale edge, so dark drawings stay clear of a dark frame
    const art = put(new THREE.PlaneGeometry(wd, h), this.basic({map:this.thumb(i), fog:false}), st.carved ? .1 : .09);
    const tag = put(new THREE.PlaneGeometry(.5, .11), this.basic({map:words([[w.title, .05, SANS, '#1a1819', .07]], .5, .11, 620, 'center', '#e9e1dd'), fog:false}), .035, HANG - h / 2 - b - .16);
    tag.material.map.userData.own = true;
    for (const o of [frame, art]) { o.userData.work = i; this.hits.push(o); }
    this.arts.push({i, art, x, z});
    this.stands.push({i, x, z, ry, w:wd, h, tag});
  }
  door(x, z, ry, dw, dh, to, label, cover, big) {
    const n = [Math.sin(ry), Math.cos(ry)], t = [n[1], -n[0]], ink = this.st.ink, deep = big ? 1.3 : 1.5;
    const jamb = this.basic({color:'#0f0d0e', side:THREE.DoubleSide}), at = (a, d) => [x + t[0] * a + n[0] * d, z + t[1] * a + n[1] * d];
    const ring = new THREE.Shape(arch(dw, dh, .11)); ring.holes.push(new THREE.Path(arch(dw, dh)));
    this.add(new THREE.ExtrudeGeometry(ring, {depth:.16, bevelEnabled:false}), jamb, x - n[0] * .05, 0, z - n[1] * .05, ry);
    const dark = () => this.basic({map:wallPaper('lobby'), color:'#8f8680', side:THREE.DoubleSide});
    const [bx, bz] = at(0, -deep), mid = at(0, -deep / 2);
    const rw = dw + .5, rh = dh + .5;
    this.add(new THREE.PlaneGeometry(rw, rh), dark(), bx, rh / 2, bz, ry);
    for (const s of [-1, 1]) { const [px, pz] = at(s * rw / 2, -deep / 2); this.add(new THREE.PlaneGeometry(deep, rh), dark(), px, rh / 2, pz, ry + Math.PI / 2); }
    this.add(new THREE.BoxGeometry(rw, .02, deep - .1), dark(), mid[0], rh, mid[1], ry);
    this.pool(bx, dh * .5, bz, ry, dw * 1.9, dh * 1.5, big ? 1.2 : 2);
    const hh = Math.min(dh * .5, dw * .82), ww = hh * .8, [ax, az] = at(0, -deep + .05);
    this.add(new THREE.BoxGeometry(ww + .1, hh + .1, .04), jamb, ax, dh * .52, az, ry);
    const art = this.add(new THREE.PlaneGeometry(ww, hh), this.basic({map:this.cover(cover), fog:false}), at(0, -deep + .08)[0], dh * .52, at(0, -deep + .08)[1], ry);
    if (big) this.arts.push({i:cover, art, x, z, src:typeof cover === 'string' && cover});
    const lw = big ? 3.2 : 1.7, lh = big ? .55 : .3, [lx, lz] = at(0, .03);
    const sign = this.add(new THREE.PlaneGeometry(lw, lh), this.basic({map:words([[label, big ? .4 : .17, SERIF, ink, lh * .74]], lw, lh, 260, 'center'), transparent:true, depthWrite:false, fog:false}), lx, dh + (big ? .6 : .2) + lh / 2, lz, ry);
    sign.material.map.userData.own = true;
    const [hx, hz] = at(0, .1), hit = this.add(new THREE.PlaneGeometry(dw + .2, dh + .7), this.basic({transparent:true, opacity:0, depthWrite:false}), hx, dh / 2 + .3, hz, ry);
    const d = {to, x, z, ry}; hit.userData.door = d; this.hits.push(hit, sign); sign.userData.door = d; this.doors.push(d);
  }
  // A love seat for large men, already sat in.
  bench(z, pink) {
    const L = 2.6, B = 1.2, soft = new THREE.BoxGeometry(B, .32, L, 14, 3, 40), p = soft.attributes.position, lam = o => new THREE.MeshLambertMaterial(o);
    for (let i = 0; i < p.count; i++) {
      let X = p.getX(i), Y = p.getY(i), Z = p.getZ(i); const ex = Math.abs(X) / (B / 2), ez = Math.abs(Z) / (L / 2), round = 1 - .1 * Math.max(0, Math.abs(Y) / .16 - .2);
      if (Y > 0) Y += .05 * (1 - ex ** 4) * (1 - ez ** 6) - .15 * (Y / .16) * (Math.exp(-((X / .34) ** 2) - ((Z - .5) / .34) ** 2) + Math.exp(-((X / .34) ** 2) - ((Z + .48) / .38) ** 2));
      p.setXYZ(i, X * round, Y, Z * (1 - (1 - round) * .5));
    }
    soft.computeVertexNormals();
    this.add(soft, lam(pink ? {map:silkTex()} : {color:'#57504f'}), 0, .5, z);
    this.add(new THREE.BoxGeometry(B + .04, .16, L + .04), lam({color:'#2b2728'}), 0, .3, z);
    for (const a of [-1, 1]) for (const b of [-1, 1]) { const f = this.add(new THREE.SphereGeometry(.12, 16, 12), lam({color:'#1b1819'}), a * .46, .11, z + b * 1.1); f.scale.y = .95; }
    const sh = this.add(new THREE.PlaneGeometry(2, 3.4), this.basic({map:shadowTex(), transparent:true, depthWrite:false, fog:false}), 0, .012, z, 0, -Math.PI / 2); sh.userData.floor = true;
    this.blocks.push([-.9, .9, z - 1.55, z + 1.55]);
  }
  // Fur is thousands of single charcoal strokes. Each root: [x, y, z, nx, ny, nz, tone]
  fur(roots, length, width, lie = [0, -.7, .55]) {
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute([-.5, 0, 0, .5, 0, 0, .12, .6, .1, 0, 1, .26], 3)); geo.setIndex([0, 1, 2, 0, 2, 3]);
    const o = new THREE.InstancedMesh(geo, this.basic({color:'#ffffff', side:THREE.DoubleSide}), roots.length), m = new THREE.Matrix4(), n = new THREE.Vector3(), d = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Color(), lamp = new THREE.Vector3(-.35, .85, .45).normalize();
    for (let i = roots.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [roots[i], roots[j]] = [roots[j], roots[i]]; } // mixed, so the mirror image can draw just some
    roots.forEach(([x, y, z, nx, ny, nz, tone = 1], i) => {
      n.set(nx, ny, nz); d.set(lie[0] + (rnd() - .5) * .7, lie[1] + (rnd() - .5) * .5, lie[2] + (rnd() - .5) * .6); d.addScaledVector(n, -d.dot(n)).addScaledVector(n, .42).normalize();
      a.crossVectors(d, n).normalize(); b.crossVectors(a, d); const l = length * (.6 + rnd() * .8);
      m.makeBasis(a.multiplyScalar(width * (.6 + rnd() * .8)), d.multiplyScalar(l), b.multiplyScalar(l)).setPosition(x, y, z); o.setMatrixAt(i, m);
      const k = (.06 + .17 * Math.max(0, n.dot(lamp))) * tone * (.7 + rnd() * .6); o.setColorAt(i, c.setRGB(k, k * .92, k * .87));
    });
    o.frustumCulled = false; o.userData.fur = true; this.g.add(o); return o;
  }
  rug(z) {
    const a = 1.95, b = 2.5, roots = [];
    for (let i = a * b * 2600; i > 0; i--) { const t = rnd() * 6.283, q = Math.sqrt(rnd()); roots.push([Math.cos(t) * a * q, .01, z + Math.sin(t) * b * q, 0, 1, 0, 1]); }
    this.fur(roots, .13, .024, [.2, 0, .9]);
    this.add(new THREE.CircleGeometry(1, 48), this.basic({color:'#3a3431'}), 0, .008, z, 0, -Math.PI / 2).scale.set(a, b, 1);
  }
  // A round daybed big enough for anybody, with the middle already lain in. Gives back its height at any spot.
  daybed(cz, base) {
    const R = 2.45, dent = (x, z) => .24 * Math.exp(-(((x + .35) / .95) ** 2) - (((z - cz - .3) / .8) ** 2)), top = r => .46 + .46 * Math.max(0, 1 - (r / R) ** 7) ** .4;
    const pts = [...Array.from({length:40}, (_, i) => [R * Math.sin(i / 39 * Math.PI / 2), 0]).map(([q]) => [q, top(q)]), [R + .03, .4], [R - .05, .36], [R + .04, .3], [R + .05, .18], [R - .02, .08], [R - .12, .07]].map(p => new THREE.Vector2(...p));
    const geo = new THREE.LatheGeometry(pts, 96), p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), seam = 1 - .035 * Math.abs(Math.cos(Math.atan2(z, x) * 8)) ** 14; p.setXYZ(i, x * seam, y > .5 ? y - dent(x, z + cz) : y, z * seam); }
    geo.computeVertexNormals();
    this.add(geo, new THREE.MeshLambertMaterial({color:'#6b615d', side:THREE.DoubleSide}), 0, base, cz);
    this.blocks.push([-3.6, 3.6, cz - 3.6, cz + 4.7]);
    return (x, z) => { const r = Math.hypot(x, z - cz), step = q => 1 / (1 + Math.exp((r - q) / .05)); return .05 + .18 * step(4.3) + .18 * step(3.62) + (.9 - dent(x, z)) / (1 + Math.exp((r - R - .32) / .1)); };   // where cloth would lie
  }
  lay(w, h, x, z, tex, colour) {            // light falling on the floor
    const o = this.add(new THREE.PlaneGeometry(w, h), this.basic({map:tex, color:colour, transparent:true, depthWrite:false, fog:false, blending:THREE.AdditiveBlending}), x, .014, z, 0, -Math.PI / 2); o.userData.floor = true; return o;
  }
  cloth(nu, nv, point, pink = true) {
    const geo = new THREE.PlaneGeometry(1, 1, nu, nv), p = geo.attributes.position, uv = geo.attributes.uv;
    for (let i = 0; i < p.count; i++) p.setXYZ(i, ...point(uv.getX(i), 1 - uv.getY(i)));
    geo.computeVertexNormals();
    return new THREE.Mesh(geo, new THREE.MeshLambertMaterial({map:pink ? silkTex() : null, color:pink ? '#ffffff' : '#6b6467', side:THREE.DoubleSide}));
  }
  finish(w, near, far, own) {                     // floor, mirror image, fog, lights for cloth
    const len = near - far;
    this.g.traverse(o => { if (o.material?.transparent || o.material?.[0]?.transparent) o.renderOrder = o.userData.floor ? 7 : 10; });
    const mirror = this.g.clone(true); mirror.scale.y = -1;
    mirror.traverse(o => { if (o.renderOrder) { o.renderOrder = 1; if (o.userData.floor) o.visible = false; } if (o.userData.fur) o.count = Math.ceil(o.count / 5); });
    const floor = own ?? new THREE.Mesh(new THREE.PlaneGeometry(w, len), this.basic({map:floorPaper(this.st.floor), transparent:true, opacity:1 - this.st.shine}));
    if (!own) { const uv = floor.geometry.attributes.uv; for (let i = 0; i < 4; i++) uv.setXY(i, uv.getX(i) * w, uv.getY(i) * len); }
    floor.rotation.x = -Math.PI / 2; floor.position.z = (near + far) / 2; floor.renderOrder = 5; floor.userData.ground = true;
    this.hits.push(floor);
    const sun = new THREE.DirectionalLight('#fff4ee', 2.6); sun.position.set(-3, 6, 4);
    this.scene.add(this.g, mirror, floor, sun, new THREE.HemisphereLight('#ffffff', '#5a4248', 1.1));
    this.scene.fog = new THREE.Fog(this.st.fog, 9, Math.max(34, len * 1.25));
    this.box = [-w / 2 + .5, w / 2 - .5, far + .6, near - .5];
    this.fit(); this.feed();
  }

  // Theater lights: every bulb is one soft glowing point.
  bulbs(list, size = .5) {
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(list.flat(), 3));
    const o = new THREE.Points(geo, new THREE.PointsMaterial({map:bulbTex(), size, transparent:true, depthWrite:false, fog:false, blending:THREE.AdditiveBlending})); o.frustumCulled = false; this.g.add(o);
  }
  // A round hall with twelve sides: a great column at each corner, six lit doorways in front, a dome above.
  lobby() {
    this.begin(this.style = 'lobby'); this.room = null;
    const R = 11, H = 7.2, TAU = Math.PI * 2, side = R * 2 * Math.sin(TAU / 24), flat = R * Math.cos(TAU / 24), dw = 2.6, dh = 3.9, F = this.m.floors;
    const first = f => this.m.works.findIndex(w => w.room === f.rooms[0].id), cover = f => Math.max(first(f), this.m.works.findIndex(w => w.id === f.cover));
    const lam = (color, o) => new THREE.MeshLambertMaterial({color, side:THREE.DoubleSide, ...o}), bulbs = [], V = THREE.Vector2;
    for (let k = 0; k < 12; k++) {
      const a = (k - 5.5) * TAU / 12, x = Math.sin(a) * flat, z = -Math.cos(a) * flat, ry = -a, f = k > 2 && k < 9 ? F[k - 3] : k === 9 ? {name:'Museum Shop', shop:true} : null, t = [Math.cos(ry), -Math.sin(ry)], n = [Math.sin(ry), Math.cos(ry)];
      this.wall(side + .02, H, x, z, ry, f ? [[0, dw, dh]] : []); if (f) this.halo(x, 2.7, z, ry, side, 8, dw, dh); else this.pool(x, 2.4, z, ry, side, 7, .8);
      if (f) this.door(x, z, ry, dw, dh, f.shop ? 'shop' : f.rooms[0].id, f.name, f.shop ? this.m.shop[0].books[0].cover : cover(f), true);
      const q = dw / 2 + .24, s = dh - dw / 2, at = (u, y) => bulbs.push([x + t[0] * u + n[0] * .16, y, z + t[1] * u + n[1] * .16]);
      for (let y = .25; y < s; y += .34) { at(-q, y); at(q, y); } for (let i = 0; i <= 14; i++) at(Math.cos(i / 14 * Math.PI) * q, s + Math.sin(i / 14 * Math.PI) * q);
      const name = {5:'Freddie', 6:'Stein'}[k]; if (name) { const o = this.add(new THREE.PlaneGeometry(5, 1.6), this.basic({map:words([[name, 1.2, SERIF, this.st.ink, 1.2]], 5, 1.6, 240, 'center'), transparent:true, depthWrite:false, fog:false}), x + n[0] * .05 + t[0] * (k < 6 ? -.3 : .3), 5.85, z + n[1] * .05 + t[1] * (k < 6 ? -.3 : .3), ry); o.material.map.userData.own = true; }
    }
    // columns: fluted, thick in the middle, on soft stacked cushions
    const many = (geo, mat, list) => { const o = new THREE.InstancedMesh(geo, mat, list.length), m = new THREE.Matrix4(); list.forEach((a, i) => o.setMatrixAt(i, m.makeRotationY(a[3] ?? 0).setPosition(a[0], a[1], a[2]))); o.frustumCulled = false; this.g.add(o); return o; };
    const corners = Array.from({length:12}, (_, k) => [Math.sin(k * TAU / 12) * (R - .75), 0, Math.cos(k * TAU / 12) * (R - .75), k * TAU / 12]);
    const shaft = new THREE.LatheGeometry(Array.from({length:40}, (_, i) => { const v = i / 39; return new V(.5 + .2 * Math.sin(Math.PI * Math.min(1, v * 1.12)) ** 1.3 - .05 * v, .95 + v * (H - 2)); }), 96), p = shaft.attributes.position;
    for (let i = 0; i < p.count; i++) { const k = 1 - .07 * Math.abs(Math.cos(Math.atan2(p.getZ(i), p.getX(i)) * 8)) ** 6; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } shaft.computeVertexNormals();
    const roll = (c, y, t) => Array.from({length:13}, (_, i) => new V(c + Math.cos(-Math.PI / 2 + i / 12 * Math.PI) * t, y + Math.sin(-Math.PI / 2 + i / 12 * Math.PI) * t));
    many(shaft, lam('#a89f9b'), corners);
    many(new THREE.LatheGeometry([...roll(.72, .26, .26), ...roll(.62, .7, .2)], 48), lam('#625754'), corners);
    many(new THREE.LatheGeometry([...roll(.48, H - .98, .1), ...roll(.58, H - .68, .22)], 48), lam('#625754'), corners);
    // cornice, dome, ribs, and daylight from the top
    const ring = (pts, c) => this.add(new THREE.LatheGeometry(pts.map(q => new V(...q)), 12), lam(c, {flatShading:true}), 0, 0, 0);
    ring([[R, H - .5], [R - .5, H - .42], [R - .55, H - .2], [R - 1.1, H - .1], [R - 1.15, H + .16], [R - .2, H + .2]], '#8f8682');
    for (let k = 0; k < 12; k++) for (let i = 0; i < 12; i++) { const a = k * TAU / 12, b = a + TAU / 12, u = (i + .5) / 12, q = R - 1.2; bulbs.push([(Math.sin(a) * (1 - u) + Math.sin(b) * u) * q, H + .03, (Math.cos(a) * (1 - u) + Math.cos(b) * u) * q]); }
    const top = 2.5, open = Math.asin(top / R), rise = .5, up = t => [Math.sin(t) * (R - .1), H + Math.cos(t) * R * rise], eye = up(open)[1];
    const dome = this.add(new THREE.SphereGeometry(R, 12, 40, 0, TAU, open, Math.PI / 2 - open), this.basic({map:domeTex(), side:THREE.BackSide, fog:false}), 0, H, 0); dome.scale.y = rise;
    const arc = Array.from({length:25}, (_, i) => { const q = up(open + (Math.PI / 2 - open) * i / 24); return new THREE.Vector3(0, q[1], q[0]); });
    many(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(arc), 40, .13, 8), lam('#a89f9b'), corners.map(c => [0, 0, 0, c[3]]));
    for (const c of corners) for (let i = 1; i < 12; i++) { const q = up(open + (Math.PI / 2 - open) * i / 12); bulbs.push([Math.sin(c[3]) * (q[0] - .2), q[1] - .12, Math.cos(c[3]) * (q[0] - .2)]); }
    this.add(new THREE.TorusGeometry(top, .2, 12, 64), lam('#a89f9b'), 0, eye, 0, 0, Math.PI / 2);
    this.add(new THREE.CylinderGeometry(top, top, .9, 64, 1, true), this.basic({color:'#d9d1cc', side:THREE.BackSide, fog:false}), 0, eye + .45, 0);
    this.add(new THREE.CircleGeometry(top, 64), this.basic({color:'#fffaf6', fog:false}), 0, eye + .9, 0, 0, Math.PI / 2);
    this.add(new THREE.CylinderGeometry(top * .95, 4.4, eye, 64, 1, true), this.basic({map:beamTex(), transparent:true, depthWrite:false, fog:false, side:THREE.DoubleSide, blending:THREE.AdditiveBlending}), 0, eye / 2, 0);
    this.bulbs(bulbs);
    // a round stage, and the one pink thing: silk falling from the top of the dome over the daybed
    for (const [q, h, c] of [[4.1, .18, '#4a4341'], [3.45, .36, '#5a524f']]) this.add(new THREE.CylinderGeometry(q, q + .03, h, 96), lam(c), 0, h / 2, 0);
    const bed = this.daybed(0, .36), fall = .5, back = -1.5, land = bed(0, back), high = eye + .7;
    this.g.add(this.cloth(150, 230, (u, v) => {
      const c = u - .5, down = Math.min(1, v / fall), out = Math.max(0, (v - fall) / (1 - fall)), pleat = Math.sin(u * 40 + Math.sin(v * 5) * 1.4) * (.17 - .06 * down) + Math.sin(u * 13 + v * 4) * .1, sway = Math.sin(v * 8) * .16;
      if (!out) return [c * (.6 + 1.4 * down ** 6) + sway, high + (land - high) * down, back + pleat];
      const wide = 1 - (1 - out) ** 3, x = c * (2 + 2.7 * wide) + Math.sin(fall * 8) * .16 + Math.sin(out * 5) * .3 * out, z = back + pleat * (1 - wide) + out * 5.7 + Math.cos(c * 6) * .35 * out;
      return [x, Math.max(.04, bed(x, z) + Math.abs(pleat) * .7 + .04), z + Math.sin(x * 5 + 1) * .09 * out];
    }));
    // and swags of it, slung from the dome to the columns
    const swag = this.cloth(18, 60, (u, v) => { const q = top - .1 + (R - 1.5 - top) * v, sag = Math.sin(Math.PI * v), w = .5 + .75 * sag; return [(u - .5) * w, eye - .1 + (H - .75 - eye) * v - 1.5 * sag - .28 * sag * Math.cos((u - .5) * Math.PI), q + Math.sin(u * 26) * .05]; });
    swag.material.emissive.set('#54303a'); many(swag.geometry, swag.material, corners.filter((_, k) => k % 2).map(c => [0, 0, 0, c[3]]));
    const floor = new THREE.Mesh(new THREE.CircleGeometry(R, 96), this.basic({map:roundFloor(), transparent:true, opacity:1 - this.st.shine}));
    this.finish(R * 2, R, -R, floor); this.round = R - 1.7;
    this.place(0, 9.2, 0, this.cam.aspect < 1 ? .2 : .17);
  }

  // The shop: every book face out on lit shelves, and a round table with silk down to the floor.
  shop() {
    this.begin(this.style = 'shop'); this.room = 'shop';
    const W = 9.4, H = 4.6, near = 4.4, far = -5.4, len = near - far, mid = (near + far) / 2, [pictures, math, tales] = this.m.shop, bulbs = [], lam = color => new THREE.MeshLambertMaterial({color, side:THREE.DoubleSide});
    this.wall(len, H, -W / 2, mid, Math.PI / 2); this.wall(len, H, W / 2, mid, -Math.PI / 2); this.wall(W, H, 0, far, 0); this.wall(W, H, 0, near, Math.PI, [[0, 2, 3]]);
    this.door(0, near, Math.PI, 2, 3, 'lobby', 'Lobby', this.m.works.findIndex(w => w.id === this.m.floors[0].cover));
    this.add(new THREE.PlaneGeometry(W, len), this.basic({map:wallPaper('light'), color:'#5d5552'}), 0, H, mid, 0, Math.PI / 2);
    const wood = this.basic({color:'#2b2221'}), edge = this.basic({color:'#8a7770'}), back = this.basic({map:wallPaper('light'), color:'#77696a'});
    // one bookcase: where it stands, its books, rows, and the height of a book
    const bookcase = (x, z, ry, shelf, per, tall, wide, low) => {
      const n = [Math.sin(ry), Math.cos(ry)], t = [n[1], -n[0]], at = (u, d) => [x + t[0] * u + n[0] * d, z + t[1] * u + n[1] * d], put = (geo, mat, u, y, d) => { const [a, b] = at(u, d); return this.add(geo, mat, a, y, b, ry); };
      const rows = Math.ceil(shelf.books.length / per), pitch = tall + .24, top = low + rows * pitch;
      this.pool(...[x, low + rows * pitch / 2, z], ry, wide + 2.4, top + 2, 1.3);
      put(new THREE.PlaneGeometry(wide, top - low + .1), back, 0, (top + low) / 2, .04);
      for (const s of [-1, 1]) put(new THREE.BoxGeometry(.13, top + .12, .42), wood, s * (wide / 2 + .06), (top + .12) / 2, .21);
      put(new THREE.BoxGeometry(wide + .5, .62, .5), wood, 0, top + .35, .25); put(new THREE.BoxGeometry(wide + .6, .05, .56), edge, 0, top + .68, .28); put(new THREE.BoxGeometry(wide, low - .04, .4), wood, 0, (low - .04) / 2, .2);
      for (let r = 0; r < rows; r++) { const y = low + r * pitch; put(new THREE.BoxGeometry(wide, .05, .38), wood, 0, y - .025, .2); put(new THREE.BoxGeometry(wide, .05, .012), edge, 0, y - .025, .397); }
      for (let u = -wide / 2 + .15; u <= wide / 2 - .1; u += .3) { const [a, b] = at(u, .6); bulbs.push([a, top + .06, b]); }
      const s = put(new THREE.PlaneGeometry(4.6, .5), this.basic({map:words([[shelf.name, .34, SERIF, this.st.ink, .37]], 4.6, .5, 240, 'center'), transparent:true, depthWrite:false, fog:false}), 0, top + .38, .51); s.material.map.userData.own = true;
      shelf.books.forEach((b, k) => {
        const r = Math.floor(k / per), inRow = Math.min(per, shelf.books.length - r * per), h = Math.min(tall, wide / per * .86 * b.h / b.w), w = h * b.w / b.h, u = (k % per - (inRow - 1) / 2) * wide / per, y = low + (rows - 1 - r) * pitch + h / 2;
        put(new THREE.PlaneGeometry(w + .16, h + .16), this.basic({map:shadowTex(), transparent:true, depthWrite:false}), u, y, .05);
        const body = put(new THREE.BoxGeometry(w, h, .05), this.basic({color:'#d9cfc8'}), u, y, .2), art = put(new THREE.PlaneGeometry(w, h), this.basic({map:this.cover(b.cover), fog:false}), u, y, .228);
        for (const o of [body, art]) { o.userData.book = b.id; this.hits.push(o); } const [a, c] = at(u, .2); this.arts.push({art, x:a, z:c, src:b.cover});
      });
    };
    bookcase(0, far, 0, pictures, 4, 1.18, 4.9, .62); bookcase(-W / 2, -1.9, Math.PI / 2, math, 6, .84, 5.2, .5); bookcase(W / 2, -1.9, -Math.PI / 2, tales, 3, 1.18, 4.8, .62);
    // the table
    const R = 1.12, T = .92, cz = -1.3, drape = this.cloth(160, 30, (u, v) => { const a = u * Math.PI * 2, out = Math.max(0, (v - .5) * 2), q = v < .5 ? R * v * 2 : R + .05 + out ** .7 * (.1 + .1 * Math.sin(a * 13) + .04 * Math.sin(a * 5)); return [Math.cos(a) * q, v < .5 ? T : Math.max(.015, T - out * T - .03 * Math.sin(Math.PI * out)), cz + Math.sin(a) * q]; });
    drape.material.map = null; drape.material.color.set(PINK); this.g.add(drape); this.blocks.push([-1.65, 1.65, cz - 1.65, cz + 1.65]); const shadow = this.add(new THREE.PlaneGeometry(4, 4), this.basic({map:shadowTex(), transparent:true, depthWrite:false}), 0, .012, cz, 0, -Math.PI / 2); shadow.userData.floor = true;
    const picks = [pictures.books.at(-1), math.books[0], tales.books[0], pictures.books[0]];
    picks.forEach((b, k) => { const a = k * Math.PI / 2 + .62, x = Math.cos(a) * .62, z = cz + Math.sin(a) * .62, h = .56, w = h * b.w / b.h, many = [3, 5, 4, 2][k], turn = [-.16, .1, .2, -.12][k];
      for (let i = 0; i < many; i++) this.add(new THREE.BoxGeometry(w, .045, h), lam(i % 2 ? '#e4dad3' : '#b9aaa4'), x + Math.sin(i * 9) * .012, T + .028 + i * .048, z, turn + Math.sin(i * 7) * .05);
      const g = new THREE.PlaneGeometry(w, h); g.rotateX(-Math.PI / 2); const art = this.add(g, this.basic({map:this.cover(b.cover), fog:false}), x, T + .01 + many * .048 + .004, z, turn); art.userData.book = b.id; this.hits.push(art); this.arts.push({art, x, z, src:b.cover}); });
    // a lamp over it: a wide shade with a ring of bulbs
    this.add(new THREE.CylinderGeometry(.02, .02, H - 3.3, 8), wood, 0, (H + 3.3) / 2, cz); this.add(new THREE.ConeGeometry(.95, .5, 48, 1, true), this.basic({color:'#3b3130'}), 0, 3.15, cz); this.add(new THREE.ConeGeometry(.93, .48, 48, 1, true), this.basic({color:'#f0d3b0', side:THREE.BackSide, fog:false}), 0, 3.145, cz); for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2; bulbs.push([Math.cos(a) * .93, 2.9, cz + Math.sin(a) * .93]); }
    this.lay(5, 5, 0, cz, spillTex(), '#555555');
    this.bulbs(bulbs, .3);
    this.finish(W, near, far); this.place(...this.door0 = [0, 3.5, 0, .06]);
  }

  enter(id) {
    const floor = this.m.floors.find(f => f.rooms.some(r => r.id === id)), room = floor.rooms.find(r => r.id === id);
    this.begin(this.style = floor.style); this.room = id;
    const ids = this.m.works.map((w, i) => w.room === id ? i : -1).filter(i => i >= 0), n = ids.length, st = this.st, style = floor.style;
    const R = Math.min(n - 2, Math.ceil(n / 2)), L = n - 1 - R, zl = k => -6.2 - k * GAP, zr = k => -1.6 - k * GAP;
    const W = 7.4, H = style === 'light' ? 5 : 4.2, near = 4, far = -(Math.max(1.6 + (R - 1) * GAP, L ? 6.2 + (L - 1) * GAP : 2.6) + 2), len = near - far, mid = (near + far) / 2;
    for (let k = 0; k < L; k++) this.hang(ids[k], -W / 2, zl(k), Math.PI / 2);
    this.hang(ids[L], 0, far, 0, 1.22);
    for (let k = 0; k < R; k++) this.hang(ids[L + 1 + k], W / 2, zr(R - 1 - k), -Math.PI / 2);
    this.wall(len, H, -W / 2, mid, Math.PI / 2); this.wall(len, H, W / 2, mid, -Math.PI / 2);
    const dx = 2.62, dw = 1.65, dh = 2.5;
    this.wall(W, H, 0, far, 0, [[-dx, dw, dh], [dx, dw, dh]]); this.wall(W, H, 0, near, Math.PI);
    const all = this.m.floors.flatMap(f => f.rooms), at = all.findIndex(r => r.id === id), prev = all.at(at - 1), next = all[(at + 1) % all.length], lead = r => this.m.works.findIndex(w => w.room === r.id);
    this.door(-dx, far, 0, dw, dh, prev.id, prev.name, lead(prev)); this.door(dx, far, 0, dw, dh, next.id, next.name, lead(next));
    // wall text
    const sign = this.add(new THREE.PlaneGeometry(2.5, 1.2), this.basic({map:words([[room.name, .42, SERIF, st.ink, .5], [room.line, .135, SANS, st.ink, .78], [RULES[at % RULES.length], .095, SANS, st.ink, 1.05]], 2.5, 1.2, 320), transparent:true, depthWrite:false, fog:false}), -W / 2 + .04, 1.75, -2.75, Math.PI / 2); sign.material.map.userData.own = true;
    this.pool(-W / 2, 1.8, -2.75, Math.PI / 2, 4.4, 4, style === 'light' ? .3 : .45);
    for (const s of [-1, 1]) { const o = this.lay(2.6, len, s * (W / 2 - 1.3), mid, spillTex(), style === 'light' ? '#333333' : '#ffffff'); if (s > 0) o.rotation.z = Math.PI; }   // the lamps reach the floor too
    this.build(style, W, H, near, far);
    for (let z = -2.6, k = 0; z > far + 3; z -= 6.9, k++) this.bench(z, k === 0);
    if (!this.blocks.length) this.bench(Math.min(-1.2, far + 3), true);
    this.rug(Math.max(far + 3, -2.6));
    this.finish(W, near, far);
    this.place(...this.door0 = [1, 3.3, .14, 0]);
  }
  build(style, W, H, near, far) {
    const len = near - far, mid = (near + far) / 2, flat = (c, map = 'light') => this.add(new THREE.PlaneGeometry(W, len), this.basic({map:wallPaper(map), color:c}), 0, H, mid, 0, Math.PI / 2);
    const many = (geo, mat, list) => { const o = new THREE.InstancedMesh(geo, mat, list.length), m = new THREE.Matrix4(), e = new THREE.Euler(); list.forEach(([x, y, z, ry = 0, rz = 0], i) => o.setMatrixAt(i, m.makeRotationFromEuler(e.set(0, ry, rz)).setPosition(x, y, z))); o.frustumCulled = false; this.g.add(o); return o; };
    const every = (step, from = 2) => { const a = []; for (let z = from; z > far + .4; z -= step) a.push(z); return a; };
    const c = k => this.basic({color:new THREE.Color(k * .55, k * .5, k * .51)});
    const runs = (h, d, y, mat) => { for (const s of [-1, 1]) this.add(new THREE.BoxGeometry(d, h, len), mat, s * (W / 2 - d / 2), y, mid); };
    if (style === 'home') {
      flat('#6f6a67'); runs(.72, .05, .36, c(.09)); runs(.05, .09, .74, c(.16)); runs(.16, .03, .5, c(.05)); runs(.14, .14, H - .07, c(.3));
      for (const z of every(4.6, .8)) { const p = this.lay(1.6, 3, 1.2, z, paneTex(), '#6e6663'); p.rotation.z = .35; }
    }
    if (style === 'light') {
      flat('#a9a5a2'); runs(.14, .03, .07, c(.5));
      this.add(new THREE.PlaneGeometry(2.6, len - 1), this.basic({color:'#fffaf6', fog:false}), 0, H - .01, mid, 0, Math.PI / 2);
      many(new THREE.BoxGeometry(2.7, .12, .07), c(.22), every(1.15, near - .5).map(z => [0, H - .07, z])); for (const x of [-1.3, 0, 1.3]) this.add(new THREE.BoxGeometry(.07, .12, len - 1), c(.22), x, H - .07, mid);
      for (const z of every(4.6, 1)) { const p = this.lay(2.3, 3.4, -.5, z, paneTex(), '#57524f'); p.rotation.z = .25; }
    }
    if (style === 'masters') {
      const v = new THREE.CylinderGeometry(W / 2, W / 2, len, 40, 1, true, Math.PI / 2, Math.PI); const uv = v.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 11.6, uv.getY(i) * len);
      const o = this.add(v, this.basic({map:wallPaper('light'), color:'#6c6563', side:THREE.BackSide}), 0, H, mid); o.rotation.set(Math.PI / 2, 0, 0); o.scale.z = .42; 
      for (const z of [near, far]) this.add(new THREE.CircleGeometry(W / 2, 40, 0, Math.PI), this.basic({map:wallPaper('light'), color:'#6a615e', side:THREE.DoubleSide}), 0, H, z).scale.y = .42;
      const ribs = every(GAP * 2, -.45); for (const z of ribs) { const r = this.add(new THREE.TorusGeometry(W / 2 - .05, .1, 8, 40, Math.PI), c(.24), 0, H, z); r.scale.y = .42; }
      runs(.2, .2, H - .05, c(.3)); runs(.3, .06, .15, c(.05));
      const cols = ribs.flatMap(z => [[-W / 2 + .12, H / 2, z], [W / 2 - .12, H / 2, z]]);
      many(new THREE.LatheGeometry(Array.from({length:30}, (_, i) => { const t = i / 29; return new THREE.Vector2(.19 - .05 * t ** 2, (t - .5) * (H - .2)); }), 24), new THREE.MeshLambertMaterial({color:'#8d8683'}), cols);
      many(new THREE.BoxGeometry(.36, .2, .36), c(.28), cols.map(([x, , z]) => [x, H - .22, z])); many(new THREE.BoxGeometry(.34, .24, .34), c(.14), cols.map(([x, , z]) => [x, .12, z]));
    }
    if (style === 'silk') {
      flat('#655c5a'); runs(.1, .1, H - .05, c(.05));
      const one = this.cloth(26, 14, (u, v) => { const tie = 1 - .5 * Math.exp(-(((v - .62) / .2) ** 2)); return [(u - .5) * .62 * tie, (1 - v) * (H - .12), .1 + Math.sin(u * 30) * .05 * tie]; }, false);
      const pink = this.cloth(26, 14, (u, v) => { const tie = 1 - .5 * Math.exp(-(((v - .62) / .2) ** 2)); return [(u - .5) * .7 * tie, (1 - v) * (H - .12), .12 + Math.sin(u * 30) * .06 * tie]; });
      many(one.geometry, one.material, every(GAP, -7.35).map(z => [-W / 2, 0, z, Math.PI / 2]).concat(every(GAP, -2.75).map(z => [W / 2, 0, z, -Math.PI / 2])));
      many(pink.geometry, pink.material, [-3.5, -1.62, 1.62, 3.5].map(x => [x, 0, far + .03]));
    }
    if (style === 'workshop') {
      flat('#5c5755'); runs(.9, .02, .45, c(.07));
      const z = every(GAP, 1.85), steel = c(.035);
      many(new THREE.BoxGeometry(W, .09, .1), steel, z.map(k => [0, H - .1, k])); many(new THREE.BoxGeometry(W, .09, .1), steel, z.map(k => [0, H - .72, k]));
      many(new THREE.BoxGeometry(.05, .82, .05), steel, z.flatMap(k => [-3, -1.8, -.6, .6, 1.8, 3].map((x, i) => [x, H - .41, k, 0, i % 2 ? .75 : -.75])));
      for (const x of [-2.4, 2.1]) { const p = this.add(new THREE.CylinderGeometry(.07, .07, len, 12), c(.16), x, H - .9, mid); p.rotation.x = Math.PI / 2; }
    }
    if (style === 'night') {
      flat('#3d3634'); runs(.12, .04, .06, c(.01));
      many(new THREE.CylinderGeometry(.05, .05, .16, 12), c(.01), every(GAP, -1.6).flatMap(z => [[-W / 2 + 1, H - .16, z], [W / 2 - 1, H - .16, z]])); for (const x of [-W / 2 + 1, W / 2 - 1]) this.add(new THREE.BoxGeometry(.03, .03, len), c(.01), x, H - .06, mid);
      for (const k of every(6.9, -5.9)) { const p = this.lay(1.5, 3.1, .9, k, paneTex(), '#4a4750'); p.rotation.z = -.4; }
    }
  }

  /* pictures: nearest first, a few at a time */
  async feed() {
    const job = this.job, queue = [...this.arts]; let busy = 0;
    const next = () => {
      if (job !== this.job || !queue.length || busy > 3) return;
      const p = this.cam.position; queue.sort((a, b) => Math.hypot(b.x - p.x, b.z - p.z) - Math.hypot(a.x - p.x, a.z - p.z));
      const a = queue.pop(); busy++;
      this.bitmaps.load(a.src || `img/${this.m.works[a.i].id}.webp`, bmp => {
        busy--;
        if (job !== this.job) { bmp.close?.(); return; }
        const t = new THREE.Texture(bmp); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.userData.own = true; t.needsUpdate = true;
        a.art.material.map.dispose(); a.art.material.map = t; this.wake(); next();
      }, undefined, () => { busy--; next(); });
      next();
    };
    next();
  }

  /* moving about */
  fit() {
    const b = this.canvas.parentElement.getBoundingClientRect(); if (!b.width || !b.height) return;
    this.r.setSize(b.width, b.height, false); this.cam.aspect = b.width / b.height; this.cam.fov = (this.cam.aspect < 1 ? 74 : 58) + (this.style === 'lobby' ? 8 : 0); this.cam.updateProjectionMatrix(); this.wake();
  }
  place(x, z, yaw, pitch) { this.move = null; this.cam.position.set(x, 1.62, z); this.yaw = yaw; this.pitch = pitch; this.wake(); }
  go(x, z, yaw, pitch, then) {
    const p = this.cam.position, turn = Math.atan2(Math.sin(yaw - this.yaw), Math.cos(yaw - this.yaw)), far = Math.hypot(x - p.x, z - p.z);
    if (this.calm.matches) { this.place(x, z, yaw, pitch); then?.(); return; }
    this.move = {t0:performance.now(), ms:Math.min(2400, Math.max(500, far * 260, Math.abs(turn) * 520)), from:[p.x, p.z, this.yaw, this.pitch], by:[x - p.x, z - p.z, turn, pitch - this.pitch], then}; this.wake();
  }
  look(i) {
    const s = this.stands.find(s => s.i === i); if (!s) return;
    const v = Math.tan(this.cam.fov * Math.PI / 360), d = Math.max(s.h / .66 / (2 * v), s.w / .84 / (2 * v * this.cam.aspect)), max = s.ry ? 6.6 : 9;
    this.tags(i); this.at = i; this.on.work(i);
    this.go(s.x + Math.sin(s.ry) * Math.min(d, max), s.z + Math.cos(s.ry) * Math.min(d, max), s.ry, (HANG - .09 - 1.62) / d * .5 - .03);
  }
  through(d) { this.go(d.x + Math.sin(d.ry) * .6, d.z + Math.cos(d.ry) * .6, d.ry, 0); setTimeout(() => this.on.door(d.to), this.calm.matches ? 0 : Math.max(250, (this.move?.ms ?? 0) - 350)); }
  tags(i) { for (const s of this.stands) s.tag.visible = s.i !== i; }      // the caption on screen takes over from the card
  leave() { if (this.at !== null) { this.tags(null); this.at = null; this.on.work(null); } }
  free(x, z) { return !(this.round && Math.hypot(x, z) > this.round) && !this.blocks.some(([a, b, c, d]) => x > a && x < b && z > c && z < d); }
  pick(e) {
    const b = this.canvas.getBoundingClientRect(), ray = this.ray ??= new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2), this.cam);
    return ray.intersectObjects(this.hits, false)[0];
  }
  input() {
    const c = this.canvas; let down = null;
    c.addEventListener('pointerdown', e => { down = {x:e.clientX, y:e.clientY, yaw:this.yaw, pitch:this.pitch, far:0}; c.setPointerCapture(e.pointerId); });
    c.addEventListener('pointermove', e => {
      if (!down) { if (e.pointerType === 'mouse' && this.scene) { const h = this.pick(e); c.style.cursor = h && !h.object.userData.ground ? 'pointer' : 'grab'; } return; }
      const dx = e.clientX - down.x, dy = e.clientY - down.y; down.far = Math.max(down.far, Math.hypot(dx, dy)); if (down.far < 6) return;
      this.move = null; const k = this.cam.fov * Math.PI / 180 / c.clientHeight * 1.25;
      this.yaw = down.yaw + dx * k; this.pitch = Math.max(-.7, Math.min(.7, down.pitch + dy * k)); c.style.cursor = 'grabbing'; this.wake();
    });
    c.addEventListener('pointerup', e => {
      const d = down; down = null; c.style.cursor = 'grab'; if (!d || d.far >= 6) return;
      const h = this.pick(e), u = h?.object.userData; if (!h) return;
      if (u.work !== undefined) { if (this.at === u.work && !this.move) this.on.open(u.work); else this.look(u.work); }
      else if (u.book) this.on.book(u.book);
      else if (u.door) this.through(u.door);
      else if (u.ground) { const [a, b, f, n] = this.box, x = Math.min(b, Math.max(a, h.point.x)), z = Math.min(n, Math.max(f, h.point.z)); if (this.free(x, z)) { this.leave(); this.go(x, z, this.yaw, 0); } }
    });
    c.addEventListener('pointercancel', () => down = null);
    c.addEventListener('wheel', e => { e.preventDefault(); this.move = null; this.step(-Math.sign(e.deltaY) * Math.min(.6, Math.abs(e.deltaY) / 160), 0); this.wake(); }, {passive:false});
    const use = {ArrowUp:1, ArrowDown:1, ArrowLeft:1, ArrowRight:1, w:1, a:1, s:1, d:1};
    addEventListener('keydown', e => {
      if (!this.active || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]')) return;
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; if (!use[k]) return;
      e.preventDefault(); this.move = null; this.keys.add(k); this.wake();
    });
    addEventListener('keyup', e => this.keys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key)); addEventListener('blur', () => this.keys.clear());
  }
  step(f, s) {
    const p = this.cam.position, [a, b, c, d] = this.box, x = Math.min(b, Math.max(a, p.x - Math.sin(this.yaw) * f + Math.cos(this.yaw) * s)), z = Math.min(d, Math.max(c, p.z - Math.cos(this.yaw) * f - Math.sin(this.yaw) * s));
    if (this.free(x, z) || !this.free(p.x, p.z)) { p.x = x; p.z = z; } else if (this.free(p.x, z)) p.z = z; else if (this.free(x, p.z)) p.x = x;
    this.leave();
  }
  set on3d(v) { this.active = v; if (v) { this.fit(); this.wake(); } else this.keys.clear(); }
  wake() { this.dirty = true; if (!this.running && this.active && this.scene) { this.running = true; this.last = performance.now(); requestAnimationFrame(this.tick); } }
  tick(now) {
    if (!this.active) { this.running = false; return; }
    const dt = Math.min(.05, (now - this.last) / 1000); this.last = now;
    // If this machine cannot keep up while moving, draw a little less finely.
    this.slow = Math.max(0, (this.slow ?? 0) + (dt > .021 ? 4 : -1));
    if (this.slow > 20 && this.r.getPixelRatio() > 1.5) { this.slow = 0; this.r.setPixelRatio(Math.max(1.5, this.r.getPixelRatio() * .85)); this.dirty = true; }
    const k = this.keys, has = (...n) => n.some(x => k.has(x)) ? 1 : 0;
    if (k.size) { this.yaw += (has('ArrowLeft') - has('ArrowRight')) * dt * 1.7; const f = has('ArrowUp', 'w') - has('ArrowDown', 's'), s = has('d') - has('a'); if (f || s) this.step(f * dt * 3.2, s * dt * 2.6); this.dirty = true; }
    const m = this.move;
    if (m) {
      const t = Math.min(1, Math.max(0, (now - m.t0) / m.ms)), e = t < .5 ? 4 * t ** 3 : 1 - ((-2 * t + 2) ** 3) / 2;
      this.cam.position.x = m.from[0] + m.by[0] * e; this.cam.position.z = m.from[1] + m.by[1] * e; this.yaw = m.from[2] + m.by[2] * e; this.pitch = m.from[3] + m.by[3] * e;
      this.dirty = true; if (t === 1) { this.move = null; m.then?.(); }
    }
    const draw = this.dirty; this.dirty = false;
    if (draw) { this.cam.rotation.set(this.pitch, this.yaw, 0); this.r.render(this.scene, this.cam); }
    if (k.size || this.move || this.dirty) requestAnimationFrame(this.tick); else this.running = false;
  }
}
