// Counts visits with GoatCounter (no cookies). Off until index.html names an account in <meta name="visits">.
const PATH = '/museum', SHOW_FROM = 1000;
const code = document.querySelector('meta[name=visits]')?.content.trim();

if (code) {
  window.goatcounter = {path:PATH, title:'Freddie Stein Museum', no_events:true};
  const s = document.createElement('script'); s.async = true; s.src = 'https://gc.zgo.at/count.js'; s.dataset.goatcounter = `https://${code}.goatcounter.com/count`;
  document.head.append(s);
}
// The total, once it is worth showing; otherwise nothing.
export const visitors = !code ? Promise.resolve('') : fetch(`https://${code}.goatcounter.com/counter/${encodeURIComponent(PATH)}.json`)
  .then(r => r.ok ? r.json() : {count:'0'})
  .then(({count}) => { const n = Number(String(count).replace(/\D/g, '')); return n >= SHOW_FROM ? `${n.toLocaleString('en-US')} visits so far.` : ''; })
  .catch(() => '');
