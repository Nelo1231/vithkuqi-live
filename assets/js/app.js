/* =========================================================
   VITHKUQI___ — logjika e faqes
   ========================================================= */
(() => {
'use strict';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(pointer: fine)').matches;

/* ---------- Ruajtja (IndexedDB me rezervë localStorage) ---------- */
const Store = (() => {
  let dbp = null;
  const open = () => dbp || (dbp = new Promise((res, rej) => {
    try {
      const r = indexedDB.open('vithkuqi', 2);
      r.onupgradeneeded = () => {
        if (!r.result.objectStoreNames.contains('kv')) r.result.createObjectStore('kv');
        if (!r.result.objectStoreNames.contains('files')) r.result.createObjectStore('files'); // skedarë të mëdhenj (PDF A0/A1) si Blob
      };
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    } catch (e) { rej(e); }
  }));
  const tx = async (mode, fn, store = 'kv') => {
    const db = await open();
    return new Promise((res, rej) => {
      const t = db.transaction(store, mode); const s = t.objectStore(store);
      const q = fn(s);
      t.oncomplete = () => res(q && q.result);
      t.onabort = () => rej(t.error || new DOMException('Ruajtja u ndërpre.', 'AbortError'));
    });
  };
  return {
    putFile: (k, blob) => tx('readwrite', s => s.put(blob, k), 'files'),
    getFile: k => tx('readonly', s => s.get(k), 'files'),
    delFile: k => tx('readwrite', s => s.delete(k), 'files'),
    async get(k) { try { return await tx('readonly', s => s.get(k)); } catch { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } } },
    async set(k, v) {
      // Kur IndexedDB hapet, dështimi i shkrimit duhet t'i kthehet redaktorit.
      try { await open(); } catch (error) {
        if (['QuotaExceededError','AbortError'].includes(error?.name)) throw error;
        try { return localStorage.setItem(k, JSON.stringify(v)); }
        catch (e) { toast('Hapësira e ruajtjes u mbush'); throw e; }
      }
      return tx('readwrite', s => s.put(v, k));
    },
    async del(k) { try { await tx('readwrite', s => s.delete(k)); } catch { try { localStorage.removeItem(k); } catch {} } }
  };
})();

const clone = o => JSON.parse(JSON.stringify(o));
let DB = clone(window.VK_DATA);
let USER = { forum: [], replies: {}, votes: {} };

/* ---------- Ndihmës ---------- */
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
const MONTHS = ['janar', 'shkurt', 'mars', 'prill', 'maj', 'qershor', 'korrik', 'gusht', 'shtator', 'tetor', 'nëntor', 'dhjetor'];
const fmtDate = d => { if (!d) return ''; const x = new Date(d); if (isNaN(x)) return esc(d); return `${x.getDate()} ${MONTHS[x.getMonth()]} ${x.getFullYear()}`; };
const ago = d => { const diff = (Date.now() - new Date(d)) / 864e5; if (diff < 1) return 'sot'; if (diff < 2) return 'dje'; if (diff < 30) return `${Math.floor(diff)} ditë më parë`; return fmtDate(d); };
const money = n => (DB.settings.currency || '€') + ' ' + Number(n || 0).toLocaleString('sq-AL');
// Një adresë e shkruar në tekst (p.sh. DOI e një studimi) bëhet lidhje; pjesa tjetër mbetet tekst i thjeshtë.
const linked = t => String(t).split(/(https?:\/\/[^\s<>"']*[^\s<>"'.,;:!?)\]])/).map((part, i) => i % 2 ? `<a href="${esc(part)}" target="_blank" rel="noopener">${esc(part.replace(/^https?:\/\/(?:www\.)?/, ''))}</a>` : esc(part)).join('');
const paras = t => String(t||'').split(/\n{2,}|\n/).filter(p=>p.trim()).map(p => p.startsWith('## ') ? `<h3 class="prose__heading">${esc(p.slice(3))}</h3>` : `<p>${linked(p)}</p>`).join('');
const hash = s => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h); };

// Imazh i gjeneruar (male) kur mungon foto
const PALS = [['#ff6b3a', '#2a1a12', '#5a2e1c'], ['#b9dc6e', '#141b0c', '#2f4416'], ['#90b8ff', '#0f1626', '#24375c'], ['#ffb067', '#231a0d', '#5c4219'], ['#e6a4d4', '#1f1020', '#4d2a4b'], ['#7fd6c2', '#0c1d1a', '#1f4a42']];
function ph(seed, label = '') {
  const h = hash(seed); const [a, b, c] = PALS[h % PALS.length];
  const y1 = 180 + (h % 60), y2 = 230 + (h % 40), sx = 80 + (h % 260);
  const lbl = String(label || '').trim();
  const txt = lbl.length > 20 ? lbl.slice(0, 19).trimEnd() + '…' : lbl;
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 400' preserveAspectRatio='xMidYMid slice'><defs><linearGradient id='g' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='${c}'/><stop offset='1' stop-color='${b}'/></linearGradient></defs><rect width='400' height='400' fill='url(#g)'/><circle cx='${sx}' cy='${110 + (h % 50)}' r='${34 + (h % 22)}' fill='${a}' opacity='.9'/><path d='M0 ${y1} 70 ${y1 - 60} 140 ${y1 - 10} 220 ${y1 - 90} 300 ${y1 - 20} 400 ${y1 - 70} V400 H0Z' fill='${b}' opacity='.7'/><path d='M0 ${y2} 90 ${y2 - 40} 170 ${y2 + 10} 260 ${y2 - 50} 340 ${y2} 400 ${y2 - 25} V400 H0Z' fill='${b}'/>${txt ? `<text x='200' y='366' text-anchor='middle' font-family='Georgia,serif' font-size='16' fill='${a}' opacity='.9'>${esc(txt)}</text>` : ''}</svg>`;
  return 'data:image/svg+xml,' + encodeURIComponent(svg);
}
const img = (src, seed, label) => src ? esc(src) : ph(seed, label), web = u => /^(?!(?:https?|mailto|tel):)[a-z][\w+.-]*:/i.test(String(u ?? '').replace(/[\0- ]/g, '')) ? '' : u; // lidhjet javascript: dhe data: nuk dalin

function toast(msg) {
  const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg;
  $('#toasts').append(t);
  setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 400); }, 2600);
}

const adminX = (col, id) => `<div class="admin-x"><button data-aedit="${col}" data-id="${id}" title="Ndrysho">✎</button><button data-adel="${col}" data-id="${id}" title="Fshi">✕</button></div>`;

// Titulli i kartës është lidhje e vërtetë: Enter e hap dritaren, Ctrl/Cmd ose butoni i mesëm e hap në një skedë tjetër.
const cardLink = (kind, id, title) => `<a class="karte-lidhje" href="${esc(window.VKAdresa.item(kind, id))}">${title}</a>`;

/* ---------- Video / embed ---------- */
function embed(src, poster) {
  if (!src) return `<img src="${poster}" alt="">`;
  const yt = src.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|shorts\/|embed\/))([\w-]{6,})/);
  if (yt) return `<iframe src="https://www.youtube-nocookie.com/embed/${yt[1]}?autoplay=1&rel=0" allow="autoplay; encrypted-media; fullscreen" allowfullscreen></iframe>`;
  if (/^data:video|\.(mp4|webm|mov)(\?|$)/i.test(src)) return `<video src="${esc(src)}" controls autoplay playsinline poster="${poster}"></video>`;
  if (/^data:image|\.(jpe?g|png|webp|gif|avif)(\?|$)/i.test(src)) return `<img src="${esc(src)}" alt="">`;
  return `<img src="${poster}" alt=""><p style="padding:16px;text-align:center"><a class="btn btn--primary btn--sm" href="${esc(web(src))}" target="_blank" rel="noopener"><span>Hap lidhjen</span><i>↗</i></a></p>`;
}

/* ---------- Modal ---------- */
const modal = $('#modal');
const editAction=(col,id)=>isAdmin()&&id?'<div class="admin-x" style="position:static;display:flex;justify-content:flex-end;margin:0 0 12px"><button type="button" data-aedit="'+esc(col)+'" data-id="'+esc(id)+'" title="Redakto përmbajtjen" style="width:auto;padding:0 10px">✎ Redakto</button></div>':'';
// subject = [koleksioni, id, titulli]: adresa që shfaq shfletuesi sa kohë që dritarja është e hapur.
function setAddress(el, subject) {
  const [kind, id, title, photo] = subject || [];
  const row = kind && kind !== 'post' ? (DB[kind] || []).find(x => x.id === id) : null;
  if (!kind || !window.VKAdresa.ITEMS[kind] || (row && !isPublicItem(row, kind))) { delete el.dataset.adresa; delete el.dataset.titull; return; }
  el.dataset.titull = title || row?.title || row?.name || '';
  el.dataset.adresa = window.VKAdresa.item(kind, id, photo);
}
// Lexuesi i dokumenteve lëshon PDF-në kur dritarja mbyllet ose merr përmbajtje tjetër.
let leaveDoc = null;
const dropDoc = () => { const leave = leaveDoc; leaveDoc = null; leave?.(); };
function openModal(html, cls = '', record = null, subject = record) {
  dropDoc();
  setAddress(modal, subject);
  $('#modalBody').innerHTML = (record?editAction(record[0],record[1]):'')+html;
  $('#modalBody').querySelectorAll('[data-album][data-subject]').forEach(el=>window.VKFillAlbum?.(el));
  modal.classList.toggle('wide', cls === 'wide');
  modal.classList.add('open'); modal.setAttribute('aria-hidden', 'false');
  document.body.classList.add('lock');
  $('.modal__sheet').scrollTop = 0;
  modal.setAttribute('aria-label', $('#modalBody h2')?.textContent.trim() || 'Dritare');
  // Një dritare që ndërron përmbajtje humbet elementin me fokus bashkë me të vjetrën.
  if (document.activeElement === document.body) focusLayer(modal);
  // "Të lidhura" shtohet në fund pasi dritarja është hapur (kerko.js).
  if (['figures', 'materials', 'books', 'articles'].includes(subject?.[0])) {
    const shown = $('#modalBody').firstElementChild;
    setTimeout(() => { if (shown?.isConnected) loadSearch().then(K => { if (shown.isConnected) K.strip($('#modalBody'), subject[0], subject[1]); }).catch(() => {}); }, 450);
  }
}
function closeModal() {
  dropDoc();
  $$('audio,video',modal).forEach(v=>v.pause());
  setAddress(modal, null);
  modal.classList.remove('open'); modal.setAttribute('aria-hidden', 'true');
  document.body.classList.remove('lock');
  setTimeout(() => { if (!modal.classList.contains('open')) $('#modalBody').innerHTML = ''; }, 600);
}
modal.addEventListener('click', e => { if (e.target.closest('[data-close]')) closeModal(); });
addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    if (search.classList.contains('open')) { closeSearch(); return; } // kërkimi qëndron mbi çdo dritare tjetër
    if ($('#cinema')?.classList.contains('open')) { window.vkCloseCinema?.(); return; }
    const z = $('#rbookZoom');
    if (z && !z.hidden) { closeBookZoom(); return; }
    if ($('#bookViewer')?.classList.contains('open')) { closeBookViewer(); return; }
    closeViewer(); closeModal(); closeMenu();
  }
});

/* ---------- RENDER ---------- */
const byDate = (a, b) => String(b.date || '').localeCompare(String(a.date || ''));
let newsFilter = window.VKPages.format, forumTab = 'forum';
const isAdmin = () => document.body.classList.contains('is-admin');

// Dallon kartat/tekstet orientuese "Shembull" si dhe postimet e skeduluara për më vonë
const SAMPLE_RE = /^\s*Shembull\s*:|\b(lajm|tekst|numri|foto|video|kartë|artikull|libër|pyetje|përgjigje|debat|thirrje|projekt|promovim)\s+shembull\b/i;
function isSampleItem(x, col = '') {
  if (!x) return false;
  for (const k of ['title', 'name', 'headline', 'short', 'summary', 'excerpt', 'description', 'lead', 'body', 'caption']) {
    if (x[k] && SAMPLE_RE.test(String(x[k]))) return true;
  }
  if (col === 'forum' && x.id === 'f1' && !(x.replies || []).length && /Mirë se vini në forumin/i.test(String(x.title || ''))) return true;
  return false;
}
const isScheduledFuture = x => !!(x && x.publishAt && new Date(x.publishAt).getTime() > Date.now());
const fmtSched = s => { if (!s) return ''; const d = new Date(s); if (isNaN(d)) return esc(s); return `${d.getDate()} ${MONTHS[d.getMonth()]} · ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
const sectionCollections = {lajme:['news','media'],artikuj:['books','articles'],kishat:['churches'],materiale:['materials'],alfabeti:[],koha:['events'],figurat:['figures'],sot:['daily'],muzika:['music'],fjalori:['words'],diaspora:['diaspora'],investime:['investments','ledger'],promovim:['promos']};
const sectionStatus = id => id==='muzeu' ? (DB.settings?.museumStatus || 'Publikuar') :
  id==='forumi' ? (DB.settings?.forumStatus || 'Fshehur') :
  ['Publikuar','Fshehur','Së shpejti'].includes(DB.settings?.['section_'+id]) ? DB.settings['section_'+id] : 'Publikuar';
const collectionSection = col => Object.keys(sectionCollections).find(id=>sectionCollections[id].includes(col));
const isPublicItem = (x, col) => x && (!x.visibility || x.visibility==='Publikuar') &&
  (col!=='forum'||sectionStatus('forumi')==='Publikuar') && (!collectionSection(col)||sectionStatus(collectionSection(col))==='Publikuar') && !x.private && !x.draft && !isSampleItem(x, col) &&
  (!x.publishAt || new Date(x.publishAt).getTime() <= Date.now());
const visibleItems = col => {
  const arr = DB[col] || [];
  return isAdmin() ? arr : arr.filter(x => isPublicItem(x, col) ||
    (['music','daily'].includes(col)&&x?.visibility==='Së shpejti'&&isPublicItem({...x,visibility:'Publikuar'},col)));
};
const hasRealItems = col => (DB[col] || []).some(x => isPublicItem(x, col));
const samplePill = (x, col) => {
  if (!isAdmin()) return '';
  let out = '';
  if (isSampleItem(x, col)) out += '<span class="sample-pill notranslate" translate="no">👁 Shembull</span>';
  if (isScheduledFuture(x)) out += `<span class="sched-pill notranslate" translate="no">🕒 ${fmtSched(x.publishAt)}</span>`;
  return out;
};
const sampleCls = (x, col) => (isAdmin() && (isSampleItem(x, col) || isScheduledFuture(x))) ? ' is-sample' : '';

function renderSettings() {
  const s = DB.settings;
  $('#heroSub').textContent = s.heroSub?.startsWith('Fshati që i dha shqipes një alfabet. Tani') ? 'Fshati që i dha shqipes një alfabet.' : s.heroSub || '';
  $('#footTag').textContent = s.footer || '';
  $$('[data-ig]').forEach(a => a.href = web(s.instagram) || '#');
  $('#statFollowers').dataset.count = s.followers || 0;
  // foto e profilit (logo) dhe foto e ballinës
  $('#brandMark').innerHTML = s.logo && s.logo !== 'assets/img/logo.webp' ? `<img src="${esc(s.logo)}" alt="">` : BRAND_SVG;
  $('#brandMark').classList.toggle('has-img', !!s.logo && s.logo !== 'assets/img/logo.webp');
  if (s.logo) { const ic = $('link[rel=icon]'); if (ic) ic.href = s.logo; }
  if(document.body.classList.contains('ready'))window.dispatchEvent(new Event('vk-covers'));
  const c = [];
  if (s.email) c.push(`<a href="mailto:${esc(s.email)}">${esc(s.email)}</a>`);
  if (s.phone) c.push(`<a href="tel:${esc(s.phone.replace(/\s/g, ''))}">${esc(s.phone)}</a>`);
  const networks=[
    ['instagram','Instagram','<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".65"/>'],
    ['tiktok','TikTok','<path d="M14 3h3a5 5 0 0 0 5 5v3a8 8 0 0 1-5-1.8V16a6.5 6.5 0 1 1-7-6.5v3a3.5 3.5 0 1 0 4 3.5Z"/>'],
    ['youtube','YouTube','<rect x="2" y="5" width="20" height="14" rx="4"/><path d="M10 9v6l5-3Z"/>']
  ].map(([key,label,shape])=>{
    try{
      const url=new URL(s[key]);
      if(url.protocol!=='https:'||!['www.'+key+'.com',key+'.com'].includes(url.hostname)||url.pathname==='/')return '';
      return `<a href="${esc(url.href)}" aria-label="${label}" title="${label}" target="_blank" rel="noopener noreferrer"><svg viewBox="0 0 24 24" width="23" height="23" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true">${shape}</svg></a>`;
    }catch{return ''}
  }).join('');
  if(networks)c.push('<nav class="foot-social" aria-label="Na ndiq"><span>Na ndiq</span>'+networks+'</nav>');
  $('#footContact').innerHTML = c.join('');
  const total = ['news', 'articles', 'media', 'books', 'forum', 'investments', 'promos', 'churches', 'figures'].reduce((n, k) => n + (DB[k] || []).filter(x => isPublicItem(x, k)).length, 0) + USER.forum.length;
  if (!$('#statPosts').dataset.vkigCount) $('#statPosts').dataset.count = total;
}

const BRAND_SVG = '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M3 31 15 12l6 9 5-6 11 16Z" fill="currentColor"/><circle cx="29" cy="9" r="3" fill="var(--ember)"/></svg>';

function renderTicker() {
  const tk = $('#ticker'); if (!tk) return;
  const items = [...visibleItems('news')].sort(byDate).slice(0, 8);
  const html = items.map(n => `<a href="#lajme" data-news="${n.id}">${n.breaking ? '<b style="color:var(--ember)">E FUNDIT</b>' : ''}${esc(n.title)}</a>`).join('');
  if (html) tk.innerHTML = html + html;
}

function renderNews() {
  if(window.vkInjectNews)return window.vkInjectNews(newsFilter);
  const src = visibleItems('news');
  const cats = ['Të gjitha', ...new Set(src.map(n => n.category).filter(Boolean))];
  $('#newsChips').innerHTML = cats.length > 1 ? cats.map(c => `<button class="chip ${c === newsFilter ? 'on' : ''}" data-ncat="${esc(c)}">${esc(c)}</button>`).join('') : '';
  let list = [...src].sort((a, b) => (b.featured - a.featured) || byDate(a, b));
  if (newsFilter !== 'Të gjitha') list = list.filter(n => n.category === newsFilter);
  $('#newsGrid').innerHTML = list.length ? list.map((n, i) => `
    <article class="card ${i === 0 ? 'feat' : ''}${sampleCls(n, 'news')}" data-news="${n.id}" data-reveal style="transition-delay:${(i % 3) * 90}ms">
      ${adminX('news', n.id)}
      <div class="card__tags">${isSampleItem(n, 'news') ? '<span class="tag">👁 Shembull</span>' : ''}${n.breaking ? '<span class="tag tag--hot">● E fundit</span>' : ''}${n.category ? `<span class="tag">${esc(n.category)}</span>` : ''}</div>
      <div class="media-fill"><img loading="lazy" src="${img(n.image, n.id, '')}" alt=""></div>
      <div class="card__body">
        <div class="meta"><span>${ago(n.date)}</span></div>
        <h3>${cardLink('news', n.id, esc(n.title))}</h3>
        <p>${esc(n.summary)}</p>
      </div>
    </article>`).join('') : '';
  try { window.vkInjectNews?.(newsFilter); } catch (e) { console.error(e); }
}

const newsDetail = n => `<div class="modal__hero">${VKFoto.open(n.image, `<img src="${img(n.image, n.id, '')}" alt="">`, {caption:n.title})}</div>
    <div class="meta">${n.category ? `<span class="tag" data-bind="category">${esc(n.category)}</span>` : ''}<span>${fmtDate(n.date)}</span></div>
    <h2 data-bind="title">${esc(n.title)}</h2><div class="prose" data-bind="body">${paras(n.body || n.summary)}</div>${shareBtns('news',n)}`;
function openNews(id) { const n = DB.news.find(x => x.id === id); if (n) openModal(newsDetail(n),'',['news',n.id]); }

function shareBtns(kind,item) {
  return window.VKShare.button(kind,item.id,item.title||item.name);
}

function mediaDetail(m, autoplay = true) {
  const poster = img(m.thumb, m.id, '');
  const isIg = /instagram\.com\/(?:[\w.]+\/)?(p|reel|tv)\//.test(m.src || '');
  let hero = m.type === 'photo' ? VKFoto.open(m.src, `<img src="${img(m.src, m.id, '')}" alt="">`, {caption:m.caption||m.title}) : embed(m.src, poster);
  if (!autoplay) hero = hero.replace('autoplay=1', 'autoplay=0').replace(' autoplay ', ' ');
  return `<div class="modal__hero ${isIg ? 'ig' : ''}">${hero}</div><div class="meta"><span>${fmtDate(m.date)}</span></div><h2 data-bind="title">${esc(m.title)}</h2><div class="prose" data-bind="caption"><p>${esc(m.caption || '')}</p></div>${shareBtns('media',m)}`;
}
function openMedia(id) { const m = DB.media.find(x => x.id === id); if (m) openModal(mediaDetail(m),'',['media',m.id]); }

function articleMedia(row, sizes='') {
  const preview = !!sizes; // kopertina e kartës; pa përmasa, fotoja e plotë brenda artikullit
  const src=String(row.image||'').trim();
  if (!/^(?:https:\/\/|(?:assets|media|materiale)\/|data:(?:video|image)\/)/i.test(src)) return '';
  const yt=src.match(/^https:\/\/(?:www\.|m\.)?(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|shorts\/|embed\/))([\w-]{11})(?:[?&#/]|$)/);
  const attr=esc(src), alt=esc(row.caption||'');
  if (yt) return preview ? '<span class="tag">YouTube</span>' : `<iframe loading="lazy" title="${alt||'Video'}" allowfullscreen src="https://www.youtube-nocookie.com/embed/${yt[1]}"></iframe>`;
  if (/^data:video|\.(mp4|webm|mov)([?#]|$)/i.test(src)) return `<video src="${attr}" playsinline preload="metadata" ${preview?'muted':'controls'}></video>`;
  const pic=`<img loading="lazy" decoding="async" ${VKFoto.attrs(src, sizes||'(max-width:900px) 100vw, 1200px', {soft:!preview})} alt="${alt}">`;
  return preview ? pic : VKFoto.open(src,pic,{caption:row.caption||row.title});
}
function articleCover(a, sizes){
  const media=articleMedia(a.cover?{image:a.cover}:a.attachments?.[0]||{},sizes);
  return media ? `<div class="media-fill">${media}</div>` : '';
}
function articleAlbum(a){
  return (a.attachments||[]).map(row=>`<figure class="article-file">${articleMedia(row)}${row.caption?`<figcaption>${esc(row.caption)}</figcaption>`:''}</figure>`).join('');
}
function renderArticles() {
  const list = [...visibleItems('articles')].sort(byDate);
  $('#articlesGrid').innerHTML = list.length ? list.map((a, i) => `
    <article class="card acard${sampleCls(a, 'articles')}" data-article="${a.id}" data-reveal style="transition-delay:${(i % 3) * 90}ms" data-tilt>
      ${samplePill(a, 'articles')}${adminX('articles', a.id)}
      ${articleCover(a, i || list.length === 1 ? '(max-width:760px) 92vw, 430px' : '(max-width:900px) 92vw, 720px')}
      <div class="acard__body">
        <div class="meta">${a.author&&(isAdmin()||!/^(?:Redaksia|Arkivi)(?:\s|$)/i.test(a.author))?'<span>'+esc(isAdmin()?a.author:a.author.replace(/\s*·\s*(?:Redaksia|Arkivi)(?:\s+.*)?$/i,''))+'</span><span>·</span>':''}<span>${fmtDate(a.date)}</span><span>·</span><span>${Math.max(1, Math.round(String(a.body || '').split(/\s+/).length / 200))} min lexim</span></div>
        <h3>${cardLink('articles', a.id, esc(a.title))}</h3><p>${esc(a.excerpt)}</p>
        <span class="acard__more">Lexo artikullin</span>
      </div>
    </article>`).join('') : '<div class="empty">Asnjë artikull ende.</div>';
}

// Studimet shoqërojnë tekstin e artikullit, veçmas nga ekspozita e posterave.
const studyFiles=new Map([
  ['a-qosja-naum-veqilharxhi-1845','pdf-qosja-evetari-1845-studimi'],
  ['a-vithkuqi-vendbanim-bizantin-icfar-2024','pdf-vithkuqi-vendbanim-bizantin-icfar-2024']
]);
function studyLink(a){
  const id=studyFiles.get(a.id);
  if(!id)return '';
  const study=visibleItems('materials').find(m=>m.id===id&&m.pdf);
  return study?`<div class="mat__btns"><button type="button" class="btn btn--ghost btn--sm" data-matview="${esc(id)}"><span>Lexo studimin në PDF</span></button></div>`:'';
}
function articleDetail(a) {
  const tags = String(a.tags || '').split(',').map(t => t.trim()).filter(Boolean).map(t => `<span class="tag">#${esc(t)}</span>`).join(' ');
  const isEv = a && (a.id === 'a1' || /[eë]vetar/i.test(a.title || ''));
  const evBtns = isEv ? `<div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:22px"><button type="button" class="btn btn--primary btn--sm" data-open-evetari="book"><span>📖 Shfleto Ëvetarin origjinal (1844)</span><i>→</i></button><button type="button" class="btn btn--ghost btn--sm" data-open-evetari="preface"><span>📜 Lexo parathënien e plotë</span></button></div>` : '';
  return `${a.cover?`<div class="modal__hero">${articleMedia({image:a.cover,title:a.title})}</div>`:''}
    <div class="meta">${a.author&&(isAdmin()||!/^(?:Redaksia|Arkivi)(?:\s|$)/i.test(a.author))?'<span data-bind="author">'+esc(isAdmin()?a.author:a.author.replace(/\s*·\s*(?:Redaksia|Arkivi)(?:\s+.*)?$/i,''))+'</span><span>·</span>':''}<span>${fmtDate(a.date)}</span></div>
    <h2 data-bind="title">${esc(a.title)}</h2><div class="prose" data-bind="body">${paras(a.body)}</div>${articleAlbum(a)}<div style="display:flex;gap:6px;flex-wrap:wrap">${tags}</div>${evBtns}${studyLink(a)}${shareBtns('articles',a)}`;
}
function openArticle(id) { const a = DB.articles.find(x => x.id === id); if (a) openModal(articleDetail(a),'',['articles',a.id]); }

/* ---------- Kishat & monumentet (prezantime HTML / 3D) ---------- */
function renderChurches() {
  const L = visibleItems('churches');
  $('#churchGrid').innerHTML = L.length ? L.map((c, i) => `
    <article class="card ccard${sampleCls(c, 'churches')}" data-church="${c.id}" data-reveal style="transition-delay:${(i % 3) * 90}ms" data-tilt>
      ${samplePill(c, 'churches')}${adminX('churches', c.id)}
      <div class="media-fill"><img loading="lazy" src="${img(c.cover, c.id, '')}" alt=""></div>
      <div class="ccard__body">
        <span class="tag ${c.html || c.file || c.link ? 'tag--hot' : ''}">${c.html || c.file || c.link ? '◉ Prezantim 3D' : 'Së shpejti'}</span>
        <h3><button type="button" class="karte-lidhje">${esc(c.name)}</button></h3><p>${esc(c.year ? c.year + ' · ' : '')}${esc(c.short || '')}</p>
        <span class="acard__more">Hyr brenda</span>
      </div>
    </article>`).join('') : '<div class="empty">Asnjë kishë ende.</div>';
}
const churchSrc = c => c.html ? { srcdoc: c.html } : (c.file || c.link) ? { src: c.file || c.link } : null;
function churchDetail(c) {
  return `<div class="modal__hero">${VKFoto.open(c.cover, `<img src="${img(c.cover, c.id, '')}" alt="">`, {caption:c.name})}</div>
    <div class="meta">${c.year ? `<span data-bind="year">${esc(c.year)}</span>` : ''}</div>
    <h2 translate="no" data-bind="name">${esc(c.name)}</h2><div class="prose" data-bind="description">${paras(c.description || c.short)}</div>
    <div data-album="${esc(c.name)}" data-subject="church" hidden></div>
    ${churchSrc(c) ? `<button class="btn btn--primary" data-viewer="${c.id}"><span>Hap prezantimin 3D</span><i>◉</i></button>` : '<p class="fine">Prezantimi do të shtohet së shpejti.</p>'}`;
}
function openChurch(id) {
  const c = (DB.churches || []).find(x => x.id === id); if (!c) return;
  openModal(churchDetail(c),'',['churches',c.id]);
}
const TR_CSS = 'iframe.skiptranslate,.goog-te-banner-frame,#goog-gt-tt,.VIpgJd-ZVi9od-ORHb-OEVmcd,.VIpgJd-ZVi9od-aZ2wEe-wOHMyf{display:none!important}body{top:0!important}font{background:none!important;box-shadow:none!important}';
const TR_SNIPPET_HTML = '<div id="gt" style="display:none"></div>';
function injectTranslate(html) {
  const snip = `${TR_SNIPPET_HTML}<style>${TR_CSS}</style><script>function vkGT(){new google.translate.TranslateElement({pageLanguage:'sq',autoDisplay:false},'gt')}<\/script><script src="https://translate.google.com/translate_a/element.js?cb=vkGT"><\/script>`;
  return /<\/body>/i.test(html) ? html.replace(/<\/body>(?![\s\S]*<\/body>)/i, snip + '</body>') : html + snip;
}
function openViewer(c) {
  const s = churchSrc(c); if (!s) return;
  closeModal();
  const v = $('#viewer'), fr = document.createElement('iframe');
  fr.setAttribute('sandbox', 'allow-scripts allow-pointer-lock allow-downloads');
  fr.referrerPolicy = 'no-referrer';
  fr.setAttribute('allow', 'fullscreen; xr-spatial-tracking; accelerometer; gyroscope');
  fr.setAttribute('allowfullscreen', '');
  // Përkthimi: futim Google Translate edhe brenda prezantimit
  const tr = curLang() !== 'sq';
  if (s.srcdoc) fr.srcdoc = tr ? injectTranslate(s.srcdoc) : s.srcdoc;
  else {
    fr.src = s.src;
    if (tr) fr.addEventListener('load', () => {
      try {
        const d = fr.contentDocument; if (!d || d.getElementById('gt')) return;
        const box = d.createElement('div'); box.innerHTML = TR_SNIPPET_HTML; d.body.append(...box.childNodes);
        const st = d.createElement('style'); st.textContent = TR_CSS; d.head.append(st);
        const w = fr.contentWindow; w.vkGT = () => new w.google.translate.TranslateElement({ pageLanguage: 'sq', autoDisplay: false }, 'gt');
        const sc = d.createElement('script'); sc.src = 'https://translate.google.com/translate_a/element.js?cb=vkGT'; d.head.append(sc);
      } catch { /* prezantim nga domain tjetër — nuk përkthehet dot */ }
    }, { once: true });
  }
  $('#viewerTitle').textContent = c.name || '';
  $('#viewerFrame').replaceChildren(fr);
  $('#viewerInfo').onclick = () => openModal(churchDetail({ ...c, html: '', file: '', link: '' }),'',['churches',c.id]);
  $('#viewerNew').onclick = () => {
    if (s.src) return open(s.src, '_blank', 'noopener');
    const u = URL.createObjectURL(new Blob([s.srcdoc], { type: 'text/html' })); open(u, '_blank', 'noopener,noreferrer'); setTimeout(() => URL.revokeObjectURL(u), 60000);
  };
  v.classList.add('open'); v.setAttribute('aria-hidden', 'false'); document.body.classList.add('lock');
}
function closeViewer() { const v = $('#viewer'); if (!v.classList.contains('open')) return; v.classList.remove('open'); v.setAttribute('aria-hidden', 'true'); document.body.classList.remove('lock'); const frame=$('#viewerFrame').firstElementChild;setTimeout(()=>{if(!v.classList.contains('open'))frame?.remove()},320); }
$('#viewerClose').addEventListener('click', closeViewer);

/* ---------- Postera & fletëpalosje (PDF) ---------- */
let matFilter = 'Të gjitha';
const canDl = () => isAdmin() && !!window.VKCare;
const fileSlug = s => String(s || 'dokument').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'dokument';
// Posteri dhe broshura e së njëjtës temë (p.sh. Kisha e Anargjendëve) dalin bashkë në një kartë
const matTopic = m => m.topic ? fileSlug(m.topic) : String(m.id || '').replace(/^(poster|broshure)-/, '');
const matPrepared = m => !!(m.materialData?.faqet?.length || m.tekst);
const matSibs = m => { const t = matTopic(m); return visibleItems('materials').filter(x => matTopic(x) === t).sort((a, b) => (a.kind === 'Poster' ? 0 : 1) - (b.kind === 'Poster' ? 0 : 1)); };
const KIND_LBL = k => k === 'Fletëpalosje' ? 'Broshurë' : (k || 'Dokument');
const matCard = (g, i = 0) => {
  const items = Array.isArray(g) ? g : [g], m = items[0], dl = items.find(x => canDl(x) && x.pdf);
  const about = items.length > 1 ? items.map(x=>KIND_LBL(x.kind)).join(' + ') : m.about;
  return `
    <article class="card mat" data-mat="${m.id}" data-reveal style="transition-delay:${(i % 4) * 80}ms" data-tilt>
      ${items.map(x => adminX('materials', x.id)).join('')}
      <div class="mat__paper"><img loading="lazy" decoding="async" class="mat__pg" ${m.cover ? VKFoto.attrs(m.cover, '(max-width:760px) 45vw, 260px') : `src="${img('', m.id, m.title)}"`} alt="${esc(m.title)} — ${esc(KIND_LBL(m.kind))}"></div>
      <div class="mat__body">
        <div class="mat__tags">${items.map(x => `<span class="tag ${x.kind === 'Fletëpalosje' ? 'tag--hot' : ''}">${esc(KIND_LBL(x.kind))}</span>`).join('')}</div>
        <h3 data-bind="title">${cardLink('materials', m.id, esc(m.title))}</h3>
        ${about ? `<small data-bind="about">${esc(about)}</small>` : ''}
        ${m.description && !m.tekst ? `<p data-bind="description">${esc(m.description)}</p>` : ''}
        <div class="mat__btns"><button class="btn btn--ghost btn--sm" data-matview="${m.id}"><span>📖 Lexo & shiko</span></button>
        ${dl ? `<button class="btn btn--primary btn--sm" data-dl="${dl.id}"><span>Shkarko broshurën</span><i>⬇</i></button>` : ''}</div>
      </div>
    </article>`;
};
function renderMaterials() {
  const L = visibleItems('materials').filter(m=>['Poster','Fletëpalosje','Broshurë'].includes(m.kind));
  const kinds = ['Të gjitha', ...new Set(L.map(m => m.kind).filter(Boolean))];
  $('#matChips').innerHTML = kinds.length > 1 ? kinds.map(c => `<button class="chip ${c === matFilter ? 'on' : ''}" aria-pressed="${c===matFilter}" data-mcat="${esc(c)}">${esc(c === 'Fletëpalosje' ? 'Broshura' : c === 'Poster' ? 'Postera' : c)}</button>`).join('') : '';
  const groups = new Map();
  [...L].sort(byDate).forEach(m => { const t = matTopic(m); if (!groups.has(t)) groups.set(t, matSibs(m)); });
  const list = [...groups.values()].map(g=>g.filter(m=>matFilter==='Të gjitha'||m.kind===matFilter)).filter(g=>g.length);
  $('#matGrid').innerHTML = list.length ? list.map(matCard).join('') : '<div class="empty">Postera dhe fletëpalosje të kishave do të shtohen së shpejti.</div>';
}

// Lexuesi (bashkë me pdf.js) ngarkohet vetëm kur hapet një dokument. Skedarët janë te #modal[data-skedare].
let readerP;
const loadFile = src => new Promise((res, rej) => {
  const css = /\.css(\?|$)/.test(src), el = document.createElement(css ? 'link' : 'script');
  if (css) { el.rel = 'stylesheet'; el.href = src; } else el.src = src;
  el.onload = res; el.onerror = () => { el.remove(); rej(new Error('Lexuesi nuk u ngarkua')); };
  document.head.append(el);
});
const reader = () => readerP ||= Promise.all((modal.dataset.skedare || '').split(/\s+/).filter(f => /lexues-pdf\./.test(f)).map(loadFile)).then(() => window.VKLexues).catch(e => { readerP = null; throw e; });
const dataBytes = u => { const b = atob(u.slice(u.indexOf(',') + 1)); const a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; };
// Burimi i një skedari: "idb:<çelës>" (në pajisje), data: URL, ose link/rrugë
async function fileBlob(src) {
  if (src instanceof Blob) return src;
  if(String(src).startsWith('privatepdf:')){if(!isAdmin()||!window.VK?.privateMaterialPDF)throw Error('PDF privat.');return window.VK.privateMaterialPDF(src);}
  if (String(src).startsWith('idb:')) { const b = await Store.getFile(src.slice(4)); if (!b) throw new Error('skedari nuk gjendet në këtë pajisje'); return b; }
  if (String(src).startsWith('data:')) return new Blob([dataBytes(src)], { type: src.slice(5, src.indexOf(';')) });
  return null;
}
const pdfDoc = async src => (await reader()).doc(await fileBlob(src) || src);
const pdfThumb = async (src, width) => (await reader()).thumb(await fileBlob(src) || src, width);
// PDF e re e panelit: faqet si imazhe dhe teksti i vet. Origjinali mbetet në arkivin privat.
const prepareMaterialPDF = async (file, progress) => (await reader()).prepare(file, progress);
// /dokumente/emri?faqe=12: faqja vlen vetëm për dokumentin e parë që hapet nga adresa.
let linkPage = VKAdresa.params().has('id') ? Math.trunc(VKAdresa.params().get('faqe')) || 0 : 0;
function docPage() {
  const page = linkPage, address = modal.dataset.adresa; linkPage = 0;
  const move = n => { if (address) modal.dataset.adresa = address + (n > 1 ? (address.includes('?') ? '&' : '?') + 'faqe=' + n : ''); };
  if (page > 1) move(page);
  return { page, move };
}

// Teksti i strukturuar (SQ + EN) dhe faqet si imazhe të lehta — krijohen nga _burime/ndert_materiale.py
let matDataP;
const matData = () => matDataP ||= window.vkLocalData ? Promise.resolve(window.vkLocalData.materiale) : fetch('data/materiale.json?v=' + (DB._published || 2)+'-22-audit').then(r => r.ok ? r.json() : []).catch(() => []);
function readHTML(t, lang) {
  const secs = (t && t[lang]) || [];
  if (!secs.length) return '<div class="empty">Teksti nuk është i disponueshëm në këtë gjuhë.</div>';
  return secs.map(sc => '<section class="read__sec">' + (sc.h ? '<h3>' + esc(sc.h) + '</h3>' : '') +
    sc.p.map(p => /\n/.test(p) && p.length < 900 ? '<p class="read__verse">' + esc(p) + '</p>' : '<p>' + esc(p) + '</p>').join('') + '</section>').join('');
}

async function openMaterial(id) {
  const m = visibleItems('materials').find(x => x.id === id); if (!m) return;
  if (matPrepared(m)) return openMaterialLight(m);
  openModal(`<div class="pdfv"><div class="pdfv__intro">
    <div class="pdfv__head"><div><span class="tag ${m.kind === 'Fletëpalosje' ? 'tag--hot' : ''}">${esc(m.kind || 'Dokument')}</span>
      <h2>${esc(m.title)}</h2>${m.about ? `<div class="meta"><span>${esc(m.about)}</span></div>` : ''}</div>
      ${canDl(m) && m.pdf ? `<button class="btn btn--primary" data-dl="${m.id}"><span>Shkarko PDF</span><i>⬇</i></button>` : ''}</div>
    ${shareBtns('materials',m)}
    ${m.description ? `<div class="prose"><p>${esc(m.description)}</p></div>` : ''}</div>
    <div class="pdfv__pages" id="pdfPages"><div class="pdfv__load" role="status"><span></span>Duke hapur dokumentin…</div></div></div>`, 'wide',['materials',m.id]);
  const box = $('#pdfPages');
  if (!m.pdf) { box.innerHTML = m.cover ? `<img src="${esc(m.cover)}" alt="">` : '<div class="empty">Dokumenti nuk është ngarkuar ende.</div>'; return; }
  const live = () => box.isConnected && modal.classList.contains('open'), at = docPage();
  try {
    const kit = await reader(); if (!live()) return;
    leaveDoc = kit.open(box.parentElement, { title: m.title, src: async () => await fileBlob(m.pdf) || m.pdf, cover: m.cover, text: curLang() !== 'sq', menu: () => canDl(m), direct: !opener || opener === document.body, ...at });
  } catch {
    if (!live()) return;
    box.innerHTML = '<div class="empty" role="alert"><p>Dokumenti nuk u hap. Kontrollo lidhjen me internetin.</p><button type="button" class="btn btn--primary btn--sm"><span>Provo sërish</span></button></div>';
    box.querySelector('button').onclick = () => { linkPage = at.page; openMaterial(id); };
  }
}

// Posterat/broshurat e përgatitura: hapen menjëherë si imazhe WebP (PDF vetëm për shkarkim)
async function openMaterialLight(m) {
  const sibs = matSibs(m).filter(matPrepared);
  const docs = sibs.length ? sibs : [m];
  let cur = m;
  const dl = docs.find(x => canDl(x) && x.pdf);
  openModal(`<div class="pdfv">
    <div class="pdfv__head"><div><span class="mat__tags">${docs.map(x => `<span class="tag ${x.kind === 'Fletëpalosje' ? 'tag--hot' : ''}">${esc(KIND_LBL(x.kind))}</span>`).join('')}</span>
      <h2>${esc(m.title)}</h2></div>
      ${dl ? `<button class="btn btn--primary" data-dl="${dl.id}"><span>Shkarko broshurën (PDF)</span><i>⬇</i></button>` : ''}</div>
    ${shareBtns('materials',m)}
    <div class="pdfv__tabs seg"><button class="on" data-pdftab="txt">📖 Lexo</button>${docs.map(x => `<button data-pdftab="${esc(x.id)}">🖼 ${x.kind === 'Poster' ? 'Posteri' : x.kind === 'Fletëpalosje' ? 'Broshura' : 'Dokumenti'}</button>`).join('')}</div>
    <p class="fine pdfv__hint" hidden>Prek faqen për ta zmadhuar · prek sërish për ta kthyer.</p>
    <div class="pdfv__pages notranslate" translate="no" id="pdfPages" hidden></div>
    <div class="pdfv__text read" id="pdfText"><div class="pdfv__load"><span></span>Duke përgatitur tekstin…</div></div><div data-album="${esc(m.title)}" data-subject="poster" hidden></div></div>`, 'wide',['materials',m.id]);
  const box = $('#pdfPages'), tbox = $('#pdfText'), at = docPage(), sheet = $('.modal__sheet');
  sheet.focus({ preventScroll: true });
  const all = await matData();
  const dataOf = x => {
    const reviewed = x.tekst ? all.find(y=>y.id===x.tekst) : null;
    if(!x.materialData) return reviewed || {};
    // Faqet i përkasin gjithmonë PDF-së së fundit; teksti i redaktuar vetëm kur konfirmohet nga admini.
    const rawText=x.materialData.rawText || (!x.materialData.tekst?.en?.length ? x.materialData.tekst?.sq : []) || [];
    const {tekst:unreviewed,...prepared}=x.materialData;
    return {...prepared,rawText,tekst:reviewed?.tekst || x.materialData.tekst?.en?.length && unreviewed || null,title_en:reviewed?.title_en};
  };
  let d = dataOf(cur);
  if (!tbox.isConnected) return;
  $$('[data-pdftab]').forEach(b => b.onclick = () => {
    $$('[data-pdftab]').forEach(x => x.classList.toggle('on', x === b));
    const txt = b.dataset.pdftab === 'txt'; tbox.hidden = !txt; box.hidden = txt; $('.pdfv__hint').hidden = txt;
    if (!txt) paintPages(docs.find(x => x.id === b.dataset.pdftab) || m);
  });
  function paintPages(x) {
    const pages = dataOf(x).faqet || [];
    if (!pages.length) { box.innerHTML = x.cover ? `<img src="${esc(x.cover)}" alt="">` : '<div class="empty">Nuk ka pamje.</div>'; return; }
    box.innerHTML = pages.map((p, i) => `<div class="pdfv__page" data-z="1" title="Faqja ${i + 1}"><img src="${esc(p.s)}" data-big="${esc(p.l)}" alt="${esc(x.title)} — faqja ${i + 1}" decoding="async" ${i ? 'loading="lazy"' : ''}></div>`).join('');
    const first = box.firstChild;
    $$('.pdfv__page', box).forEach(w => {
      if (!canDl(x)) w.oncontextmenu = e => e.preventDefault();
      w.zoom = () => { w.dataset.z = w.dataset.z === '1' ? 2 : 1; if (w.dataset.z > 1) w.big(); };
      w.big = () => {
        const im = w.querySelector('img');
        if (im.dataset.big && !im.dataset.hi && !w.classList.contains('busy')) { w.classList.add('busy'); const hi = new Image(); hi.onload = () => { im.src = hi.src; im.dataset.hi = 1; w.classList.remove('busy'); }; hi.onerror = () => w.classList.remove('busy'); hi.src = im.dataset.big; }
      };
    });
    // Numëruesi i faqeve dhe zmadhimi; derisa të ngarkohet lexuesi, klikimi mbi faqe e zmadhon si më parë.
    dropDoc();
    reader().then(kit => {
      if (first.isConnected && !box.hidden) { leaveDoc = kit.pamjet(box, { page: at.page, move: x === m ? at.move : null }); at.page = 0; }
    }).catch(() => {});
  }
  const paint = () => {
    const raw=!(d.tekst?.sq?.length||d.tekst?.en?.length);
    const code=curLang(), lang=code==='en'&&d.tekst?.en?.length?'en':d.tekst?.sq?.length?'sq':'en';
    const native=raw||code===lang;
    const header=tbox.closest('.pdfv').querySelector('.pdfv__head h2');
    header.translate=!native;
    header.textContent=lang==='en'?d.title_en||cur.title:cur.title;
    tbox.innerHTML = `<div class="read__bar">
      ${raw?'':'<label class="read-language"><span>Gjuha</span><select data-language translate="no">'+window.VKLanguage.options(code)+'</select></label>'}
      ${docs.length>1?`<div class="seg read__lang">${docs.map(x=>`<button data-rsrc="${esc(x.id)}" class="${x===cur?'on':''}">${x.kind==='Poster'?'Posteri':'Broshura'}</button>`).join('')}</div>`:''}
      <div class="read__size"><button data-rs="-1" aria-label="A− Shkronja më të vogla">A−</button><button data-rs="1" aria-label="A+ Shkronja më të mëdha">A+</button></div></div>
      ${raw?'<p class="fine">Teksti origjinal i nxjerrë nga PDF-ja, pa redaktim ose përkthim automatik. Për pamjen e saktë, shiko faqet e dokumentit.</p>':native?'':'<p class="fine">Përkthim automatik nga '+(lang==='sq'?'shqipja':'anglishtja')+'</p>'}
      <article class="read__body" lang="${raw?'und':code}" ${native?'translate="no"':''}>${raw?readHTML({sq:d.rawText},'sq'):readHTML(d.tekst,lang)}</article>
      <p class="read__src">Minuel Çollaku · Vithkuq · ${esc(cur.date?.slice(0,4) || (cur.kind==='Poster'?'2024':'2026'))}</p>`;
    $$('[data-rsrc]', tbox).forEach(x => x.onclick = () => { cur = docs.find(y => y.id === x.dataset.rsrc) || cur; d = dataOf(cur); paint(); });
    $$('[data-rs]', tbox).forEach(x => x.onclick = () => {
      let cur = 0; try { cur = +(localStorage.getItem('vk_rs') || 0); } catch {}
      const nxt = Math.max(-2, Math.min(4, cur + +x.dataset.rs));
      try { localStorage.setItem('vk_rs', nxt); } catch {}
      tbox.style.setProperty('--rs', nxt);
    });
    try { tbox.style.setProperty('--rs', +(localStorage.getItem('vk_rs') || 0)); } catch {}
  };
  function refreshLanguage(){
    if(!tbox.isConnected){document.removeEventListener('vk-language',refreshLanguage);return;}
    paint();
  }
  document.addEventListener('vk-language',refreshLanguage);
  const detach=new MutationObserver(()=>{
    if(!tbox.isConnected){document.removeEventListener('vk-language',refreshLanguage);detach.disconnect();}
  });
  detach.observe($('#modalBody'),{childList:true});
  paint();
  const start = !(d.tekst?.sq?.length || d.tekst?.en?.length) ? cur.id : at.page ? m.id : '';
  if (start) $$('[data-pdftab]').find(b => b.dataset.pdftab === start)?.click();
}

async function downloadMat(id) {
  const m = (DB.materials || []).find(x => x.id === id); if (!m || !m.pdf || !canDl(m)) return;
  let href = m.pdf, tmp = false;
  try { const b = await fileBlob(href); if (b) { href = URL.createObjectURL(b); tmp = true; } } catch { return toast('Skedari nuk u gjet'); }
  const a = document.createElement('a'); a.href = href; a.download = fileSlug(m.title) + '.pdf';
  document.body.append(a); a.click(); a.remove();
  if (tmp) setTimeout(() => URL.revokeObjectURL(href), 30000);
  toast('Shkarkimi filloi ⬇');
}

/* ---------- Figurat e shquara ---------- */
let figFilter = 'Të gjitha';
$('#figQuery').oninput=()=>{renderFigures();observe();};

const yearOf = s => parseInt(String(s || '').match(/\d{3,4}/)?.[0] || '9999', 10);
function yearLabel(f){
 const century=String(f.born||'').match(/shek\.\s*[IVX]+/i);
 if(century)return century[0];
 const year=String(f.born||'').match(/\d{3,4}/);
 if(year)return (String(f.born).includes('rreth')?'≈ ':'')+year[0];
 if(f.activeYears)return 'vep. '+f.year;
 return f.died?'† '+f.died:'·';
}
function renderFigures() {
  const L = visibleItems('figures');
  const cats = ['Të gjitha', ...new Set(L.map(f => f.category).filter(Boolean))];
  $('#figChips').innerHTML = cats.map(c => `<button class="chip ${c === figFilter ? 'on' : ''}" aria-pressed="${c===figFilter}" data-fcat="${esc(c)}">${esc(c)}</button>`).join('');
  const simplify=t=>t.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  const q=simplify($('#figQuery').value.trim());
  const list = L.filter(f => (figFilter === 'Të gjitha' || f.category === figFilter) && q.split(/\s+/).every(word=>simplify([f.name,f.short,f.role,f.alias].join(' ')).includes(word))).sort((a, b) => (a.year || yearOf(a.born)) - (b.year || yearOf(b.born)));
  $('#figTimeline').innerHTML = list.length ? list.map((f, i) => `
    <article class="fig${sampleCls(f)}" data-figure="${f.id}" data-reveal="${i % 2 ? 'left' : ''}" style="transition-delay:${(i % 2) * 120}ms">
      ${samplePill(f)}${adminX('figures', f.id)}
      <span class="fig__year" translate="no">${esc(yearLabel(f))}</span>
      <div class="fig__card">
        ${f.portrait ? `<div class="fig__img"><img loading="lazy" decoding="async" ${VKFoto.attrs(f.portrait, '(max-width:760px) 90px, 140px')} alt="${esc(f.name)}"></div>` : ''}
        <div class="fig__body">
          <span class="tag">${esc(f.category || '')}</span>
          <h3 translate="no">${cardLink('figures', f.id, esc(f.name))}</h3>
          <small>${esc(f.activeYears?f.activeYears+(f.died?' · Vdiq më '+f.died:''):[f.born,f.died].filter(Boolean).join(' – '))}${f.role ? (f.born||f.died||f.activeYears?' · ':'') + esc(f.role) : ''}</small>
          <p>${esc(f.short || '')}</p>
        </div>
      </div>
    </article>`).join('') : '<div class="empty">Nuk ka përputhje. Provo një emër ose kategori tjetër.</div>';
}
function figureDetail(f) {
  const isNaum = f && (f.id === 'fg-naum' || /veqilharxhi/i.test(f.name || ''));
  const matBtns = [...new Set([...(f.materials||[]),...(isNaum?['poster-shoqata-naum-veqilharxhi']:[])])].map(id => { const m = visibleItems('materials').find(x => x.id === id); return m ? `<button class="btn btn--ghost btn--sm" data-matview="${esc(m.id)}"><span>📖 ${id==='poster-shoqata-naum-veqilharxhi'?'Posteri i shoqatës':matSibs(m).length > 1 ? 'posterin & broshurën' : m.kind === 'Poster' ? 'posterin' : 'broshurën'}</span></button>` : ''; }).join('');
  const evBtns = isNaum ? `<button type="button" class="btn btn--primary btn--sm" data-open-evetari="book"><span>📖 Shfleto Ëvetarin (1844)</span><i>→</i></button><button type="button" class="btn btn--ghost btn--sm" data-open-evetari="preface"><span>📜 Parathënia e Naumit</span></button>` : '';
  const sourced=f.portraitSource&&/^https:\/\//.test(f.portraitSource)&&f.portrait===window.VK_DATA.figures.find(row=>row.id===f.id)?.portrait;
  const credit=f.credit&&(isAdmin()||/copyright|creative commons|cc[\s-]by|licen[cs]|foto\s*:|photo\s*:|©/i.test(f.credit))?f.credit:'';
  const extras=(f.photos||[]).filter(ph=>(typeof ph==='string'?ph:ph.src)!==f.portrait&&!/^media\/(foto|mini)\//.test(typeof ph==='string'?ph:ph.src));
  const extraPhotos = extras.length ? `<div class="figd__photos">${extras.map(ph => VKFoto.open(typeof ph === 'string' ? ph : ph.src, `<img ${VKFoto.attrs(typeof ph === 'string' ? ph : ph.src, '(max-width:760px) 45vw, 220px')} alt="${esc((typeof ph === 'object' && ph.caption) || f.name)}" loading="lazy" decoding="async">${typeof ph === 'object' && ph.caption ? `<small>${esc(ph.caption)}</small>` : ''}`, {caption:(typeof ph === 'object' && ph.caption) || f.name})).join('')}</div>` : '';
  return `<div class="figd">${f.portrait ? VKFoto.open(f.portrait, `<img class="figd__img" decoding="async" ${VKFoto.attrs(f.portrait, '(max-width:760px) 150px, 320px', {soft:true})} alt="${esc(sourced?f.portraitCaption:f.name)}">`, sourced?{caption:f.portraitCaption,link:f.portraitSource}:{caption:f.name,credit}) : ''}
    <div><span class="tag" data-bind="category">${esc(f.category || '')}</span>
    <h2 translate="no" data-bind="name">${esc(f.name)}</h2>
    <div class="meta"><span>${esc(f.activeYears?f.activeYears+(f.died?' · Vdiq më '+f.died:''):[f.born,f.died].filter(Boolean).join(' – '))}</span>${f.role ? `<span><span data-bind="role">${esc(f.role)}</span></span>` : ''}</div>
    ${sourced?`<details class="figure-credit"><summary>Kreditë</summary><a href="${esc(f.portraitSource)}" target="_blank" rel="noopener noreferrer">${esc(f.portraitCaption)} ↗</a></details>`:""}
    ${f.quote ? `<blockquote class="figd__quote" data-bind="quote">“${esc(f.quote)}”</blockquote>` : ''}</div></div>
    <div class="prose" data-bind="bio">${paras(f.bio || f.short)}</div>
    <div data-album="${esc(f.name)}" data-subject="figure" hidden></div>
    ${extraPhotos}
    ${credit?'<details class="figure-credit"'+(isAdmin()?' open':'')+'><summary>Kreditë</summary>'+esc(credit)+'</details>':''}
    ${isAdmin()&&f.sources?.length?`<div class="reference-list"><strong>Burime</strong>${f.sources.filter(x=>/^https:\/\//i.test(x.url)).map(x=>`<a href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">${esc(x.title)} ↗</a>`).join('')}</div>`:''}

    ${f.legacy ? `<div class="figd__legacy"><b>Trashëgimia</b><p data-bind="legacy">${esc(f.legacy)}</p></div>` : ''}
    ${(matBtns || evBtns) ? `<div class="figd__mats">${evBtns}${matBtns}</div>` : ''}${shareBtns('figures',f)}`;
}
function openFigure(id) { const f = (DB.figures || []).find(x => x.id === id); if (f) openModal(figureDetail(f),'',['figures',f.id]); }

const isEvetari = b => b && (b.flipbook === 'evetari-1844' || b.id === 'b1' || /[eë]vetar/i.test(b.title || ''));
const bookCoverOf = b => (isEvetari(b) && !b.cover) ? 'materiale/kopertina/evetari-1844.webp' : b.cover;
const coverAttrs = (b, sizes) => bookCoverOf(b) ? VKFoto.attrs(bookCoverOf(b), sizes) : `src="${ph(b.id, b.title)}" width="400" height="600"`;

function renderBooks() {
  const list = visibleItems('books').slice().sort((a,b)=>(parseInt(a.year,10)||Infinity)-(parseInt(b.year,10)||Infinity));
  const shelf = $('#shelf');
  const solo = list.length === 1 && isEvetari(list[0]);
  shelf.classList.toggle('shelf--featured', solo);
  if (solo) {
    const b = list[0];
    shelf.innerHTML = `<article class="book-showcase" data-book="${b.id}" data-reveal>
      ${adminX('books', b.id)}
      <div class="book book--real" data-book="${b.id}" style="margin:0">
        <div class="book__cover"><span class="book__badge">✦ Shfleto 3D · 8 f.</span><img loading="lazy" decoding="async" ${coverAttrs(b, '(max-width:760px) 40vw, 220px')} alt="${esc(b.title)}"></div>
      </div>
      <div class="book-showcase__body">
        <div class="meta"><span class="tag tag--hot">Botimi origjinal · ${esc(b.year || '1844')}</span><span>${esc(b.author)}</span></div>
        <h3>${cardLink('books', b.id, esc(b.title) + ' — Abetarja e parë e shqipes')}</h3>
        <p>${esc(b.description)}</p>
        <div class="book-showcase__btns">
          <button type="button" class="btn btn--primary" data-open-evetari="book"><span>📖 Shfleto si libër real</span><i>→</i></button>
          <button type="button" class="btn btn--ghost" data-open-evetari="preface"><span>📜 Lexo parathënien</span></button>
          ${shareBtns('books',b)}

        </div>
      </div>
    </article>`;
    return;
  }
  shelf.innerHTML = list.length ? list.map((b, i) => {
    const ev = isEvetari(b);
    return `
    <div class="book${ev ? ' book--real' : ''}${sampleCls(b, 'books')}" data-book="${b.id}" data-reveal style="transition-delay:${(i % 4) * 80}ms;position:relative">
      ${samplePill(b, 'books')}${adminX('books', b.id)}
      <div class="book__cover">${ev ? '<span class="book__badge">✦ Shfleto 3D · 18 f.</span>' : ''}<img loading="lazy" decoding="async" ${coverAttrs(b, '(max-width:760px) 40vw, 220px')} alt="${esc(b.title)}"></div>
      <div><h3>${cardLink('books', b.id, esc(b.title))}</h3><small>${esc(b.author)}${b.year ? ' · ' + esc(b.year) : ''}</small></div>
    </div>`;
  }).join('') : '<div class="empty">Asnjë libër ende.</div>';
}

const bookDetail = b => {
  const ev = isEvetari(b);
  const href = web(b.link) || (ev ? 'materiale/libra/evetari-1844.pdf' : '');
  return `<div class="bookd">
    ${VKFoto.open(bookCoverOf(b), `<img ${coverAttrs(b, '(max-width:760px) 60vw, 320px')} alt="" style="border-radius:4px 12px 12px 4px;box-shadow:0 30px 50px -20px rgba(0,0,0,.6);aspect-ratio:2/3;object-fit:cover;width:100%;height:auto">`, {caption:[b.title,b.author,b.year].filter(Boolean).join(' · ')})}
    <div><div class="meta"><span data-bind="author">${esc(b.author)}</span>${b.year ? `<span>· ${esc(b.year)}</span>` : ''}</div><h2 style="margin-top:8px" data-bind="title">${esc(b.title)}</h2><div class="prose" data-bind="description">${paras(b.description)}</div>
    <div style="display:flex;gap:10px;flex-wrap:wrap">
      ${ev ? `<button type="button" class="btn btn--primary" data-open-evetari="book"><span>📖 Shfleto si libër real</span><i>→</i></button><button type="button" class="btn btn--ghost" data-open-evetari="preface"><span>📜 Parathënia</span></button>` : ''}
      ${href && canDl() ? `<a class="btn ${ev ? 'btn--ghost' : 'btn--primary'}" href="${esc(href)}" target="_blank" rel="noopener"><span>${ev ? 'Shkarko PDF' : 'Lexo / Shkarko'}</span><i>↗</i></a>` : (!ev ? '<p class="fine">Lidhja e librit do të shtohet së shpejti.</p>' : '')}
    </div>${shareBtns('books',b)}</div></div>`;
};
function openBook(id) {
  const b = visibleItems('books').find(x => x.id === id); if (!b) return;
  if(b.pdf) return VKScans.open(b,{rb,pdfDoc,wireRealBook,rbSetTab,rbBuildBook,closeModal,toast});
  if (isEvetari(b)) return openRealBook('book');
  openModal(bookDetail(b),'',['books',b.id]);
}

/* ---------- Shfletuesi 3D i Librit Real (Ëvetari 1844 & Parathënia) ---------- */
let evDataP;
const evetariData = () => evDataP ||= window.vkLocalData ? Promise.resolve(window.vkLocalData.evetari) : fetch('data/evetari.json?v=1').then(r => r.ok ? r.json() : null).catch(() => null);
const rb = { open: false, tab: 'book', data: null, spread: 0, page: 1, single: false, turnSeq: 0, zTimer: null, zoomPage: 1, wired: false };

function closeBookZoom() { const z = $('#rbookZoom'); if (z) { z.hidden = true; $('#rbookZoomBody').innerHTML = ''; } }
function openBookZoom(pageNum) {
  if(rb.data?.scan)return VKScans.zoom(rb,pageNum);
  const D = rb.data; if (!D) return;
  rb.zoomPage = Math.max(1, Math.min(D.pages.length, pageNum || rb.page || 1));
  const pg = D.pages[rb.zoomPage - 1];
  const z = $('#rbookZoom'), body = $('#rbookZoomBody');
  $('#rbookZoomLbl').textContent = `Faqja ${pg.n} / ${D.pages.length} — ${pg.title}`;
  $('#rbookZoomPrev').disabled = rb.zoomPage <= 1;
  $('#rbookZoomNext').disabled = rb.zoomPage >= D.pages.length;
  body.innerHTML = `<img src="${esc(pg.l || pg.s)}" alt="${esc(pg.title)}">`;
  z.hidden = false;
  body.scrollTop = 0; body.scrollLeft = 0;
}

function closeBookViewer() {
  const v = $('#bookViewer'); if (!v || !v.classList.contains('open')) return;
  closeBookZoom();
  rb.open = false;
  VKScans.close(rb);
  v.classList.remove('open'); v.setAttribute('aria-hidden', 'true');
  document.body.classList.remove('lock');
}

function rbSyncUI() {
  if(rb.data?.scan)return VKScans.sync(rb);
  const D = rb.data; if (!D) return;
  const N = D.pages.length, leaves = Math.ceil(N / 2);
  if (rb.single) {
    const pg = D.pages[rb.page - 1] || D.pages[0];
    $$('.rbook__spage', $('#rbookDesk')).forEach((el, idx) => {
      const n = idx + 1;
      el.classList.toggle('past', n < rb.page);
      el.classList.toggle('future', n > rb.page);
      el.style.zIndex = N - idx;
    });
    $('#rbookPrev').disabled = rb.page <= 1;
    $('#rbookNext').disabled = rb.page >= N;
    $('#rbookPageLbl').textContent = `Faqja ${rb.page} / ${N}`;
    const rng = $('#rbookRange'); rng.max = N; rng.value = rb.page; rng.min = 1;
    $('#rbookCap').innerHTML = `<b>${esc(pg.title)}</b><span>${esc(pg.desc)}</span>`;
    $$('#rbookMarks button').forEach((b, i) => {
      const nextP = D.bookmarks[i + 1]?.page || (N + 1);
      b.classList.toggle('on', rb.page >= +b.dataset.bpage && rb.page < nextP);
    });
  } else {
    const book = $('.rbook__book', $('#rbookDesk'));
    if (book) {
      book.dataset.pos = rb.spread <= 0 ? 'front' : (rb.spread >= leaves ? 'back' : 'open');
      const sl = $('.rbook__stack--l', book), sr = $('.rbook__stack--r', book);
      if (sl) { sl.style.transform = `scaleX(${(rb.spread / leaves).toFixed(2)})`; sl.style.opacity = rb.spread > 0 ? 1 : 0; }
      if (sr) { sr.style.transform = `scaleX(${((leaves - rb.spread) / leaves).toFixed(2)})`; sr.style.opacity = rb.spread < leaves ? 1 : 0; }
      $$('.rbook__leaf', book).forEach((lf, i) => {
        const shouldFlip = i < rb.spread;
        const changed = lf.classList.contains('flipped') !== shouldFlip;
        lf.classList.toggle('flipped', shouldFlip);
        if (changed) lf.style.zIndex = 30 + (++rb.turnSeq);
        else if (!rb.turnSeq) lf.style.zIndex = shouldFlip ? (i + 1) : (leaves - i);
      });
      clearTimeout(rb.zTimer);
      rb.zTimer = setTimeout(() => {
        rb.turnSeq = 0;
        $$('.rbook__leaf', book).forEach((lf, i) => { lf.style.zIndex = i < rb.spread ? (i + 1) : (leaves - i); });
      }, 820);
    }
    $('#rbookPrev').disabled = rb.spread <= 0;
    $('#rbookNext').disabled = rb.spread >= leaves;
    const leftP = rb.spread > 0 ? rb.spread * 2 : 0;
    const rightP = rb.spread < leaves ? rb.spread * 2 + 1 : 0;
    if (rb.page !== leftP && rb.page !== rightP) rb.page = rightP || leftP || 1;
    const lbl = leftP && rightP ? `Faqet ${leftP}–${rightP} / ${N}` : `Faqja ${leftP || rightP} / ${N}`;
    $('#rbookPageLbl').textContent = lbl;
    const rng = $('#rbookRange'); rng.min = 0; rng.max = leaves; rng.value = rb.spread;
    const mainPg = D.pages[(rightP && (rightP === 5 || rightP === 7 || rightP === 9 || !leftP) ? rightP : (leftP && rightP ? rightP : (leftP || rightP))) - 1] || D.pages[0];
    const pairTitle = leftP && rightP ? `${D.pages[leftP - 1].title}  ·  ${D.pages[rightP - 1].title}` : mainPg.title;
    const pairDesc = leftP && rightP ? (D.pages[rightP - 1].desc.length >= D.pages[leftP - 1].desc.length ? D.pages[rightP - 1].desc : D.pages[leftP - 1].desc) : mainPg.desc;
    $('#rbookCap').innerHTML = `<b>${esc(pairTitle)}</b><span>${esc(pairDesc)}</span>`;
    $$('#rbookMarks button').forEach((b, i) => {
      const sp = Math.floor(+b.dataset.bpage / 2);
      const nextSp = D.bookmarks[i + 1] ? Math.floor(D.bookmarks[i + 1].page / 2) : (leaves + 1);
      b.classList.toggle('on', rb.spread >= sp && rb.spread < Math.max(sp + 1, nextSp));
    });
  }
}

function rbStep(dir) {
  const D = rb.data; if (!D) return;
  const N = D.pages.length, leaves = Math.floor(N / 2);
  if (rb.single) {
    const nxt = Math.max(1, Math.min(N, rb.page + dir));
    if (nxt === rb.page) return;
    rb.page = nxt; rb.spread = Math.floor(rb.page / 2);
  } else {
    const nxt = Math.max(0, Math.min(leaves, rb.spread + dir));
    if (nxt === rb.spread) return;
    rb.spread = nxt;
  }
  rbSyncUI();
}

function rbGoPage(p) {
  const D = rb.data; if (!D) return;
  rb.page = Math.max(1, Math.min(D.pages.length, p));
  rb.spread = Math.floor(rb.page / 2);
  rbSyncUI();
}

function rbBuildBook() {
  const D = rb.data, desk = $('#rbookDesk'); if (!D || !desk) return;
  rb.single = innerWidth <= 780;
  if(rb.data?.scan)return VKScans.build(rb);
  const N = D.pages.length, leaves = Math.ceil(N / 2);
  if (rb.single) {
    desk.innerHTML = `<div class="rbook__single">${D.pages.map(pg => `
      <div class="rbook__spage" data-p="${pg.n}">
        <img src="${esc(pg.s)}" alt="${esc(pg.title)}" decoding="async">
        <span class="rbook__num">${pg.n} / ${N}</span>
      </div>`).join('')}</div>`;
  } else {
    let html = `<div class="rbook__book" data-pos="front"><div class="rbook__stack rbook__stack--l"></div><div class="rbook__stack rbook__stack--r"></div><div class="rbook__spine"></div>`;
    for (let i = 0; i < leaves; i++) {
      const f = D.pages[i * 2], b = D.pages[i * 2 + 1];
      html += `<div class="rbook__leaf" data-leaf="${i}" style="z-index:${leaves - i}">
        <div class="rbook__face rbook__face--front" data-p="${f.n}"><img src="${esc(f.s)}" alt="${esc(f.title)}" decoding="async"><span class="rbook__num">${f.n}</span></div>
        ${b ? `<div class="rbook__face rbook__face--back" data-p="${b.n}"><img src="${esc(b.s)}" alt="${esc(b.title)}" decoding="async"><span class="rbook__num">${b.n}</span></div>` : '<div class="rbook__face rbook__face--back"></div>'}
      </div>`;
    }
    html += '</div>';
    desk.innerHTML = html;
  }
  rb.turnSeq = 0;
  rbSyncUI();
}

function rbBuildScroll() {
  if(rb.data?.scan)return VKScans.scroll(rb);
  const D = rb.data, box = $('#rbookScroll'); if (!D || !box || box.dataset.built) return;
  box.dataset.built = '1';
  box.innerHTML = D.pages.map((pg, i) => `<article class="rbook__sitem">
    <div class="rbook__sframe" data-rbzoom="${pg.n}" title="Kliko për ta zmadhuar në HD">
      <img src="${esc(pg.s)}" alt="${esc(pg.title)}" ${i > 2 ? 'loading="lazy"' : ''} decoding="async">
    </div>
    <div class="rbook__scap"><b>Faqja ${pg.n} — ${esc(pg.title)}</b><p>${esc(pg.desc)}</p></div>
  </article>`).join('');
}

function rbBuildPreface() {
  const D = rb.data, box = $('#rbookPreface'); if (!D || !box || !D.preface) return;
  const P = D.preface;
  let rs = 0; try { rs = +(localStorage.getItem('vk_prs') || 0); } catch {}
  box.innerHTML = `<article class="rbook__paper" style="--prs:${rs}">
    <div class="rbook__pbar">
      <span>Faksimile e transkriptuar · Ëvetari i Naum Veqilharxhit</span>
      <div class="rbook__psize">
        <button type="button" data-prs="-1" aria-label="A− Shkronja më të vogla">A−</button>
        <button type="button" data-prs="1" aria-label="A+ Shkronja më të mëdha">A+</button>
      </div>
    </div>
    <h2>${esc(P.title)}</h2>
    <h3>${esc(P.subtitle)}</h3>
    <div class="rbook__pbody">${P.paragraphs.map(p => `<p>${esc(p)}</p>`).join('')}</div>
    <div class="rbook__psig">
      <button type="button" class="btn btn--primary btn--sm" data-rbtab-go="book"><span>📖 Shfleto faqet e Ëvetarit (1844)</span><i>→</i></button>
      <div style="text-align:right"><em>${esc(P.closing)}</em><div>${esc(P.role)}</div><b>${esc(P.author)}</b></div>
    </div>
  </article>`;
}

function rbSetTab(tab) {
  rb.tab = tab;
  $$('#rbookTabs button').forEach(b => b.classList.toggle('on', b.dataset.rbtab === tab));
  $('#rbookStage').hidden = tab !== 'book';
  $('#rbookFoot').hidden = tab !== 'book';
  $('#rbookScroll').hidden = tab !== 'scroll';
  $('#rbookPreface').hidden = tab !== 'preface';
  $('#rbookZoomBtn').hidden = tab === 'preface';
  if (tab === 'scroll') rbBuildScroll();
  if (tab === 'preface') rbBuildPreface();
}

function wireRealBook() {
  if (rb.wired) return; rb.wired = true;
  const v = $('#bookViewer'), stage = $('#rbookStage');
  $('#rbookClose').onclick = closeBookViewer;
  $('#rbookPrev').onclick = () => rbStep(-1);
  $('#rbookNext').onclick = () => rbStep(1);
  $('#rbookZoomBtn').onclick = () => openBookZoom(rb.page);
  $('#rbookZoomClose').onclick = closeBookZoom;
  $('#rbookZoomPrev').onclick = () => openBookZoom(rb.zoomPage - 1);
  $('#rbookZoomNext').onclick = () => openBookZoom(rb.zoomPage + 1);

  $('#rbookTabs').addEventListener('click', e => {
    const b = e.target.closest('[data-rbtab]'); if (b) rbSetTab(b.dataset.rbtab);
  });
  v.addEventListener('click', e => {
    const z = e.target.closest('[data-rbzoom]'); if (z) { openBookZoom(+z.dataset.rbzoom); return; }
    const go = e.target.closest('[data-rbtab-go]'); if (go) { rbSetTab(go.dataset.rbtabGo); return; }
    const rs = e.target.closest('[data-prs]');
    if (rs) {
      const paper = $('.rbook__paper', v); if (!paper) return;
      let cur = 0; try { cur = +(localStorage.getItem('vk_prs') || 0); } catch {}
      const nxt = Math.max(-2, Math.min(5, cur + +rs.dataset.prs));
      try { localStorage.setItem('vk_prs', nxt); } catch {}
      paper.style.setProperty('--prs', nxt);
    }
  });
  $('#rbookMarks').addEventListener('click', e => {
    const b = e.target.closest('[data-bpage]'); if (b) rbGoPage(+b.dataset.bpage);
  });
  $('#rbookRange').addEventListener('input', e => {
    if (rb.single) { rb.page = +e.target.value; rb.spread = Math.floor(rb.page / 2); }
    else { rb.spread = +e.target.value; }
    rbSyncUI();
  });

  // Shfletim me rrotëz mausi / trackpad (scroll si libër real)
  let wAcc = 0, wLock = 0;
  stage.addEventListener('wheel', e => {
    if (!rb.open || rb.tab !== 'book') return;
    e.preventDefault();
    const now = performance.now();
    const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    if (now < wLock) return;
    wAcc += d;
    if (Math.abs(wAcc) >= 42) {
      rbStep(wAcc > 0 ? 1 : -1);
      wAcc = 0; wLock = now + 190;
    }
  }, { passive: false });

  // Tërheqje interaktive e fletës (drag / swipe) + klikim + klikim i dyfishtë për HD
  let drag = null;
  stage.addEventListener('pointerdown', e => {
    if (e.target.closest('button')) return;
    const leaf = !rb.single ? e.target.closest('.rbook__leaf') : null;
    const face = e.target.closest('[data-p]');
    let dir = 0, activeLeaf = null;
    if (!rb.single && leaf) {
      const idx = +leaf.dataset.leaf;
      const isFlipped = idx < rb.spread;
      dir = isFlipped ? -1 : 1; // -1: kthe mbrapsht nga e majta; +1: kthe përpara nga e djathta
      activeLeaf = (!isFlipped && idx === rb.spread) || (isFlipped && idx === rb.spread - 1) ? leaf : null;
      if (activeLeaf) { activeLeaf.classList.add('dragging'); activeLeaf.style.zIndex = 45; }
    }
    drag = { id: e.pointerId, x0: e.clientX, y0: e.clientY, dx: 0, dir, leaf: activeLeaf, page: face ? +face.dataset.p : rb.page, t0: performance.now() };
    try { stage.setPointerCapture(e.pointerId); } catch {}
  });
  stage.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    drag.dx = e.clientX - drag.x0;
    if (drag.leaf && Math.abs(drag.dx) > 4) {
      const pw = drag.leaf.offsetWidth || 360;
      const ang = drag.dir === 1
        ? Math.max(-180, Math.min(0, (drag.dx / pw) * 180))
        : Math.max(-180, Math.min(0, -180 + (drag.dx / pw) * 180));
      drag.leaf.style.transform = `rotateY(${ang.toFixed(1)}deg)`;
    }
  });
  const endDrag = e => {
    if (!drag || (e && e.pointerId !== drag.id)) return;
    const d = drag; drag = null;
    if (d.leaf) { d.leaf.classList.remove('dragging'); d.leaf.style.transform = ''; }
    const moved = Math.abs(d.dx), dt = performance.now() - d.t0;
    if (rb.single) {
      if (moved > 36) rbStep(d.dx < 0 ? 1 : -1);
      else if (moved < 8 && dt < 320) {
        const box = $('.rbook__single', stage)?.getBoundingClientRect();
        if (box) rbStep((d.x0 - box.left) < box.width * 0.36 ? -1 : 1);
      }
    } else if (moved > 45) {
      if (d.dx < 0 && d.dir !== -1) rbStep(1);
      else if (d.dx > 0 && d.dir !== 1) rbStep(-1);
      else rbSyncUI();
    } else if (moved < 8 && dt < 320 && d.dir) {
      rbStep(d.dir);
    } else rbSyncUI();
  };
  stage.addEventListener('pointerup', endDrag);
  stage.addEventListener('pointercancel', endDrag);
  stage.addEventListener('dblclick', e => {
    const face = e.target.closest('[data-p]');
    openBookZoom(face ? +face.dataset.p : rb.page);
  });

  // Tërheqje me maus brenda lupës HD
  const zb = $('#rbookZoomBody'); let zd = null;
  zb.addEventListener('pointerdown', e => { zd = { x: e.clientX, y: e.clientY, sl: zb.scrollLeft, st: zb.scrollTop }; zb.setPointerCapture(e.pointerId); });
  zb.addEventListener('pointermove', e => { if (!zd) return; zb.scrollLeft = zd.sl - (e.clientX - zd.x); zb.scrollTop = zd.st - (e.clientY - zd.y); });
  zb.addEventListener('pointerup', () => { zd = null; });
  zb.addEventListener('pointercancel', () => { zd = null; });

  // Tastiera (← → Space Home End)
  addEventListener('keydown', e => {
    if (!rb.open) return;
    if (!$('#rbookZoom').hidden) {
      if (e.key === 'ArrowRight') { e.preventDefault(); openBookZoom(rb.zoomPage + 1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); openBookZoom(rb.zoomPage - 1); }
      return;
    }
    if (rb.tab !== 'book') return;
    if (e.key === 'ArrowRight' || e.key === 'PageDown' || e.key === ' ') { e.preventDefault(); rbStep(1); }
    else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); rbStep(-1); }
    else if (e.key === 'Home') { e.preventDefault(); rbGoPage(1); }
    else if (e.key === 'End') { e.preventDefault(); rbGoPage(rb.data?.pages.length || 18); }
  });

  addEventListener('resize', () => {
    if (!rb.open || !rb.data) return;
    const wantSingle = innerWidth <= 780;
    if (wantSingle !== rb.single) rbBuildBook();
  });
}

async function openRealBook(tab = 'book', startPage = 1) {
  if(!visibleItems('books').some(isEvetari))return toast('Ky libër nuk është i disponueshëm.');
  VKScans.close(rb);
  wireRealBook();
  const D = await evetariData();
  if (!D) { toast('Ëvetari nuk u ngarkua dot'); return; }
  rb.data = D;
  closeModal();
  $('#rbookTitle').textContent = D.title;
  $('#rbookDl').hidden=!(canDl()&&D.pdf); if(!$('#rbookDl').hidden)$('#rbookDl').href=D.pdf,$('#rbookDl').download='Evetari-1844-Naum-Veqilharxhi.pdf';
  $('#rbookMarks').innerHTML = (D.bookmarks || []).map(m => `<button type="button" data-bpage="${m.page}">${esc(m.label)}</button>`).join('');
  rb.page = startPage || 1;
  rb.spread = Math.floor(rb.page / 2);
  rbBuildBook();
  rbSetTab(tab);
  const v = $('#bookViewer');
  rb.open = true;
  v.classList.add('open'); v.setAttribute('aria-hidden', 'false');
  document.body.classList.add('lock');
}

// Çiftet e dokumentuara dhe katër format plotësuese të tabelës së sjellë nga redaksia.
function renderAlpha() {
  const box = $('#alphaGrid');
  const letters='A B Bb C Ç D Dh E Ë F G H Hh I Ie J K L Ll M N Nj O P Q R S Sh T Th U V X Y Z Gj Zh Rr Xh'.split(' ');
  const sounds='a b b ts tʃ d ð e ə f ɡ h h i i j k l ɫ m n ɲ o p c ɾ s ʃ t θ u v dz y z ɟ ʒ r dʒ'.split(' ');
  const examples='arë burim Bredhi cicërimë çati dimër dhomë erë ëndërr fshat gur hënë Veqilharxhi ikonë gjuhë jug krua lis llambë mal natë një oborr pyll qafë re sy shteg tokë thesar ujë Vithkuq xixë yll zog gjethe zhurmë rrugë xham'.split(' ');
  const chars=Array.from({length:38},(_,i)=>0x10570+i).filter(c=>![0x1057b,0x1058b,0x10593].includes(c));
  // Ndiq rendin dhe emërtimet e tabelës së redaksisë, përfshirë b dhe bb.
  const paths=[
    'M7 16C15 23 22 4 14 4C7 4 6 13 18 18C27 22 25 34 20 33C13 32 4 24 4 32M21 10L25 5',
    'M9 5C1 3 0 33 9 32C16 31 16 14 14 14C11 14 12 22 15 22C21 22 21 7 16 6C6 3 8 21 12 21M18 32C28 34 29 4 21 5M10 0H20',
    'M2 3Q7 0 7 6V22C7 33 23 29 25 16C28 3 17 3 17 13C17 23 29 36 17 37Q8 38 8 32',
    'M10 6C0 3 -1 33 11 32C22 32 21 14 16 14C10 14 11 33 20 32C29 31 29 14 20 8C14 3 12 1 10 4M19 7C25 8 29 3 24 2C20 1 18 4 19 7'
  ];
  let useTable=false;
  function mark(i,pair=false){
    if(i<35 && useTable){
      const row=Math.floor(i/7),col=i%7;
      const xs=[[14,107,203,293,372,467,555],[12,105,190,287,381,456,560],[18,108,194,283,378,466,561],[13,105,196,285,374,462,554],[13,112,196,284,378,466,550]];
      const w=[[58,51,40,39,63,50,47],[61,52,66,52,41,73,44],[46,51,58,55,46,50,45],[57,56,54,56,55,57,57],[57,41,54,59,49,52,60]];
      const x=xs[row][col],y=row*108,width=w[row][col];
      return '<svg class="ink-sample" aria-hidden="true" viewBox="'+x+' '+y+' '+width+' 38"><image href="assets/img/vithkuqi-alfabeti.jpg" x="0" y="0" width="610" height="665"/></svg>';
    }
    if(i<35)return String.fromCodePoint(chars[i])+(pair?' '+String.fromCodePoint(chars[i]+39):'');
    const path='<path d="'+paths[i-35]+'"/>';
    return '<svg aria-hidden="true" viewBox="-2 -3 '+(pair?66:34)+' 44" fill="none" stroke="currentColor" stroke-width="2.75" stroke-linejoin="round" stroke-linecap="round">'+path+(pair?'<g transform="translate(36 7) scale(.8)">'+path+'</g>':'')+'</svg>';
  }
  function key(i){
    return '<button type="button" class="alpha-key" data-letter="'+i+'" aria-label="'+letters[i]+' ['+sounds[i]+']" aria-pressed="false"><span>'+mark(i)+'</span><small>'+letters[i].toLowerCase()+'</small></button>';
  }
  const ornament='<svg class="flourish" viewBox="0 0 240 26" fill="none" stroke="currentColor" aria-hidden="true"><path d="M0 13H96C114 13 106 2 101 7S115 24 120 2Q125 22 139 12C147 7 137 2 134 9Q132 13 144 13H240M120 24Q111 15 102 17M120 24Q129 15 138 17"/><path fill="currentColor" d="m120 10 4 5-4 5-4-5Z"/></svg>';
  box.innerHTML=`<div class="folio">
    <div class="letter-print" aria-live="polite" aria-atomic="true"></div>
    <div class="turning"><button type="button" data-turn="-1" aria-label="E mëparshmja">←</button>
    <span translate="no" id="letterPos"></span><button type="button" data-turn="1" aria-label="Pasuesja">→</button></div>
  </div>
  <div class="typecase">
    <div class="typehead"><b>Zgjidh një shkronjë</b></div>
    <div class="alpha-keys" translate="no">${chars.map((_,i)=>key(i)).join('')}</div>
    <div class="alpha-extra"><span>Shkronja plotësuese</span><div class="alpha-keys" translate="no">${[35,36,37,38].map(key).join('')}</div></div>
  </div>`;
  let active=0;
  const print=box.querySelector('.letter-print'),buttons=[...box.querySelectorAll('[data-letter]')];
  function show(i){
    buttons[active].setAttribute('aria-pressed','false');
    active=(i+letters.length)%letters.length;
    buttons[active].setAttribute('aria-pressed','true');
    const variant=({2:'Variant i B-së',12:'Variant i H-së',14:'Pas G-së formonte Gj'})[active];
    print.innerHTML=`<small>Alfabeti i Vithkuqit</small>${ornament}
      <div class="ink-pair" translate="no">${mark(active,true)}</div>
      <div class="ink-legend" translate="no"><b>${letters[active]} · ${letters[active].toLowerCase()}</b><span>[${sounds[active]}]</span></div>
      <div class="ink-word" translate="no">${examples[active]}</div>
      <span class="ink-note">${variant||(active>34?'Shkronjë plotësuese':'')}</span>`;
    $('#letterPos').textContent=String(active+1).padStart(2,'0')+'  /  39';
    if(!reduce) print.animate([{opacity:.25,transform:'perspective(800px) rotateY(-10deg) translateX(-7px)'},{opacity:1,transform:'none'}],{duration:360,easing:'ease-out'});
  }
  box.onclick=e=>{
    const btn=e.target.closest('button');
    if(!btn)return;
    if(btn.dataset.turn)show(active+Number(btn.dataset.turn));
    else if(btn.dataset.letter!==undefined)show(+btn.dataset.letter);
    const pair=print.querySelector('.ink-pair').getBoundingClientRect();
    if(pair.top<78||pair.bottom>innerHeight-72||innerWidth<761&&box.getBoundingClientRect().bottom>innerHeight-85)box.scrollIntoView({block:'start',behavior:reduce?'instant':'smooth'});
  };
  box.onkeydown=e=>{
    const step={ArrowRight:1,ArrowLeft:-1,ArrowUp:-7,ArrowDown:7}[e.key];
    if(!step||!e.target.matches('[data-letter]'))return;
    e.preventDefault();show(+e.target.dataset.letter+step);buttons[active].focus({preventScroll:true});
  };
  show(0);
  function fallback(){
    useTable=true;
    for(let i=0;i<35;i++)buttons[i].querySelector('span').innerHTML=mark(i);
    show(active);
  }
  document.fonts.load('400 26px "Noto Sans Vithkuqi"',String.fromCodePoint(chars[0]))
    .then(loaded=>{if(!loaded.length)fallback();}).catch(fallback);
}
/* ---------- Forumi ---------- */
const COLORS = ['#ff6b3a', '#6aa84f', '#4f7ed8', '#c2569b', '#d4a017', '#2aa198'];
const avatar = n => `<span class="avatar" style="background:${COLORS[hash(n) % COLORS.length]}">${esc((n || '?').trim()[0] || '?').toUpperCase()}</span>`;
let cloudThreads = [], cloudForumReady = false;
const cloudForum = () => !!window.VKCloud && !!window.VKForumCloud;
const allThreads = () => !isAdmin()&&sectionStatus('forumi')!=='Publikuar'?[]:[...visibleItems('forum').map(t => ({ ...t, _src: 'db' })), ...(cloudForum() ? cloudThreads.map(t => ({ ...t, _src: 'cloud' })) : USER.forum.map(t => ({ ...t, _src: 'user' })))];
async function loadCloudForum() {
  if (!cloudForum() || sectionStatus('forumi') !== 'Publikuar') return;
  try {
    const result = await window.VKForumCloud.load();
    cloudForumReady = result.enabled === true && Array.isArray(result.threads);
    cloudThreads = cloudForumReady ? result.threads : [];
  } catch { cloudForumReady = false; cloudThreads = []; }
  renderForum();
}
const repliesOf = t => [...(t.replies || []), ...(USER.replies[t.id] || [])];
const votesOf = t => { const v = USER.votes[t.id]; return { yes: (t.yes || 0) + (v === 'yes'), no: (t.no || 0) + (v === 'no'), mine: v }; };

function voteHTML(t) {
  const v = votesOf(t); const tot = v.yes + v.no || 1; const py = Math.round(v.yes / tot * 100);
  return `<div class="vote"><div class="vote__bar"><i style="width:${py}%"></i><i style="width:${100 - py}%"></i></div>
    <div class="vote__labels"><span style="color:var(--moss)">PRO ${py}% (${v.yes})</span><span style="color:var(--ember)">KUNDËR ${100 - py}% (${v.no})</span></div>
    <div class="vote__btns"><button class="yes ${v.mine === 'yes' ? 'on' : ''}" data-vote="yes" data-id="${t.id}">👍 Pro</button><button class="no ${v.mine === 'no' ? 'on' : ''}" data-vote="no" data-id="${t.id}">👎 Kundër</button></div></div>`;
}

// Vetëm admini shkruan (përveç nëse e lejon vetë te Cilësimet)
const canPost = () => isAdmin() || (cloudForum() && cloudForumReady && sectionStatus('forumi')==='Publikuar' && !!DB.settings.visitorPosts && forumTab!=='thirrje');
const canReply = t => t._src === 'cloud' ? cloudForumReady && !!DB.settings.visitorPosts && sectionStatus('forumi')==='Publikuar' : isAdmin();
function renderForum() {
  const all = isAdmin() ? allThreads() : allThreads().filter(t => t._src === 'user' || !isSampleItem(t, 'forum'));
  const list = all.filter(t => t.type === forumTab).sort((a, b) => (Number(!!b.pinned) - Number(!!a.pinned)) || byDate(a, b));
  $('#forumFormTitle').textContent = { forum: 'Hap një temë të re', pyetje: 'Bëj një pyetje', debat: 'Nis një debat', thirrje: 'Publiko një thirrje' }[forumTab];
  $('#forumPin').hidden=!isAdmin();
  $('.forum__new').hidden = !canPost();
  $('.forum').classList.toggle('forum--solo', !canPost());
  $('#forumList').innerHTML = list.length ? list.map((t, i) => `
    <article class="card thread${sampleCls(t, 'forum')}" ${t._src==='user'?'data-private':''} data-thread="${t.id}" data-reveal style="transition-delay:${i * 70}ms">
      ${t._src === 'cloud' ? '' : adminX(t._src === 'db' ? 'forum' : 'userforum', t.id)}
      <div class="thread__top">${avatar(t.author)}<div style="flex:1;min-width:0">
        <h4>${isAdmin() && isSampleItem(t, 'forum') ? '<span class="sample-pill notranslate" translate="no" style="margin-right:6px">👁 Shembull</span>' : ''}${t.pinned ? '<span class="pin">📌 </span>' : ''}<button type="button" class="karte-lidhje">${esc(t.title)}</button></h4><p>${esc(t.body)}</p></div></div>
      ${t.type === 'debat' && t._src !== 'cloud' ? voteHTML(t) : ''}
      <div class="thread__foot"><span>${esc(t.author)}</span><span>${ago(t.date)}</span><span>💬 ${repliesOf(t).length} ${t.type === 'pyetje' ? 'përgjigje' : 'komente'}</span></div>
    </article>`).join('') : '<div class="empty">Ende asgjë këtu — bëhu i pari!</div>';
  observe();
  moveSeg();
}

function openThread(id) {
  const t = allThreads().find(x => x.id === id); if (!t) return;
  const reps = repliesOf(t);
  openModal(`<div data-private style="padding-top:64px"><div class="thread__top">${avatar(t.author)}<div><b>${esc(t.author)}</b><div class="meta">${fmtDate(t.date)} · ${{ forum: 'Forum', pyetje: 'Pyetje', debat: 'Debat' }[t.type]}</div></div></div>
    <h2>${esc(t.title)}</h2><div class="prose">${paras(t.body)}</div>
    ${t.type === 'debat' && t._src !== 'cloud' ? voteHTML(t) : ''}
    <h3 style="font-family:var(--serif);font-size:24px;margin-top:30px">${reps.length} ${t.type === 'pyetje' ? 'përgjigje' : 'komente'}</h3>
    <div class="replies">${reps.map(r => `<div class="reply"><b>${esc(r.author)}</b> <span class="fine">· ${ago(r.date)}</span><p>${esc(r.body)}</p></div>`).join('')}</div>
    ${canReply(t) ? `<form class="replyform" data-reply="${t.id}" style="display:grid;gap:10px">
      <input name="author" placeholder="Emri yt" maxlength="40" required value="${isAdmin() ? 'Admin' : ''}">
      <textarea name="body" rows="3" placeholder="${t.type === 'pyetje' ? 'Shkruaj përgjigjen…' : 'Shkruaj komentin…'}" maxlength="1500" required></textarea>
      <button class="btn btn--primary" style="justify-self:start"><span>Dërgo</span><i>↗</i></button>
    </form>` : `<p class="fine">Për pyetje ose mendime, na shkruani në <a href="${esc(web(DB.settings.instagram) || '#')}" target="_blank" rel="noopener" style="color:var(--ember)">Instagram</a>.</p>`}</div>`);
}

async function saveUser() { await Store.set('vk_user', USER); }
async function saveDB() {
  if(isAdmin()) await window.VK?.syncForum?.();
  const live=!!document.querySelector('meta[name=vk-public]');
  if(live&&!window.VK?.safeDraft)return;
  await window.VKCare?.beforeSave?.();
  await Store.set('vk_data', live ? window.VK.safeDraft() : DB);
  if(live){await window.VK?.saveSessionDraft?.();window.VK?.queueAutoPublish?.();}
}

$('#forumForm').addEventListener('submit', async e => {
  e.preventDefault();
  if (!canPost()) return;
  const f = new FormData(e.target);
  const t = { id: uid(), type: forumTab, title: f.get('title').trim(), author: f.get('author').trim(), body: f.get('body').trim(), date: new Date().toISOString().slice(0, 10), pinned: isAdmin() && f.has('pinned'), replies: [], yes: 0, no: 0 };
  if (!t.title || !t.body) return;
  if (!isAdmin()) {
    if (!cloudForum() || !cloudForumReady) return;
    const button = e.target.querySelector('[type=submit], button:not([type])');
    if (button) button.disabled = true;
    try { await window.VKForumCloud.submit(t); e.target.reset(); toast('Tema u dërgua për miratim.'); }
    catch { toast('Tema nuk u dërgua. Provo sërish.'); }
    finally { if (button) button.disabled = false; }
    return;
  }
  DB.forum.push(t); try {await saveDB();}catch{DB.forum=DB.forum.filter(x=>x!==t);return;}
  e.target.reset(); renderForum(); toast(isAdmin()?'U ruajt. Publiko nga paneli.':'U ruajt në këtë pajisje.');
});

document.addEventListener('submit', async e => {
  const f = e.target.closest('[data-reply]'); if (!f) return;
  e.preventDefault();
  if (!canPost()) return;
  const id = f.dataset.reply, d = new FormData(f);
  const r = { author: d.get('author').trim(), body: d.get('body').trim(), date: new Date().toISOString() };
  if (!r.author || !r.body) return;
  const cloudT = cloudThreads.find(x => x.id === id);
  if (cloudForum() && cloudT) {
    if (!canReply({ _src: 'cloud' })) return;
    const button = f.querySelector('button');
    if (button) button.disabled = true;
    try { await window.VKForumCloud.reply(id, r); f.reset(); toast('Përgjigjja u dërgua për miratim.'); }
    catch { toast('Përgjigjja nuk u dërgua. Provo sërish.'); }
    finally { if (button) button.disabled = false; }
    return;
  }
  const dbT = DB.forum.find(x => x.id === id);
  if (document.body.classList.contains('is-admin') && dbT) { (dbT.replies ||= []).push(r); try{await saveDB();}catch{dbT.replies=dbT.replies.filter(x=>x!==r);return;} }
  else { (USER.replies[id] ||= []).push(r); await saveUser(); }
  openThread(id); renderForum(); toast('Komenti u shtua');
});

window.addEventListener('vk-ready',loadCloudForum,{once:true});
/* ---------- Investime ---------- */
function renderInvest() {
  const L = visibleItems('investments');
  const goal = L.reduce((s, x) => s + (+x.goal || 0), 0), raised = L.reduce((s, x) => s + (+x.raised || 0), 0);
  const active = L.filter(x => x.status !== 'Përfunduar').length;
  $('#investTotals').innerHTML = [
    [raised, 'mbledhur gjithsej', true], [goal, 'objektivi i përbashkët', true], [active, 'thirrje aktive'], [L.length - active, L.length - active === 1 ? 'projekt i përfunduar' : 'projekte të përfunduara']
  ].map(([n, l, m], i) => `<div class="total" data-reveal style="transition-delay:${i * 80}ms"><b data-count="${n}" ${m ? `data-money="1"` : ''}>0</b><span>${l}</span></div>`).join('');
  $('#investGrid').innerHTML = L.length ? L.map(investCard).join('') : '<div class="empty">Asnjë thirrje për investim ende.</div>';

  const rows = [...visibleItems('ledger')].sort(byDate);
  let bal = rows.reduce((s, r) => s + (+r.amount || 0), 0);
  $('#ledger').innerHTML = rows.length ? `<table><thead><tr><th>Data</th><th>Projekti</th><th>Përshkrimi</th><th class="num">Shuma</th></tr></thead><tbody>
    ${rows.map(r => `<tr><td>${fmtDate(r.date)}</td><td>${esc(r.project)}</td><td>${isAdmin() && isSampleItem(r, 'ledger') ? '<span class="sample-pill notranslate" translate="no" style="margin-right:6px">👁 Shembull</span>' : ''}${esc(r.description)}</td><td class="num ${r.amount >= 0 ? 'pos' : ''}">${r.amount >= 0 ? '+' : '−'}${money(Math.abs(r.amount))}</td></tr>`).join('')}
    </tbody><tfoot><tr><td colspan="3"><b>Bilanci</b></td><td class="num"><b>${money(bal)}</b></td></tr></tfoot></table>` : '<div class="empty">Asnjë lëvizje ende.</div>';
}

function investCard(x, i = 0) {
  const pct = Math.min(100, Math.round((+x.raised || 0) / (+x.goal || 1) * 100));
  const contact = x.contact || DB.settings.instagram;
  return `<article class="card icard${sampleCls(x, 'investments')}" data-investment="${esc(x.id)}" data-reveal style="transition-delay:${(i % 3) * 90}ms">
      ${adminX('investments', x.id)}
      <span class="tag status ${x.status === 'Aktive' ? 'tag--hot' : ''}">${isAdmin() && isSampleItem(x, 'investments') ? '👁 Shembull · ' : ''}${esc(x.status)}</span>
      <div class="media-fill"><img loading="lazy" src="${img(x.image, x.id, '')}" alt=""></div>
      <div class="icard__body">
        <div class="meta"><span data-bind="category">${esc(x.category)}</span></div>
        <h3 data-bind="title">${esc(x.title)}</h3><p data-bind="description">${esc(x.description)}</p>
        <div class="meter"><i data-pct="${pct}"></i></div>
        <div class="meter__nums"><span>${money(x.raised)} · ${pct}%</span><span>nga ${money(x.goal)}</span></div>
        <div class="icard__actions">
          ${x.status !== 'Përfunduar' ? `<a class="btn btn--primary btn--sm" href="${esc(/^[^\s:]+@\S+$/.test(contact) ? 'mailto:' + contact : web(contact))}" target="_blank" rel="noopener"><span>Kontribuo</span><i>→</i></a>` : ''}
          <button class="btn btn--ghost btn--sm" data-share="${esc(x.title)}"><span>Shpërndaje</span></button>
        </div>
      </div></article>`;
}

const promoCard = (p, i = 0) => `
    <article class="card pcard${sampleCls(p, 'promos')}" data-promo="${esc(p.id)}" data-reveal style="transition-delay:${(i % 4) * 80}ms" data-tilt>
      ${samplePill(p, 'promos')}${adminX('promos', p.id)}
      <div class="media-fill"><img loading="lazy" src="${img(p.image, p.id, '')}" alt=""></div>
      <div class="pcard__body"><span class="meta" data-bind="category">${esc(p.category)}</span><h3 data-bind="name">${esc(p.name)}</h3><p data-bind="description">${esc(p.description)}</p>
      <div class="pcard__links">${web(p.link) ? `<a class="btn btn--ghost btn--sm" href="${esc(web(p.link))}" target="_blank" rel="noopener"><span>Shiko</span><i>↗</i></a>` : ''}${p.phone ? `<a class="btn btn--primary btn--sm" href="tel:${esc(p.phone.replace(/\s/g, ''))}"><span>Telefono</span></a>` : ''}</div></div>
    </article>`;
function renderPromo() {
  const list = visibleItems('promos');
  $('#promoGrid').innerHTML = list.length ? list.map(promoCard).join('') : '<div class="empty">Asnjë promovim ende.</div>';
}

/* Fsheh seksionet që janë ende vetëm me shembuj për vizitorët, por ua shfaq me shënim adminëve */
function syncSectionVisibility() {
  const adm = isAdmin();
  for(const id of ['muzeu','forumi']){
    const sec=document.getElementById(id), state=sectionStatus(id);
    const show=adm||state!=='Fshehur', locked=!adm&&state!=='Publikuar';
    sec.hidden=!show&&window.VKPages.key!==id;
    sec.classList.toggle('unavailable',locked);
    const links=document.querySelectorAll('[data-destination="'+id+'"]'+(id==='muzeu'?',.room-art':''));
    for(const a of links){
      a.hidden=!show;
      a.classList.toggle('coming-link',!adm&&state==='Së shpejti');
    }
    sec.querySelector(':scope > .section-notice')?.remove();
    if(locked||adm&&state!=='Publikuar'){
      const msg=document.createElement('p');
      msg.className='section-notice';
      msg.textContent=(id==='muzeu'?'Muzeu digjital':'Agoraja e Vithkuqit')+' · '+(state==='Fshehur'&&!adm?'I padisponueshëm':state);
      sec.prepend(msg);
    }
  }
  if(!$('#forumi').hidden)moveSeg();
  for(const [id,cols] of [['artikuj',['books','articles']],['lajme',['news','media']],['forumi',['forum']]]){
    const target=document.getElementById(id);
    target.querySelectorAll(':scope > .item-preview').forEach(el=>el.remove());
    if(adm||target.classList.contains('unavailable'))continue;
    for(const col of cols)for(const x of DB[col]||[]){
      if(x.visibility!=='Së shpejti'||!isPublicItem({...x,visibility:'Publikuar'},col))continue;
      const el=document.createElement('p');
      el.className='item-preview';el.dataset.collection=col;
      el.textContent='Së shpejti · '+x.title;
      target.append(el);
    }
  }
  const realInvest = hasRealItems('investments') || hasRealItems('ledger');
  const checks = [
    ['artikuj', hasRealItems('articles') || hasRealItems('books') || !!$('#readingGrid .ref-card')],
    ['kishat', hasRealItems('churches')],
    ['materiale', hasRealItems('materials')],
    ['figurat', hasRealItems('figures')],
    ['investime', realInvest],
    ['promovim', hasRealItems('promos')]
  ];
  for (const [id, real] of checks) {
    const sec = document.getElementById(id); if (!sec) continue;
    const show = real || adm;
    sec.hidden = !show && window.VKPages.key!==id;
    document.querySelectorAll('[data-destination="'+id+'"]').forEach(a=>a.hidden=!show);
    let note = sec.querySelector(':scope > .adm-sec-note');
    if (adm && !real) {
      if (!note) {
        note = document.createElement('div');
        note.className = 'adm-sec-note notranslate';
        note.setAttribute('translate', 'no');
        note.textContent = '🔒 Ky seksion është i fshehur për vizitorët sepse përmban vetëm shembuj. Sapo të shtosh përmbajtje reale, shfaqet vetë.';
        sec.prepend(note);
      }
    } else if (note) note.remove();
    $$(`#pillnav a[href="#${id}"], #menuLinks a[href="#${id}"], .hero__cta a[href="#${id}"]`).forEach(a => { a.hidden = !show; });
  }
  // Cilësimet e seksioneve zbatohen edhe te lidhjet dhe adresat e drejtpërdrejta.
  for(const id of Object.keys(sectionCollections)){
    const state=DB.settings?.['section_'+id];
    if(!['Publikuar','Fshehur','Së shpejti'].includes(state)){
      const previous=document.getElementById(id);
      previous?.classList.remove('unavailable');
      previous?.querySelector(':scope > .section-notice')?.remove();
      continue;
    }
    const sec=document.getElementById(id); if(!sec)continue;
    const show=adm||state!=='Fshehur';
    sec.hidden=!show && window.VKPages.key!==id;
    sec.classList.toggle('unavailable',!adm&&state!=='Publikuar');
    const links=document.querySelectorAll('[data-destination="'+id+'"], #pillnav a[href="#'+id+'"], #menuLinks a[href="#'+id+'"], .hero__cta a[href="#'+id+'"]');
    links.forEach(a=>{a.hidden=!show;a.classList.toggle('coming-link',!adm&&state==='Së shpejti');});
    sec.querySelector(':scope > .section-notice')?.remove();
    if(state==='Së shpejti' || state!=='Publikuar' && (adm||window.VKPages.key===id)){
      const msg=document.createElement('p');msg.className='section-notice';
      msg.textContent=state==='Fshehur'&&!adm?'I padisponueshëm':state;sec.prepend(msg);
    }
  }
  // Koleksionet në përgatitje nuk hapen nga kartelat/menyja publike; administrimi ruhet.
  for (const id of ['muzeu','fjalori','diaspora','fiset','muzika','forumi']) {
    const locked = !adm && (id === 'fiset' || sectionStatus(id) !== 'Publikuar');
    for (const a of document.querySelectorAll('a[data-destination="'+id+'"]')) {
      if (id === 'fiset') a.classList.toggle('coming-link',locked && !a.classList.contains('family-link'));
      if (locked) {
        if (a.hasAttribute('href')) a.dataset.roomHref = a.getAttribute('href');
        a.removeAttribute('href');
        a.setAttribute('role','link');
        a.setAttribute('aria-disabled','true');
        a.setAttribute('tabindex','-1');
      } else if (a.dataset.roomHref) {
        a.setAttribute('href',a.dataset.roomHref);
        delete a.dataset.roomHref;
        a.removeAttribute('role');
        a.removeAttribute('aria-disabled');
        a.removeAttribute('tabindex');
      }
    }
  }
  // Rinumëro automatikisht seksionet e dukshme (01, 02, 03…) që të mos ketë kapërcime numrash
  let sn = 0;
  $$('main > section:not([hidden])').forEach(sec => {
    const ey = sec.querySelector('.sec__head .eyebrow');
    if (!ey) return;
    const m = ey.textContent.match(/^(\d{2})(\s*—\s*[\s\S]*)$/);
    if (m) ey.textContent = String(++sn).padStart(2, '0') + m[2];
  });
  let mn = 0;
  $$('#menuLinks a:not([hidden]) small').forEach(sm => {
    if (/^\d+$/.test(sm.textContent.trim())) sm.textContent = String(++mn).padStart(2, '0');
  });
  curSec = '';
}

function renderAll() {
  renderSettings(); renderTicker();
  const current=window.VKPages.key;
  const renders={lajme:[renderNews],artikuj:[renderArticles,renderBooks],kishat:[renderChurches],
    materiale:[renderMaterials],figurat:[renderFigures],forumi:[renderForum],investime:[renderInvest],promovim:[renderPromo]};
  const tasks=current&&!isAdmin()?(renders[current]||[]):Object.values(renders).flat();
  tasks.forEach(render=>render());
  syncSectionVisibility();
  observe(); tilt();
  window.dispatchEvent(new Event('vk-content'));
  try { window.vkAfterRender?.(); } catch (e) { console.error(e); }
}

/* ---------- Klikime të deleguara ---------- */
document.addEventListener('click', async e => {
  const t = e.target;
  if (t.closest('.admin-x')) return; // admini e trajton vetë
  let el = t.closest('a.karte-lidhje');
  if (el) { if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return; e.preventDefault(); }
  if ((el = t.closest('[data-open-evetari]'))) { e.preventDefault(); openRealBook(el.dataset.openEvetari || 'book'); return; }
  if ((el = t.closest('[data-ncat]'))) { newsFilter = el.dataset.ncat; renderNews(); observe(); return; }

  if ((el = t.closest('[data-vote]'))) {
    e.stopPropagation();
    const id = el.dataset.id; USER.votes[id] = USER.votes[id] === el.dataset.vote ? undefined : el.dataset.vote;
    await saveUser(); renderForum(); if (modal.classList.contains('open')) openThread(id); return;
  }
  if ((el = t.closest('[data-share]'))) {
    e.preventDefault();
    window.VKShare.item(el);
    return;
  }
  if ((el = t.closest('[data-news]'))) { if (el.tagName === 'A') e.preventDefault(); openNews(el.dataset.news); return; }
  if ((el = t.closest('[data-media]'))) { openMedia(el.dataset.media); return; }
  if ((el = t.closest('[data-article]'))) { openArticle(el.dataset.article); return; }
  if ((el = t.closest('[data-book]'))) { openBook(el.dataset.book); return; }
  if ((el = t.closest('[data-thread]'))) { openThread(el.dataset.thread); return; }
  if ((el = t.closest('[data-dl]'))) { e.stopPropagation(); downloadMat(el.dataset.dl); return; }
  if ((el = t.closest('[data-mcat]'))) { matFilter = el.dataset.mcat; renderMaterials(); observe(); return; }
  if ((el = t.closest('.pdfv__page'))) { if (el.zoom) el.zoom(); return; }
  if ((el = t.closest('[data-matview],[data-mat]'))) { openMaterial(el.dataset.matview || el.dataset.mat); return; }
  if ((el = t.closest('[data-fcat]'))) { figFilter = el.dataset.fcat; renderFigures(); observe(); return; }
  if ((el = t.closest('[data-figure]'))) { openFigure(el.dataset.figure); return; }
  if ((el = t.closest('[data-viewer]'))) { const c = (DB.churches || []).find(x => x.id === el.dataset.viewer); if (c) openViewer(c); return; }
  if ((el = t.closest('[data-church]'))) { openChurch(el.dataset.church); return; }
});

/* ---------- Segmenti i forumit ---------- */
function moveSeg() {
  // Forumi i fshehur nuk matet: leximi i përmasave do ta rillogariste gjithë faqen kot.
  const on = $('#forumSeg button.on'), blob = $('#forumSeg .seg__blob'); if (!on || $('#forumi').hidden) return;
  blob.style.width = on.offsetWidth + 'px'; blob.style.transform = `translateX(${on.offsetLeft - 5}px)`;
}
$('#forumSeg').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  $$('#forumSeg button').forEach(x => x.classList.toggle('on', x === b));
  forumTab = b.dataset.tab; renderForum();
});

/* ---------- Animacione ---------- */
let io;
function observe() {
  if (reduce) {
    $$('[data-reveal],[data-split]').forEach(x => x.classList.add('in'));
    $$('[data-count]').forEach(count);
    $$('.meter i').forEach(m => m.style.transform = `scaleX(${m.dataset.pct / 100})`);
    return;
  }
  // Titulli i ekranit të parë shfaqet menjëherë. Zbulimi gradual vlen për ç'vjen më poshtë.
  if (!io) {
    const seen = $$('.sec__head [data-reveal]:not(.in),.sec__head [data-split]:not(.in)').filter(el => { const b = el.getBoundingClientRect(); return b.width && b.top < innerHeight; });
    seen.forEach(el => { el.style.transition = 'none'; el.classList.add('in'); });
    if (seen.length) requestAnimationFrame(() => requestAnimationFrame(() => seen.forEach(el => el.style.removeProperty('transition'))));
  }
  io ||= new IntersectionObserver(es => es.forEach(en => {
    if (!en.isIntersecting) return;
    const el = en.target; el.classList.add('in'); io.unobserve(el);
    $$('[data-count]', el).concat(el.matches('[data-count]') ? [el] : []).forEach(count);
    $$('.meter i', el).forEach(m => m.style.transform = `scaleX(${m.dataset.pct / 100})`);
    $$('.glyph', el.parentElement || el);
  }), { threshold: .04, rootMargin: '0px 0px -12px 0px' });
  $$('[data-reveal]:not(.in),[data-split]:not(.in),.hero__stats').forEach(x => {
    if(x.style.transitionDelay){
      x.style.setProperty('--stagger',Math.min(120,(parseFloat(x.style.transitionDelay)||0)*.5)+'ms');
      x.style.removeProperty('transition-delay');
    }
    io.observe(x);
  });
}

function count(el) {
  const to = +el.dataset.count || 0, isM = el.dataset.money, dur = 1600, t0 = performance.now();
  const step = now => {
    const p = reduce ? 1 : Math.max(0, Math.min(1, (now - t0) / dur)), v = Math.round(to * (1 - Math.pow(1 - p, 4)));
    el.textContent = isM ? money(v) : ('plain' in el.dataset ? v : v.toLocaleString('sq-AL'));
    if (p < 1) requestAnimationFrame(step);
  };
  if (reduce) step(t0);
  else requestAnimationFrame(step);
}

function splitHero() {
  const h = $('#heroTitle'); const word = h.textContent.trim();
  h.innerHTML = [...word].map((c, i) => `<span class="ch ${i % 4 === 2 ? 'outline' : ''}" style="transition-delay:${200 + i * 70}ms">${c}</span>`).join('');
  const g = $('#heroGlyphs');
  g.innerHTML = Array.from({ length: 14 }, (_, i) => `<span style="left:${(i * 37) % 100}%;top:${(i * 53) % 80}%;font-size:${30 + (i * 17) % 90}px;animation-delay:-${i * 1.3}s">${VITH[(i * 5) % VITH.length]}</span>`).join('');
}

/* Kartat anojnë në 3D dhe shkëlqejnë sipas mausit */
function tilt() {
  if (!fine || reduce) return;
  $$('.news .card, .icard, .mcard, .ccard, .mat, .acard, .pcard, .thread').forEach(el => { if (!el.hasAttribute('data-tilt')) el.setAttribute('data-tilt', ''); });
  $$('[data-tilt]:not([data-tilted])').forEach(c => {
    c.dataset.tilted = 1;
    const max = c.classList.contains('thread') ? 4 : 10;
    c.addEventListener('pointermove', e => {
      const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      c.style.setProperty('--ry', x * max + 'deg'); c.style.setProperty('--rx', -y * max + 'deg'); c.style.setProperty('--ty', '-8px');
      c.style.setProperty('--gx', (x + .5) * 100 + '%'); c.style.setProperty('--gy', (y + .5) * 100 + '%');
    });
    c.addEventListener('pointerleave', () => { c.style.setProperty('--ry', '0deg'); c.style.setProperty('--rx', '0deg'); c.style.setProperty('--ty', '0px'); });
  });
}

/* Valë (ripple) kur shtyp një buton */
function ripples() {
  if (reduce) return;
  document.addEventListener('pointerdown', e => {
    const b = e.target.closest('.btn,.chip,.iconbtn,.seg button,.langmenu button,.vote__btns button'); if (!b) return;
    const r = b.getBoundingClientRect(), s = document.createElement('span');
    s.className = 'ripple'; s.style.left = e.clientX - r.left + 'px'; s.style.top = e.clientY - r.top + 'px';
    s.style.setProperty('--rs', Math.max(r.width, r.height) / 8);
    b.append(s); setTimeout(() => s.remove(), 800);
  }, { passive: true });
}

/* Ballina mbetet e qëndrueshme (pa lëvizje të fotos sipas mausit) */
function hero3D() {}

/* Shpejtësia e scroll-it → titujt përkulen butë */
let scrollVel = 0;
function velocity() {
  if (reduce) return;
  let prev = scrollY, v = 0;
  (function loop() {
    const y = scrollY; v += ((y - prev) - v) * .2; prev = y;
    scrollVel = Math.max(-6, Math.min(6, v / 6));
    document.documentElement.style.setProperty('--vel', scrollVel.toFixed(2));
    requestAnimationFrame(loop);
  })();
}

function magnetic() {
  if (!fine || reduce) return;
  $$('[data-magnetic]').forEach(b => {
    b.addEventListener('pointermove', e => {
      const r = b.getBoundingClientRect();
      b.style.setProperty('--bx', (e.clientX - r.left - r.width / 2) * .25 + 'px');
      b.style.setProperty('--by', (e.clientY - r.top - r.height / 2) * .35 + 'px');
    });
    b.addEventListener('pointerleave', () => { b.style.setProperty('--bx', '0px'); b.style.setProperty('--by', '0px'); });
  });
}

function cursor() {
  if (!fine || reduce) return;
  const c = $('#cursor'); let x = 0, y = 0, cx = 0, cy = 0;
  addEventListener('pointermove', e => { x = e.clientX; y = e.clientY; c.classList.add('on'); c.classList.toggle('big', !!e.target.closest('a,button,[data-cursor],.card,.book,.glyph')); });
  document.addEventListener('pointerleave', () => c.classList.remove('on'));
  (function loop() { cx += (x - cx) * .2; cy += (y - cy) * .2; c.style.transform = `translate(${cx}px,${cy}px)`; requestAnimationFrame(loop); })();
}

/* Galeria Bento nuk bllokon scroll-in vertikal */

/* ---------- Scroll: header, progres, parallax, nav aktive ---------- */
const top = $('#top'), prog = $('#progress');
const secIds = ['kreu', 'lajme', 'artikuj', 'kishat', 'materiale', 'alfabeti', 'figurat', 'forumi', 'investime', 'promovim'];
let ticking = false;
function onScroll() {
  ticking = false;
  // Në krye të faqes nuk ka çfarë të matet.
  if (scrollY <= 0) { prog.style.transform = 'scaleX(0)'; top.classList.remove('scrolled'); if (!reduce) $$('[data-speed]').forEach(el => { el.style.transform = ''; }); return setActive(window.VKPages.key || 'kreu'); }
  const y = scrollY, h = document.documentElement.scrollHeight - innerHeight;
  prog.style.transform = `scaleX(${h > 0 ? y / h : 0})`;
  top.classList.toggle('scrolled', y > 40);
  if (!reduce) $$('[data-speed]').forEach(el => { if (y < innerHeight * 1.2) el.style.transform = `translateY(${y * el.dataset.speed}px)`; });
  // seksioni aktiv
  let cur = 'kreu';
  for (const id of secIds) { const el = document.getElementById(id); if (el && !el.hidden && el.getBoundingClientRect().top < innerHeight * .4) cur = id; }
  setActive(window.VKPages.key||cur);
}
addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });

let curSec = '';
function setActive(id) {
  if (id === curSec) return; curSec = id;
  $$('#pillnav a:not([hidden])').forEach(a => a.classList.toggle('on', (a.dataset.destination||a.getAttribute('href').slice(1)) === id));
  const on = $('#pillnav a.on:not([hidden])'), blob = $('#navBlob');
  if (on) { blob.style.opacity = 1; blob.style.width = on.offsetWidth + 'px'; blob.style.transform = `translateX(${on.offsetLeft}px)`; } else blob.style.opacity = 0;

}

/* ---------- Menu, tema, kërkimi ---------- */
const menu = $('#menu'), burger = $('#burger');
function closeMenu() { menu.classList.remove('open'); burger.setAttribute('aria-expanded', 'false'); menu.setAttribute('aria-hidden', 'true'); document.body.classList.remove('lock'); }
burger.addEventListener('click', () => {
  const o = !menu.classList.contains('open');
  menu.classList.toggle('open', o); burger.setAttribute('aria-expanded', o); menu.setAttribute('aria-hidden', !o);
  document.body.classList.toggle('lock', o);
  if(o)menu.scrollTop=0;
});
$$('#menuLinks a').forEach(a => a.addEventListener('click', closeMenu));

/* Fokusi hyn te dritarja që hapet, qarkullon brenda saj me Tab dhe kthehet te elementi që e hapi. */
const layers = [menu, $('#viewer'), $('#bookViewer'), $('#cinema'), modal].filter(Boolean).map(el => ({ el, open: false, from: null }));
const isOpen = l => l.el.classList.contains('open');
$('.modal__sheet').tabIndex = -1;
function focusLayer(el) { (el === modal ? $('.modal__sheet') : $('[aria-label="Mbyll"]', el))?.focus({ preventScroll: true }); }
document.addEventListener('focusin', e => { for (const l of layers) if (!isOpen(l)) l.from = e.target; });
document.addEventListener('focusout', e => { if (!e.relatedTarget) for (const l of layers) if (!isOpen(l) && !l.el.contains(e.target)) l.from = null; });
for (const l of layers) new MutationObserver(() => {
  const now = isOpen(l), at = document.activeElement;
  if (now === l.open) return;
  l.open = now;
  if (now) {
    // Libri hapet nga një dritare që mbyllet në të njëjtën kohë: kthimi shkon te karta e parë.
    for (let up; (up = layers.find(x => x !== l && !isOpen(x) && l.from && x.el.contains(l.from)));) l.from = up.from;
    if (l.el === menu) l.from = burger; else if (!l.el.contains(at)) focusLayer(l.el);
  } else if (l.from && (at === document.body || l.el.contains(at))) {
    // Lista mund të jetë rivizatuar ndërsa karta ishte e hapur: fokusi shkon te e njëjta kartë, jo te kopja e hequr.
    const back = l.from.isConnected ? l.from : l.from.matches('a.karte-lidhje') && $$('a.karte-lidhje').find(a => a.href === l.from.href && a.offsetParent);
    if (!back) return;
    const give = () => back.focus({ preventScroll: true });
    // Sa kohë që filmi është në ekran të plotë, faqja pas tij nuk merr fokus.
    if (document.fullscreenElement) document.addEventListener('fullscreenchange', give, { once: true }); else give();
  }
}).observe(l.el, { attributes: true, attributeFilter: ['class'] });
addEventListener('keydown', e => {
  if (e.key !== 'Tab' || e.defaultPrevented) return;
  const at = document.activeElement, top = layers.filter(isOpen), l = top.find(x => x.el.contains(at) || (x.el === menu && at === burger)) || (at === document.body && top.at(-1));
  if (!l) return; // sipër është një dritare tjetër: kërkimi, galeria ose paneli
  const all = [...(l.el === menu ? [burger] : []), ...$$('a[href],button,input,select,textarea,summary,iframe,video[controls],audio[controls],[tabindex="0"]', l.el)]
    .filter(x => !x.disabled && x.getClientRects().length && getComputedStyle(x).visibility !== 'hidden');
  const n = all.indexOf(at);
  if (all.length && (e.shiftKey ? n <= 0 : n === all.length - 1 || at === document.body)) { e.preventDefault(); all.at(e.shiftKey ? -1 : 0).focus(); }
});

// Pamja (e çelët / e errët / auto) — zgjidhet te Menyja › Cilësimet
const sysLight = matchMedia('(prefers-color-scheme: light)');
let themePref = 'dark'; try { themePref = localStorage.getItem('vk_theme') || 'dark'; } catch {}
function setTheme(pref) {
  themePref = pref;
  const t = pref === 'auto' ? (sysLight.matches ? 'light' : 'dark') : pref;
  document.documentElement.dataset.theme = t;
  $('meta[name=theme-color]').content = t === 'light' ? '#f3eee3' : '#0d0e0b';
  $$('[data-theme-set]').forEach(b => { const on = b.dataset.themeSet === pref; b.classList.toggle('on', on); b.setAttribute('aria-checked', on); });
  try { localStorage.setItem('vk_theme', pref); } catch {}
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-theme-set]'); if (!b) return;
  const go = () => setTheme(b.dataset.themeSet);
  if (document.startViewTransition && !reduce) document.startViewTransition(go).ready.catch(() => {}); else go();
});
sysLight.addEventListener?.('change', () => { if (themePref === 'auto') setTheme('auto'); });
setTheme(themePref);

/* Kërkimi: indeksi dhe pamja janë te kerko.js. Skedarët (#search[data-skedare]) merren në hapjen e parë ose kur butoni po preket. */
const search = $('#search');
let kerko, searchFrom;
const siteRoot = new URL('.', document.baseURI); // adresa ndryshon kur hapet një dritare
const loadSearch = () => kerko ||= Promise.allSettled(search.dataset.skedare.split(' ').map(src => new Promise((done, fail) => {
  const s = document.createElement('script'); s.src = new URL(src, siteRoot).href; s.async = false; s.onload = done; s.onerror = () => { s.remove(); fail(Error(src)); }; document.head.append(s);
}))).then(() => { if (window.VKKerko) return window.VKKerko; kerko = null; throw Error('kerko.js'); });
function openSearch(query) {
  const input = $('#searchInput');
  if (typeof query === 'string') input.value = query;
  if (search.classList.contains('open')) { input.focus(); input.select(); return; }
  searchFrom = document.activeElement;
  search.classList.add('open');
  search.setAttribute('aria-hidden', 'false');
  document.body.classList.add('lock');
  input.focus({ preventScroll: true }); input.select();
  loadSearch().then(K => K.open()).catch(() => { $('#searchResults').textContent = 'Kërkimi nuk u ngarkua. Kontrollo lidhjen dhe provo sërish.'; });
}
function closeSearch() {
  if (!search.classList.contains('open')) return;
  search.classList.remove('open');
  document.body.classList.toggle('lock', !!$('.modal.open,.viewer.open,.cinema.open,.rbook.open,.menu.open'));
  // Fokusi kthehet pasi hiqet "lock": butoni i kërkimit është i fshehur deri atëherë.
  if (search.contains(document.activeElement)) {
    (searchFrom?.isConnected && searchFrom !== document.body ? searchFrom : $('#searchBtn')).focus({ preventScroll: true });
    if (search.contains(document.activeElement)) document.activeElement.blur();
  }
  search.setAttribute('aria-hidden', 'true');
  window.VKKerko?.closed();
}
$('#searchBtn').addEventListener('click', openSearch);
for (const type of ['pointerenter', 'touchstart', 'focus']) $('#searchBtn').addEventListener(type, () => loadSearch().catch(() => {}), { once: true, passive: true });
search.addEventListener('click', e => { if (e.target.closest('[data-close-search]') || e.target === search) closeSearch(); });
addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openSearch(); } });
// /?kerko=fjala hap kërkimin. Adresa pastrohet para se ta lexojë kthimi.js: Back e mbyll kërkimin dhe nuk e rihap.
const wanted = window.VKAdresa.params().get('kerko');
if (wanted !== null) {
  const url = new URL(location.href); url.searchParams.delete('kerko');
  history.replaceState(history.state, '', url.pathname + url.search + url.hash);
  addEventListener('vk-ready', () => openSearch(wanted), { once: true });
}

/* ---------- Gjuhët: përkthim automatik nga shqipja ---------- */
const curLang = window.VKLanguage.current;

/* ---------- Nisja ---------- */
async function boot() {
  const saved = document.querySelector('meta[name=vk-public]') ? null : await Store.get('vk_data');
  if (saved && saved._v && window.VK_DATA._published && saved._v < window.VK_DATA._published) {
    // data.js i publikuar është më i ri se kopja lokale e adminit
    // Ruaj kopjen lokale para kalimit te botimi më i ri.
    const key='vk_before_publish_'+saved._v;
    if(!await Store.get(key))await Store.set(key,saved);
  } else if (saved) {
    DB = Object.assign(clone(window.VK_DATA), saved);
    DB.settings = Object.assign(clone(window.VK_DATA.settings), saved.settings || {});
    // Përditëso librin b1 dhe artikullin a1 me Ëvetarin origjinal (1844) nëse ishin ende bosh/shembull
    const b1 = (DB.books || []).find(x => x.id === 'b1'), wb1 = window.VK_DATA.books?.[0];
    if (b1 && wb1 && (!b1.cover || !b1.flipbook)) Object.assign(b1, wb1);
    const a1 = (DB.articles || []).find(x => x.id === 'a1'), wa1 = window.VK_DATA.articles?.[0];
    if (a1 && wa1 && !a1.cover && /Zgjeroje këtë artikull/i.test(a1.body || '')) Object.assign(a1, wa1);
    // Sinkronizo figurat historike të përditësuara në data.js duke ruajtur çdo figurë të shtuar nga admini
    if (Array.isArray(window.VK_DATA.figures)) {
      const retired = {"fg-jakovi": "assets/img/figurat/shen-jakovi.webp", "fg-koci": "assets/img/figurat/koci-prifti.webp", "fg-nikodhimi": "assets/img/figurat/shen-nikodhimi.webp", "fg-bimara": "media/foto/C-ks6IBsz_e_slide_1.webp", "fg-save": "media/foto/C-qgf6aOwYR_slide_1.webp", "fg-evstrat": "assets/img/figurat/jan-evstrat-vithkuqari.webp", "fg-cepi": "media/foto/C_XvMVnu6k8_slide_1.webp", "fg-petro": "media/foto/DBs_OPhOYm6.webp", "fg-thoma-turtulli": "assets/img/figurat/thoma-turtulli.webp", "fg-dune": "media/foto/C-ktRGLsge9_slide_1.webp", "fg-gjergj-deti": "media/foto/C-mus0lO7RJ.webp", "fg-anastas-mio": "assets/img/figurat/shtepia-mio.jpg", "fg-vangjush-mio": "media/foto/Cv75EbBMQYQ.webp", "fg-sokrat-mio": "assets/img/figurat/teatri-korce.jpg", "fg-grigor-cilka": "assets/img/figurat/grigor-cilka.jpg", "fg-jorgji-kroi": "media/foto/C-qgf6aOwYR_slide_3.webp", "fg-emil-lafe": "assets/img/figurat/emil-lafe.jpg"};
      const freshById = new Map(window.VK_DATA.figures.map(f => [f.id, clone(f)]));
      const cur = (DB.figures || []).filter(f => f && f.id !== 'fg-bltadori');
      const seenIds = new Set();
      const merged = cur.map(f => {
        seenIds.add(f.id);
        const w = freshById.get(f.id);
        if (!w) return f;
        const updated = {...w,...f};
        if(w.portraitSource&&!f.portrait&&!f.portraitSource)updated.portrait=w.portrait;
        if(['fg-jakovi','fg-nikodhimi'].includes(f.id)&&f.portrait===w.photos?.[0]?.src)updated.portrait=w.portrait;
        if (retired[f.id] && f.portrait === retired[f.id]) {
          updated.portrait = w.portrait;
          updated.credit = w.credit||'';
          updated.photos = [...(f.photos||[])];
          for (const photo of w.photos||[]) {
            if (photo.src === retired[f.id] && !updated.photos.some(x=>x.src===photo.src)) updated.photos.push(photo);
          }
        }
        if (f.portrait === 'assets/img/figurat/spiro-dine.webp') updated.portrait=w.portrait;
        if (/nuk u gjetën në burime/i.test(f.bio||'')) updated.bio=w.bio;
        if(f.id==='fg-bimara' && /Tarasi/i.test(f.name)){
          for(const k of ['name','short','role','category','bio','born','died','materials'])updated[k]=w[k];
        }
        if(f.bio?.includes('Lidhja e familjes Ciko me Vithkuqin mbetet')){updated.bio=w.bio;updated.sources=w.sources;}
        return updated;
      });
      for (const w of window.VK_DATA.figures) {
        if (!seenIds.has(w.id)) merged.push(clone(w));
      }
      DB.figures = merged;
    }
  }
  window.VKEditorial?.merge(DB);
  const u = await Store.get('vk_user'); if (u) USER = Object.assign(USER, u);
  $('#year').textContent = new Date().getFullYear();
  renderAlpha(); renderAll(); magnetic();
  hero3D();
  $('#loader')?.remove();
  document.body.classList.add('ready');
  observe(); onScroll();
  window.VKCopy?.refresh();
  window.dispatchEvent(new Event("vk-ready"));
  let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { curSec = ''; onScroll(); moveSeg(); }, 150); });
  addEventListener('orientationchange', () => setTimeout(onScroll, 300));
  document.fonts?.ready.then(() => { moveSeg(); curSec = ''; onScroll(); });
}

/* API për panelin e adminit */
window.VK = {
  sectionStatus,
  get DB() { return DB; }, set DB(v) { DB = v; },
  get USER() { return USER; },
  readItem(col,id){ ({daily:window.VKDaily?.open,music:window.VKMusic?.open,news:openNews,media:openMedia,figures:openFigure,materials:openMaterial,books:openBook,articles:openArticle,churches:openChurch,forum:openThread})[col]?.(id); },
  studyFiles, threads: () => isAdmin() ? allThreads() : allThreads().filter(x => x._src === 'user' || !isSampleItem(x, 'forum')),
  renderCollection(key) {
    ({artikuj:renderArticles,kishat:renderChurches,materiale:renderMaterials,biblioteka:renderBooks,figurat:renderFigures,forumi:renderForum,investime:renderInvest,promovim:renderPromo})[key]?.();
    observe();
  },
  Store, saveDB, saveUser, renderAll, setAddress, visibleItems, toast, openModal, closeModal, cardLink, editAction, uid, esc, clone, ph, openViewer, openRealBook, isSampleItem, isScheduledFuture, fmtSched, pdfThumb, prepareMaterialPDF, matTopic, fileBlob,
  detail: { materials: matCard, news: newsDetail, articles: articleDetail, books: bookDetail, media: m => mediaDetail(m, false), churches: churchDetail, figures: figureDetail, investments: investCard, promos: promoCard }
};

boot();
})();
