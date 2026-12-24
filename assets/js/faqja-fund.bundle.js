/* === assets/js/instalo.js === */
(() => {
  'use strict';
  const publicSite=document.querySelector('meta[name="vk-public"][content="yes"]');
  if(!publicSite||!window.isSecureContext||!/^https?:$/.test(location.protocol)||!('serviceWorker' in navigator))return;
  const button=document.getElementById('installSite');
  let request=null;
  if(button){
    window.addEventListener('beforeinstallprompt',event=>{
      event.preventDefault();
      request=event;button.hidden=false;
    });
    window.addEventListener('appinstalled',()=>{request=null;button.hidden=true;});
    button.addEventListener('click',async()=>{
      if(!request)return;
      const current=request;request=null;button.hidden=true;
      try{await current.prompt();await current.userChoice;}catch{/* Shfletuesi e kontrollon instalimin. */}
    });
  }
  function register(){
    const start=()=>navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'})
      .catch(()=>console.warn('Leximi pa internet nuk u aktivizua.'));
    if(window.requestIdleCallback)requestIdleCallback(start,{timeout:4000});
    else setTimeout(start,1200);
  }
  if(document.readyState==='complete')register();
  else addEventListener('load',register,{once:true});
})();
;
/* === assets/js/lundrimi.js === */
// Në pamjet pa scroll, gjestet e lëvizjes kanë të njëjtin rol.
(()=>{
 const map=document.getElementById('stage');
 const mapButtons='body>header,#layers,#navigation3D,#pitchBox,#stage .tools,#exploreTime,#listToggle,#toolsToggle,#enter';
 const media='.cinema__bar,.cinema__nav,.rbook__bar,.rbook__nav,.viewer__bar,.viewer__nav';
 function attach(root,selector,permanent){
   const controls=[...root.querySelectorAll(selector)];
   if(!controls.length)return;
   let timer=0,dragging=false;
   const held=()=>permanent?.()||controls.some(c=>c.matches(':focus-visible,:has(:focus-visible),:has(select:focus)'));
   const set=hidden=>controls.forEach(c=>{
     c.classList.add('vk-float');c.classList.toggle('vk-faded',hidden)
   });
   const wake=()=>{
     clearTimeout(timer);set(false);
     if(dragging)return;
     timer=setTimeout(()=>{if(!held()&&root.isConnected)set(true)},2100)
   };
   root.addEventListener('pointerdown',()=>{dragging=true;wake()},{passive:true,capture:true});
   for(const ev of ['pointercancel','pointerup'])root.addEventListener(ev,()=>{dragging=false;wake()},{passive:true,capture:true});
   root.addEventListener('pointermove',e=>{if(!dragging&&e.pointerType==='mouse')wake()},{passive:true});
   for(const ev of ['scroll','wheel','keydown','focusin','focusout'])root.addEventListener(ev,wake,{capture:true,passive:true});
   set(false)
 }
 if(map){
   if(!new URLSearchParams(location.search).has('panel')){
     attach(document.body,mapButtons,()=>!!document.querySelector('body.quietMap,#sidebar.open,#timeDock:not([hidden]),#stage.touring'));
   }
   return
 }
 for(const root of document.querySelectorAll('#cinema,#bookViewer,#viewer')){
   attach(root,media,()=>!!root.querySelector('.cinema__drawer:not([hidden]),.rbook__zoom:not([hidden])'));
   new MutationObserver(()=>{if(root.classList.contains('open'))root.querySelectorAll('.vk-faded').forEach(c=>c.classList.remove('vk-faded'))}).observe(root,{attributes:true,attributeFilter:['class']})
 }
 function connectTour(node){
   if(node?.id==='vkTour')attach(node,'.tour-top,.tour-foot',()=>node.inert||!node.querySelector('.tour-load')?.hidden);
 }
 connectTour(document.getElementById('vkTour'));
 new MutationObserver(changes=>{
   for(const change of changes)for(const node of change.addedNodes)connectTour(node);
 }).observe(document.body,{childList:true});
})();
;
/* === assets/js/shenja.js === */
// Fotot shfaqen pa logo. Logoja e Vithkuqit vihet vetëm kur dikush e shkarkon foton
// (kliku i djathtë, shtypja e gjatë në telefon ose tërheqja jashtë faqes).
(() => {
  'use strict';
  if (window.VKMark) return;
  const PHOTO = /\.(webp|jpe?g|png|avif)(?:[?#]|$)/i;
  const style = document.createElement('style');
  style.textContent = `img{-webkit-touch-callout:none;-webkit-user-drag:none}
.vk-dl{position:fixed;z-index:2147483000;display:flex;gap:6px;align-items:center;padding:9px 14px;border:0;border-radius:999px;
background:#0d1f22f2;color:#fff;font:600 14px/1.2 system-ui,sans-serif;box-shadow:0 8px 28px #0007;cursor:pointer}
.vk-dl:focus-visible{outline:2px solid #c9f27a;outline-offset:2px}`;
  document.head.append(style);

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
      a.href=file&&!admin()?new URL('media/shkarko/'+file,location.href).href:src;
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
    menu.textContent = admin()?'↓ Shkarko pa logo':videoPath(src)?'↓ Shkarko videon me logo':'↓ Shkarko foton me logo';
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
