// The plan: the museum from the street at dusk. Every lit window is a room; the great arch and the front door lead to the lobby.
const NS = 'http://www.w3.org/2000/svg';
const TOP = 206, FOOT = 1046, C0 = 316, C1 = 684, BAND = 44, GAP = 17, WALL = 30;      // wing top, ground, the middle block
const side = y => 50 - 32 * Math.sin(Math.PI * Math.min(1, Math.max(0, (y - TOP) / (FOOT - TOP)))) ** .8;   // walls swell a little in the middle
// floor, top, left and right (null = outer wall), window height, windows in each row
const PARTS = [['at-home', 214, null, C0, 92, [3, 2]], ['old-masters', 470, null, C0, 92, [2, 3]], ['the-workshop', 738, null, C0, 114, [3, 3]], ['heavy-and-light', 214, C1, null, 92, [2, 2]], ['silk', 470, C1, null, 92, [1, 2]], ['after-dark', 738, C1, null, 114, [1, 2]]];
const n1 = n => +n.toFixed(1);

export function housePlan(M, go) {
  let seed = 11; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const add = (to, tag, attrs, text) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (text) e.textContent = text; to.append(e); return e; };
  const s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', '-150 -190 1310 1310'); s.setAttribute('aria-hidden', 'true'); s.setAttribute('class', 'house');
  const defs = add(s, 'defs', {});
  const grad = (id, kind, a, stops) => { const g = add(defs, kind + 'Gradient', {id, ...a}); for (const [o, c, q = 1] of stops) add(g, 'stop', {offset:o, 'stop-color':c, 'stop-opacity':q}); return `url(#${id})`; };
  const down = {x1:0, y1:0, x2:0, y2:1}, box = (x, y, w, h, fill, o) => add(o?.to ?? s, 'rect', {x:n1(x), y:n1(y), width:n1(w), height:n1(h), fill, ...o?.a}), draw = (d, fill, a, to = s) => add(to, 'path', {d, fill, ...a});
  const clip = (id, d) => { add(add(defs, 'clipPath', {id}), 'path', {d}); return `url(#${id})`; };
  const sky = grad('sky', 'radial', {cx:.5, cy:.55, r:.5}, [[0, '#75636a'], [.6, '#352d30'], [1, '#111111']]), stone = grad('st', 'linear', {x1:0, y1:0, x2:1, y2:0}, [[0, '#a5978f'], [.3, '#d3c7be'], [1, '#8b7e77']]);
  const roll = grad('ro', 'linear', down, [[0, '#f0e6dd'], [.45, '#c3b6ad'], [1, '#6e625d']]), lead = grad('le', 'radial', {cx:.34, cy:.3, r:.85}, [[0, '#b3a9a7'], [.45, '#776d6c'], [1, '#332d2e']]), slate = grad('sl', 'linear', down, [[0, '#6e6464'], [1, '#3a3334']]);
  const shade = grad('sh', 'linear', down, [[0, '#140e0e', .62], [1, '#140e0e', 0]]), warm = grad('wa', 'radial', {cx:.5, cy:.35, r:.8}, [[0, '#fff1dc'], [.45, '#e9cdae'], [1, '#8b6a58']]), glow = grad('gl', 'radial', {}, [[0, '#ffe9c8', .75], [.25, '#ffdcae', .28], [1, '#ffd6a0', 0]]);
  const lamp = grad('lamp', 'radial', {cx:.5, cy:.25, r:.9}, [[0, '#f3e1cd'], [.5, '#b79f90'], [1, '#54453f']]), column = grad('co', 'linear', {x1:0, y1:0, x2:1, y2:0}, [[0, '#9b8d86'], [.28, '#e6dbd2'], [.6, '#b1a39b'], [1, '#594e4a']]), leaf = grad('lf', 'radial', {cx:.35, cy:.3, r:.8}, [[0, '#5d5453'], [1, '#1d1919']]), silk = grad('si', 'linear', {x1:0, y1:0, x2:1, y2:0}, [[0, '#a85b6f'], [.35, '#eeb0be'], [.6, '#d98c9e'], [1, '#8e4a5b']]);
  const halo = (x, y, r) => add(s, 'circle', {cx:x, cy:y, r, fill:glow});

  // dusk, pavement
  box(-150, -190, 1310, 1310, sky);
  const pave = grad('pv', 'linear', down, [[0, '#7c6e69'], [.5, '#4a4140'], [1, '#111111']]); box(-150, 1050, 1310, 70, pave);
  let lines = ''; for (let i = -14; i <= 14; i++) lines += `M${500 + i * 46} 1050L${500 + i * 74} 1120`; for (const y of [1060, 1073, 1091]) lines += `M-150 ${y}H1160`; draw(lines, 'none', {stroke:'#1d1817', 'stroke-width':1.2, opacity:.45});
  // trees behind, clipped round
  const tree = (x, y, r) => { draw(`M${x - 7} 1062C${x - 3} ${y + r} ${x - 4} ${y + 20} ${x - 3} ${y}H${x + 4}C${x + 4} ${y + 20} ${x + 4} ${y + r} ${x + 9} 1062Z`, '#1b1616'); for (const [dx, dy, k] of [[-.45, .3, .62], [.48, .28, .6], [0, -.25, .78], [-.15, .35, .6]]) add(s, 'circle', {cx:x + dx * r, cy:y + dy * r, r:r * k, fill:leaf});
    let d = ''; for (let i = 0; i < 130; i++) { const a = rnd() * 6.3, q = Math.sqrt(rnd()) * r * 1.02; d += `M${n1(x + Math.cos(a) * q)} ${n1(y + Math.sin(a) * q * .95)}q3 -5 8 -3`; } draw(d, 'none', {stroke:'#9a8d89', 'stroke-width':1.3, opacity:.5}); };
  tree(-72, 905, 52); tree(-40, 968, 36);

  // blocks of stone, each a slightly different tone
  const blocks = (to, x0, x1, y0, y1, h, w) => { const tone = {}; let joint = '', lit = ''; for (let y = y0, k = 0; y < y1; y += h, k++) for (let x = x0 - (k % 2 ? w / 2 : 0); x < x1; x += w) { const c = ['#000', '#000', '#fff', '#fff', '#5c3b34'][rnd() * 5 | 0], q = c + (rnd() * 3 | 0); (tone[q] ??= [c, '']) [1] += `M${x} ${y}h${w}v${h}h${-w}Z`; joint += `M${x} ${y}v${h}M${x} ${y}h${w}`; lit += `M${x + 2} ${y + 1.6}h${w - 4}`; }
    for (const q in tone) draw(tone[q][1], tone[q][0], {opacity:.025 + .035 * q.at(-1)}, to); draw(joint, 'none', {stroke:'#3c3130', 'stroke-width':h > 25 ? 2.4 : 1, opacity:h > 25 ? .6 : .4}, to); draw(lit, 'none', {stroke:'#fff6ee', 'stroke-width':1, opacity:.22}, to); };
  const cornice = (x0, x1, y, teeth = true) => { box(x0 + 10, y + 14, x1 - x0 - 20, 34, shade); if (teeth) draw(Array.from({length:Math.floor((x1 - x0 - 20) / 14)}, (_, k) => `M${n1(x0 + 13 + k * 14)} ${y + 6}h8v10h-8Z`).join(''), '#d8ccc3', {stroke:'#4b403d', 'stroke-width':.8}); box(x0 + 4, y - 1, x1 - x0 - 8, 8, roll); add(s, 'rect', {x:x0, y:y - 11, width:x1 - x0, height:12, rx:5, fill:roll, stroke:'#4b403d', 'stroke-width':.8}); };
  const arched = (x, y, w, h) => `M${n1(x - w / 2)} ${n1(y + h)}V${n1(y + w / 2)}A${w / 2} ${w / 2} 0 0 1 ${n1(x + w / 2)} ${n1(y + w / 2)}V${n1(y + h)}Z`;

  // roofs of the wings, with round windows, and a balustrade with plump posts
  for (const [a, b] of [[40, 322], [678, 960]]) {
    draw(`M${a} 186C${a + 4} 120 ${a + 40} 92 ${a + 84} 90H${b - 40}L${b} 186Z`, slate, {stroke:'#8b7f7c', 'stroke-width':1.5}); let d = ''; for (let y = 98, k = 0; y < 180; y += 9, k++) for (let x = a + 30 + (k % 2) * 7; x < b - 20; x += 14) d += `M${x} ${y}q7 7 14 0`; draw(d, 'none', {stroke:'#1f1a1b', 'stroke-width':1, opacity:.55});
    for (const k of [.3, .55, .8]) { const x = a + (b - a) * k; halo(x, 118, 34); add(s, 'circle', {cx:x, cy:118, r:14, fill:roll, stroke:'#3a3130'}); add(s, 'circle', {cx:x, cy:118, r:9.5, fill:warm}); draw(`M${x - 9} 118h18M${x} 109v18`, 'none', {stroke:'#3a3130', 'stroke-width':1.5}); }
    const p = a < 400 ? [a - 4, b - 14] : [a + 14, b + 4]; draw(Array.from({length:17}, (_, k) => { const x = p[0] + 12 + k * (p[1] - p[0] - 24) / 16; return `M${n1(x - 2.6)} 154C${n1(x - 2.6)} 161 ${n1(x - 7)} 165 ${n1(x - 7)} 172S${n1(x - 4)} 180 ${n1(x - 4)} 185H${n1(x + 4)}C${n1(x + 4)} 180 ${n1(x + 7)} 179 ${n1(x + 7)} 172S${n1(x + 2.6)} 161 ${n1(x + 2.6)} 154Z`; }).join(''), column, {stroke:'#4b403d', 'stroke-width':.8}); box(p[0], 146, p[1] - p[0], 9, roll);
    for (const x of [p[0] + 2, p[1] - 2]) { box(x - 9, 142, 18, 46, column); add(s, 'circle', {cx:x, cy:131, r:11, fill:lead, stroke:'#2a2324'}); }
  }

  // the dome: ribs, seams, round windows; its drum and its lantern
  const dy = 66, rx = 204, ry = 158, dome = `M${500 - rx} ${dy}A${rx} ${ry} 0 0 1 ${500 + rx} ${dy}Z`, inDome = clip('dm', dome); draw(dome, lead, {stroke:'#c9bebb', 'stroke-width':1.5});
  const d1 = add(s, 'g', {'clip-path':inDome}); for (let k = 1; k < 8; k++) { const t = k / 8 * Math.PI / 2; draw(`M${500 - rx} ${n1(dy - Math.sin(t) * ry)}Q500 ${n1(dy - Math.sin(t) * ry + 14)} ${500 + rx} ${n1(dy - Math.sin(t) * ry)}`, 'none', {stroke:'#1f1a1b', 'stroke-width':1, opacity:.45}, d1); }
  for (let k = -5; k <= 5; k++) { const q = Math.sin(k * Math.PI / 12) * rx, e = `M${n1(500 + q)} ${dy}A${n1(Math.abs(q) || .1)} ${ry} 0 0 ${q < 0 ? 1 : 0} 500 ${dy - ry}`; draw(e, 'none', {stroke:'#241e1f', 'stroke-width':8}, d1); draw(e, 'none', {stroke:'#a79c9a', 'stroke-width':4.5, transform:'translate(-1 0)'}, d1); }
  for (const k of [-2, -1, 0, 1, 2]) { const a = k * .39 , x = 500 + Math.sin(a) * rx * .9, w = 11 * Math.cos(a) ** .8; halo(x, 22, 30); add(s, 'ellipse', {cx:n1(x), cy:22, rx:n1(w + 4.5), ry:16, fill:roll, stroke:'#2a2324'}); add(s, 'ellipse', {cx:n1(x), cy:22, rx:n1(w), ry:11, fill:warm}); }
  halo(500, -118, 80); box(456, -98, 88, 9, roll); box(464, -106, 72, 9, roll); for (let k = 0; k < 5; k++) { draw(arched(472 + k * 14, -144, 9, 38), warm); box(463 + k * 14, -146, 4, 40, column); } box(533, -146, 4, 40, column); box(458, -152, 84, 7, roll); draw('M464 -152Q466 -176 500 -179Q534 -176 536 -152Z', lead, {stroke:'#c9bebb'}); add(s, 'circle', {cx:500, cy:-182, r:5.5, fill:roll});
  box(286, 66, 428, 66, stone); for (let k = 0; k < 11; k++) { const x = 318 + k * 36.4; draw(arched(x, 82, 17, 42), warm, {stroke:'#4b403d', 'stroke-width':2.5}); draw(`M${x} 82v42M${x - 8} 102h16`, 'none', {stroke:'#4b403d', 'stroke-width':1.3}); box(x + 13.5, 76, 9, 50, column); } box(295, 76, 9, 50, column); box(286, 66, 428, 66, grad('dr', 'linear', {x1:0, y1:0, x2:1, y2:0}, [[0, '#140e0e', .3], [.3, '#140e0e', 0], [.6, '#140e0e', .06], [1, '#140e0e', .42]])); cornice(276, 724, 68, false);

  // wings
  const ys = []; for (let y = TOP - 20; y <= FOOT; y += 20) ys.push(y); ys.push(FOOT);
  const wings = [['wl', x => x, C0 + 4], ['wr', x => 1000 - x, C1 - 4]].map(([id, f, x]) => { const d = `M${x} ${TOP - 20}V${FOOT}${[...ys].reverse().map(y => `L${n1(f(side(y)))} ${y}`).join('')}Z`; return [d, clip(id, d)]; });
  for (const [k, [d, c]] of wings.entries()) { draw(d, stone); const g = add(s, 'g', {'clip-path':c}), x = k ? C1 - 10 : 0; blocks(g, x, x + 330, TOP - 20, 724, 21, 54); blocks(g, x, x + 330, 730, FOOT, 31, 78);
    for (let y = 200, i = 0; y < 715; y += 28, i++) { const w = i % 2 ? 24 : 15, a = side(y + 14); add(g, 'rect', {x:n1(k ? 1000 - a - w : a), y, width:w, height:26, rx:2, fill:roll, opacity:.75}); }
    box(x, TOP - 20, 330, 900, grad('sw' + k, 'linear', {x1:0, y1:0, x2:1, y2:0}, k ? [[0, '#140e0e', .6], [.16, '#140e0e', .12], [.6, '#140e0e', .12], [1, '#140e0e', .55]] : [[0, '#140e0e', .42], [.25, '#140e0e', 0], [1, '#140e0e', .06]]), {to:g}); draw(d, 'none', {stroke:'#e6dbd5', 'stroke-width':1.2, opacity:.6}); }
  cornice(2, C0 + 2, 196); cornice(C1 - 2, 998, 196);
  for (const [a, b] of [[4, C0], [C1, 996]]) { box(a + 14, 732, b - a - 24, 20, shade); add(s, 'rect', {x:a, y:718, width:b - a, height:15, rx:6, fill:roll, stroke:'#4b403d', 'stroke-width':.8}); box(a + 22, 1034, b - a - 22, 9, roll); add(s, 'rect', {x:a + 12, y:1042, width:b - a - 10, height:17, rx:6, fill:roll, stroke:'#3a3130', 'stroke-width':.8}); }

  // the middle block
  const mid = `M${C0} 142H${C1}V1050H${C0}Z`, g1 = (draw(mid, stone), add(s, 'g', {'clip-path':clip('mb', mid)})); blocks(g1, C0, C1, 142, 724, 21, 54); blocks(g1, C0, C1, 730, 1050, 31, 78); draw(`M${C0} 142V1050M${C1} 142V1050`, 'none', {stroke:'#f3e9e1', 'stroke-width':1.5, opacity:.7}); cornice(C0 - 10, C1 + 10, 146);
  const hall = add(s, 'g', {'data-hall':''}), cx = 500, sp = 336, r = 150, base = 706, arch = q => `M${cx - r - q} ${base}V${sp}A${r + q} ${r + q} 0 0 1 ${cx + r + q} ${sp}V${base}Z`;
  draw(arch(14), roll, {stroke:'#4b403d', 'stroke-width':1}, hall); let cut = ''; for (let i = 0; i <= 16; i++) { const a = Math.PI * i / 16; cut += `M${n1(cx - Math.cos(a) * r)} ${n1(sp - Math.sin(a) * r)}L${n1(cx - Math.cos(a) * (r + 14))} ${n1(sp - Math.sin(a) * (r + 14))}`; } draw(cut, 'none', {stroke:'#4b403d', 'stroke-width':1}, hall);
  draw(arch(0), grad('day', 'radial', {cx:.5, cy:.12, r:.95}, [[0, '#fbeedd'], [.4, '#bba798'], [1, '#4a3e3b']]), {class:'hall', stroke:'#171313', 'stroke-width':4}, hall); draw(`M476 ${sp - r - 20}h48l-8 42h-32Z`, roll, {stroke:'#4b403d'}, hall);
  let ribs = ''; for (const k of [.3, .6, .85]) ribs += `M${cx - r * k} ${sp}A${r * k} ${r} 0 0 1 ${cx + r * k} ${sp}`; for (const a of [18, 38, 58]) { const t = a * Math.PI / 180, x = r * Math.cos(t), y = sp - r * Math.sin(t); ribs += `M${n1(cx - x)} ${n1(y)}Q${cx} ${n1(y + 12)} ${n1(cx + x)} ${n1(y)}`; } draw(ribs, 'none', {stroke:'#4b3d39', 'stroke-width':2, opacity:.5}, hall);
  for (let i = 0; i <= 20; i++) { const a = Math.PI * i / 20; add(hall, 'circle', {cx:n1(cx - Math.cos(a) * (r - 9)), cy:n1(sp - Math.sin(a) * (r - 9)), r:2.8, fill:'#fff6e6'}); }
  const pillar = (to, x, w, top, foot) => { const q = w * .62, h = w * .44; draw(`M${x - q} ${top}C${x - w * 1.25} ${top + (foot - top) * .45} ${x - w} ${foot - 40} ${x - w * .8} ${foot}H${x + w * .8}C${x + w} ${foot - 40} ${x + w * 1.25} ${top + (foot - top) * .45} ${x + q} ${top}Z`, column, {stroke:'#2a2121', 'stroke-width':1.2}, to);
    draw([-.6, -.25, .15, .55].map(k => `M${x + q * k} ${top}C${x + w * 1.25 * k} ${top + (foot - top) * .45} ${x + w * k} ${foot - 40} ${x + w * .8 * k} ${foot}`).join(''), 'none', {stroke:'#2a2121', 'stroke-width':1, opacity:.35}, to); for (const [y, k] of [[top - h, .98], [foot, 1.05], [foot + h, 1.25]]) add(to, 'rect', {x:n1(x - w * k), y:n1(y), width:n1(w * k * 2), height:n1(h), rx:n1(h / 2), fill:roll, stroke:'#3a3130', 'stroke-width':.8}); };
  box(cx - r, sp - 2, r * 2, 10, '#3a3130', {to:hall}); for (const d of [-1, 1]) pillar(hall, cx + d * 68, 13, 352, 652); for (const d of [-1, 1]) pillar(hall, cx + d * 112, 24, 356, 682);
  const fall = add(hall, 'g', {transform:'translate(0 10)'}); draw('M489 178C488 400 486 500 464 596C438 600 426 622 422 652C418 672 412 682 404 692Q420 684 432 693T464 692T500 693T536 692T568 693T596 692C588 682 582 672 578 652C574 622 562 600 536 596C514 500 512 400 511 178Z', silk, {stroke:'#8e4a5b'}, fall);
  draw('M495 182C494 400 492 500 480 600M500 182V600M505 182C506 400 508 500 520 600M464 598Q500 612 536 598M448 612C442 640 440 664 432 686M474 608C470 640 470 664 464 686M500 608V688M526 608C530 640 530 664 536 686M552 612C558 640 560 664 568 686', 'none', {stroke:'#8e4a5b', 'stroke-width':1.5, opacity:.6}, fall);
  for (const d of [-1, 1]) draw(`M${cx + d * 12} 192C${cx + d * 20} 290 ${cx + d * 66} 352 ${cx + d * 132} 342C${cx + d * 80} 338 ${cx + d * 44} 280 ${cx + d * 26} 194Z`, silk, {stroke:'#8e4a5b'}, hall);
  add(hall, 'title', {}, 'The lobby');
  // name over the door
  add(s, 'rect', {x:C0 - 8, y:712, width:C1 - C0 + 16, height:54, rx:5, fill:'#2a2223', stroke:'#d8ccc3', 'stroke-width':2}); box(C0, 768, C1 - C0, 26, shade); add(s, 'ellipse', {cx, cy:739, rx:190, ry:44, fill:glow}); add(s, 'text', {x:cx, y:749, class:'sign'}, 'Freddie Stein Museum');

  // front door, lanterns, steps, carpet
  const door = add(s, 'g', {'data-hall':''}); draw(arched(cx, 806, 156, 186), roll, {stroke:'#4b403d'}, door); draw(arched(cx, 820, 128, 172), warm, {class:'hall', stroke:'#171313', 'stroke-width':3}, door);
  for (const d of [-1, 1]) { draw(`M${cx + d * 63} 992V876Q${cx + d * 60} 846 ${cx + d * 36} 832V1000Z`, '#3b2c2b', {stroke:'#171313', 'stroke-width':1.5}, door); draw(`M${cx + d * 57} 900V935L${cx + d * 42} 938V898ZM${cx + d * 57} 945V982L${cx + d * 42} 988V948Z`, '#5a4543', {}, door); add(door, 'circle', {cx:cx + d * 39, cy:944, r:3, fill:'#f3d9b4'}); pillar(door, cx + d * 92, 13, 824, 978); }
  draw('M392 812H608L596 796Q500 752 404 796Z', roll, {stroke:'#4b403d'}, door); draw('M424 804H576Q500 772 424 804Z', '#8b7e77', {}, door); add(door, 'circle', {cx, cy:868, r:7, fill:'#fff6e6'}); draw('M500 820V861', 'none', {stroke:'#3a3130', 'stroke-width':1.5}, door);
  const n = 7; for (let i = 0; i < n; i++) { const y = 992 + i * 12.5, w = 118 + i * 12; add(door, 'rect', {x:cx - w, y, width:w * 2, height:12.5, fill:'#8d807a'}); add(door, 'rect', {x:cx - w - 3, y:y - 1, width:w * 2 + 6, height:5, rx:2, fill:'#efe4db'}); }
  for (let i = 0; i < n; i++) { const y = 992 + i * 12.5, w = 34 + i * 2.5; draw(`M${cx - w} ${y - 1}h${w * 2}v5h${-w * 2}Z`, '#efb1bf', {}, door); draw(`M${cx - w} ${y + 4}h${w * 2}v8.5h${-w * 2}Z`, '#b9677c', {}, door); } draw('M448 1079H552L566 1104H434Z', '#c67a8d', {}, door); add(door, 'title', {}, 'The front door');
  add(s, 'ellipse', {cx, cy:1060, rx:230, ry:60, fill:glow, opacity:.6, 'pointer-events':'none'});
  for (const d of [-1, 1]) { const x = cx + d * 142; halo(x, 888, 62); draw(`M${x - 9} 874h18l-4 30h-10ZM${x - 11} 874L${x} 860L${x + 11} 874Z`, '#2a2223'); draw(`M${x - 6} 877h12l-3 24h-6Z`, '#fff1d6'); }
  const pots = () => { // round box trees in pots beside the steps
  for (const d of [-1, 1]) { const x = cx + d * 232; draw(`M${x - 19} 1050H${x + 19}L${x + 13} 1090H${x - 13}Z`, column, {stroke:'#2a2121'}); add(s, 'rect', {x:x - 22, y:1045, width:44, height:9, rx:4, fill:roll}); add(s, 'circle', {cx:x, cy:1026, r:22, fill:leaf, 'pointer-events':'none'}); let l = ''; for (let i = 0; i < 60; i++) { const a = rnd() * 6.3, q = Math.sqrt(rnd()) * 20; l += `M${n1(x + Math.cos(a) * q)} ${n1(1026 + Math.sin(a) * q)}q2 -4 6 -2`; } draw(l, 'none', {stroke:'#a89b97', 'stroke-width':1.1, opacity:.55, 'pointer-events':'none'}); } };

  // windows: one per room
  for (const [id, y0, xa, xb, h, rows] of PARTS) {
    const f = M.floors.find(f => f.id === id); let k = 0;
    const L = y => xa === null ? side(y) + WALL : xa + 20, R = y => xb === null ? 1000 - side(y) - WALL : xb - 20, my = y0 + BAND / 2, tx = n1((L(my) + R(my)) / 2);
    add(s, 'text', {x:tx, y:my + 5.5, class:'cut'}, f.name); add(s, 'text', {x:tx, y:my + 4}, f.name);
    rows.forEach((n, q) => { for (let c = 0; c < n; c++) {
      const room = f.rooms[k++]; if (!room) continue;
      const a = y0 + BAND + q * (h + GAP), b = a + h, at = (t, y) => L(y) + (R(y) - L(y)) * t, l = y => at(c / n, y) + (c ? GAP / 2 : 0), e = y => at((c + 1) / n, y) - (c < n - 1 ? GAP / 2 : 0), v = h * .3, g = add(s, 'g', {'data-room':room.id}), wide = e(b) - l(b), mx = (l(b) + e(b)) / 2, ax = (l(a) + e(a)) / 2;
      const d = `M${n1(l(b))} ${b}L${n1(l(a + v))} ${a + v}C${n1(l(a) + 4)} ${a + 4} ${n1(l(a) + (e(a) - l(a)) * .25)} ${a} ${n1(ax)} ${a}S${n1(e(a) - 4)} ${a + 4} ${n1(e(a + v))} ${a + v}L${n1(e(b))} ${b}Z`, inside = clip('r-' + room.id, d);
      draw(d, 'none', {stroke:'#3a2f2d', 'stroke-width':15, 'stroke-linejoin':'round'}, g); draw(d, 'none', {stroke:'#d9cdc4', 'stroke-width':12.5, 'stroke-linejoin':'round'}, g); draw(d, lamp, {class:'room'}, g);
      const i = M.works.findIndex(w => w.room === room.id), w = M.works[i], ph = Math.min(h * .62, wide * .72 * w.h / w.w), pw = ph * w.w / w.h, px = mx - pw / 2, py = a + (h - 6 - ph) / 2, o = add(g, 'g', {'clip-path':inside});
      add(o, 'rect', {x:n1(px - 3), y:n1(py - 3), width:n1(pw + 6), height:n1(ph + 6), class:'frame'});
      const pic = add(o, 'svg', {x:n1(px), y:n1(py), width:n1(pw), height:n1(ph), viewBox:`${i % M.cols * 80} ${Math.floor(i / M.cols) * 100} 80 100`, preserveAspectRatio:'none'}); add(pic, 'image', {href:'atlas.jpg', width:M.cols * 80, height:M.rows * 100, preserveAspectRatio:'none'});
      if (id === 'silk') for (const t of [-1, 1]) { const x = t < 0 ? l(b) : e(b), z = Math.min(34, wide * .17); draw(`M${n1(x)} ${a}H${n1(x - t * z * 1.5)}Q${n1(x - t * z * 1.2)} ${a + h * .5} ${n1(x - t * z * .35)} ${a + h * .6}Q${n1(x - t * z * .9)} ${a + h * .8} ${n1(x - t * z * .8)} ${b}H${n1(x)}Z`, silk, {stroke:'#8e4a5b', 'stroke-width':.8}, o); }
      draw(d, 'none', {stroke:'#140e0e', 'stroke-width':9, opacity:.38}, o);
      draw(`M${n1(ax - 9)} ${a - 9}h18l-4 15h-10Z`, roll, {stroke:'#4b403d', 'stroke-width':.8}, g);
      box(l(b) - 6, b + 7, wide + 12, 9, shade, {to:g}); add(g, 'rect', {x:n1(l(b) - 9), y:b, width:n1(wide + 18), height:8, rx:2.5, fill:roll, stroke:'#4b403d', 'stroke-width':.8});
      if (id === 'at-home') { const z = wide * .66; add(g, 'rect', {x:n1(mx - z / 2), y:b - 7, width:n1(z), height:10, rx:2, fill:'#3a2f2d'}); for (let j = 0; j < z / 5; j++) add(g, 'circle', {cx:n1(mx - z / 2 + 3 + j * 5), cy:n1(b - 9 - rnd() * 5), r:n1(2.2 + rnd() * 1.4), fill:rnd() < .7 ? '#d98c9e' : '#6d6260'}); }
      add(g, 'title', {}, room.name); g.addEventListener('click', () => go(room.id));
    } });
  }
  for (const g of [hall, door]) g.addEventListener('click', () => go('lobby'));

  pots();
  // the shop next door: striped awning, covers in the window
  const sh = add(s, 'g', {'data-shop':'', class:'store'}), X = 978, Y = 842; halo(X + 82, 950, 150); s.append(sh);
  draw(`M${X + 6} ${Y}Q${X + 82} ${Y - 46} ${X + 158} ${Y}Z`, slate, {stroke:'#8b7f7c'}, sh); add(sh, 'rect', {x:X, y:Y, width:164, height:216, fill:stone}); blocks(sh, X, X + 164, Y + 2, 1056, 31, 41); box(X + 120, Y, 44, 216, grad('ss', 'linear', {x1:0, y1:0, x2:1, y2:0}, [[0, '#140e0e', 0], [1, '#140e0e', .5]]), {to:sh}); add(sh, 'rect', {x:X - 6, y:Y - 9, width:176, height:12, rx:5, fill:roll, stroke:'#4b403d', 'stroke-width':.8});
  add(sh, 'rect', {x:X + 14, y:Y + 12, width:136, height:44, rx:4, fill:'#2a2223', stroke:'#d8ccc3', 'stroke-width':1.5}); add(sh, 'text', {x:X + 82, y:Y + 45, class:'sign'}, 'Shop');
  add(sh, 'rect', {x:X + 12, y:Y + 88, width:92, height:92, fill:warm, stroke:'#171313', 'stroke-width':5, class:'pane'}); draw(arched(X + 131, Y + 92, 36, 118), warm, {stroke:'#171313', 'stroke-width':4}, sh); draw(`M${X + 131} ${Y + 112}V${Y + 210}M${X + 113} ${Y + 160}h36`, 'none', {stroke:'#171313', 'stroke-width':2.5}, sh);
  M.shop.forEach((q, k) => add(sh, 'image', {href:q.books[0].cover, x:X + 17 + k * 28, y:Y + 130, width:26, height:34, preserveAspectRatio:'xMidYMax meet'})); box(X + 14, Y + 165, 88, 4, '#3a3130', {to:sh}); box(X + 6, Y + 180, 104, 8, roll, {to:sh});
  for (let k = 0; k < 10; k++) { const x = X + 2 + k * 16; draw(`M${x + 4} ${Y + 62}h${k === 9 ? 12 : 16}l${k < 5 ? -2 : 0} 34a8 8 0 0 1 -16 0Z`, k % 2 ? '#efe4db' : '#d98c9e', {stroke:'#5b4045', 'stroke-width':.8}, sh); } box(X + 4, Y + 98, 156, 12, shade, {to:sh});
  add(sh, 'rect', {x:X - 6, y:1050, width:176, height:9, rx:4, fill:roll, stroke:'#3a3130', 'stroke-width':.8}); add(sh, 'title', {}, 'Museum Shop'); sh.addEventListener('click', () => go('shop'));

  // the street lamp, then the edges fade into the page
  for (const x of [-18]) { halo(x, 842, 105); add(s, 'ellipse', {cx:x, cy:1084, rx:88, ry:16, fill:glow}); draw(`M${x - 3.5} 1086V866H${x + 3.5}V1086ZM${x - 11} 1090Q${x - 9} 1064 ${x - 4} 1056H${x + 4}Q${x + 9} 1064 ${x + 11} 1090ZM${x - 7} 960h14v6h-14ZM${x - 13} 824L${x} 808L${x + 13} 824ZM${x - 13} 824h26l-6 42h-14Z`, '#1b1616', {stroke:'#8d807a', 'stroke-width':.8}); draw(`M${x - 9} 828h18l-4.5 34h-9Z`, '#fff1d6'); }
  for (const [x, a] of [[-150, 0], [1040, 1]]) box(x, -190, 120, 1310, grad('ed' + a, 'linear', {x1:a, y1:0, x2:1 - a, y2:0}, [[0, '#111111'], [a ? .25 : 1, '#111111', 0]]), {a:{'pointer-events':'none'}});
  return {drawing:s, order:PARTS.map(p => M.floors.find(f => f.id === p[0]))};
}
