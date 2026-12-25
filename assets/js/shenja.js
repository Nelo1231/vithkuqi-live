// Fotot shfaqen pa logo. Logoja e Vithkuqit vihet vetëm kur dikush e shkarkon foton
// (kliku i djathtë, shtypja e gjatë në telefon ose tërheqja jashtë faqes).
(() => {
  'use strict';
  if (window.VKMark) return;
  const PHOTO = /\.(webp|jpe?g|png|avif)(?:[?#]|$)/i;
  const css = `img{-webkit-touch-callout:none;-webkit-user-drag:none}
.vk-dl{position:fixed;z-index:2147483000;display:flex;gap:6px;align-items:center;padding:9px 14px;border:0;border-radius:999px;
background:#0d1f22f2;color:#fff;font:600 14px/1.2 system-ui,sans-serif;box-shadow:0 8px 28px #0007;cursor:pointer}
.vk-dl:focus-visible{outline:2px solid #c9f27a;outline-offset:2px}`;
  // fiset.html nuk lejon stile brenda faqes (style-src 'self'); fleta e krijuar nga kodi lejohet kudo.
  try { const sheet = new CSSStyleSheet(); sheet.replaceSync(css); document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet]; }
  catch { const style = document.createElement('style'); style.textContent = css; document.head.append(style); }

  // E njëjta shenjë si _burime/markim.py: maja malesh, rrethi dhe "Vithkuqi", gjerësi 1300×300.
  function stamp(ctx, x, y, width) {
    const s = width / 1300 * 6;
    const pass = (alpha, val, dx, dy, weight) => {
      ctx.save();
      ctx.translate(x, y); ctx.scale(s, s);
      const c = `rgba(${val},${val},${val},${alpha / 255})`;
      ctx.fillStyle = c; ctx.strokeStyle = c; ctx.lineWidth = weight;
      ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      ctx.font = 'bold 35px "Segoe UI",system-ui,sans-serif'; ctx.textBaseline = 'top';
      ctx.fillText('Vithkuqi', 55 + dx, dy + 3);
      ctx.translate(4 + dx, 5 + dy);
      const line = pts => { ctx.beginPath(); pts.forEach(([px, py], i) => i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)); ctx.stroke(); };
      line([[2, 32], [20, 4], [30, 20], [36, 11], [49, 32], [38, 32], [20, 4]]);
      line([[11, 32], [20, 18], [29, 32]]);
      ctx.beginPath(); ctx.arc(33, 4, 3, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    };
    pass(29, 10, -0.65, 0.2, 4);
    pass(43, 10, 0.85, 1.3, 4.3);
    pass(99, 255, 0, 0, 3.1);
  }

  async function marked(src) {
    const img = new Image();
    img.decoding = 'async';
    img.src = src;
    await img.decode();
    const w = img.naturalWidth, h = img.naturalHeight;
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const ctx = c.getContext('2d');
    ctx.drawImage(img, 0, 0);
    const size = Math.max(32, Math.min(w * .235, h * .38));
    stamp(ctx, (w - size) / 2, (h - size * 300 / 1300) / 2, size);
    return new Promise((ok, fail) => c.toBlob(b => b ? ok(b) : fail(Error('Fotoja nuk u përgatit.')), 'image/jpeg', .92));
  }

  function name(src) {
    const base = decodeURIComponent(src.split(/[?#]/)[0].split('/').pop() || 'foto').replace(/\.[a-z0-9]+$/i, '');
    return 'vithkuqi-' + base.replace(/[^\w-]+/g, '-').slice(0, 60) + '.jpg';
  }

  const admin=()=>document.body.classList.contains('is-admin');
  const videoPath=src=>new URL(src,document.baseURI).pathname.match(/\/media\/video\/([\w.-]+\.mp4)$/i)?.[1];
  async function download(src) {
    const file=videoPath(src);
    if(file||admin()){
      const url=new URL(src,document.baseURI);
      if(url.origin!==location.origin && !src.startsWith('blob:'))return;
      const a=document.createElement('a');
      a.href=src;
      a.download=file||url.pathname.split('/').pop();
      document.body.append(a);a.click();a.remove();return;
    }
    try {
      const blob = await marked(src);
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = name(src);
      document.body.append(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 30000);
    } catch {
      (window.VK?.toast || alert)('Kjo foto nuk mund të shkarkohet këtu.');
    }
  }

  // Fotoja pas një elementi: <img> ose sfond me foto (p.sh. ballina).
  function photoOf(el) {
    if (!el || el.closest('#admin,.adm-login,[contenteditable],input,textarea')) return '';
    if(el.tagName==='VIDEO'){
      const src=el.currentSrc||el.src;
      return src&&window.VKCloud&&videoPath(src)?src:'';
    }
    if (el.tagName === 'IMG') {
      const src = el.currentSrc || el.src || '';
      return PHOTO.test(src) && !/^data:|^blob:/.test(src) ? src : '';
    }
    for (let n = el; n && n !== document.body; n = n.parentElement) {
      const m = /url\(["']?([^"')]+)["']?\)/.exec(getComputedStyle(n).backgroundImage || '');
      if (m && PHOTO.test(m[1])) return new URL(m[1], document.baseURI).href;
      if (n.matches?.('a,button,section,article,main')) break;
    }
    return '';
  }

  let menu;
  function close() { menu?.remove(); menu = null; }
  function offer(src, x, y) {
    close();
    menu = document.createElement('button');
    menu.type = 'button'; menu.className = 'vk-dl';
    menu.textContent = admin()?'↓ Shkarko pa logo':videoPath(src)?'↓ Shkarko videon':'↓ Shkarko foton me logo';
    (document.fullscreenElement || document.body).append(menu);
    const r = menu.getBoundingClientRect();
    menu.style.left = Math.max(8, Math.min(x, innerWidth - r.width - 8)) + 'px';
    menu.style.top = Math.max(8, Math.min(y, innerHeight - r.height - 8)) + 'px';
    menu.onclick = e => { e.stopPropagation(); close(); download(src); };
    menu.focus({ preventScroll: true });
  }

  addEventListener('contextmenu', e => {
    const src = photoOf(e.target);
    if (!src) return;
    e.preventDefault();
    offer(src, e.clientX, e.clientY);
  }, true);
  addEventListener('dragstart', e => { if (photoOf(e.target)) e.preventDefault(); }, true);
  addEventListener('pointerdown', e => { if (menu && e.target !== menu) close(); }, true);
  addEventListener('scroll', close, { passive: true });
  addEventListener('keydown', e => { if (e.key === 'Escape') close(); });

  // iPhone nuk e njofton menynë e shtypjes së gjatë, prandaj e masim vetë.
  let timer = 0;
  addEventListener('touchstart', e => {
    clearTimeout(timer);
    if (e.touches.length !== 1) return;
    const t = e.touches[0], src = photoOf(e.target);
    if (!src) return;
    timer = setTimeout(() => offer(src, t.clientX, t.clientY), 600);
  }, { passive: true });
  for (const ev of ['touchend', 'touchmove', 'touchcancel']) addEventListener(ev, () => clearTimeout(timer), { passive: true });

  window.VKMark = { download, stamp };
})();
