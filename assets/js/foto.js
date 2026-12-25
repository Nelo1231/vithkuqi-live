/* Fotot: madhësia e duhur për ekranin, përmasat para ngarkimit dhe një pamje e turbullt derisa të vijë fotoja.
   Tabela vjen nga data/fotot.js. Një foto që nuk është aty (p.sh. e sapongarkuar nga paneli) shfaqet si më parë. */
(() => {
  'use strict';
  const table = window.VKFotoTabela || {}, blurred = new Map();
  const esc = text => String(text).replace(/[&"<>]/g, c => ({'&':'&amp;', '"':'&quot;', '<':'&lt;', '>':'&gt;'})[c]);
  const row = src => Object.hasOwn(table, src) ? table[src] : null;
  let names;
  // Nga një kopje e vogël (assets/foto/emri-640.webp) te fotoja origjinale; çdo adresë tjetër kthehet siç është.
  function origin(path) {
    const name = /^assets\/foto\/([\w-]+)-\d+\.webp$/.exec(path || '')?.[1];
    if (!name) return path;
    names ||= new Map(Object.entries(table).filter(([, r]) => r[2]).map(([src, r]) => [r[2], src]));
    return names.get(name) || path;
  }
  const file = (r, width) => 'assets/foto/' + r[2] + '-' + width + '.webp';
  function blur(src) {
    const hash = row(src)?.[4];
    if (!hash || !window.VKThumbHash) return '';
    if (!blurred.has(src)) {
      try { blurred.set(src, VKThumbHash.url(Uint8Array.from(atob(hash), c => c.charCodeAt(0)))); } catch { blurred.set(src, ''); }
    }
    return blurred.get(src);
  }
  // Kopja më e vogël që e mbush gjerësinë e kërkuar, në piksela të ekranit.
  function best(src, width) {
    const r = row(src);
    if (!r || !r[2]) return src;
    const fit = [...r[3]].sort((a, b) => a - b).find(w => w >= width);
    return fit ? file(r, fit) : r[3].includes(r[0]) ? file(r, r[0]) : src;
  }
  // Të gjitha kopjet e një fotoje, me origjinalin si më të madhen.
  function set(src) {
    const r = row(src);
    if (!r || !r[2]) return '';
    const all = r[3].map(n => `${file(r, n)} ${n}w`);
    if (!r[3].includes(r[0])) all.push(`${encodeURI(src)} ${r[0]}w`);
    return all.join(', ');
  }
  // Tiparet e një <img>. Me {soft:true} vendoset pamja e turbullt, për foto të mëdha.
  function attrs(src, sizes, {soft = false} = {}) {
    const r = row(src);
    if (!r) return `src="${esc(src)}"`;
    const [w, h, key] = r, all = set(src), view = soft && blur(src);
    return `src="${esc(key ? best(src, 700) : src)}"` + (all ? ` srcset="${esc(all)}" sizes="${esc(sizes)}"` : '') + ` width="${w}" height="${h}"` +
      (view ? ` data-soft style="background-image:url(${view})"` : '');
  }
  // Një foto që hapet në ekran të plotë (galeri.js). Pamjet e vizatuara dhe videot kthehen siç janë.
  function open(src, html, {caption = '', credit = '', link = ''} = {}) {
    if (/^data:/.test(src || '') || !/\.(?:webp|jpe?g|png|avif)(?:[?#]|$)/i.test(src || '')) return html;
    const data = Object.entries({galeri:src, mbishkrim:caption, kredi:credit, burim:link}).filter(([, v]) => v).map(([k, v]) => ` data-${k}="${esc(v)}"`).join('');
    return `<button type="button" class="foto-hap"${data} aria-label="Zmadho foton${caption ? ': ' + esc(caption) : ''}">${html}</button>`;
  }
  window.VKFoto = {attrs, best, blur, set, open, origin, size:src => row(src)?.slice(0, 2) || null};
  // Kur fotoja vjen, pamja e turbullt hiqet, që të mos duket pas një fotoje me anë të zbrazëta.
  document.addEventListener('load', e => { const el = e.target; if (el.matches?.('img[data-soft]')) { el.style.backgroundImage = ''; delete el.dataset.soft; } }, true);
})();
