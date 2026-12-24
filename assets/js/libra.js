/* Librat e skanuar përdorin komandat dhe animacionet e lexuesit të Ëvetarit. */
(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  function element(tag, cls, parent, label) {
    const node = document.createElement(tag);
    node.className = cls;
    if (label) node.textContent = label;
    parent.append(node);
    return node;
  }
  let generation = 0;
  function close(rb) {
    generation++;
    if (!rb.data?.scan) return;
    const data = rb.data;
    data.observer?.disconnect();
    for (const task of data.tasks.values()) task?.cancel();
    data.tasks.clear();
    data.doc.destroy().catch(() => {});
    clearTimeout(rb.zTimer);
    rb.data = null;
    for (const id of ['rbookDesk','rbookScroll','rbookZoomBody','rbookMarks']) byId(id).replaceChildren();
    delete byId('rbookScroll').dataset.built;
    byId('bookViewer').classList.remove('scanned');
    byId('rbookPageLbl').textContent = '';
  }
  async function open(book, api) {
    const {rb, wireRealBook, rbBuildBook, rbSetTab, pdfDoc, closeModal, toast} = api;
    if (typeof book.pdf !== 'string' || !/^(?:idb:|data:application\/pdf[;,]|https:\/\/|assets\/uploads\/|materiale\/)/i.test(book.pdf)) {
      return toast('Kontrollo skedarin PDF ose adresën HTTPS.');
    }
    close(rb);
    const version = generation;
    toast('Po hapet libri…');
    let doc;
    try {
      doc = await pdfDoc(book.pdf);
      if (generation !== version) { await doc.destroy(); return; }
      if (!doc.numPages) throw Error();
    } catch {
      if (generation === version) toast('Libri nuk u hap. Kontrollo skedarin PDF dhe lidhjen me internetin.');
      return;
    }
    wireRealBook();
    closeModal();
    rb.data = {scan:true, doc, pages:{length:doc.numPages}, tasks:new Map(), ratios:new Map()};
    rb.open = true;
    rb.page = 1;
    rb.spread = 0;
    byId('rbookTitle').textContent = book.title;
    byId('rbookMarks').replaceChildren();
    byId('rbookScroll').replaceChildren();
    delete byId('rbookScroll').dataset.built;
    const viewer = byId('bookViewer');
    viewer.classList.add('scanned','open');
    viewer.setAttribute('aria-hidden','false');
    document.body.classList.add('lock');
    rbSetTab('book');
    rbBuildBook();
    byId('rbookClose').focus();
  }
  // Çdo pamje e vizatuar mbetet në kujtesë vetëm sa kohë që nevojitet.
  function clear(data, frame) {
    data.tasks.get(frame)?.cancel();
    data.tasks.delete(frame);
    const canvas = frame.querySelector('canvas');
    if (canvas) { canvas.width = 0; canvas.height = 0; canvas.remove(); }
  }
  // Një skanim mund të jetë më i vogël se fleta PDF. Hiq vetëm hapësirën
  // transparente rreth skanimit, pa prekur asnjë piksel të letrës ose tekstit.
  function paper(canvas) {
    const w=canvas.width,h=canvas.height,ctx=canvas.getContext('2d');
    const pixels=ctx.getImageData(0,0,w,h).data;
    let left=w,right=-1,top=h,bottom=-1;
    for(let y=0;y<h;y++){
      const row=y*w*4+3;
      let x=0;
      while(x<w&&!pixels[row+4*x])x++;
      if(x===w)continue;
      top=Math.min(top,y);bottom=y;left=Math.min(left,x);
      x=w-1;
      while(!pixels[row+4*x])x--;
      right=Math.max(right,x);
    }
    const width=right-left+1,height=bottom-top+1;
    if((width===w && height===h) || width<w*.75 || height<h*.75)return canvas;
    const sheet=document.createElement('canvas');
    sheet.width=width;sheet.height=height;
    sheet.getContext('2d').drawImage(canvas,left,top,width,height,0,0,width,height);
    canvas.width=canvas.height=0;
    return sheet;
  }
  function fitSpread(data) {
    const book=byId('rbookDesk').firstElementChild;
    if(!book||!data.visible)return;
    const [first,last]=data.visible;
    const left=data.ratios.get(first),right=data.ratios.get(last);
    if(!left&&!right)return;
    book.style.setProperty('--verso',left||right);
    book.style.setProperty('--recto',right||left);
  }
  async function draw(data, frame, n, hd = false) {
    if (!n || n > data.doc.numPages || data.tasks.has(frame) || frame.querySelector('canvas')) return;
    data.tasks.set(frame, null);
    frame.dataset.label = 'Po ngarkohet…';
    let page, task;
    const needed = () => frame.isConnected && data.tasks.has(frame);
    try {
      page = await data.doc.getPage(n);
      if (!needed()) return;
      const box = page.getViewport({scale:1});
      const pixels = hd ? 8000000 : 2100000;
      const width = hd ? 2500 : Math.max(960, Math.min(1500, (frame.clientWidth || 600) * devicePixelRatio));
      const scale = Math.min(width / box.width, Math.sqrt(pixels / (box.width * box.height)));
      const viewport = page.getViewport({scale});
      const canvas = document.createElement('canvas');
      canvas.width = Math.ceil(viewport.width);
      canvas.height = Math.ceil(viewport.height);
      // Me canvas:null pdf.js përdor kontekstin tonë, që hapësira rreth skanimit të mbetet e tejdukshme për paper().
      task = page.render({canvas:null,canvasContext: canvas.getContext('2d',{willReadFrequently:true}),viewport,background:'rgba(0,0,0,0)'});
      data.tasks.set(frame,task);
      await task.promise;
      if (needed() && data.tasks.get(frame) === task) {
        const sheet=paper(canvas);
        sheet.setAttribute('aria-label','Faqja ' + n);
        const ratio=sheet.width/sheet.height;
        if(frame.dataset.p){
          data.ratios.set(n,ratio);
          if(data.visible.includes(n))fitSpread(data);
        }else if(!hd)frame.style.aspectRatio=String(ratio);
        delete frame.dataset.label;
        frame.prepend(sheet);
      }
    } catch (e) {
      if (needed() && e.name !== 'RenderingCancelledException') frame.dataset.label = 'Faqja nuk u lexua';
    } finally {
      if (data.tasks.get(frame) === (task || null)) data.tasks.delete(frame);
      page?.cleanup();
    }
  }
  function build(rb) {
    const desk = byId('rbookDesk');
    for (const frame of desk.querySelectorAll('[data-p]')) clear(rb.data,frame);
    desk.replaceChildren();
    const book = element('div',rb.single?'rbook__single':'rbook__book',desk);
    if (!rb.single) element('div','rbook__spine',book);
    sync(rb);
  }
  function sync(rb) {
    const data=rb.data, count=data.doc.numPages;
    const book=byId('rbookDesk').firstElementChild;
    const mobile=rb.single, stop=mobile?count:Math.floor(count/2);
    rb.spread=Math.min(rb.spread,Math.floor(count/2));
    const cursor=mobile?rb.page:rb.spread;
    const first=mobile?rb.page:Math.max(1,2*cursor);
    const last=mobile?rb.page:Math.min(count,2*cursor+1);
    data.visible=[first,last];
    fitSpread(data);
    if (rb.page<first || rb.page>last) rb.page=first;
    book.dataset.pos=mobile?'open':cursor===0?'front':first===last?'back':'open';
    byId('rbookPrev').disabled=cursor===(mobile?1:0);
    byId('rbookNext').disabled=cursor===stop;
    byId('rbookPageLbl').textContent=(first===last?'Faqja '+first:'Faqet '+first+'–'+last)+' / '+count;
    Object.assign(byId('rbookRange'),{min:mobile?1:0,max:stop,value:cursor});
    byId('rbookCap').textContent='';
    // Numri i fletëve në DOM nuk varet nga madhësia e librit.
    const low=Math.max(mobile?1:0,cursor-(mobile?1:2));
    const high=Math.min(mobile?count:Math.ceil(count/2)-1,cursor+1);
    for (const leaf of book.querySelectorAll('[data-leaf]')) {
      if (+leaf.dataset.leaf>=low && +leaf.dataset.leaf<=high) continue;
      for(const face of leaf.querySelectorAll('[data-p]')) clear(data,face);
      if(mobile)clear(data,leaf);
      leaf.remove();
    }
    const indices=Array.from({length:high-low+1},(_,i)=>low+i).sort((a,b)=>Math.abs(a-cursor)-Math.abs(b-cursor));
    for(const i of indices) {
      let leaf=book.querySelector('[data-leaf="'+i+'"]');
      const past=i<cursor;
      if (!leaf) {
        leaf=element('div',mobile?'rbook__spage':'rbook__leaf',book);
        leaf.dataset.leaf=i;
        for (const n of mobile?[i]:[2*i+1,2*i+2]) {
          if (n>count) break;
          const face=mobile?leaf:element('div','rbook__face rbook__face--'+(n%2?'front':'back'),leaf);
          face.dataset.p=n;
          element('span','rbook__num',face,String(n));
          draw(data,face,n);
        }
      }
      const flipped=mobile?'past':'flipped';
      const turning=leaf.classList.contains(flipped)!==past;
      leaf.classList.toggle(flipped,past);
      leaf.style.zIndex=mobile?10+cursor-i:turning?20:10-Math.abs(i-cursor);
    }
    clearTimeout(rb.zTimer);
    rb.zTimer=setTimeout(()=>{
      if (!mobile && book.isConnected) for (const leaf of book.querySelectorAll('[data-leaf]')) leaf.style.zIndex=10-Math.abs(+leaf.dataset.leaf-cursor);
    },810);
  }
  function scroll(rb) {
    const data=rb.data, root=byId('rbookScroll');
    if (data.observer) return;
    data.observer=new IntersectionObserver(entries=>{
      for(const {target,isIntersecting} of entries){
        if(isIntersecting)draw(data,target,+target.dataset.rbzoom);
        else clear(data,target);
      }
    },{root,rootMargin:'600px'});
    const fragment=document.createDocumentFragment();
    for(let n=1;n<=data.doc.numPages;n++){
      const row=element('article','rbook__sitem',fragment);
      const frame=element('button','rbook__sframe',row);
      frame.dataset.rbzoom=n;
      frame.setAttribute('aria-label','Zmadho faqen '+n);
      element('b','rbook__scap',row,'Faqja '+n);
      data.observer.observe(frame);
    }
    root.replaceChildren(fragment);
    root.scrollTop=0;
  }
  function zoom(rb,n) {
    const count=rb.data.doc.numPages;
    rb.zoomPage=Math.min(count,Math.max(1,n));
    byId('rbookZoomLbl').textContent='Faqja '+rb.zoomPage+' / '+count;
    byId('rbookZoomPrev').disabled=rb.zoomPage===1;
    byId('rbookZoomNext').disabled=rb.zoomPage===count;
    const body=byId('rbookZoomBody');
    if(body.firstElementChild)clear(rb.data,body.firstElementChild);
    body.replaceChildren();
    byId('rbookZoom').hidden=false;
    body.scrollTo(0,0);
    draw(rb.data,element('div','scan-zoom',body),rb.zoomPage,true);
  }
  window.VKScans={open,close,build,sync,scroll,zoom};
})();

