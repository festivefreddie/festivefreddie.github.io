// Pages, buttons and addresses. The 3D part lives in gallery.js, the plan drawing in house.js.
import {housePlan} from './house.js';
import {visitors} from './visits.js';
const $ = id => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };

/* the door for grown-ups: asked once on each device, before anything is shown */
const grownUp = new Promise(enter => {
  const memory = {get() { try { return localStorage.getItem('grown-up'); } catch { return null; } }, set() { try { localStorage.setItem('grown-up', 'yes'); } catch {} }};
  if (memory.get() === 'yes') return enter();
  const g = $('gate'); g.showModal(); g.addEventListener('cancel', e => e.preventDefault()); g.addEventListener('close', () => memory.get() === 'yes' || g.dataset.in || g.showModal());
  $('yes').onclick = () => { memory.set(); g.dataset.in = 'yes'; g.close(); enter(); };
  $('no').onclick = () => { $('gatesay').textContent = 'That is all right. Thank you for stopping by.'; $('no').hidden = true; };
});

const M = await fetch('museum.json').then(r => r.json());
M.shop = await fetch('shop.json').then(r => r.json()); for (const s of M.shop) for (const b of s.books) b.cover = `covers/${b.id}.webp`;
const rooms = M.floors.flatMap(f => f.rooms.map(r => ({...r, floor:f})));
const room = id => rooms.find(r => r.id === id);
const inRoom = id => M.works.map((w, i) => i).filter(i => M.works[i].room === id);
const pic = w => `img/${w.id}.webp`;
const touch = matchMedia('(pointer: coarse)').matches;
let gallery = null, current = null, list = [], shown = 0, sort = 'pink', near = false;

await Promise.race([Promise.all([document.fonts.load('500 40px Fraunces'), document.fonts.load("400 20px 'Work Sans'")]), new Promise(r => setTimeout(r, 2500))]).catch(() => {});
try {
  const {Gallery} = await import('./gallery.js');
  gallery = new Gallery($('view'), M, {work:atWork, open:i => openBox(i, inRoom(M.works[i].room)), door:id => go(id), book:openBook});
  await gallery.ready;
} catch (e) { gallery = null; console.warn('3D is not available, showing flat rooms instead.', e); }

const go = h => { if (location.hash === '#' + h) route(); else location.hash = h; };
const btn = (text, act, main) => typeof act === 'string' ? el('a', {className:'btn' + (main ? ' main' : ''), href:'#' + act, textContent:text}) : el('button', {type:'button', textContent:text, onclick:act});

/* hints appear until the visitor has done the thing once */
let hintTimer;
function hint(text) { clearTimeout(hintTimer); $('hint').textContent = text; $('hint').classList.toggle('off', !text); if (text) hintTimer = setTimeout(() => $('hint').classList.add('off'), 7000); }

function atWork(i) {
  const r = room(current); if (!r) return;
  const all = inRoom(r.id), k = all.indexOf(i), next = rooms[(rooms.indexOf(r) + 1) % rooms.length];
  $('where').textContent = i === null ? r.floor.name : r.name;
  $('title').textContent = i === null ? r.name : M.works[i].title;
  $('line').textContent = i === null ? r.line : '';
  const step = d => gallery.look(all[i === null ? (d > 0 ? 0 : all.length - 1) : (k + d + all.length) % all.length]);
  const had = document.activeElement?.textContent, inTools = $('tools').contains(document.activeElement);
  $('tools').replaceChildren(...(i === null
    ? [btn('Start the tour', () => step(1)), btn('See them flat', r.id + '-flat'), btn('Next room', next.id)]
    : [btn('Previous', () => step(-1)), btn('Next', () => step(1)), btn('Look closer', () => openBox(i, all)), btn('Step back', () => { gallery.leave(); gallery.go(...gallery.door0); })]));
  if (inTools) ([...$('tools').children].find(b => b.textContent === had) ?? $('tools').children[i === null ? 0 : 1]).focus();
  if (i !== null) hint('');
}

/* one drawing, full size */
function openBox(i, among) { list = among; shown = among.indexOf(i); fillBox(); if (!$('box').open) $('box').showModal(); }
function fillBox() {
  const w = M.works[list[shown]]; $('big').src = pic(w); $('big').alt = w.title; $('name').textContent = w.title;
  $('from').textContent = room(w.room).name; $('from').href = '#' + w.id;
}
const turn = d => { shown = (shown + d + list.length) % list.length; fillBox(); };
$('back').onclick = () => turn(-1); $('on').onclick = () => turn(1); $('shut').onclick = () => $('box').close(); $('from').onclick = () => $('box').close();
$('box').addEventListener('keydown', e => { if (e.key === 'ArrowLeft') turn(-1); if (e.key === 'ArrowRight') turn(1); });
$('box').addEventListener('close', () => { const i = list[shown]; if (gallery?.active && gallery.at !== null && gallery.at !== i && M.works[i].room === current) gallery.look(i); });

/* the shop */
const soon = b => b.out && new Date() < new Date(b.out + 'T00:00');
const when = b => `Coming ${new Date(b.out + 'T12:00').toLocaleDateString('en-US', {month:'long', day:'numeric', year:'numeric'})}`;
function buyLinks(b) {
  const page = M.shop.find(s => s.books.includes(b)).id, out = (text, href, main) => el('a', {className:'btn' + (main ? ' main' : ''), href, target:'_blank', rel:'noopener', textContent:text});
  return b.buy.length ? b.buy.map(([t, u], k) => out(b.out && !soon(b) ? t.replace('Pre-order', 'Buy') : t, u, !k)) : [out('More about this book', `https://festivefreddie.github.io/${page}/#${b.id}`)];
}
function openBook(id) {
  const b = M.shop.flatMap(s => s.books).find(b => b.id === id);
  $('bookpic').src = b.cover; $('bookpic').width = b.w; $('bookpic').height = b.h; $('bookname').textContent = b.title; $('booksub').textContent = b.sub; $('bookhook').textContent = b.hook; $('booksoon').textContent = soon(b) ? when(b) : ''; $('buy').replaceChildren(...buyLinks(b)); $('book').showModal();
}
$('bookshut').onclick = () => $('book').close(); $('book').onclick = e => { if (e.target === $('book')) $('book').close(); };
function shopFlat() {
  page(head('Museum Shop', 'Take one home. Every book opens its own store page.', gallery ? [btn('Walk in the shop', 'shop', true)] : []), ...M.shop.map(s => el('section', {className:'shelf'}, el('h2', {textContent:s.name}),
    el('div', {className:'books'}, ...s.books.map(b => el('button', {type:'button', onclick:() => openBook(b.id)}, el('img', {loading:'lazy', decoding:'async', width:b.w, height:b.h, alt:'', src:b.cover}), el('span', {textContent:b.title}), ...(soon(b) ? [el('small', {textContent:when(b)})] : [])))))));
}
function shop() {
  current = 'shop';
  walk(() => gallery.shop(), () => {
    $('where').textContent = ''; $('title').textContent = 'Museum Shop'; $('line').textContent = 'Freddie\u2019s books, all of them. Pick one to see where it is sold.';
    $('tools').replaceChildren(btn('See all the books', 'shop-flat', true), btn('Back to the lobby', 'lobby')); hint(`Drag to look around. ${touch ? 'Tap' : 'Click'} a book to buy it.`);
  });
}

/* plan */
function plan() {
  const hot = e => { const id = e.target.closest?.('[data-room]')?.dataset.room; for (const n of $('page').querySelectorAll('[data-room]')) n.classList.toggle('hot', n.dataset.room === id); };
  const {drawing, order} = housePlan(M, go);
  const lists = el('div', {className:'floors'}, ...order.map(f => el('section', {}, el('h2', {textContent:f.name}), el('p', {textContent:f.line}),
    el('ul', {}, ...f.rooms.map(r => { const a = el('a', {href:'#' + r.id, textContent:r.name}); a.dataset.room = r.id; return el('li', {}, a); })))));
  const both = el('div', {className:'plan'}, drawing, el('div', {className:'side'}, head('Plan', 'Every lit window is a room. Pick one to walk in.'), lists));
  both.onpointerover = both.onfocusin = hot; both.onpointerleave = hot;
  page(both);
}

/* everything at once */
function wall() {
  const order = M.works.map((_, i) => i), key = {pink:i => -M.works[i].pink, light:i => -M.works[i].light}[sort]; if (key) order.sort((a, b) => key(a) - key(b));
  const pick = (name, on, act) => { const b = btn(name, act); b.setAttribute('aria-pressed', on); return b; };
  const grid = el('div', {className:'mosaic'}); grid.style.setProperty('--c', near ? '170px' : '62px'); grid.style.setProperty('--bs', `${M.cols * 100}% ${M.rows * 100}%`);
  grid.append(...order.map(i => {
    const w = M.works[i], b = el('button', {type:'button', title:w.title, ariaLabel:w.title, onclick:() => openBox(i, order)});
    b.style.backgroundPosition = `${i % M.cols / (M.cols - 1) * 100}% ${Math.floor(i / M.cols) / (M.rows - 1) * 100}%`;
    if (near) b.append(el('img', {loading:'lazy', decoding:'async', alt:'', src:pic(w)}));
    return b;
  }));
  const again = f => () => { f(); const t = document.activeElement.textContent, y = $('page').scrollTop; wall(); $('page').scrollTop = y; [...$('page').querySelectorAll('.set button')].find(b => b.textContent === t)?.focus(); };
  page(head('The wall', 'Everything in the museum, hung together.', [
    pick('Most pink', sort === 'pink', again(() => sort = 'pink')), pick('Light to dark', sort === 'light', again(() => sort = 'light')), pick('By room', sort === 'room', again(() => sort = 'room')),
    pick('Closer', near, again(() => near = !near))]), grid);
}
function flat(r) {
  const all = inRoom(r.id);
  page(head(r.name, r.line, [...(gallery ? [btn('Walk this room', r.id, true)] : []), btn('Next room', rooms[(rooms.indexOf(r) + 1) % rooms.length].id + (gallery ? '-flat' : ''))]),
    el('div', {className:'front'}, ...all.map(i => { const w = M.works[i]; return el('button', {type:'button', onclick:() => openBox(i, all)}, el('img', {loading:'lazy', decoding:'async', width:w.w, height:w.h, alt:'', src:pic(w)}), el('span', {textContent:w.title})); })));
}
const head = (h, p, set = []) => el('div', {className:'top'}, el('div', {}, el('h1', {textContent:h}), el('p', {textContent:p})), el('div', {className:'set'}, ...set));
function page(...kids) { current = null; if (gallery) gallery.on3d = false; $('walk').hidden = true; $('page').hidden = false; $('page').replaceChildren(...kids); $('page').scrollTop = 0; }

/* rooms in 3D, with the lights down while we change them */
let visit = 0;
async function walk(build, ready) {
  const mine = ++visit, was = !$('walk').hidden;
  $('veil').classList.add('on'); $('walk').hidden = false; $('page').hidden = true;
  if (was) await new Promise(r => setTimeout(r, gallery.calm.matches ? 0 : 340));
  if (mine !== visit) return;
  gallery.on3d = true; build(); ready(); requestAnimationFrame(() => requestAnimationFrame(() => $('veil').classList.remove('on')));
}
function lobby() {
  if (!gallery) return plan();
  current = 'lobby';
  walk(() => gallery.lobby(), () => {
    $('where').textContent = ''; $('title').textContent = 'Large men, soft things.'; $('line').textContent = 'Drawings by Freddie Stein. For grown-ups. The doors are wide on purpose.';
    visitors.then(t => { if (t && current === 'lobby') $('line').append(' ' + t); });
    $('tools').replaceChildren(...M.floors.map(f => btn(f.name, f.rooms[0].id)), btn('Shop', 'shop')); hint(`Drag to look around. ${touch ? 'Tap' : 'Click'} a doorway to go in.`);
  });
}
let walked = false;
function route() {
  const h = decodeURIComponent(location.hash.slice(1)) || 'lobby', i = M.works.findIndex(w => w.id === h), isFlat = h.endsWith('-flat') && room(h.slice(0, -5)), r = room(h) ?? (i >= 0 ? room(M.works[i].room) : null);
  for (const d of ['box', 'book']) if ($(d).open) $(d).close();
  for (const a of document.querySelectorAll('nav a')) a.toggleAttribute('aria-current', a.hash === '#' + h.replace('shop-flat', 'shop'));
  document.title = (isFlat || r ? (isFlat || r).name + ' · ' : h.startsWith('shop') ? 'Shop · ' : '') + 'Freddie Stein Museum';
  visit++;
  if (h === 'plan') return plan();
  if (h === 'wall') return wall();
  if (h === 'shop-flat' || h === 'shop' && !gallery) return shopFlat();
  if (h === 'shop') return shop();
  if (isFlat) return flat(isFlat);
  if (!r) return lobby();
  if (!gallery) return flat(r);
  if (current === r.id && gallery.room === r.id && i >= 0) return gallery.look(i);
  current = r.id;
  walk(() => gallery.enter(r.id), () => { atWork(null); if (i >= 0) gallery.look(i); else if (!walked) { walked = true; hint(touch ? 'Drag to look. Tap the floor to walk, or a drawing to step up to it.' : 'Drag to look. Walk with the arrow keys or by clicking the floor. Click a drawing to step up to it.'); } });
}
await grownUp;
addEventListener('hashchange', route);
route();
