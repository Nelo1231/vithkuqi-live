/* === assets/js/libra.js === */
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
      task = page.render({canvasContext: canvas.getContext('2d',{willReadFrequently:true}),viewport,background:'rgba(0,0,0,0)'});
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
;
/* === assets/js/trashegimi.js === */
// Dëshmi të marra nga koleksioni vendor. Nuk përfshihen të dhënat private të pemëve.
(() => {
 const D=window.VK_DATA;
 D.words??=[
  ['Krua','Vend ku del ose mblidhet uji i një burimi për të pirë.','Kroi i Nastos','Grekasi','Kroi i Nastos · arkivi fotografik'],
  ['Lëmë','Shesh i rrafshët ku shihej drithi pas korrjes.','Lëmi i Kolacit','Grekasi','Vangjush Mio · fotografi, 1930'],
  ['Goricë','Kodër e vogël.','Gorica e Fshatit','Grekasi','Gorica e fshatit dhe kryqi mbi Grekas · arkivi fotografik'],
  ['Qimitir','Vend ku ruheshin eshtrat e të ndjerëve.','Qimitiri në kishëzën e Anargjendëve','Kisha e Anargjendëve Kozma dhe Damian','Broshura e Manastirit të Apostujve'],
  ['Hajat','Hapësirë e mbuluar dhe e hapur nga njëra anë.','Hajat me kolona prej guri','Manastiri i Apostujve Pjetër dhe Pavël','Broshura e Manastirit të Apostujve'],
  ['Dërstilë','Mjet tradicional ku punohej e ngjishej pëlhura e leshtë me fuqinë e ujit.','Mulliri i fshatit dhe dërstila','Manastiri i Apostujve Pjetër dhe Pavël','Broshura e Manastirit të Apostujve'],
  ['Konak','Ndërtesë për strehimin e mysafirëve ose të banorëve të manastirit.','Konakët e manastirit','Manastiri i Apostujve Pjetër dhe Pavël','Broshura e Manastirit të Apostujve']
 ].map(([title,body,example,place,source],i)=>({id:'fj-'+i,title,body,example,place,source}));
 D.diaspora??=[
  ['Venedik','Itali',45.44,12.33,'Shek. XVIII','Haxhi Athanas Bimara','Puna në doganat e Venedikut dhe kontributi për manastirin e Apostujve.','fg-bimara','Borisht'],
  ['Brailë','Rumani',45.27,27.97,'Shek. XIX','Naum Veqilharxhi','Në Brailë punoi si jurist dhe mori pjesë në jetën e bashkësisë shqiptare.','fg-naum','Bredhas'],
  ['Shibin el-Kom','Egjipt',30.55,31.01,'1881','Spiro Risto Dine','Themeloi degën egjiptiane të Shoqërisë së të Shtypurit Shkronja Shqip.','fg-dine',''],
  ['Manastir','Maqedoni e Veriut',41.03,21.33,'1908','Grigor Cilka','Nga Vithkuqi u shpërngul në Manastir. Mori pjesë në kongresin për alfabetin shqip.','fg-grigor-cilka',''],
  ['Nju Jork','SHBA',40.71,-74.01,'1938','Stavri Duni','Familja u bashkua në SHBA më 1938. Stavri punoi si jurist në Nju Jork.','fg-dune','']
 ].map(([city,country,lat,lon,year,title,body,figure,place],i)=>({id:'di-'+i,city,country,lat,lon,year,title,body,figure,place}));
 D.museum??=[];
 D.links??=[];
})();
;
/* === assets/atlas/vendet.js === */
// Gjeneruar nga tools/pikat.cjs
window.VITHKUQ={"points":[{"name":"Qyran","id":"lagje-qyran","cat":"Lagje","period":"old","xy":[20.5971,40.528],"history":"Lagjja shtrihej në perëndim të Urës së Zotos, rrëzë kodrës së Shën Pjetrit. Pozicioni në hartë është orientues.","osm":"","slug":""},{"name":"Palaja","id":"lagje-palaja","cat":"Lagje","period":"old","xy":[20.5963,40.5204],"history":"Lagjja shtrihej në lindje të Saraqit, pranë Bregut të Çupave dhe poshtë pyllit të Shën Kollit. Pozicioni në hartë është orientues.","osm":"","slug":""},{"name":"Bredhas","cat":"Lagje","u":5392,"v":2813,"osm":"","slug":"","xy":[20.5721597,40.5351117]},{"name":"Kanellat","cat":"Toponime","u":4722,"v":3914,"osm":"","slug":"","xy":[20.5706538,40.5332776]},{"name":"Matrënga","cat":"Toponime","u":8098,"v":3962,"osm":"","slug":"","xy":[20.5781098,40.5331108]},{"name":"Nano","cat":"Lagje","u":14902,"v":3501,"osm":"","slug":"","xy":[20.5931536,40.5337116]},{"name":"Borisht","cat":"Lagje","u":18278,"v":3279,"osm":"","slug":"","xy":[20.6006158,40.5339976]},{"name":"Lias","cat":"Lagje","u":6506,"v":4919,"osm":"","slug":"","xy":[20.574571,40.5315417]},{"name":"Tatac","cat":"Lagje","u":9492,"v":4638,"osm":"","slug":"","xy":[20.5811752,40.5319383]},{"name":"Matkas","cat":"Lagje","u":5057,"v":6415,"osm":"","slug":"","xy":[20.5713373,40.5290635]},{"name":"Stratanj","cat":"Lagje","u":5901,"v":6996,"osm":"","slug":"","xy":[20.5731884,40.528066]},{"name":"Caushkat","cat":"Toponime","u":6990,"v":7229,"osm":"","slug":"","xy":[20.5755895,40.5276457]},{"name":"Turkat","cat":"Toponime","u":7667,"v":7522,"osm":"","slug":"","xy":[20.5770769,40.5271355]},{"name":"Grekas (Krekas)","cat":"Lagje","u":9923,"v":7780,"osm":"","slug":"","xy":[20.5820557,40.5266452]},{"name":"Skënderas","cat":"Lagje","u":15645,"v":6864,"osm":"","slug":"","xy":[20.5947167,40.5280383]},{"name":"Kushtanjkat","cat":"Lagje","u":15944,"v":7379,"osm":"","slug":"","xy":[20.5953661,40.5271654]},{"name":"Shore","cat":"Lagje","u":4489,"v":7780,"osm":"","slug":"","xy":[20.5700502,40.5267841]},{"name":"Gjik Zaode","cat":"Toponime","u":6200,"v":7828,"osm":"","slug":"","xy":[20.5738306,40.5266598]},{"name":"Kaplëkurë","cat":"Lagje","u":7218,"v":8127,"osm":"","slug":"","xy":[20.5760715,40.5261308]},{"name":"Cicpemë","cat":"Toponime","u":8223,"v":8187,"osm":"","slug":"","xy":[20.5782914,40.5260045]},{"name":"Kallogjerkas","cat":"Lagje","u":12012,"v":7714,"osm":"","slug":"","xy":[20.5866717,40.5267025]},{"name":"Palasë","cat":"Toponime","u":17219,"v":7840,"osm":"","slug":"","xy":[20.5981719,40.5263581]},{"name":"Rusas","cat":"Lagje","u":14645,"v":9186,"osm":"","slug":"","xy":[20.5924558,40.5241601]},{"name":"Kovaças","cat":"Lagje","u":15585,"v":9641,"osm":"","slug":"","xy":[20.5945213,40.5233715]},{"name":"Janolli","cat":"Lagje","u":10605,"v":9677,"osm":"","slug":"","xy":[20.5835199,40.5234384]},{"name":"Dukas","cat":"Lagje","u":11419,"v":9880,"osm":"","slug":"","xy":[20.5853134,40.5230755]},{"name":"Miroçkas","cat":"Toponime","u":15106,"v":10844,"osm":"","slug":"","xy":[20.5934362,40.5213614]},{"name":"Budere","cat":"Toponime","u":16213,"v":11017,"osm":"","slug":"","xy":[20.5958783,40.5210413]},{"name":"Melas","cat":"Lagje","u":12808,"v":11640,"osm":"","slug":"","xy":[20.5883409,40.520082]},{"name":"Saraq","cat":"Lagje","u":13101,"v":12112,"osm":"","slug":"","xy":[20.588978,40.5192797]},{"name":"Miçuç","cat":"Lagje","u":13664,"v":13698,"osm":"","slug":"","xy":[20.5901848,40.5165991]},{"name":"Xhajmas","cat":"Lagje","u":15028,"v":13902,"osm":"","slug":"","xy":[20.5931948,40.5162222]},{"name":"Arra e thatë","cat":"Toponime","u":14250,"v":14512,"osm":"","slug":"","xy":[20.5914621,40.5152158]},{"name":"Makërza","cat":"Toponime","u":18344,"v":14889,"osm":"","slug":"","xy":[20.6004973,40.5144774]},{"name":"Kisha e Shën Kostandinit dhe Shën Helenës","cat":"Kisha","u":10922,"v":3202,"osm":"1350368622","slug":"","xy":[20.5843679,40.5343164],"check":[20.5843917,40.5344544]},{"name":"Kisha e Shën Athanasit","cat":"Kisha","u":17021,"v":3291,"osm":"","slug":"","xy":[20.597839,40.5340096]},{"name":"Kisha e Ungjillëzimit","cat":"Kisha","u":9301,"v":4039,"osm":"1350368811","slug":"ungjillezimi","xy":[20.5807657,40.5329493],"check":[20.580575,40.5329204]},{"name":"Kisha e Shën Minait","cat":"Kisha","u":7296,"v":4321,"osm":"","slug":"shen-minai","xy":[20.5763299,40.5325276]},{"name":"Kisha e Anargjendëve Kozma dhe Damian","cat":"Kisha","u":18140,"v":4913,"osm":"226131802","slug":"anargjendet","xy":[20.6002746,40.5312544],"check":[20.5997657,40.5311812]},{"name":"Kisha e Shën Gjergjit","cat":"Kisha","u":12742,"v":6780,"osm":"226131800","slug":"shen-gjergji","xy":[20.588306,40.5282533],"check":[20.5883599,40.5282086]},{"name":"Kisha e Kryeengjëjve Mikael dhe Gabriel","cat":"Kisha","u":8092,"v":7223,"osm":"741340380","slug":"kryeengjejt","xy":[20.5780225,40.5276277],"check":[20.5781671,40.5275396]},{"name":"Kisha e Shën Marisë","cat":"Kisha","u":15788,"v":8917,"osm":"546124431","slug":"shen-maria","xy":[20.5949873,40.5245837],"check":[20.59483,40.5246472]},{"name":"Kisha e Shën Nikodhimit","cat":"Kisha","u":12437,"v":9832,"osm":"1187893201","slug":"shen-nikodhimi","xy":[20.5875622,40.52313],"check":[20.5875769,40.5231791]},{"name":"Kisha e Shën Parashqevisë","cat":"Kisha","u":12760,"v":10257,"osm":"","slug":"","xy":[20.5882666,40.5224074]},{"name":"Manastiri i Apostujve Pjetër dhe Pavël","cat":"Manastire","u":17644,"v":4889,"osm":"226131803","slug":"apostujt-pjeter-pavel","xy":[20.5991777,40.5313073],"check":[20.5992886,40.5312183]},{"name":"Manastiri i Shën Nikollës","cat":"Manastire","u":17296,"v":10521,"osm":"","slug":"shen-nikolla","xy":[20.5982828,40.5218487]},{"name":"Kroi i Borishtit","cat":"Kroje","u":18445,"v":2585,"osm":"","slug":"","xy":[20.6010018,40.5351604]},{"name":"Kroi i Shën Marisë","cat":"Kroje","u":6260,"v":4494,"osm":"","slug":"","xy":[20.5740386,40.5322623]},{"name":"Kroi i Dhosit","cat":"Kroje","u":5751,"v":5386,"osm":"","slug":"","xy":[20.5728945,40.5307762]},{"name":"Kroi i Kitallarëve","cat":"Kroje","u":10438,"v":7528,"osm":"","slug":"","xy":[20.5831985,40.5270546]},{"name":"Burimi i Fejasit","cat":"Kroje","u":4130,"v":8414,"osm":"","slug":"","xy":[20.5692425,40.5257268]},{"name":"Burimi i Kol’ Shores","cat":"Kroje","u":4453,"v":8390,"osm":"","slug":"","xy":[20.569957,40.5257588]},{"name":"Kroi i Palit","cat":"Kroje","u":2053,"v":8761,"osm":"","slug":"","xy":[20.5646466,40.5251963]},{"name":"Nasto Kroi","cat":"Kroje","u":9929,"v":8193,"osm":"","slug":"","xy":[20.5820595,40.5259508]},{"name":"Kroi i Madh","cat":"Kroje","u":14537,"v":10999,"osm":"","slug":"","xy":[20.5921766,40.5211144]},{"name":"Kroi i Gurit","cat":"Kroje","u":13975,"v":11646,"osm":"","slug":"","xy":[20.590919,40.5200421]},{"name":"Kroi i Kurtiqit","cat":"Kroje","u":13729,"v":12082,"osm":"","slug":"","xy":[20.590367,40.519314]},{"name":"Kroi i Blushit","cat":"Kroje","u":5518,"v":12603,"osm":"","slug":"","xy":[20.5722147,40.5186485]},{"name":"Kroi i Vashës","cat":"Kroje","u":7936,"v":12813,"osm":"","slug":"","xy":[20.5775516,40.5182346]},{"name":"Kroi i Turmëzës","cat":"Kroje","u":1730,"v":12968,"osm":"","slug":"","xy":[20.5638369,40.5181316]},{"name":"Kroi i Miçuçit","cat":"Kroje","u":13245,"v":13417,"osm":"","slug":"","xy":[20.5892657,40.5170827]},{"name":"Kroi i Arrës së thatë","cat":"Kroje","u":14250,"v":13872,"osm":"","slug":"","xy":[20.5914766,40.5162924]},{"name":"Kroi i Shqeve","cat":"Kroje","u":4363,"v":14195,"osm":"","slug":"","xy":[20.5696267,40.5160018]},{"name":"Kroi i Skivanit","cat":"Kroje","u":16309,"v":14351,"osm":"","slug":"","xy":[20.5960141,40.5154349]},{"name":"Ura e Liasit","cat":"Ura","u":7792,"v":4249,"osm":"","slug":"","xy":[20.577429,40.5326357]},{"name":"Ura e Tatacit","cat":"Ura","u":9588,"v":5302,"osm":"","slug":"","xy":[20.5813716,40.530819]},{"name":"Ura e Qenit","cat":"Ura","u":12544,"v":4973,"osm":"","slug":"","xy":[20.5879107,40.5312968]},{"name":"Ura e Zotos","cat":"Ura","u":17099,"v":7074,"osm":"","slug":"","xy":[20.5979248,40.527649]},{"name":"Ura e Çërmëçit","cat":"Ura","u":5775,"v":7229,"osm":"","slug":"","xy":[20.5729054,40.5276768]},{"name":"Ura e Evgjit","cat":"Ura","u":13634,"v":10814,"osm":"","slug":"","xy":[20.5901843,40.5214494]},{"name":"Ura e Llambit","cat":"Ura","u":14322,"v":11400,"osm":"","slug":"","xy":[20.5916915,40.5204458]},{"name":"Çingasi","cat":"Toponime","u":1538,"v":1921,"osm":"","slug":"","xy":[20.563665,40.5367093]},{"name":"Skiraven","cat":"Toponime","u":6613,"v":1466,"osm":"","slug":"","xy":[20.5748875,40.5373442]},{"name":"Shën Kolik","cat":"Toponime","u":8594,"v":1670,"osm":"","slug":"","xy":[20.5792594,40.5369515]},{"name":"Qafa e Ujkut","cat":"Toponime","u":16584,"v":1610,"osm":"","slug":"","xy":[20.596912,40.5368479]},{"name":"Qafa e Bredhit","cat":"Toponime","u":4782,"v":2603,"osm":"","slug":"","xy":[20.5708158,40.5354794]},{"name":"Shkëmbi i Pëllumbit","cat":"Toponime","u":6200,"v":2771,"osm":"","slug":"","xy":[20.5739456,40.5351615]},{"name":"Stena","cat":"Toponime","u":6727,"v":2968,"osm":"","slug":"","xy":[20.5751046,40.534816]},{"name":"Mali i Kushgjinit","cat":"Toponime","u":8654,"v":2579,"osm":"","slug":"","xy":[20.5793709,40.5354207]},{"name":"Drrasa","cat":"Toponime","u":13370,"v":3082,"osm":"","slug":"","xy":[20.5897784,40.534455]},{"name":"Ara e madhe","cat":"Toponime","u":3699,"v":3621,"osm":"","slug":"","xy":[20.5683995,40.5337967]},{"name":"Kanionet e Osumit (Dobërdoli)","cat":"Toponime","u":6631,"v":3357,"osm":"","slug":"","xy":[20.5748842,40.5341645]},{"name":"Faqja e Panjës","cat":"Toponime","u":988,"v":4883,"osm":"","slug":"","xy":[20.5623812,40.5317431]},{"name":"Mëlleza","cat":"Toponime","u":4758,"v":5488,"osm":"","slug":"","xy":[20.5706973,40.5306306]},{"name":"Kocfugë","cat":"Toponime","u":3753,"v":5739,"osm":"","slug":"","xy":[20.5684703,40.5302337]},{"name":"Bramkë","cat":"Toponime","u":16004,"v":5308,"osm":"","slug":"","xy":[20.5955454,40.530645]},{"name":"Korja e Fis","cat":"Toponime","u":13861,"v":6176,"osm":"","slug":"","xy":[20.5907922,40.5292409]},{"name":"Gobanec","cat":"Toponime","u":10120,"v":7091,"osm":"","slug":"","xy":[20.5825077,40.5277971]},{"name":"Sheshi i Gjonkave","cat":"Toponime","u":1813,"v":7223,"osm":"","slug":"","xy":[20.5641527,40.5277881]},{"name":"Çërmëçi","cat":"Toponime","u":5506,"v":7223,"osm":"","slug":"","xy":[20.5723106,40.5276937]},{"name":"Batani","cat":"Toponime","u":5285,"v":7756,"osm":"","slug":"","xy":[20.5718093,40.526804]},{"name":"Gurët e pishës","cat":"Toponime","u":8445,"v":7708,"osm":"","slug":"","xy":[20.5787915,40.5268037]},{"name":"Qafa","cat":"Toponime","u":9025,"v":7941,"osm":"","slug":"","xy":[20.5800687,40.5263965]},{"name":"Mali i Drenjës","cat":"Toponime","u":19152,"v":7630,"osm":"","slug":"","xy":[20.6024473,40.5266608]},{"name":"Depoja","cat":"Toponime","u":8600,"v":8360,"osm":"","slug":"","xy":[20.5791205,40.5257031]},{"name":"Konakët","cat":"Toponime","u":15770,"v":8312,"osm":"","slug":"","xy":[20.5949614,40.5256003]},{"name":"Sheshi i Dhimës","cat":"Toponime","u":13646,"v":8486,"osm":"","slug":"","xy":[20.5902637,40.5253628]},{"name":"Grehot","cat":"Toponime","u":1574,"v":8707,"osm":"","slug":"","xy":[20.56359,40.5252991]},{"name":"Gorica e Shores","cat":"Toponime","u":4160,"v":8929,"osm":"","slug":"","xy":[20.5692969,40.5248608]},{"name":"Tolabë","cat":"Toponime","u":7385,"v":8635,"osm":"","slug":"","xy":[20.5764302,40.5252713]},{"name":"Fisevë","cat":"Toponime","u":6512,"v":8941,"osm":"","slug":"","xy":[20.5744928,40.5247805]},{"name":"Bregu i Xhoxhit","cat":"Toponime","u":11000,"v":9042,"osm":"","slug":"","xy":[20.5844069,40.5244947]},{"name":"Yqymeti","cat":"Toponime","u":12060,"v":9066,"osm":"","slug":"","xy":[20.5867467,40.5244274]},{"name":"Gjik Tat","cat":"Toponime","u":10150,"v":9186,"osm":"","slug":"","xy":[20.5825262,40.524275]},{"name":"Gorica e Fshatit","cat":"Toponime","u":8187,"v":9198,"osm":"","slug":"","xy":[20.5781891,40.5243051]},{"name":"Kapsal","cat":"Toponime","u":904,"v":9378,"osm":"","slug":"","xy":[20.5620939,40.5241894]},{"name":"Arat e Gjata","cat":"Toponime","u":16488,"v":9778,"osm":"","slug":"","xy":[20.5965147,40.523117]},{"name":"Mëm’ Shoqe","cat":"Toponime","u":6697,"v":10269,"osm":"","slug":"","xy":[20.5748725,40.5225422]},{"name":"Korbull","cat":"Toponime","u":7361,"v":10150,"osm":"","slug":"","xy":[20.5763428,40.5227265]},{"name":"Pusi","cat":"Toponime","u":9666,"v":10150,"osm":"","slug":"","xy":[20.5814333,40.5226676]},{"name":"Koria e Shën e Premtes","cat":"Toponime","u":11892,"v":10802,"osm":"","slug":"","xy":[20.586337,40.521514]},{"name":"Murrizi","cat":"Toponime","u":3824,"v":10981,"osm":"","slug":"","xy":[20.5685098,40.5214184]},{"name":"Gjoshtra","cat":"Toponime","u":5494,"v":11053,"osm":"","slug":"","xy":[20.5721971,40.521255]},{"name":"Gorica e Harit","cat":"Toponime","u":8199,"v":10981,"osm":"","slug":"","xy":[20.578175,40.5213065]},{"name":"Cilia","cat":"Lagje","u":10468,"v":11161,"osm":"","slug":"","xy":[20.583182,40.5209467]},{"name":"Liqer","cat":"Toponime","u":6015,"v":11514,"osm":"","slug":"","xy":[20.5733369,40.5204669]},{"name":"Pishët e Shën Kollit","cat":"Toponime","u":17560,"v":11508,"osm":"","slug":"","xy":[20.5988421,40.5201819]},{"name":"Gurishtat","cat":"Toponime","u":1155,"v":11867,"osm":"","slug":"","xy":[20.5625927,40.5199975]},{"name":"Shkëmbi i Maces","cat":"Toponime","u":10073,"v":12023,"osm":"","slug":"","xy":[20.5822898,40.519508]},{"name":"Bregu i Çupave","cat":"Toponime","u":15579,"v":11837,"osm":"","slug":"","xy":[20.5944582,40.5196792]},{"name":"Ara e Dhosit","cat":"Toponime","u":4405,"v":13016,"osm":"","slug":"","xy":[20.569746,40.5179828]},{"name":"Çorrë","cat":"Toponime","u":18655,"v":13225,"osm":"","slug":"","xy":[20.6012227,40.5172664]},{"name":"Xhango","cat":"Toponime","u":5440,"v":13860,"osm":"","slug":"","xy":[20.5720142,40.5165377]},{"name":"Fishkas","cat":"Toponime","u":2717,"v":14075,"osm":"","slug":"","xy":[20.5659934,40.5162451]},{"name":"Plirasi","cat":"Toponime","u":13017,"v":14051,"osm":"","slug":"","xy":[20.5887488,40.5160221]},{"name":"Brinja","cat":"Toponime","u":15938,"v":13812,"osm":"","slug":"","xy":[20.5952066,40.5163499]},{"name":"Skivan","cat":"Toponime","u":16512,"v":14710,"osm":"","slug":"","xy":[20.5964555,40.514826]},{"name":"Pylli i hapur","cat":"Toponime","u":4177,"v":14913,"osm":"","slug":"","xy":[20.5692005,40.5147992]},{"name":"Koria e Madhe","cat":"Toponime","u":6667,"v":14829,"osm":"","slug":"","xy":[20.5747027,40.5148764]},{"name":"Shtëpia e Naum Veqilharxhit","cat":"Objekte","u":5680,"v":2855,"osm":"","slug":"naum-veqilharxhi","xy":[20.5727934,40.5350339]},{"name":"HEC Vithkuq 1 & 2","cat":"Objekte","u":9145,"v":5141,"osm":"","slug":"","xy":[20.5803969,40.531102]},{"name":"HEC Vithkuq 3","cat":"Objekte","u":16159,"v":6637,"osm":"","slug":"","xy":[20.5958589,40.5284074]},{"name":"Varri i Pagëzimit","cat":"Objekte","u":8080,"v":7074,"osm":"","slug":"","xy":[20.5779994,40.5278795]},{"name":"Spitali","cat":"Objekte","u":12562,"v":8995,"osm":"","slug":"","xy":[20.587859,40.5245353]}],"villages":[{"name":"Vithkuq","xy":[20.582791,40.5245787]},{"name":"Trebickë","xy":[20.4721592,40.4507799]},{"name":"Çemericë","xy":[20.47515,40.5443859]},{"name":"Lubonjë","xy":[20.6150547,40.4717486]},{"name":"Leshnje","xy":[20.6142367,40.5268873]},{"name":"Treskë","xy":[20.5041185,40.4555903]},{"name":"Roshanj","xy":[20.6425801,40.4807999]},{"name":"Stratobërdh","xy":[20.5363389,40.4610747]},{"name":"Gjanç","xy":[20.6475815,40.5412014]},{"name":"Rehovë","xy":[20.6103399,40.488064]},{"name":"Shtyllë","xy":[20.5328242,40.5356757]},{"name":"Panarit","xy":[20.4674051,40.4847331]},{"name":"Grabockë","xy":[20.4448928,40.4616281]}]};
;
/* === assets/atlas/bota.js === */
// Natural Earth · 1:110m · naturalearthdata.com · public domain
window.VKWorld=[[[-59.57,-80.04],[-59.87,-80.55],[-60.16,-81.0],[-62.26,-80.86],[-64.49,-80.92],[-65.74,-80.59],[-65.74,-80.55],[-66.29,-80.26],[-64.04,-80.29],[-61.88,-80.39],[-61.14,-79.98],[-60.61,-79.63],[-59.57,-80.04]],[[-159.21,-79.5],[-161.13,-79.63],[-162.44,-79.28],[-163.03,-78.93],[-163.07,-78.87],[-163.71,-78.6],[-163.71,-78.6],[-163.11,-78.22],[-161.25,-78.38],[-160.25,-78.69],[-159.48,-79.05],[-159.21,-79.5]],[[-45.15,-78.05],[-43.92,-78.48],[-43.49,-79.09],[-43.37,-79.52],[-43.33,-80.03],[-44.88,-80.34],[-46.51,-80.59],[-48.39,-80.83],[-50.48,-81.03],[-52.85,-80.97],[-54.16,-80.63],[-53.99,-80.22],[-51.85,-79.95],[-50.99,-79.61],[-50.36,-79.18],[-49.91,-78.81],[-49.31,-78.46],[-48.66,-78.05],[-48.66,-78.05],[-48.15,-78.05],[-46.66,-77.83],[-45.15,-78.05]],[[-121.21,-73.5],[-119.92,-73.66],[-118.72,-73.48],[-119.29,-73.83],[-120.23,-74.09],[-121.62,-74.01],[-122.62,-73.66],[-122.62,-73.66],[-122.41,-73.32],[-121.21,-73.5]],[[-125.56,-73.48],[-124.03,-73.87],[-124.62,-73.83],[-125.91,-73.74],[-127.28,-73.46],[-127.28,-73.46],[-126.56,-73.25],[-125.56,-73.48]],[[-98.98,-71.93],[-97.88,-72.07],[-96.79,-71.95],[-96.2,-72.52],[-96.98,-72.44],[-98.2,-72.48],[-99.43,-72.44],[-100.78,-72.5],[-101.8,-72.31],[-102.33,-71.89],[-102.33,-71.89],[-101.7,-71.72],[-100.43,-71.85],[-98.98,-71.93]],[[-68.45,-70.96],[-68.33,-71.41],[-68.51,-71.8],[-68.78,-72.17],[-69.96,-72.31],[-71.08,-72.5],[-72.39,-72.48],[-71.9,-72.09],[-73.07,-72.23],[-74.19,-72.37],[-74.95,-72.07],[-75.01,-71.66],[-73.92,-71.27],[-73.92,-71.27],[-73.23,-71.15],[-72.07,-71.19],[-71.78,-70.68],[-71.72,-70.31],[-71.74,-69.51],[-71.17,-69.04],[-70.25,-68.88],[-69.72,-69.25],[-69.49,-69.62],[-69.06,-70.07],[-68.73,-70.51],[-68.45,-70.96]],[[-58.61,-64.15],[-59.05,-64.37],[-59.79,-64.21],[-60.61,-64.31],[-61.3,-64.54],[-62.02,-64.8],[-62.51,-65.09],[-62.65,-65.48],[-62.59,-65.86],[-62.12,-66.19],[-62.81,-66.43],[-63.75,-66.5],[-64.29,-66.84],[-64.88,-67.15],[-65.51,-67.58],[-65.67,-67.95],[-65.31,-68.37],[-64.78,-68.68],[-63.96,-68.91],[-63.2,-69.23],[-62.79,-69.62],[-62.57,-69.99],[-62.28,-70.38],[-61.81,-70.72],[-61.51,-71.09],[-61.38,-72.01],[-61.08,-72.38],[-61.0,-72.77],[-60.69,-73.17],[-60.83,-73.7],[-61.38,-74.11],[-61.96,-74.44],[-63.3,-74.58],[-63.75,-74.93],[-64.35,-75.26],[-65.86,-75.64],[-67.19,-75.79],[-68.45,-76.01],[-69.8,-76.22],[-70.6,-76.63],[-72.21,-76.67],[-73.97,-76.63],[-75.56,-76.71],[-77.24,-76.71],[-76.93,-77.1],[-75.4,-77.28],[-74.28,-77.56],[-73.66,-77.91],[-74.77,-78.22],[-76.5,-78.12],[-77.93,-78.38],[-77.98,-78.79],[-78.02,-79.18],[-76.85,-79.51],[-76.63,-79.89],[-75.36,-80.26],[-73.24,-80.42],[-71.44,-80.69],[-70.01,-81.0],[-68.19,-81.32],[-65.7,-81.47],[-63.26,-81.75],[-61.55,-82.04],[-59.69,-82.38],[-58.71,-82.85],[-58.22,-83.22],[-57.01,-82.87],[-55.36,-82.57],[-53.62,-82.26],[-51.54,-82.0],[-49.76,-81.73],[-47.27,-81.71],[-44.83,-81.85],[-42.81,-82.08],[-42.16,-81.65],[-40.77,-81.36],[-38.24,-81.34],[-36.27,-81.12],[-34.39,-80.91],[-32.31,-80.77],[-30.1,-80.59],[-28.55,-80.34],[-29.25,-79.99],[-29.69,-79.63],[-29.69,-79.26],[-31.62,-79.3],[-33.68,-79.46],[-35.64,-79.46],[-35.91,-79.08],[-35.78,-78.34],[-35.33,-78.12],[-33.9,-77.89],[-32.21,-77.65],[-31.0,-77.36],[-29.78,-77.07],[-28.88,-76.67],[-27.51,-76.5],[-26.16,-76.36],[-25.47,-76.28],[-23.93,-76.24],[-22.46,-76.11],[-21.22,-75.91],[-20.01,-75.67],[-18.91,-75.44],[-17.52,-75.13],[-16.64,-74.79],[-15.7,-74.5],[-15.41,-74.11],[-16.47,-73.87],[-16.11,-73.46],[-15.45,-73.15],[-14.41,-72.95],[-13.31,-72.72],[-12.29,-72.4],[-11.51,-72.01],[-11.02,-71.54],[-10.3,-71.27],[-9.1,-71.32],[-8.61,-71.66],[-7.42,-71.7],[-7.38,-71.32],[-6.87,-70.93],[-5.79,-71.03],[-5.54,-71.4],[-4.34,-71.46],[-3.05,-71.29],[-1.8,-71.17],[-0.66,-71.23],[-0.23,-71.64],[0.87,-71.3],[1.89,-71.13],[3.02,-70.99],[4.14,-70.85],[5.16,-70.62],[6.27,-70.46],[7.14,-70.25],[7.74,-69.89],[8.49,-70.15],[9.53,-70.01],[10.25,-70.48],[10.82,-70.83],[11.95,-70.64],[12.4,-70.25],[13.42,-69.97],[14.73,-70.03],[15.13,-70.4],[15.95,-70.03],[17.03,-69.91],[18.2,-69.87],[19.26,-69.89],[20.38,-70.01],[21.45,-70.07],[21.92,-70.4],[22.57,-70.7],[23.67,-70.52],[24.84,-70.48],[25.98,-70.48],[27.09,-70.46],[28.09,-70.32],[29.15,-70.21],[30.03,-69.93],[30.97,-69.76],[31.99,-69.66],[32.75,-69.38],[33.3,-68.84],[33.87,-68.5],[34.91,-68.66],[35.3,-69.01],[36.16,-69.25],[37.2,-69.17],[37.91,-69.52],[38.65,-69.78],[39.67,-69.54],[40.02,-69.11],[40.92,-68.93],[41.96,-68.6],[42.94,-68.46],[44.11,-68.27],[44.9,-68.05],[45.72,-67.82],[46.5,-67.6],[47.44,-67.72],[48.34,-67.37],[48.99,-67.09],[49.93,-67.11],[50.75,-66.88],[50.95,-66.52],[51.79,-66.25],[52.61,-66.05],[53.61,-65.9],[54.53,-65.82],[55.41,-65.88],[56.36,-65.97],[57.16,-66.25],[57.26,-66.68],[58.14,-67.01],[58.74,-67.29],[59.94,-67.41],[60.61,-67.68],[61.43,-67.95],[62.39,-68.01],[63.19,-67.82],[64.05,-67.41],[64.99,-67.62],[65.97,-67.74],[66.91,-67.86],[67.89,-67.93],[68.89,-67.93],[69.71,-68.97],[69.67,-69.23],[69.56,-69.68],[68.6,-69.93],[67.81,-70.31],[67.95,-70.7],[69.07,-70.68],[68.93,-71.07],[68.42,-71.44],[67.95,-71.85],[68.71,-72.17],[69.87,-72.26],[71.02,-72.09],[71.57,-71.7],[71.91,-71.32],[72.45,-71.01],[73.08,-70.72],[73.34,-70.36],[73.86,-69.87],[74.49,-69.78],[75.63,-69.74],[76.63,-69.62],[77.64,-69.46],[78.13,-69.07],[78.43,-68.7],[79.11,-68.33],[80.09,-68.07],[80.94,-67.88],[81.48,-67.54],[82.05,-67.37],[82.78,-67.21],[83.78,-67.31],[84.68,-67.21],[85.66,-67.09],[86.75,-67.15],[87.48,-66.88],[87.99,-66.21],[88.36,-66.48],[88.83,-66.95],[89.67,-67.15],[90.63,-67.23],[91.59,-67.11],[92.61,-67.19],[93.55,-67.21],[94.18,-67.11],[95.02,-67.17],[95.78,-67.39],[96.68,-67.25],[97.76,-67.25],[98.68,-67.11],[99.72,-67.25],[100.38,-66.92],[100.89,-66.58],[101.58,-66.31],[102.83,-65.56],[103.48,-65.7],[104.24,-65.97],[104.91,-66.33],[106.18,-66.93],[107.16,-66.95],[108.08,-66.95],[109.16,-66.84],[110.24,-66.7],[111.06,-66.43],[111.74,-66.13],[112.86,-66.09],[113.6,-65.88],[114.39,-66.07],[114.9,-66.39],[115.6,-66.7],[116.7,-66.66],[117.38,-66.92],[118.58,-67.17],[119.83,-67.27],[120.87,-67.19],[121.65,-66.88],[122.32,-66.56],[123.22,-66.48],[124.12,-66.62],[125.16,-66.72],[126.1,-66.56],[127.0,-66.56],[127.88,-66.66],[128.8,-66.76],[129.7,-66.58],[130.78,-66.43],[131.8,-66.39],[132.94,-66.39],[133.86,-66.29],[134.76,-66.21],[135.03,-65.72],[135.07,-65.31],[135.7,-65.58],[135.87,-66.03],[136.21,-66.45],[136.62,-66.78],[137.46,-66.95],[138.6,-66.9],[139.91,-66.88],[140.81,-66.82],[142.12,-66.82],[143.06,-66.8],[144.37,-66.84],[145.49,-66.92],[146.2,-67.23],[146.0,-67.6],[146.65,-67.9],[147.72,-68.13],[148.84,-68.39],[150.13,-68.56],[151.48,-68.72],[152.5,-68.87],[153.64,-68.89],[154.28,-68.56],[155.17,-68.84],[155.93,-69.15],[156.81,-69.38],[158.03,-69.48],[159.18,-69.6],[159.67,-69.99],[160.81,-70.23],[161.57,-70.58],[162.69,-70.74],[163.84,-70.72],[164.92,-70.78],[166.11,-70.76],[167.31,-70.83],[168.43,-70.97],[169.46,-71.21],[170.5,-71.4],[171.21,-71.7],[171.09,-72.09],[170.56,-72.44],[170.11,-72.89],[169.76,-73.24],[169.29,-73.66],[167.98,-73.81],[167.39,-74.17],[166.09,-74.38],[165.64,-74.77],[164.96,-75.15],[164.23,-75.46],[163.82,-75.87],[163.57,-76.24],[163.47,-76.69],[163.49,-77.07],[164.06,-77.46],[164.27,-77.83],[164.74,-78.18],[166.6,-78.32],[167.0,-78.75],[165.19,-78.91],[163.67,-79.12],[161.77,-79.16],[160.92,-79.73],[160.75,-80.2],[160.32,-80.57],[159.79,-80.95],[161.12,-81.28],[161.63,-81.69],[162.49,-82.06],[163.71,-82.4],[165.1,-82.71],[166.6,-83.02],[168.9,-83.34],[169.4,-83.83],[172.28,-84.04],[172.48,-84.12],[173.22,-84.41],[175.99,-84.16],[178.28,-84.47],[180,-84.71],[180,-90],[-180,-90],[-180,-84.71],[-179.94,-84.72],[-179.06,-84.14],[-177.26,-84.45],[-177.14,-84.42],[-176.86,-84.33],[-176.52,-84.23],[-176.23,-84.14],[-176.08,-84.1],[-175.93,-84.1],[-175.83,-84.12],[-174.38,-84.53],[-173.12,-84.12],[-172.89,-84.06],[-169.95,-83.88],[-169.0,-84.12],[-168.53,-84.24],[-167.02,-84.57],[-164.18,-84.83],[-161.93,-85.14],[-158.07,-85.37],[-155.19,-85.1],[-150.94,-85.3],[-148.53,-85.61],[-145.89,-85.32],[-143.11,-85.04],[-142.89,-84.57],[-146.83,-84.53],[-150.06,-84.3],[-150.9,-83.9],[-153.59,-83.69],[-153.41,-83.24],[-153.04,-82.83],[-152.67,-82.45],[-152.86,-82.04],[-154.53,-81.77],[-155.29,-81.42],[-156.84,-81.1],[-154.41,-81.16],[-152.1,-81.0],[-150.65,-81.34],[-148.87,-81.04],[-147.22,-80.67],[-146.42,-80.34],[-146.77,-79.93],[-148.06,-79.65],[-149.53,-79.36],[-151.59,-79.3],[-153.39,-79.16],[-155.33,-79.06],[-155.98,-78.69],[-157.27,-78.38],[-158.05,-78.03],[-158.37,-76.89],[-157.88,-76.99],[-156.97,-77.3],[-155.33,-77.2],[-153.74,-77.07],[-152.92,-77.5],[-151.33,-77.4],[-150.0,-77.18],[-148.75,-76.91],[-147.61,-76.58],[-146.1,-76.48],[-146.14,-76.11],[-146.5,-75.73],[-146.2,-75.38],[-144.91,-75.2],[-144.32,-75.54],[-142.79,-75.34],[-141.64,-75.09],[-140.21,-75.07],[-138.86,-74.97],[-137.51,-74.73],[-136.43,-74.52],[-135.21,-74.3],[-134.43,-74.36],[-133.75,-74.44],[-132.26,-74.3],[-130.93,-74.48],[-129.55,-74.46],[-128.24,-74.32],[-126.89,-74.42],[-125.4,-74.52],[-124.01,-74.48],[-122.56,-74.5],[-121.07,-74.52],[-119.7,-74.48],[-118.68,-74.19],[-117.47,-74.03],[-116.22,-74.24],[-115.02,-74.07],[-113.94,-73.71],[-113.3,-74.03],[-112.95,-74.38],[-112.3,-74.71],[-111.26,-74.42],[-110.07,-74.79],[-108.71,-74.91],[-107.56,-75.18],[-106.15,-75.13],[-104.88,-74.95],[-103.37,-74.99],[-102.02,-75.13],[-100.65,-75.3],[-100.12,-74.87],[-100.76,-74.54],[-101.25,-74.19],[-102.55,-74.11],[-103.11,-73.73],[-103.33,-73.36],[-103.68,-72.62],[-102.92,-72.75],[-101.61,-72.81],[-100.31,-72.75],[-99.14,-72.91],[-98.12,-73.21],[-97.69,-73.56],[-96.34,-73.62],[-95.04,-73.48],[-93.67,-73.28],[-92.44,-73.17],[-91.42,-73.4],[-90.09,-73.32],[-89.23,-72.56],[-88.42,-73.01],[-87.27,-73.19],[-86.01,-73.09],[-85.19,-73.48],[-83.88,-73.52],[-82.67,-73.64],[-81.47,-73.85],[-80.69,-73.48],[-80.3,-73.13],[-79.3,-73.52],[-77.93,-73.42],[-76.91,-73.64],[-76.22,-73.97],[-74.89,-73.87],[-73.85,-73.66],[-72.83,-73.4],[-71.62,-73.26],[-70.21,-73.15],[-68.94,-73.01],[-67.96,-72.79],[-67.37,-72.48],[-67.13,-72.05],[-67.25,-71.64],[-67.56,-71.25],[-67.92,-70.85],[-68.23,-70.46],[-68.49,-70.11],[-68.54,-69.72],[-68.45,-69.33],[-67.98,-68.95],[-67.58,-68.54],[-67.43,-68.15],[-67.62,-67.72],[-67.74,-67.33],[-67.25,-66.88],[-66.7,-66.58],[-66.06,-66.21],[-65.37,-65.9],[-64.57,-65.6],[-64.18,-65.17],[-63.63,-64.9],[-63.0,-64.64],[-62.04,-64.58],[-61.41,-64.27],[-60.71,-64.07],[-59.89,-63.96],[-59.16,-63.7],[-58.59,-63.39],[-57.81,-63.27],[-57.22,-63.53],[-57.6,-63.86],[-58.61,-64.15]],[[-67.75,-53.85],[-66.45,-54.45],[-65.05,-54.7],[-65.5,-55.2],[-66.45,-55.25],[-66.96,-54.9],[-67.29,-55.3],[-68.15,-55.61],[-69.23,-55.5],[-69.96,-55.2],[-71.01,-55.05],[-72.26,-54.5],[-73.29,-53.96],[-74.66,-52.84],[-73.84,-53.05],[-72.43,-53.72],[-71.11,-54.07],[-70.59,-53.62],[-70.27,-52.93],[-69.35,-52.52],[-68.63,-52.64],[-68.63,-52.64],[-68.25,-53.1],[-67.75,-53.85]],[[-58.55,-51.1],[-57.75,-51.55],[-58.05,-51.9],[-59.4,-52.2],[-59.85,-51.85],[-60.7,-52.3],[-61.2,-51.85],[-60,-51.25],[-59.15,-51.5],[-58.55,-51.1]],[[70.28,-49.71],[68.75,-49.77],[68.72,-49.24],[68.87,-48.83],[68.94,-48.62],[69.58,-48.94],[70.53,-49.06],[70.56,-49.26],[70.28,-49.71]],[[145.4,-40.79],[146.36,-41.14],[146.91,-41.0],[147.69,-40.81],[148.29,-40.88],[148.36,-42.06],[148.02,-42.41],[147.91,-43.21],[147.56,-42.94],[146.87,-43.63],[146.66,-43.58],[146.05,-43.55],[145.43,-42.69],[145.3,-42.03],[144.72,-41.16],[144.74,-40.7],[145.4,-40.79]],[[173.02,-40.92],[173.25,-41.33],[173.96,-40.93],[174.25,-41.35],[174.25,-41.77],[173.88,-42.23],[173.22,-42.97],[172.71,-43.37],[173.08,-43.85],[172.31,-43.87],[171.45,-44.24],[171.19,-44.9],[170.62,-45.91],[169.83,-46.36],[169.33,-46.64],[168.41,-46.62],[167.76,-46.29],[166.68,-46.22],[166.51,-45.85],[167.05,-45.11],[168.3,-44.12],[168.95,-43.94],[169.67,-43.56],[170.52,-43.03],[171.13,-42.51],[171.57,-41.77],[171.95,-41.51],[172.1,-40.96],[172.8,-40.49],[173.02,-40.92]],[[174.61,-36.16],[175.34,-37.21],[175.36,-36.53],[175.81,-36.8],[175.96,-37.56],[176.76,-37.88],[177.44,-37.96],[178.01,-37.58],[178.52,-37.7],[178.27,-38.58],[177.97,-39.17],[177.21,-39.15],[176.94,-39.45],[177.03,-39.88],[176.89,-40.07],[176.51,-40.6],[176.01,-41.29],[175.24,-41.69],[175.07,-41.43],[174.65,-41.28],[175.23,-40.46],[174.9,-39.91],[173.82,-39.51],[173.85,-39.15],[174.57,-38.8],[174.74,-38.03],[174.7,-37.38],[174.29,-36.71],[174.32,-36.53],[173.84,-36.12],[173.05,-35.24],[172.64,-34.53],[173.01,-34.45],[173.55,-35.01],[174.33,-35.27],[174.61,-36.16]],[[167.12,-22.16],[166.74,-22.4],[166.19,-22.13],[165.47,-21.68],[164.83,-21.15],[164.17,-20.44],[164.03,-20.11],[164.46,-20.12],[165.02,-20.46],[165.46,-20.8],[165.78,-21.08],[166.6,-21.7],[167.12,-22.16]],[[178.37,-17.34],[178.72,-17.63],[178.55,-18.15],[177.93,-18.29],[177.38,-18.16],[177.29,-17.72],[177.67,-17.38],[178.13,-17.5],[178.37,-17.34]],[[179.36,-16.8],[178.73,-17.01],[178.6,-16.64],[179.1,-16.43],[179.41,-16.38],[180,-16.07],[180,-16.56],[179.36,-16.8]],[[-179.92,-16.5],[-180,-16.56],[-180,-16.07],[-179.79,-16.02],[-179.92,-16.5]],[[167.84,-16.47],[167.52,-16.6],[167.18,-16.16],[167.22,-15.89],[167.84,-16.47]],[[167.11,-14.93],[167.27,-15.74],[167.0,-15.61],[166.79,-15.67],[166.65,-15.39],[166.63,-14.63],[167.11,-14.93]],[[50.06,-13.56],[50.22,-14.76],[50.48,-15.23],[50.38,-15.71],[50.2,-16.0],[49.86,-15.41],[49.67,-15.71],[49.86,-16.45],[49.77,-16.88],[49.5,-17.11],[49.44,-17.95],[49.04,-19.12],[48.55,-20.5],[47.93,-22.39],[47.55,-23.78],[47.1,-24.94],[46.28,-25.18],[45.41,-25.6],[44.83,-25.35],[44.04,-24.99],[43.76,-24.46],[43.7,-23.57],[43.35,-22.78],[43.25,-22.06],[43.43,-21.34],[43.89,-21.16],[43.9,-20.83],[44.37,-20.07],[44.46,-19.44],[44.23,-18.96],[44.04,-18.33],[43.96,-17.41],[44.31,-16.85],[44.45,-16.22],[44.94,-16.18],[45.5,-15.97],[45.87,-15.79],[46.31,-15.78],[46.88,-15.21],[47.71,-14.59],[48.01,-14.09],[47.87,-13.66],[48.29,-13.78],[48.85,-13.09],[48.86,-12.49],[49.19,-12.04],[49.54,-12.47],[49.81,-12.9],[50.06,-13.56]],[[143.56,-13.76],[143.92,-14.55],[144.56,-14.17],[144.89,-14.59],[145.37,-14.98],[145.27,-15.43],[145.49,-16.29],[145.64,-16.78],[145.89,-16.91],[146.16,-17.76],[146.06,-18.28],[146.39,-18.96],[147.47,-19.48],[148.18,-19.96],[148.85,-20.39],[148.72,-20.63],[149.29,-21.26],[149.68,-22.34],[150.08,-22.12],[150.48,-22.56],[150.73,-22.4],[150.9,-23.46],[151.61,-24.08],[152.07,-24.46],[152.86,-25.27],[153.14,-26.07],[153.16,-26.64],[153.09,-27.26],[153.57,-28.11],[153.51,-29.0],[153.34,-29.46],[153.07,-30.35],[153.09,-30.92],[152.89,-31.64],[152.45,-32.55],[151.71,-33.04],[151.34,-33.82],[151.01,-34.31],[150.71,-35.17],[150.33,-35.67],[150.08,-36.42],[149.95,-37.11],[150.0,-37.43],[149.42,-37.77],[148.3,-37.81],[147.38,-38.22],[146.92,-38.61],[146.32,-39.04],[145.49,-38.59],[144.88,-38.42],[145.03,-37.9],[144.49,-38.09],[143.61,-38.81],[142.75,-38.54],[142.18,-38.38],[141.61,-38.31],[140.64,-38.02],[139.99,-37.4],[139.81,-36.64],[139.57,-36.14],[139.08,-35.73],[138.12,-35.61],[138.45,-35.13],[138.21,-34.38],[137.72,-35.08],[136.83,-35.26],[137.35,-34.71],[137.5,-34.13],[137.89,-33.64],[137.81,-32.9],[137.0,-33.75],[136.37,-34.09],[135.99,-34.89],[135.21,-34.48],[135.24,-33.95],[134.61,-33.22],[134.09,-32.85],[134.27,-32.62],[132.99,-32.01],[132.29,-31.98],[131.33,-31.5],[129.54,-31.59],[128.24,-31.95],[127.1,-32.28],[126.15,-32.22],[125.09,-32.73],[124.22,-32.96],[124.03,-33.48],[123.66,-33.89],[122.81,-33.91],[122.18,-34.0],[121.3,-33.82],[120.58,-33.93],[119.89,-33.98],[119.3,-34.51],[119.01,-34.46],[118.51,-34.75],[118.02,-35.06],[117.3,-35.03],[116.63,-35.03],[115.56,-34.39],[115.03,-34.2],[115.05,-33.62],[115.55,-33.49],[115.71,-33.26],[115.68,-32.9],[115.8,-32.21],[115.69,-31.61],[115.16,-30.6],[115.0,-30.03],[115.04,-29.46],[114.64,-28.81],[114.62,-28.52],[114.17,-28.12],[114.05,-27.33],[113.48,-26.54],[113.34,-26.12],[113.78,-26.55],[113.44,-25.62],[113.94,-25.91],[114.23,-26.3],[114.22,-25.79],[113.72,-25.0],[113.63,-24.68],[113.39,-24.38],[113.5,-23.81],[113.71,-23.56],[113.84,-23.06],[113.74,-22.48],[114.15,-21.76],[114.23,-22.52],[114.65,-21.83],[115.46,-21.5],[115.95,-21.07],[116.71,-20.7],[117.17,-20.62],[117.44,-20.75],[118.23,-20.37],[118.84,-20.26],[118.99,-20.04],[119.25,-19.95],[119.81,-19.98],[120.86,-19.68],[121.4,-19.24],[121.66,-18.71],[122.24,-18.2],[122.29,-17.8],[122.31,-17.25],[123.01,-16.41],[123.43,-17.27],[123.86,-17.07],[123.5,-16.6],[123.82,-16.11],[124.26,-16.33],[124.38,-15.57],[124.93,-15.08],[125.17,-14.68],[125.67,-14.51],[125.69,-14.23],[126.13,-14.35],[126.14,-14.1],[126.58,-13.95],[127.07,-13.82],[127.8,-14.28],[128.36,-14.87],[128.99,-14.88],[129.62,-14.97],[129.41,-14.42],[129.89,-13.62],[130.34,-13.36],[130.18,-13.11],[130.62,-12.54],[131.22,-12.18],[131.74,-12.3],[132.58,-12.11],[132.56,-11.6],[131.82,-11.27],[132.36,-11.13],[133.02,-11.38],[133.55,-11.79],[134.39,-12.04],[134.68,-11.94],[135.3,-12.25],[135.88,-11.96],[136.26,-12.05],[136.49,-11.86],[136.95,-12.35],[136.69,-12.89],[136.31,-13.29],[135.96,-13.32],[136.08,-13.72],[135.78,-14.22],[135.43,-14.72],[135.5,-15.0],[136.3,-15.55],[137.07,-15.87],[137.58,-16.22],[138.3,-16.81],[138.59,-16.81],[139.11,-17.06],[139.26,-17.37],[140.22,-17.71],[140.88,-17.37],[141.07,-16.83],[141.27,-16.39],[141.4,-15.84],[141.7,-15.04],[141.56,-14.56],[141.64,-14.27],[141.52,-13.7],[141.65,-12.94],[141.84,-12.74],[141.69,-12.41],[141.93,-11.88],[142.12,-11.33],[142.14,-11.04],[142.52,-10.67],[142.8,-11.16],[142.87,-11.78],[143.12,-11.91],[143.16,-12.33],[143.52,-12.83],[143.6,-13.4],[143.56,-13.76]],[[162.12,-10.48],[162.4,-10.83],[161.7,-10.82],[161.32,-10.2],[161.92,-10.45],[162.12,-10.48]],[[120.72,-10.24],[120.3,-10.26],[118.97,-9.56],[119.9,-9.36],[120.43,-9.67],[120.78,-9.97],[120.72,-10.24]],[[160.85,-9.87],[160.46,-9.9],[159.85,-9.79],[159.64,-9.64],[159.7,-9.24],[160.36,-9.4],[160.69,-9.61],[160.85,-9.87]],[[161.68,-9.6],[161.53,-9.78],[160.79,-8.92],[160.58,-8.32],[160.92,-8.32],[161.28,-9.12],[161.68,-9.6]],[[124.44,-10.14],[123.58,-10.36],[123.46,-10.24],[123.55,-9.9],[123.98,-9.29],[124.97,-8.89],[125.09,-8.66],[125.95,-8.43],[126.64,-8.4],[126.96,-8.27],[127.34,-8.4],[126.97,-8.67],[125.93,-9.11],[125.09,-9.39],[124.44,-10.14]],[[117.9,-8.1],[118.26,-8.36],[118.88,-8.28],[119.13,-8.71],[117.97,-8.91],[117.28,-9.04],[116.74,-9.03],[117.08,-8.46],[117.63,-8.45],[117.9,-8.1]],[[122.9,-8.09],[122.76,-8.65],[121.25,-8.93],[119.92,-8.81],[119.92,-8.44],[120.72,-8.24],[121.34,-8.54],[122.01,-8.46],[122.9,-8.09]],[[159.88,-8.34],[159.92,-8.54],[159.13,-8.11],[158.59,-7.75],[158.21,-7.42],[158.36,-7.32],[158.82,-7.56],[159.64,-8.02],[159.88,-8.34]],[[157.54,-7.35],[157.34,-7.4],[156.9,-7.18],[156.49,-6.77],[156.54,-6.6],[157.14,-7.02],[157.54,-7.35]],[[108.62,-6.78],[110.54,-6.88],[110.76,-6.47],[112.61,-6.95],[112.98,-7.59],[114.48,-7.78],[115.71,-8.37],[114.56,-8.75],[113.46,-8.35],[112.56,-8.38],[111.52,-8.3],[110.59,-8.12],[109.43,-7.74],[108.69,-7.64],[108.28,-7.77],[106.45,-7.35],[106.28,-6.92],[105.37,-6.85],[106.05,-5.9],[107.27,-5.95],[108.07,-6.35],[108.49,-6.42],[108.62,-6.78]],[[134.72,-6.21],[134.21,-6.9],[134.11,-6.14],[134.29,-5.78],[134.5,-5.45],[134.73,-5.74],[134.72,-6.21]],[[155.88,-6.82],[155.6,-6.92],[155.17,-6.54],[154.73,-5.9],[154.51,-5.14],[154.65,-5.04],[154.76,-5.34],[155.06,-5.57],[155.55,-6.2],[156.02,-6.54],[155.88,-6.82]],[[151.98,-5.48],[151.46,-5.56],[151.3,-5.84],[150.75,-6.08],[150.24,-6.32],[149.71,-6.32],[148.89,-6.03],[148.32,-5.75],[148.4,-5.44],[149.3,-5.58],[149.85,-5.51],[150.0,-5.03],[150.14,-5.0],[150.24,-5.53],[150.81,-5.46],[151.09,-5.11],[151.65,-4.76],[151.54,-4.17],[152.14,-4.15],[152.34,-4.31],[152.32,-4.87],[151.98,-5.48]],[[127.25,-3.46],[126.87,-3.79],[126.18,-3.61],[125.99,-3.18],[127.0,-3.13],[127.25,-3.46]],[[130.47,-3.09],[130.83,-3.86],[129.99,-3.45],[129.16,-3.36],[128.59,-3.43],[127.9,-3.39],[128.14,-2.84],[129.37,-2.8],[130.47,-3.09]],[[153.14,-4.5],[152.83,-4.77],[152.64,-4.18],[152.41,-3.79],[151.95,-3.46],[151.38,-3.04],[150.66,-2.74],[150.94,-2.5],[151.48,-2.78],[151.82,-3.0],[152.24,-3.24],[152.64,-3.66],[153.02,-3.98],[153.14,-4.5]],[[134.14,-1.15],[134.42,-2.77],[135.46,-3.37],[136.29,-2.31],[137.44,-1.7],[138.33,-1.7],[139.18,-2.05],[139.93,-2.41],[141.0,-2.6],[142.74,-3.29],[144.58,-3.86],[145.27,-4.37],[145.83,-4.88],[145.98,-5.47],[147.65,-6.08],[147.89,-6.61],[146.97,-6.72],[147.19,-7.39],[148.08,-8.04],[148.73,-9.1],[149.31,-9.07],[149.27,-9.51],[150.04,-9.68],[149.74,-9.87],[150.8,-10.29],[150.69,-10.58],[150.03,-10.65],[149.78,-10.39],[148.92,-10.28],[147.91,-10.13],[147.14,-9.49],[146.57,-8.94],[146.05,-8.07],[144.74,-7.63],[143.9,-7.92],[143.29,-8.25],[143.41,-8.98],[142.63,-9.33],[142.07,-9.16],[141.03,-9.12],[140.14,-8.3],[139.13,-8.1],[138.88,-8.38],[137.61,-8.41],[138.04,-7.6],[138.67,-7.32],[138.41,-6.23],[137.93,-5.39],[135.99,-4.55],[135.16,-4.46],[133.66,-3.54],[133.37,-4.02],[132.98,-4.11],[132.76,-3.75],[132.75,-3.31],[131.99,-2.82],[133.07,-2.46],[133.78,-2.48],[133.7,-2.21],[132.23,-2.21],[131.84,-1.62],[130.94,-1.43],[130.52,-0.94],[131.87,-0.7],[132.38,-0.37],[133.99,-0.78],[134.14,-1.15]],[[125.24,1.42],[124.44,0.43],[123.69,0.24],[122.72,0.43],[121.06,0.38],[120.18,0.24],[120.04,-0.52],[120.94,-1.41],[121.48,-0.96],[123.34,-0.62],[123.26,-1.08],[122.82,-0.93],[122.39,-1.52],[121.51,-1.9],[122.45,-3.19],[122.27,-3.53],[123.17,-4.68],[123.16,-5.34],[122.63,-5.63],[122.24,-5.28],[122.72,-4.46],[121.74,-4.85],[121.49,-4.57],[121.62,-4.19],[120.9,-3.6],[120.97,-2.63],[120.31,-2.93],[120.39,-4.1],[120.43,-5.53],[119.8,-5.67],[119.37,-5.38],[119.65,-4.46],[119.5,-3.49],[119.08,-3.49],[118.77,-2.8],[119.18,-2.15],[119.32,-1.35],[119.83,0.15],[120.04,0.57],[120.89,1.31],[121.67,1.01],[122.93,0.88],[124.08,0.92],[125.07,1.64],[125.24,1.42]],[[128.69,1.13],[128.64,0.26],[128.12,0.36],[127.97,-0.25],[128.38,-0.78],[128.1,-0.9],[127.7,-0.27],[127.4,1.01],[127.6,1.81],[127.93,2.17],[128.0,1.63],[128.59,1.54],[128.69,1.13]],[[105.82,-5.85],[104.71,-5.87],[103.87,-5.04],[102.58,-4.22],[102.16,-3.61],[101.4,-2.8],[100.9,-2.05],[100.14,-0.65],[99.26,0.18],[98.97,1.04],[98.6,1.82],[97.7,2.45],[97.18,3.31],[96.42,3.87],[95.38,4.97],[95.29,5.48],[95.94,5.44],[97.48,5.25],[98.37,4.27],[99.14,3.59],[99.69,3.17],[100.64,2.1],[101.66,2.08],[102.5,1.4],[103.08,0.56],[103.84,0.1],[103.44,-0.71],[104.01,-1.06],[104.37,-1.08],[104.54,-1.78],[104.89,-2.34],[105.62,-2.43],[106.11,-3.06],[105.86,-4.31],[105.82,-5.85]],[[117.88,1.83],[119.0,0.9],[117.81,0.78],[117.48,0.1],[117.52,-0.8],[116.56,-1.49],[116.53,-2.48],[116.15,-4.01],[116.0,-3.66],[114.86,-4.11],[114.47,-3.5],[113.76,-3.44],[113.26,-3.12],[112.07,-3.48],[111.7,-2.99],[111.05,-3.05],[110.22,-2.93],[110.07,-1.59],[109.57,-1.31],[109.09,-0.46],[108.95,0.42],[109.07,1.34],[109.66,2.01],[110.4,1.66],[111.17,1.85],[111.37,2.7],[111.8,2.89],[113.0,3.1],[113.71,3.89],[114.2,4.53],[114.6,4.9],[115.45,5.45],[116.22,6.14],[116.73,6.92],[117.13,6.93],[117.64,6.42],[117.69,5.99],[118.35,5.71],[119.18,5.41],[119.11,5.02],[118.44,4.97],[118.62,4.48],[117.88,4.14],[117.31,3.23],[118.05,2.29],[117.88,1.83]],[[126.38,8.41],[126.48,7.75],[126.54,7.19],[126.2,6.27],[125.83,7.29],[125.36,6.79],[125.68,6.05],[125.4,5.58],[124.22,6.16],[123.94,6.89],[124.24,7.36],[123.61,7.83],[123.3,7.42],[122.83,7.46],[122.09,6.9],[121.92,7.19],[122.31,8.03],[122.94,8.32],[123.49,8.69],[123.84,8.24],[124.6,8.51],[124.76,8.96],[125.47,8.99],[125.41,9.76],[126.22,9.29],[126.31,8.78],[126.38,8.41]],[[81.22,6.2],[80.35,5.97],[79.87,6.76],[79.7,8.2],[80.15,9.82],[80.84,9.27],[81.3,8.56],[81.79,7.52],[81.64,6.48],[81.22,6.2]],[[-60.94,10.11],[-61.77,10],[-61.95,10.09],[-61.66,10.37],[-61.68,10.76],[-61.1,10.89],[-60.9,10.86],[-60.94,10.11]],[[123.98,10.28],[123.62,9.95],[123.31,9.32],[123.0,9.02],[122.38,9.71],[122.59,9.98],[122.84,10.26],[122.95,10.88],[123.5,10.94],[123.34,10.27],[124.08,11.23],[123.98,10.28]],[[118.5,9.32],[117.17,8.37],[117.66,9.07],[118.39,9.68],[118.99,10.38],[119.51,11.37],[119.69,10.55],[119.03,10.0],[118.5,9.32]],[[121.88,11.89],[122.48,11.58],[123.12,11.58],[123.1,11.17],[122.64,10.74],[122.0,10.44],[121.97,10.91],[122.04,11.42],[121.88,11.89]],[[125.5,12.16],[125.78,11.05],[125.01,11.31],[125.03,10.98],[125.28,10.36],[124.8,10.13],[124.76,10.84],[124.46,10.89],[124.3,11.5],[124.89,11.42],[124.88,11.79],[124.27,12.56],[125.23,12.54],[125.5,12.16]],[[121.53,13.07],[121.26,12.21],[120.83,12.7],[120.32,13.47],[121.18,13.43],[121.53,13.07]],[[121.32,18.5],[121.94,18.22],[122.25,18.48],[122.34,18.22],[122.17,17.81],[122.52,17.09],[122.25,16.26],[121.66,15.93],[121.51,15.12],[121.73,14.33],[122.26,14.22],[122.7,14.34],[123.95,13.78],[123.86,13.24],[124.18,13.0],[124.08,12.54],[123.3,13.03],[122.93,13.55],[122.67,13.19],[122.03,13.78],[121.13,13.64],[120.63,13.86],[120.68,14.27],[120.99,14.53],[120.69,14.76],[120.56,14.4],[120.07,14.97],[119.92,15.41],[119.88,16.36],[120.29,16.03],[120.39,17.6],[120.72,18.51],[121.32,18.5]],[[-65.59,18.23],[-65.85,17.98],[-66.6,17.98],[-67.18,17.95],[-67.24,18.37],[-67.1,18.52],[-66.28,18.51],[-65.77,18.43],[-65.59,18.23]],[[-76.9,17.87],[-77.21,17.7],[-77.77,17.86],[-78.34,18.23],[-78.22,18.45],[-77.8,18.52],[-77.57,18.49],[-76.9,18.4],[-76.37,18.16],[-76.2,17.89],[-76.9,17.87]],[[-72.58,19.87],[-71.71,19.71],[-71.59,19.88],[-70.81,19.88],[-70.21,19.62],[-69.95,19.65],[-69.77,19.29],[-69.22,19.31],[-69.25,19.02],[-68.81,18.98],[-68.32,18.61],[-68.69,18.21],[-69.16,18.42],[-69.62,18.38],[-69.95,18.43],[-70.13,18.25],[-70.52,18.18],[-70.67,18.43],[-71.0,18.28],[-71.4,17.6],[-71.66,17.76],[-71.71,18.04],[-72.37,18.21],[-72.84,18.15],[-73.45,18.22],[-73.92,18.03],[-74.46,18.34],[-74.37,18.66],[-73.45,18.53],[-72.69,18.45],[-72.33,18.67],[-72.79,19.1],[-72.78,19.48],[-73.42,19.64],[-73.19,19.92],[-72.58,19.87]],[[110.34,18.68],[109.48,18.2],[108.66,18.51],[108.63,19.37],[109.12,19.82],[110.21,20.1],[110.79,20.08],[111.01,19.7],[110.57,19.26],[110.34,18.68]],[[-155.54,19.08],[-155.69,18.92],[-155.94,19.06],[-155.91,19.34],[-156.07,19.7],[-156.02,19.81],[-155.85,19.98],[-155.92,20.17],[-155.86,20.27],[-155.79,20.25],[-155.4,20.08],[-155.22,19.99],[-155.06,19.86],[-154.81,19.51],[-154.83,19.45],[-155.22,19.24],[-155.54,19.08]],[[-156.08,20.64],[-156.41,20.57],[-156.59,20.78],[-156.7,20.86],[-156.71,20.93],[-156.61,21.01],[-156.26,20.92],[-156.0,20.76],[-156.08,20.64]],[[-156.76,21.18],[-156.79,21.07],[-157.33,21.1],[-157.25,21.22],[-156.76,21.18]],[[-157.65,21.32],[-157.71,21.26],[-157.78,21.28],[-158.13,21.31],[-158.25,21.54],[-158.29,21.58],[-158.03,21.72],[-157.94,21.65],[-157.65,21.32]],[[-159.35,21.98],[-159.46,21.88],[-159.8,22.07],[-159.75,22.14],[-159.6,22.24],[-159.37,22.21],[-159.35,21.98]],[[-79.68,22.77],[-79.28,22.4],[-78.35,22.51],[-77.99,22.28],[-77.15,21.66],[-76.52,21.21],[-76.19,21.22],[-75.6,21.02],[-75.67,20.74],[-74.93,20.69],[-74.18,20.28],[-74.3,20.05],[-74.96,19.92],[-75.63,19.87],[-76.32,19.95],[-77.76,19.86],[-77.09,20.41],[-77.49,20.67],[-78.14,20.74],[-78.48,21.03],[-78.72,21.6],[-79.28,21.56],[-80.22,21.83],[-80.52,22.04],[-81.82,22.19],[-82.17,22.39],[-81.8,22.64],[-82.78,22.69],[-83.49,22.17],[-83.91,22.15],[-84.05,21.91],[-84.55,21.8],[-84.97,21.9],[-84.45,22.2],[-84.23,22.57],[-83.78,22.79],[-83.27,22.98],[-82.51,23.08],[-82.27,23.19],[-81.4,23.12],[-80.62,23.11],[-79.68,22.77]],[[-77.53,23.76],[-77.78,23.71],[-78.03,24.29],[-78.41,24.58],[-78.19,25.21],[-77.89,25.17],[-77.54,24.34],[-77.53,23.76]],[[121.18,22.79],[120.75,21.97],[120.22,22.81],[120.11,23.56],[120.69,24.54],[121.5,25.3],[121.95,25.0],[121.78,24.39],[121.18,22.79]],[[-77.82,26.58],[-78.91,26.42],[-78.98,26.79],[-78.51,26.87],[-77.85,26.84],[-77.82,26.58]],[[-77,26.59],[-77.17,25.88],[-77.36,26.01],[-77.34,26.53],[-77.79,26.93],[-77.79,27.04],[-77,26.59]],[[134.64,34.15],[134.77,33.81],[134.2,33.2],[133.79,33.52],[133.28,33.29],[133.01,32.7],[132.36,32.99],[132.37,33.46],[132.92,34.06],[133.49,33.94],[133.9,34.36],[134.64,34.15]],[[34.58,35.67],[33.9,35.25],[33.97,35.06],[34.0,34.98],[32.98,34.57],[32.49,34.7],[32.26,35.1],[32.73,35.14],[32.8,35.15],[32.95,35.39],[33.67,35.37],[34.58,35.67]],[[23.7,35.71],[24.25,35.37],[25.03,35.42],[25.77,35.35],[25.75,35.18],[26.29,35.3],[26.16,35.0],[24.72,34.92],[24.74,35.08],[23.51,35.28],[23.7,35.71]],[[15.52,38.23],[15.16,37.44],[15.31,37.13],[15.1,36.62],[14.34,37.0],[13.83,37.1],[12.43,37.61],[12.57,38.13],[13.74,38.03],[14.76,38.14],[15.52,38.23]],[[9.21,41.21],[9.81,40.5],[9.67,39.18],[9.21,39.24],[8.81,38.91],[8.43,39.17],[8.39,40.38],[8.16,40.95],[8.71,40.9],[9.21,41.21]],[[140.98,37.14],[140.6,36.34],[140.77,35.84],[140.25,35.14],[138.98,34.67],[137.22,34.61],[135.79,33.46],[135.12,33.85],[135.08,34.6],[133.34,34.38],[132.16,33.9],[130.99,33.89],[132.0,33.15],[131.33,31.45],[130.69,31.03],[130.2,31.42],[130.45,32.32],[129.81,32.61],[129.41,33.3],[130.35,33.6],[130.88,34.23],[131.88,34.75],[132.62,35.43],[134.61,35.73],[135.68,35.53],[136.72,37.3],[137.39,36.83],[138.86,37.83],[139.43,38.22],[140.05,39.44],[139.88,40.56],[140.31,41.2],[141.37,41.38],[141.91,39.99],[141.88,39.18],[140.96,38.17],[140.98,37.14]],[[9.56,42.15],[9.23,41.38],[8.78,41.58],[8.54,42.26],[8.75,42.63],[9.39,43.01],[9.56,42.15]],[[143.91,44.17],[144.61,43.96],[145.32,44.38],[145.54,43.26],[144.06,42.99],[143.18,42.0],[141.61,42.68],[141.07,41.58],[139.96,41.57],[139.82,42.56],[140.31,43.33],[141.38,43.39],[141.67,44.77],[141.97,45.55],[143.14,44.51],[143.91,44.17]],[[-63.66,46.55],[-62.94,46.42],[-62.01,46.44],[-62.5,46.03],[-62.87,45.97],[-64.14,46.39],[-64.39,46.73],[-64.01,47.04],[-63.66,46.55]],[[-61.81,49.11],[-62.29,49.09],[-63.59,49.4],[-64.52,49.87],[-64.17,49.96],[-62.86,49.71],[-61.84,49.29],[-61.81,49.11]],[[-123.51,48.51],[-124.01,48.37],[-125.66,48.83],[-125.95,49.18],[-126.85,49.53],[-127.03,49.81],[-128.06,49.99],[-128.44,50.54],[-128.36,50.77],[-127.31,50.55],[-126.7,50.4],[-125.76,50.3],[-125.42,49.95],[-124.92,49.48],[-123.92,49.06],[-123.51,48.51]],[[-56.13,50.69],[-56.8,49.81],[-56.14,50.15],[-55.47,49.94],[-55.82,49.59],[-54.94,49.31],[-54.47,49.56],[-53.48,49.25],[-53.79,48.52],[-53.09,48.69],[-52.96,48.16],[-52.65,47.54],[-53.07,46.66],[-53.52,46.62],[-54.18,46.81],[-53.96,47.63],[-54.24,47.75],[-55.4,46.88],[-56.0,46.92],[-55.29,47.39],[-56.25,47.63],[-57.33,47.57],[-59.27,47.6],[-59.42,47.9],[-58.8,48.25],[-59.23,48.52],[-58.39,49.13],[-57.36,50.72],[-56.74,51.29],[-55.87,51.63],[-55.41,51.59],[-55.6,51.32],[-56.13,50.69]],[[-132.71,54.04],[-132.71,54.04],[-132.71,54.04],[-132.71,54.04],[-131.75,54.12],[-132.05,52.98],[-131.18,52.18],[-131.58,52.18],[-132.18,52.64],[-132.55,53.1],[-133.05,53.41],[-133.24,53.85],[-133.18,54.17],[-132.71,54.04]],[[143.65,50.75],[144.65,48.98],[143.17,49.31],[142.56,47.86],[143.53,46.84],[143.51,46.14],[142.75,46.74],[142.09,45.97],[141.91,46.81],[142.02,47.78],[141.9,48.86],[142.14,49.62],[142.18,50.95],[141.59,51.94],[141.68,53.3],[142.61,53.76],[142.21,54.23],[142.65,54.37],[142.91,53.7],[143.26,52.74],[143.24,51.76],[143.65,50.75]],[[-6.79,52.26],[-8.56,51.67],[-9.98,51.82],[-9.17,52.86],[-9.69,53.88],[-8.33,54.66],[-7.57,55.13],[-6.73,55.17],[-5.66,54.55],[-6.2,53.87],[-6.03,53.15],[-6.79,52.26]],[[12.69,55.61],[12.09,54.8],[11.04,55.36],[10.9,55.78],[12.37,56.11],[12.69,55.61]],[[-153.01,57.12],[-154.01,56.73],[-154.52,56.99],[-154.67,57.46],[-153.76,57.82],[-153.23,57.97],[-152.56,57.9],[-152.14,57.59],[-153.01,57.12]],[[-3.01,58.63],[-4.07,57.55],[-3.06,57.69],[-1.96,57.68],[-2.22,56.87],[-3.12,55.97],[-2.09,55.91],[-1.11,54.62],[-0.43,54.46],[0.18,53.33],[0.47,52.93],[1.68,52.74],[1.56,52.1],[1.05,51.81],[1.45,51.29],[0.55,50.77],[-0.79,50.77],[-2.49,50.5],[-2.96,50.7],[-3.62,50.23],[-4.54,50.34],[-5.25,49.96],[-5.78,50.16],[-4.31,51.21],[-3.41,51.43],[-4.98,51.59],[-5.27,51.99],[-4.22,52.3],[-4.77,52.84],[-4.58,53.5],[-3.09,53.4],[-2.95,53.98],[-3.63,54.62],[-4.84,54.79],[-5.08,55.06],[-4.72,55.51],[-5.05,55.78],[-5.59,55.31],[-5.64,56.28],[-6.15,56.79],[-5.79,57.82],[-5.01,58.63],[-4.21,58.55],[-3.01,58.63]],[[-165.58,59.91],[-166.19,59.75],[-166.85,59.94],[-167.46,60.21],[-166.47,60.38],[-165.67,60.29],[-165.58,59.91]],[[-79.27,62.16],[-79.66,61.63],[-80.1,61.72],[-80.36,62.02],[-80.32,62.09],[-79.93,62.39],[-79.52,62.36],[-79.27,62.16]],[[-81.9,62.71],[-83.07,62.16],[-83.77,62.18],[-83.99,62.45],[-83.25,62.91],[-81.88,62.9],[-81.9,62.71]],[[-171.73,63.78],[-171.11,63.59],[-170.49,63.69],[-169.68,63.43],[-168.69,63.3],[-168.77,63.19],[-169.53,62.98],[-170.29,63.19],[-170.67,63.38],[-171.55,63.32],[-171.79,63.41],[-171.73,63.78]],[[-85.16,65.66],[-84.98,65.22],[-84.46,65.37],[-83.88,65.11],[-82.79,64.77],[-81.64,64.46],[-81.55,63.98],[-80.82,64.06],[-80.1,63.73],[-80.99,63.41],[-82.55,63.65],[-83.11,64.1],[-84.1,63.57],[-85.52,63.05],[-85.87,63.64],[-87.22,63.54],[-86.35,64.04],[-86.22,64.82],[-85.88,65.74],[-85.16,65.66]],[[-14.51,66.46],[-14.74,65.81],[-13.61,65.13],[-14.91,64.36],[-17.79,63.68],[-18.66,63.5],[-19.97,63.64],[-22.76,63.96],[-21.78,64.4],[-23.96,64.89],[-22.18,65.08],[-22.23,65.38],[-24.33,65.61],[-23.65,66.26],[-22.13,66.41],[-20.58,65.73],[-19.06,66.28],[-17.8,65.99],[-16.17,66.53],[-14.51,66.46]],[[-75.87,67.15],[-76.99,67.1],[-77.24,67.59],[-76.81,68.15],[-75.9,68.29],[-75.11,68.01],[-75.1,67.58],[-75.22,67.44],[-75.87,67.15]],[[-175.01,66.58],[-174.34,66.34],[-174.57,67.06],[-171.86,66.91],[-169.9,65.98],[-170.89,65.54],[-172.53,65.44],[-172.56,64.46],[-172.96,64.25],[-173.89,64.28],[-174.65,64.63],[-175.98,64.92],[-176.21,65.36],[-177.22,65.52],[-178.36,65.39],[-178.9,65.74],[-178.69,66.11],[-179.88,65.87],[-179.43,65.4],[-180,64.98],[-180,68.96],[-177.55,68.2],[-174.93,67.21],[-175.01,66.58]],[[-95.65,69.11],[-96.27,68.76],[-97.62,69.06],[-98.43,68.95],[-99.8,69.4],[-98.92,69.71],[-98.22,70.14],[-97.16,69.86],[-96.56,69.68],[-96.26,69.49],[-95.65,69.11]],[[180,70.83],[178.9,70.78],[178.73,71.1],[180,71.52],[180,70.83]],[[-178.69,70.89],[-180,70.83],[-180,71.52],[-179.87,71.56],[-179.02,71.56],[-177.58,71.27],[-177.66,71.13],[-178.69,70.89]],[[-90.55,69.5],[-90.55,68.48],[-89.22,69.26],[-88.02,68.62],[-88.32,67.87],[-87.35,67.2],[-86.31,67.92],[-85.58,68.78],[-85.52,69.88],[-84.1,69.81],[-82.62,69.66],[-81.28,69.16],[-81.22,68.67],[-81.96,68.13],[-81.26,67.6],[-81.39,67.11],[-83.34,66.41],[-84.74,66.26],[-85.77,66.56],[-86.07,66.06],[-87.03,65.21],[-87.32,64.78],[-88.48,64.1],[-89.91,64.03],[-90.7,63.61],[-90.77,62.96],[-91.93,62.84],[-93.16,62.02],[-94.24,60.9],[-94.63,60.11],[-94.68,58.95],[-93.22,58.78],[-92.76,57.85],[-92.3,57.09],[-90.9,57.28],[-89.04,56.85],[-88.04,56.47],[-87.32,56.0],[-86.07,55.72],[-85.01,55.3],[-83.36,55.24],[-82.27,55.15],[-82.44,54.28],[-82.12,53.28],[-81.4,52.16],[-79.91,51.21],[-79.14,51.53],[-78.6,52.56],[-79.12,54.14],[-79.83,54.67],[-78.23,55.14],[-77.1,55.84],[-76.54,56.53],[-76.62,57.2],[-77.3,58.05],[-78.52,58.8],[-77.34,59.85],[-77.77,60.76],[-78.11,62.32],[-77.41,62.55],[-75.7,62.28],[-74.67,62.18],[-73.84,62.44],[-72.91,62.11],[-71.68,61.53],[-71.37,61.14],[-69.59,61.06],[-69.62,60.22],[-69.29,58.96],[-68.37,58.8],[-67.65,58.21],[-66.2,58.77],[-65.25,59.87],[-64.58,60.34],[-63.8,59.44],[-62.5,58.17],[-61.4,56.97],[-61.8,56.34],[-60.47,55.78],[-59.57,55.2],[-57.98,54.95],[-57.33,54.63],[-56.94,53.78],[-56.16,53.65],[-55.76,53.27],[-55.68,52.15],[-56.41,51.77],[-57.13,51.42],[-58.77,51.06],[-60.03,50.24],[-61.72,50.08],[-63.86,50.29],[-65.36,50.3],[-66.4,50.23],[-67.24,49.51],[-68.51,49.07],[-69.95,47.74],[-71.1,46.82],[-70.26,46.99],[-68.65,48.3],[-66.55,49.13],[-65.06,49.23],[-64.17,48.74],[-65.12,48.07],[-64.8,46.99],[-64.47,46.24],[-63.17,45.74],[-61.52,45.88],[-60.52,47.01],[-60.45,46.28],[-59.8,45.92],[-61.04,45.27],[-63.25,44.67],[-64.25,44.27],[-65.36,43.55],[-66.12,43.62],[-66.16,44.47],[-64.43,45.29],[-66.03,45.26],[-67.14,45.14],[-66.96,44.81],[-68.03,44.33],[-69.06,43.98],[-70.12,43.68],[-70.69,43.03],[-70.81,42.87],[-70.83,42.34],[-70.49,41.81],[-70.08,41.78],[-70.18,42.15],[-69.88,41.92],[-69.97,41.64],[-70.64,41.48],[-71.12,41.49],[-71.86,41.32],[-72.29,41.27],[-72.88,41.22],[-73.71,40.93],[-72.24,41.12],[-71.95,40.93],[-73.34,40.63],[-73.98,40.63],[-73.95,40.75],[-74.26,40.47],[-73.96,40.43],[-74.18,39.71],[-74.91,38.94],[-74.98,39.2],[-75.2,39.25],[-75.53,39.5],[-75.32,38.96],[-75.08,38.78],[-75.06,38.4],[-75.38,38.02],[-75.94,37.22],[-76.03,37.26],[-75.72,37.94],[-76.23,38.32],[-76.35,39.15],[-76.54,38.72],[-76.33,38.08],[-76.96,38.23],[-76.3,37.92],[-76.26,36.97],[-75.97,36.9],[-75.87,36.55],[-75.73,35.55],[-76.36,34.81],[-77.4,34.51],[-78.05,33.93],[-78.55,33.86],[-79.06,33.49],[-79.2,33.16],[-80.3,32.51],[-80.86,32.03],[-81.34,31.44],[-81.49,30.73],[-81.31,30.04],[-80.98,29.18],[-80.54,28.47],[-80.53,28.04],[-80.06,26.88],[-80.09,26.21],[-80.13,25.82],[-80.38,25.21],[-80.68,25.08],[-81.17,25.2],[-81.33,25.64],[-81.71,25.87],[-82.24,26.73],[-82.71,27.5],[-82.86,27.89],[-82.65,28.55],[-82.93,29.1],[-83.71,29.94],[-84.1,30.09],[-85.11,29.64],[-85.29,29.69],[-85.77,30.15],[-86.4,30.4],[-87.53,30.27],[-88.42,30.38],[-89.18,30.32],[-89.6,30.18],[-89.41,29.89],[-89.43,29.49],[-89.22,29.29],[-89.41,29.16],[-89.78,29.31],[-90.15,29.12],[-90.88,29.15],[-91.63,29.68],[-92.5,29.55],[-93.23,29.78],[-93.85,29.71],[-94.69,29.48],[-95.6,28.74],[-96.59,28.31],[-97.14,27.83],[-97.37,27.38],[-97.38,26.69],[-97.33,26.21],[-97.14,25.87],[-97.14,25.87],[-97.14,25.87],[-97.53,24.99],[-97.7,24.27],[-97.78,22.93],[-97.87,22.44],[-97.7,21.9],[-97.39,21.41],[-97.19,20.64],[-96.53,19.89],[-96.29,19.32],[-95.9,18.83],[-94.84,18.56],[-94.43,18.14],[-93.55,18.42],[-92.79,18.52],[-92.04,18.7],[-91.41,18.88],[-90.77,19.28],[-90.53,19.87],[-90.45,20.71],[-90.28,21.0],[-89.6,21.26],[-88.54,21.49],[-87.66,21.46],[-87.05,21.54],[-86.81,21.33],[-86.85,20.85],[-87.38,20.26],[-87.62,19.65],[-87.44,19.47],[-87.59,19.04],[-87.84,18.26],[-88.09,18.52],[-88.3,18.5],[-88.3,18.35],[-88.11,18.35],[-88.12,18.08],[-88.29,17.64],[-88.2,17.49],[-88.3,17.13],[-88.24,17.04],[-88.36,16.53],[-88.55,16.27],[-88.73,16.23],[-88.93,15.89],[-88.6,15.71],[-88.52,15.86],[-88.22,15.73],[-88.12,15.69],[-87.9,15.86],[-87.62,15.88],[-87.52,15.8],[-87.37,15.85],[-86.9,15.76],[-86.44,15.78],[-86.12,15.89],[-86.0,16.01],[-85.68,15.95],[-85.44,15.89],[-85.18,15.91],[-84.98,16.0],[-84.53,15.86],[-84.37,15.84],[-84.06,15.65],[-83.77,15.42],[-83.41,15.27],[-83.15,15.0],[-83.23,14.9],[-83.28,14.68],[-83.18,14.31],[-83.41,13.97],[-83.52,13.57],[-83.55,13.13],[-83.5,12.87],[-83.47,12.42],[-83.63,12.32],[-83.72,11.89],[-83.65,11.63],[-83.86,11.37],[-83.81,11.1],[-83.66,10.94],[-83.4,10.4],[-83.02,9.99],[-82.55,9.57],[-82.19,9.21],[-82.21,9.0],[-81.81,8.95],[-81.71,9.03],[-81.44,8.79],[-80.95,8.86],[-80.52,9.11],[-79.91,9.31],[-79.57,9.61],[-79.02,9.55],[-79.06,9.45],[-78.5,9.42],[-78.06,9.25],[-77.73,8.95],[-77.35,8.67],[-76.84,8.64],[-76.09,9.34],[-75.67,9.44],[-75.66,9.77],[-75.48,10.62],[-74.91,11.08],[-74.28,11.1],[-74.2,11.31],[-73.41,11.23],[-72.63,11.73],[-72.24,11.96],[-71.75,12.44],[-71.4,12.38],[-71.14,12.11],[-71.33,11.78],[-71.36,11.54],[-71.95,11.42],[-71.62,10.97],[-71.63,10.45],[-72.07,9.87],[-71.7,9.07],[-71.26,9.14],[-71.04,9.86],[-71.35,10.21],[-71.4,10.97],[-70.16,11.38],[-70.29,11.85],[-69.94,12.16],[-69.58,11.46],[-68.88,11.44],[-68.23,10.89],[-68.19,10.55],[-67.3,10.55],[-66.23,10.65],[-65.66,10.2],[-64.89,10.08],[-64.33,10.39],[-64.32,10.64],[-63.08,10.7],[-61.88,10.72],[-62.73,10.42],[-62.39,9.95],[-61.59,9.87],[-60.83,9.38],[-60.67,8.58],[-60.15,8.6],[-59.76,8.37],[-59.1,8.0],[-58.48,7.35],[-58.45,6.83],[-58.08,6.81],[-57.54,6.32],[-57.15,5.97],[-55.95,5.77],[-55.84,5.95],[-55.03,6.03],[-53.96,5.76],[-53.62,5.65],[-52.88,5.41],[-51.82,4.57],[-51.66,4.16],[-51.32,4.2],[-51.07,3.65],[-50.51,1.9],[-49.97,1.74],[-49.95,1.05],[-50.7,0.22],[-50.39,-0.08],[-48.62,-0.24],[-48.58,-1.24],[-47.82,-0.58],[-46.57,-0.94],[-44.91,-1.55],[-44.42,-2.14],[-44.58,-2.69],[-43.42,-2.38],[-41.47,-2.91],[-39.98,-2.87],[-38.5,-3.7],[-37.22,-4.82],[-36.45,-5.11],[-35.6,-5.15],[-35.24,-5.46],[-34.9,-6.74],[-34.73,-7.34],[-35.13,-9.0],[-35.64,-9.65],[-37.05,-11.04],[-37.68,-12.17],[-38.42,-13.04],[-38.67,-13.06],[-38.95,-13.79],[-38.88,-15.67],[-39.16,-17.21],[-39.27,-17.87],[-39.58,-18.26],[-39.76,-19.6],[-40.77,-20.9],[-40.94,-21.94],[-41.75,-22.37],[-41.99,-22.97],[-43.07,-22.97],[-44.65,-23.35],[-45.35,-23.8],[-46.47,-24.09],[-47.65,-24.89],[-48.5,-25.88],[-48.64,-26.62],[-48.47,-27.18],[-48.66,-28.19],[-48.89,-28.67],[-49.59,-29.22],[-50.7,-30.98],[-51.58,-31.78],[-52.26,-32.25],[-52.71,-33.2],[-53.37,-33.77],[-53.81,-34.4],[-54.94,-34.95],[-55.67,-34.75],[-56.22,-34.86],[-57.14,-34.43],[-57.82,-34.46],[-58.43,-33.91],[-58.5,-34.43],[-57.23,-35.29],[-57.36,-35.98],[-56.74,-36.41],[-56.79,-36.9],[-57.75,-38.18],[-59.23,-38.72],[-61.24,-38.93],[-62.34,-38.83],[-62.13,-39.42],[-62.33,-40.17],[-62.15,-40.68],[-62.75,-41.03],[-63.77,-41.17],[-64.73,-40.8],[-65.12,-41.06],[-64.98,-42.06],[-64.3,-42.36],[-63.76,-42.04],[-63.46,-42.56],[-64.38,-42.87],[-65.18,-43.5],[-65.33,-44.5],[-65.57,-45.04],[-66.51,-45.04],[-67.29,-45.55],[-67.58,-46.3],[-66.6,-47.03],[-65.64,-47.24],[-65.99,-48.13],[-67.17,-48.7],[-67.82,-49.87],[-68.73,-50.26],[-69.14,-50.73],[-68.82,-51.77],[-68.15,-52.35],[-68.57,-52.3],[-69.46,-52.29],[-69.94,-52.54],[-70.85,-52.9],[-71.01,-53.83],[-71.43,-53.86],[-72.56,-53.53],[-73.7,-52.84],[-74.95,-52.26],[-75.26,-51.63],[-74.98,-51.04],[-75.48,-50.38],[-75.61,-48.67],[-75.18,-47.71],[-74.13,-46.94],[-75.64,-46.65],[-74.69,-45.76],[-74.35,-44.1],[-73.24,-44.45],[-72.72,-42.38],[-73.39,-42.12],[-73.7,-43.37],[-74.33,-43.22],[-74.02,-41.79],[-73.68,-39.94],[-73.22,-39.26],[-73.51,-38.28],[-73.59,-37.16],[-73.17,-37.12],[-72.55,-35.51],[-71.86,-33.91],[-71.44,-32.42],[-71.67,-30.92],[-71.37,-30.1],[-71.49,-28.86],[-70.91,-27.64],[-70.72,-25.71],[-70.4,-23.63],[-70.09,-21.39],[-70.16,-19.76],[-70.37,-18.35],[-71.38,-17.77],[-71.46,-17.36],[-73.44,-16.36],[-75.24,-15.27],[-76.01,-14.65],[-76.42,-13.82],[-76.26,-13.53],[-77.11,-12.22],[-78.09,-10.38],[-79.04,-8.39],[-79.45,-7.93],[-79.76,-7.19],[-80.54,-6.54],[-81.25,-6.14],[-80.93,-5.69],[-81.41,-4.74],[-81.1,-4.04],[-80.3,-3.4],[-79.77,-2.66],[-79.99,-2.22],[-80.37,-2.69],[-80.97,-2.25],[-80.76,-1.97],[-80.93,-1.06],[-80.58,-0.91],[-80.4,-0.28],[-80.02,0.36],[-80.09,0.77],[-79.54,0.98],[-78.86,1.38],[-78.99,1.69],[-78.62,1.77],[-78.66,2.27],[-78.43,2.63],[-77.93,2.7],[-77.51,3.33],[-77.13,3.85],[-77.5,4.09],[-77.31,4.67],[-77.53,5.58],[-77.32,5.85],[-77.48,6.69],[-77.88,7.22],[-78.21,7.51],[-78.43,8.05],[-78.18,8.32],[-78.44,8.39],[-78.62,8.72],[-79.12,9.0],[-79.56,8.93],[-79.76,8.58],[-80.16,8.33],[-80.38,8.3],[-80.48,8.09],[-80.0,7.55],[-80.28,7.42],[-80.42,7.27],[-80.89,7.22],[-81.06,7.82],[-81.19,7.65],[-81.52,7.71],[-81.72,8.11],[-82.13,8.18],[-82.39,8.29],[-82.82,8.29],[-82.85,8.07],[-82.97,8.23],[-83.51,8.45],[-83.71,8.66],[-83.6,8.83],[-83.63,9.05],[-83.91,9.29],[-84.3,9.49],[-84.65,9.62],[-84.71,9.91],[-84.98,10.09],[-84.91,9.8],[-85.11,9.56],[-85.34,9.83],[-85.66,9.93],[-85.8,10.13],[-85.79,10.44],[-85.66,10.75],[-85.94,10.9],[-85.71,11.09],[-86.06,11.4],[-86.53,11.81],[-86.75,12.14],[-87.17,12.46],[-87.67,12.91],[-87.56,13.06],[-87.39,12.91],[-87.32,12.98],[-87.49,13.3],[-87.79,13.38],[-87.9,13.15],[-88.48,13.16],[-88.84,13.26],[-89.26,13.46],[-89.81,13.52],[-90.1,13.74],[-90.61,13.91],[-91.23,13.93],[-91.69,14.13],[-92.23,14.54],[-93.36,15.62],[-93.88,15.94],[-94.69,16.2],[-95.25,16.13],[-96.05,15.75],[-96.56,15.65],[-97.26,15.92],[-98.01,16.11],[-98.95,16.57],[-99.7,16.71],[-100.83,17.17],[-101.67,17.65],[-101.92,17.92],[-102.48,17.98],[-103.5,18.29],[-103.92,18.75],[-104.99,19.32],[-105.49,19.95],[-105.73,20.43],[-105.4,20.53],[-105.5,20.82],[-105.27,21.08],[-105.27,21.42],[-105.6,21.87],[-105.69,22.27],[-106.03,22.77],[-106.91,23.77],[-107.92,24.55],[-108.4,25.17],[-109.26,25.58],[-109.44,25.82],[-109.29,26.44],[-109.8,26.68],[-110.39,27.16],[-110.64,27.86],[-111.18,27.94],[-111.76,28.47],[-112.23,28.95],[-112.27,29.27],[-112.81,30.02],[-113.16,30.79],[-113.15,31.17],[-113.87,31.57],[-114.21,31.52],[-114.78,31.8],[-114.94,31.39],[-114.77,30.91],[-114.67,30.16],[-114.33,29.75],[-113.59,29.06],[-113.42,28.83],[-113.27,28.75],[-113.14,28.41],[-112.96,28.43],[-112.76,27.78],[-112.46,27.53],[-112.24,27.17],[-111.62,26.66],[-111.28,25.73],[-110.99,25.29],[-110.71,24.83],[-110.66,24.3],[-110.17,24.27],[-109.77,23.81],[-109.41,23.36],[-109.43,23.19],[-109.85,22.82],[-110.03,22.82],[-110.29,23.43],[-110.95,24.0],[-111.67,24.48],[-112.18,24.74],[-112.15,25.47],[-112.3,26.01],[-112.78,26.32],[-113.46,26.77],[-113.6,26.64],[-113.85,26.9],[-114.47,27.14],[-115.06,27.72],[-114.98,27.8],[-114.57,27.74],[-114.2,28.12],[-114.16,28.57],[-114.93,29.28],[-115.52,29.56],[-115.89,30.18],[-116.26,30.84],[-116.72,31.64],[-117.13,32.54],[-117.3,33.05],[-117.94,33.62],[-118.41,33.74],[-118.52,34.03],[-119.08,34.08],[-119.44,34.35],[-120.37,34.45],[-120.62,34.61],[-120.74,35.16],[-121.71,36.16],[-122.55,37.55],[-122.51,37.78],[-122.95,38.11],[-123.73,38.95],[-123.87,39.77],[-124.4,40.31],[-124.18,41.14],[-124.21,42.0],[-124.53,42.77],[-124.14,43.71],[-123.9,45.52],[-124.08,46.86],[-124.4,47.72],[-124.69,48.18],[-124.57,48.38],[-123.12,48.04],[-122.59,47.1],[-122.34,47.36],[-122.5,48.18],[-122.84,49.0],[-122.97,49.0],[-124.91,49.98],[-125.62,50.42],[-127.44,50.83],[-127.99,51.72],[-127.85,52.33],[-129.13,52.76],[-129.31,53.56],[-130.51,54.29],[-130.54,54.8],[-131.09,55.18],[-131.97,55.5],[-132.25,56.37],[-133.54,57.18],[-134.08,58.12],[-135.04,58.19],[-136.63,58.21],[-137.8,58.5],[-139.87,59.54],[-140.83,59.73],[-142.57,60.08],[-143.96,60.0],[-145.93,60.46],[-147.11,60.88],[-148.22,60.67],[-148.02,59.98],[-148.57,59.91],[-149.73,59.71],[-150.61,59.37],[-151.72,59.16],[-151.86,59.75],[-151.41,60.73],[-150.35,61.03],[-150.62,61.28],[-151.9,60.73],[-152.58,60.06],[-154.02,59.35],[-153.29,58.86],[-154.23,58.15],[-155.31,57.73],[-156.31,57.42],[-156.56,56.98],[-158.12,56.46],[-158.43,55.99],[-159.6,55.57],[-160.29,55.64],[-161.22,55.36],[-162.24,55.02],[-163.07,54.69],[-164.79,54.4],[-164.94,54.57],[-163.85,55.04],[-162.87,55.35],[-161.8,55.9],[-160.56,56.01],[-160.07,56.42],[-158.68,57.02],[-158.46,57.22],[-157.72,57.57],[-157.55,58.33],[-157.04,58.92],[-158.19,58.62],[-158.52,58.79],[-159.06,58.42],[-159.71,58.93],[-159.98,58.57],[-160.36,59.07],[-161.35,58.67],[-161.97,58.67],[-162.05,59.27],[-161.87,59.63],[-162.52,59.99],[-163.82,59.8],[-164.66,60.27],[-165.35,60.51],[-165.35,61.07],[-166.12,61.5],[-165.73,62.08],[-164.92,62.63],[-164.56,63.15],[-163.75,63.22],[-163.07,63.06],[-162.26,63.54],[-161.53,63.46],[-160.77,63.77],[-160.96,64.22],[-161.52,64.4],[-160.78,64.79],[-161.39,64.78],[-162.45,64.56],[-162.76,64.34],[-163.55,64.56],[-164.96,64.45],[-166.43,64.69],[-166.84,65.09],[-168.11,65.67],[-166.71,66.09],[-164.47,66.58],[-163.65,66.58],[-163.79,66.08],[-161.68,66.12],[-162.49,66.74],[-163.72,67.12],[-164.43,67.62],[-165.39,68.04],[-166.76,68.36],[-166.2,68.88],[-164.43,68.92],[-163.17,69.37],[-162.93,69.86],[-161.91,70.33],[-160.93,70.45],[-159.04,70.89],[-158.12,70.82],[-156.58,71.36],[-155.07,71.15],[-154.34,70.7],[-153.9,70.89],[-152.21,70.83],[-152.27,70.6],[-150.74,70.43],[-149.72,70.53],[-147.61,70.21],[-145.69,70.12],[-144.92,69.99],[-143.59,70.15],[-142.07,69.85],[-140.99,69.71],[-139.12,69.47],[-137.55,68.99],[-136.5,68.9],[-135.63,69.32],[-134.41,69.63],[-132.93,69.51],[-131.43,69.94],[-129.79,70.19],[-129.11,69.78],[-128.36,70.01],[-128.14,70.48],[-127.45,70.38],[-125.76,69.48],[-124.42,70.16],[-124.29,69.4],[-123.06,69.56],[-122.68,69.86],[-121.47,69.8],[-119.94,69.38],[-117.6,69.01],[-116.23,68.84],[-115.25,68.91],[-113.9,68.4],[-115.3,67.9],[-113.5,67.69],[-110.8,67.81],[-109.95,67.98],[-108.88,67.38],[-107.79,67.89],[-108.81,68.31],[-108.17,68.65],[-106.95,68.7],[-106.15,68.8],[-105.34,68.56],[-104.34,68.02],[-103.22,68.1],[-101.45,67.65],[-99.9,67.81],[-98.44,67.78],[-98.56,68.4],[-97.67,68.58],[-96.12,68.24],[-96.13,67.29],[-95.49,68.09],[-94.68,68.06],[-94.23,69.07],[-95.3,69.69],[-96.47,70.09],[-96.39,71.19],[-95.21,71.92],[-93.89,71.76],[-92.88,71.32],[-91.52,70.19],[-92.41,69.7],[-90.55,69.5]],[[-114.17,73.12],[-114.67,72.65],[-112.44,72.96],[-111.05,72.45],[-109.92,72.96],[-109.01,72.63],[-108.19,71.65],[-107.69,72.07],[-108.4,73.09],[-107.52,73.24],[-106.52,73.08],[-105.4,72.67],[-104.77,71.7],[-104.46,70.99],[-102.79,70.5],[-100.98,70.02],[-101.09,69.58],[-102.73,69.5],[-102.09,69.12],[-102.43,68.75],[-104.24,68.91],[-105.96,69.18],[-107.12,69.12],[-109,68.78],[-111.97,68.6],[-113.31,68.54],[-113.85,69.01],[-115.22,69.28],[-116.11,69.17],[-117.34,69.96],[-116.67,70.07],[-115.13,70.24],[-113.72,70.19],[-112.42,70.37],[-114.35,70.6],[-116.49,70.52],[-117.9,70.54],[-118.43,70.91],[-116.11,71.31],[-117.66,71.3],[-119.4,71.56],[-118.56,72.31],[-117.87,72.71],[-115.19,73.31],[-114.17,73.12]],[[-104.5,73.42],[-105.38,72.76],[-106.94,73.46],[-106.6,73.6],[-105.26,73.64],[-104.5,73.42]],[[-76.34,73.1],[-76.25,72.83],[-77.31,72.86],[-78.39,72.88],[-79.49,72.74],[-79.78,72.8],[-80.88,73.33],[-80.83,73.69],[-80.35,73.76],[-78.06,73.65],[-76.34,73.1]],[[-86.56,73.16],[-85.77,72.53],[-84.85,73.34],[-82.32,73.75],[-80.6,72.72],[-80.75,72.06],[-78.77,72.35],[-77.82,72.75],[-75.61,72.24],[-74.23,71.77],[-74.1,71.33],[-72.24,71.56],[-71.2,70.92],[-68.79,70.53],[-67.91,70.12],[-66.97,69.19],[-68.81,68.72],[-66.45,68.07],[-64.86,67.85],[-63.42,66.93],[-61.85,66.86],[-62.16,66.16],[-63.92,65.0],[-65.15,65.43],[-66.72,66.39],[-68.02,66.26],[-68.14,65.69],[-67.09,65.11],[-65.73,64.65],[-65.32,64.38],[-64.67,63.39],[-65.01,62.67],[-66.28,62.95],[-68.78,63.75],[-67.37,62.88],[-66.33,62.28],[-66.17,61.93],[-68.88,62.33],[-71.02,62.91],[-72.24,63.4],[-71.89,63.68],[-73.38,64.19],[-74.83,64.68],[-74.82,64.39],[-77.71,64.23],[-78.56,64.57],[-77.9,65.31],[-76.02,65.33],[-73.96,65.45],[-74.29,65.81],[-73.94,66.31],[-72.65,67.28],[-72.93,67.73],[-73.31,68.07],[-74.84,68.55],[-76.87,68.89],[-76.23,69.15],[-77.29,69.77],[-78.17,69.83],[-78.96,70.17],[-79.49,69.87],[-81.31,69.74],[-84.94,69.97],[-87.06,70.26],[-88.68,70.41],[-89.51,70.76],[-88.47,71.22],[-89.89,71.22],[-90.21,72.24],[-89.44,73.13],[-88.41,73.54],[-85.83,73.8],[-86.56,73.16]],[[-100.36,73.84],[-99.16,73.63],[-97.38,73.76],[-97.12,73.47],[-98.05,72.99],[-96.54,72.56],[-96.72,71.66],[-98.36,71.27],[-99.32,71.36],[-100.01,71.74],[-102.5,72.51],[-102.48,72.83],[-100.44,72.71],[-101.54,73.36],[-100.36,73.84]],[[143.6,73.21],[142.09,73.21],[140.04,73.32],[139.86,73.37],[140.81,73.77],[142.06,73.86],[143.48,73.48],[143.6,73.21]],[[-93.2,72.77],[-94.27,72.02],[-95.41,72.06],[-96.03,72.94],[-96.02,73.44],[-95.5,73.86],[-94.5,74.13],[-92.42,74.1],[-90.51,73.86],[-92.0,72.97],[-93.2,72.77]],[[-120.46,71.4],[-123.09,70.9],[-123.62,71.34],[-125.93,71.87],[-125.59,72.19],[-124.81,73.02],[-123.94,73.68],[-124.92,74.29],[-121.54,74.45],[-120.11,74.24],[-117.56,74.19],[-116.58,73.9],[-115.51,73.48],[-116.77,73.22],[-119.22,72.52],[-120.46,71.82],[-120.46,71.4]],[[150.73,75.08],[149.58,74.69],[147.98,74.78],[146.12,75.17],[146.36,75.5],[148.22,75.35],[150.73,75.08]],[[-93.61,74.98],[-94.16,74.59],[-95.61,74.67],[-96.82,74.93],[-96.29,75.38],[-94.85,75.65],[-93.98,75.3],[-93.61,74.98]],[[145.09,75.56],[144.3,74.82],[140.61,74.85],[138.96,74.61],[136.97,75.26],[137.51,75.95],[138.83,76.14],[141.47,76.09],[145.09,75.56]],[[-98.5,76.72],[-97.74,76.26],[-97.7,75.74],[-98.16,75],[-99.81,74.9],[-100.88,75.06],[-100.86,75.64],[-102.5,75.56],[-102.57,76.34],[-101.49,76.31],[-99.98,76.65],[-98.58,76.59],[-98.5,76.72]],[[-108.21,76.2],[-107.82,75.85],[-106.93,76.01],[-105.88,75.97],[-105.7,75.48],[-106.31,75.01],[-109.7,74.85],[-112.22,74.42],[-113.74,74.39],[-113.87,74.72],[-111.79,75.16],[-116.31,75.04],[-117.71,75.22],[-116.35,76.2],[-115.4,76.48],[-112.59,76.14],[-110.81,75.55],[-109.07,75.47],[-110.5,76.43],[-109.58,76.79],[-108.55,76.68],[-108.21,76.2]],[[57.54,70.72],[56.94,70.63],[53.68,70.76],[53.41,71.21],[51.6,71.47],[51.46,72.01],[52.48,72.23],[52.44,72.77],[54.43,73.63],[53.51,73.75],[55.9,74.63],[55.63,75.08],[57.87,75.61],[61.17,76.25],[64.5,76.44],[66.21,76.81],[68.16,76.94],[68.85,76.54],[68.18,76.23],[64.64,75.74],[61.58,75.26],[58.48,74.31],[56.99,73.33],[55.42,72.37],[55.62,71.54],[57.54,70.72]],[[-94.68,77.1],[-93.57,76.78],[-91.61,76.78],[-90.74,76.45],[-90.97,76.07],[-89.82,75.85],[-89.19,75.61],[-87.84,75.57],[-86.38,75.48],[-84.79,75.7],[-82.75,75.78],[-81.13,75.71],[-80.06,75.34],[-79.83,74.92],[-80.46,74.66],[-81.95,74.44],[-83.23,74.56],[-86.1,74.41],[-88.15,74.39],[-89.76,74.52],[-92.42,74.84],[-92.77,75.39],[-92.89,75.88],[-93.89,76.32],[-95.96,76.44],[-97.12,76.75],[-96.75,77.16],[-94.68,77.1]],[[-116.2,77.65],[-116.34,76.88],[-117.11,76.53],[-118.04,76.48],[-119.9,76.05],[-121.5,75.9],[-122.85,76.12],[-122.85,76.12],[-121.16,76.86],[-119.1,77.51],[-117.57,77.5],[-116.2,77.65]],[[106.97,76.97],[107.24,76.48],[108.15,76.72],[111.08,76.71],[113.33,76.22],[114.13,75.85],[113.89,75.33],[112.78,75.03],[110.15,74.48],[109.4,74.18],[110.64,74.04],[112.12,73.79],[113.02,73.98],[113.53,73.34],[113.97,73.59],[115.57,73.75],[118.78,73.59],[119.02,73.12],[123.2,72.97],[123.26,73.74],[125.38,73.56],[126.98,73.57],[128.59,73.04],[129.05,72.4],[128.46,71.98],[129.72,71.19],[131.29,70.79],[132.25,71.84],[133.86,71.39],[135.56,71.66],[137.5,71.35],[138.23,71.63],[139.87,71.49],[139.15,72.42],[140.47,72.85],[149.5,72.2],[150.35,71.61],[152.97,70.84],[157.01,71.03],[159.0,70.87],[159.83,70.45],[159.71,69.72],[160.94,69.44],[162.28,69.64],[164.05,69.67],[165.94,69.47],[167.84,69.58],[169.58,68.69],[170.82,69.01],[170.01,69.65],[170.45,70.1],[173.64,69.82],[175.72,69.88],[178.6,69.4],[180,68.96],[180,64.98],[179.99,64.97],[178.71,64.53],[177.41,64.61],[178.31,64.08],[178.91,63.25],[179.37,62.98],[179.49,62.57],[179.23,62.3],[177.36,62.52],[174.57,61.77],[173.68,61.65],[172.15,60.95],[170.7,60.34],[170.33,59.88],[168.9,60.57],[166.3,59.79],[165.84,60.16],[164.88,59.73],[163.54,59.87],[163.22,59.21],[162.02,58.24],[162.05,57.84],[163.19,57.62],[163.06,56.16],[162.13,56.12],[161.7,55.29],[162.12,54.86],[160.37,54.34],[160.02,53.2],[158.53,52.96],[158.23,51.94],[156.79,51.01],[156.42,51.7],[155.99,53.16],[155.43,55.38],[155.91,56.77],[156.76,57.36],[156.81,57.83],[158.36,58.06],[160.15,59.31],[161.87,60.34],[163.67,61.14],[164.47,62.55],[163.26,62.47],[162.66,61.64],[160.12,60.54],[159.3,61.77],[156.72,61.43],[154.22,59.76],[155.04,59.15],[152.81,58.88],[151.27,58.78],[151.34,59.5],[149.78,59.66],[148.54,59.16],[145.49,59.34],[142.2,59.04],[138.96,57.09],[135.13,54.73],[136.7,54.6],[137.19,53.98],[138.16,53.76],[138.8,54.25],[139.9,54.19],[141.35,53.09],[141.38,52.24],[140.6,51.24],[140.51,50.05],[140.06,48.45],[138.55,47.0],[138.22,46.31],[136.86,45.14],[135.52,43.99],[134.87,43.4],[133.54,42.81],[132.91,42.8],[132.28,43.28],[130.94,42.55],[130.78,42.22],[130.4,42.28],[129.97,41.94],[129.67,41.6],[129.71,40.88],[129.19,40.66],[129.01,40.49],[128.63,40.19],[127.97,40.03],[127.53,39.76],[127.5,39.32],[127.39,39.21],[127.78,39.05],[128.35,38.61],[129.21,37.43],[129.46,36.78],[129.47,35.63],[129.09,35.08],[128.19,34.89],[127.39,34.48],[126.49,34.39],[126.37,34.93],[126.56,35.68],[126.12,36.73],[126.86,36.89],[126.17,37.75],[125.69,37.94],[125.57,37.75],[125.28,37.67],[125.24,37.86],[124.98,37.95],[124.71,38.11],[124.99,38.55],[125.22,38.67],[125.13,38.85],[125.39,39.39],[125.32,39.55],[124.74,39.66],[124.27,39.93],[122.87,39.64],[122.13,39.17],[121.05,38.9],[121.59,39.36],[121.38,39.75],[122.17,40.42],[121.64,40.95],[120.77,40.59],[119.64,39.9],[119.02,39.25],[118.04,39.2],[117.53,38.74],[118.06,38.06],[118.88,37.9],[118.91,37.45],[119.7,37.16],[120.82,37.87],[121.71,37.48],[122.36,37.45],[122.52,36.93],[121.1,36.65],[120.64,36.11],[119.66,35.61],[119.15,34.91],[120.23,34.36],[120.62,33.38],[121.23,32.46],[121.91,31.69],[121.89,30.95],[121.26,30.68],[121.5,30.14],[122.09,29.83],[121.94,29.02],[121.68,28.23],[121.13,28.14],[120.4,27.05],[119.59,25.74],[118.66,24.55],[117.28,23.62],[115.89,22.78],[114.76,22.67],[114.15,22.22],[113.81,22.55],[113.24,22.05],[111.84,21.55],[110.79,21.4],[110.44,20.34],[109.89,20.28],[109.63,21.01],[109.86,21.4],[108.52,21.72],[108.05,21.55],[106.72,20.7],[105.88,19.75],[105.66,19.06],[106.43,18.0],[107.36,16.7],[108.27,16.08],[108.88,15.28],[109.34,13.43],[109.2,11.67],[108.37,11.01],[107.22,10.36],[106.41,9.53],[105.16,8.6],[104.8,9.24],[105.08,9.92],[104.33,10.49],[103.5,10.63],[103.09,11.15],[102.59,12.19],[101.69,12.65],[100.83,12.63],[100.98,13.41],[100.1,13.41],[100.02,12.31],[99.48,10.85],[99.15,9.96],[99.22,9.24],[99.87,9.21],[100.28,8.3],[100.46,7.43],[101.02,6.86],[101.62,6.74],[102.14,6.22],[102.37,6.13],[102.96,5.52],[103.38,4.86],[103.44,4.18],[103.33,3.73],[103.43,3.38],[103.5,2.79],[103.85,2.52],[104.25,1.63],[104.23,1.29],[103.52,1.23],[102.57,1.97],[101.39,2.76],[101.27,3.27],[100.7,3.94],[100.56,4.77],[100.2,5.31],[100.31,6.04],[100.09,6.46],[99.69,6.85],[99.52,7.34],[98.99,7.91],[98.5,8.38],[98.34,7.79],[98.15,8.35],[98.26,8.97],[98.55,9.93],[98.46,10.68],[98.76,11.44],[98.43,12.03],[98.51,13.12],[98.1,13.64],[97.78,14.84],[97.6,16.1],[97.16,16.93],[96.51,16.43],[95.37,15.71],[94.81,15.8],[94.19,16.04],[94.53,17.28],[94.32,18.21],[93.54,19.37],[93.66,19.73],[93.08,19.86],[92.37,20.67],[92.08,21.19],[92.03,21.7],[91.83,22.18],[91.42,22.77],[90.5,22.81],[90.59,22.39],[90.27,21.84],[89.85,22.04],[89.7,21.86],[89.42,21.97],[89.03,22.06],[88.89,21.69],[88.21,21.7],[86.98,21.5],[87.03,20.74],[86.5,20.15],[85.06,19.48],[83.94,18.3],[83.19,17.67],[82.19,17.02],[82.19,16.56],[81.69,16.31],[80.79,15.95],[80.32,15.9],[80.03,15.14],[80.23,13.84],[80.29,13.01],[79.86,12.06],[79.86,10.36],[79.34,10.31],[78.89,9.55],[79.19,9.22],[78.28,8.93],[77.94,8.25],[77.54,7.97],[76.59,8.9],[76.13,10.3],[75.75,11.31],[75.4,11.78],[74.86,12.74],[74.62,13.99],[74.44,14.62],[73.53,15.99],[73.12,17.93],[72.82,19.21],[72.82,20.42],[72.63,21.36],[71.18,20.76],[70.47,20.88],[69.16,22.09],[69.64,22.45],[69.35,22.84],[68.18,23.69],[67.44,23.94],[67.15,24.66],[66.37,25.43],[64.53,25.24],[62.91,25.22],[61.5,25.08],[59.62,25.38],[58.53,25.61],[57.4,25.74],[56.97,26.97],[56.49,27.14],[55.72,26.96],[54.72,26.48],[53.49,26.81],[52.48,27.58],[51.52,27.87],[50.85,28.81],[50.12,30.15],[49.58,29.99],[48.94,30.32],[48.57,29.93],[47.97,29.98],[48.18,29.53],[48.09,29.31],[48.42,28.55],[48.81,27.69],[49.3,27.46],[49.47,27.11],[50.15,26.69],[50.21,26.28],[50.11,25.94],[50.24,25.61],[50.53,25.33],[50.66,25.0],[50.81,24.75],[50.74,25.48],[51.01,26.01],[51.29,26.11],[51.59,25.8],[51.61,25.22],[51.39,24.63],[51.58,24.25],[51.76,24.29],[51.79,24.02],[52.58,24.18],[53.4,24.15],[54.01,24.12],[54.69,24.8],[55.44,25.44],[56.07,26.06],[56.36,26.4],[56.49,26.31],[56.39,25.9],[56.26,25.71],[56.4,24.92],[56.85,24.24],[57.4,23.88],[58.14,23.75],[58.73,23.57],[59.18,22.99],[59.45,22.66],[59.81,22.53],[59.81,22.31],[59.44,21.71],[59.28,21.43],[58.86,21.11],[58.49,20.43],[58.03,20.48],[57.83,20.24],[57.67,19.74],[57.79,19.07],[57.69,18.94],[57.23,18.95],[56.61,18.57],[56.51,18.09],[56.28,17.88],[55.66,17.88],[55.27,17.63],[55.27,17.23],[54.79,16.95],[54.24,17.05],[53.57,16.71],[53.11,16.65],[52.39,16.38],[52.19,15.94],[52.17,15.6],[51.17,15.18],[49.57,14.71],[48.68,14.0],[48.24,13.95],[47.94,14.01],[47.35,13.59],[46.72,13.4],[45.88,13.35],[45.63,13.29],[45.41,13.03],[45.14,12.95],[44.99,12.7],[44.49,12.72],[44.18,12.59],[43.48,12.64],[43.22,13.22],[43.25,13.77],[43.09,14.06],[42.89,14.8],[42.6,15.21],[42.81,15.26],[42.7,15.72],[42.82,15.91],[42.78,16.35],[42.65,16.77],[42.35,17.08],[42.27,17.47],[41.75,17.83],[41.22,18.67],[40.94,19.49],[40.25,20.17],[39.8,20.34],[39.14,21.29],[39.02,21.99],[39.07,22.58],[38.49,23.69],[38.02,24.08],[37.48,24.29],[37.15,24.86],[37.21,25.08],[36.93,25.6],[36.64,25.83],[36.25,26.57],[35.64,27.38],[35.13,28.06],[34.63,28.06],[34.79,28.61],[34.83,28.96],[34.96,29.36],[34.92,29.5],[34.64,29.1],[34.43,28.34],[34.15,27.82],[33.92,27.65],[33.59,27.97],[33.14,28.42],[32.42,29.85],[32.32,29.76],[32.73,28.71],[33.35,27.7],[34.1,26.14],[34.47,25.6],[34.8,25.03],[35.69,23.93],[35.49,23.75],[35.53,23.1],[36.69,22.2],[36.87,22.0],[37.19,21.02],[36.97,20.84],[37.11,19.81],[37.48,18.61],[37.86,18.37],[38.41,18.0],[38.99,16.84],[39.27,15.92],[39.81,15.44],[41.18,14.49],[41.73,13.92],[42.28,13.34],[42.59,13.0],[43.08,12.7],[43.32,12.39],[43.29,11.97],[42.72,11.74],[43.15,11.46],[43.47,11.28],[43.67,10.86],[44.12,10.45],[44.61,10.44],[45.56,10.7],[46.65,10.82],[47.53,11.13],[48.02,11.19],[48.38,11.38],[48.95,11.41],[49.27,11.43],[49.73,11.58],[50.26,11.68],[50.73,12.02],[51.11,12.02],[51.13,11.75],[51.04,11.17],[51.05,10.64],[50.83,10.28],[50.55,9.2],[50.07,8.08],[49.45,6.8],[48.59,5.34],[47.74,4.22],[46.56,2.86],[45.56,2.05],[44.07,1.05],[43.14,0.29],[42.04,-0.92],[41.81,-1.45],[41.59,-1.68],[40.88,-2.08],[40.64,-2.5],[40.26,-2.57],[40.12,-3.28],[39.8,-3.68],[39.6,-4.35],[39.2,-4.68],[38.74,-5.91],[38.8,-6.48],[39.44,-6.84],[39.47,-7.1],[39.19,-7.7],[39.25,-8.01],[39.19,-8.49],[39.54,-9.11],[39.95,-10.1],[40.32,-10.32],[40.48,-10.77],[40.44,-11.76],[40.56,-12.64],[40.6,-14.2],[40.78,-14.69],[40.48,-15.41],[40.09,-16.1],[39.45,-16.72],[38.54,-17.1],[37.41,-17.59],[36.28,-18.66],[35.9,-18.84],[35.2,-19.55],[34.79,-19.78],[34.7,-20.5],[35.18,-21.25],[35.37,-21.84],[35.39,-22.14],[35.56,-22.09],[35.53,-23.07],[35.37,-23.54],[35.61,-23.71],[35.46,-24.12],[35.04,-24.48],[34.22,-24.82],[33.01,-25.36],[32.57,-25.73],[32.66,-26.15],[32.92,-26.22],[32.83,-26.74],[32.58,-27.47],[32.46,-28.3],[32.2,-28.75],[31.52,-29.26],[31.33,-29.4],[30.9,-29.91],[30.62,-30.42],[30.06,-31.14],[28.93,-32.17],[28.22,-32.77],[27.46,-33.23],[26.42,-33.61],[25.91,-33.67],[25.78,-33.94],[25.17,-33.8],[24.68,-33.99],[23.59,-33.79],[22.99,-33.92],[22.57,-33.86],[21.54,-34.26],[20.69,-34.42],[20.07,-34.8],[19.62,-34.82],[19.19,-34.46],[18.86,-34.44],[18.42,-34.0],[18.38,-34.14],[18.24,-33.87],[18.25,-33.28],[17.93,-32.61],[18.25,-32.43],[18.22,-31.66],[17.57,-30.73],[17.06,-29.88],[17.06,-29.88],[16.35,-28.58],[15.6,-27.82],[15.21,-27.09],[14.99,-26.12],[14.74,-25.39],[14.41,-23.85],[14.39,-22.66],[14.26,-22.11],[13.87,-21.7],[13.35,-20.87],[12.83,-19.67],[12.61,-19.05],[11.79,-18.07],[11.73,-17.3],[11.64,-16.67],[11.78,-15.79],[12.12,-14.88],[12.18,-14.45],[12.5,-13.55],[12.74,-13.14],[13.31,-12.48],[13.63,-12.04],[13.74,-11.3],[13.69,-10.73],[13.39,-10.37],[13.12,-9.77],[12.88,-9.17],[12.93,-8.96],[13.24,-8.56],[12.93,-7.6],[12.73,-6.93],[12.23,-6.29],[12.32,-6.1],[12.18,-5.79],[11.92,-5.04],[11.09,-3.98],[10.07,-2.97],[9.41,-2.14],[8.8,-1.11],[8.83,-0.78],[9.05,-0.46],[9.29,0.27],[9.49,1.01],[9.31,1.16],[9.65,2.28],[9.8,3.07],[9.4,3.73],[8.95,3.9],[8.74,4.35],[8.49,4.5],[8.5,4.77],[7.46,4.41],[7.08,4.46],[6.7,4.24],[5.9,4.26],[5.36,4.89],[5.03,5.61],[4.33,6.27],[3.57,6.26],[2.69,6.26],[1.87,6.14],[1.06,5.93],[-0.51,5.34],[-1.06,5.0],[-1.96,4.71],[-2.86,4.99],[-3.31,4.98],[-4.01,5.18],[-4.65,5.17],[-5.83,4.99],[-6.53,4.71],[-7.52,4.34],[-7.71,4.36],[-7.97,4.36],[-9.0,4.83],[-9.91,5.59],[-10.77,6.14],[-11.44,6.79],[-11.71,6.86],[-12.43,7.26],[-12.95,7.8],[-13.12,8.16],[-13.25,8.9],[-13.69,9.49],[-14.07,9.89],[-14.33,10.02],[-14.58,10.21],[-14.69,10.66],[-14.84,10.88],[-15.13,11.04],[-15.66,11.46],[-16.09,11.52],[-16.31,11.81],[-16.31,11.96],[-16.61,12.17],[-16.68,12.38],[-16.84,13.15],[-16.71,13.6],[-17.13,14.37],[-17.62,14.73],[-17.19,14.92],[-16.7,15.62],[-16.46,16.14],[-16.55,16.67],[-16.27,17.17],[-16.15,18.11],[-16.26,19.1],[-16.38,19.59],[-16.28,20.09],[-16.54,20.57],[-17.06,21.0],[-17.02,21.42],[-16.97,21.89],[-16.59,22.16],[-16.26,22.68],[-16.33,23.02],[-15.98,23.72],[-15.43,24.36],[-15.09,24.52],[-14.82,25.1],[-14.8,25.64],[-14.44,26.25],[-13.77,26.62],[-13.14,27.64],[-12.62,28.04],[-11.69,28.15],[-10.9,28.83],[-10.4,29.1],[-9.56,29.93],[-9.81,31.18],[-9.43,32.04],[-9.3,32.56],[-8.66,33.24],[-7.65,33.7],[-6.91,34.11],[-6.24,35.15],[-5.93,35.76],[-5.19,35.76],[-4.59,35.33],[-3.64,35.4],[-2.6,35.18],[-2.17,35.17],[-1.21,35.71],[-0.13,35.89],[0.5,36.3],[1.47,36.61],[3.16,36.78],[4.82,36.87],[5.32,36.72],[6.26,37.11],[7.33,37.12],[7.74,36.89],[8.42,36.95],[9.51,37.35],[10.21,37.23],[10.18,36.72],[11.03,37.09],[11.1,36.9],[10.6,36.41],[10.59,35.95],[10.94,35.7],[10.81,34.83],[10.15,34.33],[10.34,33.79],[10.86,33.77],[11.11,33.29],[11.49,33.14],[12.66,32.79],[13.08,32.88],[13.92,32.71],[15.25,32.27],[15.71,31.38],[16.61,31.18],[18.02,30.76],[19.09,30.27],[19.57,30.53],[20.05,30.99],[19.82,31.75],[20.13,32.24],[20.85,32.71],[21.54,32.84],[22.9,32.64],[23.24,32.19],[23.61,32.19],[23.93,32.02],[24.92,31.9],[25.16,31.57],[26.5,31.59],[27.46,31.32],[28.45,31.03],[28.91,30.87],[29.68,31.19],[30.1,31.47],[30.98,31.56],[31.69,31.43],[31.96,30.93],[32.19,31.26],[32.99,31.02],[33.77,30.97],[34.27,31.22],[34.56,31.55],[34.49,31.61],[34.75,32.07],[34.96,32.83],[35.1,33.08],[35.13,33.09],[35.48,33.91],[35.98,34.61],[36.0,34.64],[35.91,35.41],[36.15,35.82],[35.78,36.28],[36.16,36.65],[35.55,36.57],[34.71,36.8],[34.03,36.22],[32.51,36.11],[31.7,36.64],[30.62,36.68],[30.39,36.26],[29.7,36.14],[28.73,36.68],[27.64,36.66],[27.05,37.65],[26.32,38.21],[26.8,38.99],[26.17,39.46],[27.28,40.42],[28.82,40.46],[29.24,41.22],[31.15,41.09],[32.35,41.74],[33.51,42.02],[35.17,42.04],[36.91,41.34],[38.35,40.95],[39.51,41.1],[40.37,41.01],[41.55,41.54],[41.7,41.96],[41.45,42.65],[40.88,43.01],[40.32,43.13],[39.96,43.44],[38.68,44.28],[37.54,44.66],[36.68,45.24],[37.4,45.4],[38.23,46.24],[37.67,46.64],[39.15,47.04],[39.12,47.26],[38.22,47.1],[37.43,47.02],[36.76,46.7],[35.82,46.65],[34.96,46.27],[35.02,45.65],[35.51,45.41],[36.53,45.47],[36.33,45.11],[35.24,44.94],[33.88,44.36],[33.33,44.56],[33.55,45.03],[32.45,45.33],[32.63,45.52],[33.59,45.85],[33.3,46.08],[31.74,46.33],[31.68,46.71],[30.75,46.58],[30.38,46.03],[29.6,45.29],[29.63,45.04],[29.14,44.82],[28.84,44.91],[28.56,43.71],[28.04,43.29],[27.67,42.58],[28.0,42.01],[28.12,41.62],[28.99,41.3],[28.81,41.05],[27.62,41.0],[27.19,40.69],[26.36,40.15],[26.04,40.62],[26.06,40.82],[25.45,40.85],[24.93,40.95],[23.71,40.69],[24.41,40.13],[23.9,39.96],[23.34,39.96],[22.81,40.48],[22.63,40.26],[22.85,39.66],[23.35,39.19],[22.97,38.97],[23.53,38.51],[24.03,38.22],[24.04,37.66],[23.12,37.92],[23.41,37.41],[22.78,37.31],[23.15,36.42],[22.49,36.41],[21.67,36.85],[21.3,37.65],[21.12,38.31],[20.73,38.77],[20.22,39.34],[20.15,39.63],[19.98,39.7],[19.96,39.92],[19.41,40.25],[19.32,40.73],[19.4,41.41],[19.54,41.72],[19.37,41.88],[19.16,41.96],[18.88,42.28],[18.45,42.48],[17.51,42.85],[16.93,43.21],[16.02,43.51],[15.17,44.24],[15.38,44.32],[14.92,44.74],[14.9,45.08],[14.26,45.23],[13.95,44.8],[13.66,45.14],[13.68,45.48],[13.72,45.5],[13.94,45.59],[13.14,45.74],[12.33,45.38],[12.38,44.89],[12.26,44.6],[12.59,44.09],[13.53,43.59],[14.03,42.76],[15.14,41.96],[15.93,41.96],[16.17,41.74],[15.89,41.54],[16.79,41.18],[17.52,40.88],[18.38,40.36],[18.48,40.17],[18.29,39.81],[17.74,40.28],[16.87,40.44],[16.45,39.8],[17.17,39.42],[17.05,38.9],[16.64,38.84],[16.1,37.99],[15.68,37.91],[15.69,38.21],[15.89,38.75],[16.11,38.96],[15.72,39.54],[15.41,40.05],[15.0,40.17],[14.7,40.6],[14.06,40.79],[13.63,41.19],[12.89,41.25],[12.11,41.7],[11.19,42.36],[10.51,42.93],[10.2,43.92],[9.7,44.04],[8.89,44.37],[8.43,44.23],[7.85,43.77],[7.44,43.69],[6.53,43.13],[4.56,43.4],[3.1,43.08],[2.99,42.47],[3.04,41.89],[2.09,41.23],[0.81,41.01],[0.72,40.68],[0.11,40.12],[-0.28,39.31],[0.11,38.74],[-0.47,38.29],[-0.68,37.64],[-1.44,37.44],[-2.15,36.67],[-3.42,36.66],[-4.37,36.68],[-5.0,36.32],[-5.38,35.95],[-5.87,36.03],[-6.24,36.37],[-6.52,36.94],[-7.45,37.1],[-7.86,36.84],[-8.38,36.98],[-8.9,36.87],[-8.75,37.65],[-8.84,38.27],[-9.29,38.36],[-9.53,38.74],[-9.45,39.39],[-9.05,39.76],[-8.98,40.16],[-8.77,40.76],[-8.79,41.18],[-8.99,41.54],[-9.03,41.88],[-8.98,42.59],[-9.39,43.03],[-7.98,43.75],[-6.75,43.57],[-5.41,43.57],[-4.35,43.4],[-3.52,43.46],[-1.9,43.42],[-1.38,44.02],[-1.19,46.01],[-2.23,47.06],[-2.96,47.57],[-4.49,47.96],[-4.59,48.68],[-3.3,48.9],[-1.62,48.64],[-1.93,49.78],[-0.99,49.35],[1.34,50.13],[1.64,50.95],[2.51,51.15],[3.32,51.35],[3.83,51.62],[4.71,53.09],[6.07,53.51],[6.91,53.48],[7.1,53.69],[7.94,53.75],[8.12,53.53],[8.8,54.02],[8.57,54.4],[8.53,54.96],[8.12,55.52],[8.09,56.54],[8.26,56.81],[8.54,57.11],[9.42,57.17],[9.78,57.45],[10.58,57.73],[10.55,57.22],[10.25,56.89],[10.37,56.61],[10.91,56.46],[10.67,56.08],[10.37,56.19],[9.65,55.47],[9.92,54.98],[9.94,54.6],[10.95,54.36],[10.94,54.01],[11.96,54.2],[12.52,54.47],[13.65,54.08],[14.12,53.76],[14.8,54.05],[16.36,54.51],[17.62,54.85],[18.62,54.68],[18.7,54.44],[19.66,54.43],[19.89,54.87],[21.27,55.19],[21.06,56.03],[21.09,56.78],[21.58,57.41],[22.52,57.75],[23.32,57.01],[24.12,57.03],[24.31,57.79],[24.43,58.38],[24.06,58.26],[23.43,58.61],[23.34,59.19],[24.6,59.47],[25.86,59.61],[26.95,59.45],[27.98,59.48],[29.12,60.03],[28.07,60.5],[26.26,60.42],[24.5,60.06],[22.87,59.85],[22.29,60.39],[21.32,60.72],[21.54,61.71],[21.06,62.61],[21.54,63.19],[22.44,63.82],[24.73,64.9],[25.4,65.11],[25.29,65.53],[23.9,66.01],[22.18,65.72],[21.21,65.03],[21.37,64.41],[19.78,63.61],[17.85,62.75],[17.12,61.34],[17.83,60.64],[18.79,60.08],[17.87,58.95],[16.83,58.72],[16.45,57.04],[15.88,56.1],[14.67,56.2],[14.1,55.41],[12.94,55.36],[12.63,56.31],[11.79,57.44],[11.03,58.86],[10.36,59.47],[8.38,58.31],[7.05,58.08],[5.67,58.59],[5.31,59.66],[4.99,61.97],[5.91,62.61],[8.55,63.45],[10.53,64.49],[12.36,65.88],[14.76,67.81],[16.44,68.56],[19.18,69.82],[21.38,70.26],[23.02,70.2],[24.55,71.03],[26.37,70.99],[28.17,71.19],[31.29,70.45],[30.01,70.19],[31.1,69.56],[32.13,69.91],[33.78,69.3],[36.51,69.06],[40.29,67.93],[41.06,67.46],[41.13,66.79],[40.02,66.27],[38.38,66.0],[33.92,66.76],[33.18,66.63],[34.81,65.9],[34.94,64.41],[36.23,64.11],[37.01,63.85],[37.14,64.33],[36.52,64.78],[37.18,65.14],[39.59,64.52],[40.44,64.76],[39.76,65.5],[42.09,66.48],[43.02,66.42],[43.95,66.07],[44.53,66.76],[43.7,67.35],[44.19,67.95],[43.45,68.57],[46.25,68.25],[46.82,67.69],[45.56,67.57],[45.56,67.01],[46.35,66.67],[47.89,66.88],[48.14,67.52],[50.23,68.0],[53.72,68.86],[54.47,68.81],[53.49,68.2],[54.73,68.1],[55.44,68.44],[57.32,68.47],[58.8,68.88],[59.94,68.28],[61.08,68.94],[60.03,69.52],[60.55,69.85],[63.5,69.55],[64.89,69.23],[68.51,68.09],[69.18,68.62],[68.16,69.14],[68.14,69.36],[66.93,69.45],[67.26,69.93],[66.72,70.71],[66.69,71.03],[68.54,71.93],[69.2,72.84],[69.94,73.04],[72.59,72.78],[72.8,72.22],[71.85,71.41],[72.47,71.09],[72.79,70.39],[72.56,69.02],[73.67,68.41],[73.24,67.74],[71.28,66.32],[72.42,66.17],[72.82,66.53],[73.92,66.79],[74.19,67.28],[75.05,67.76],[74.47,68.33],[74.94,68.99],[73.84,69.07],[73.6,69.63],[74.4,70.63],[73.1,71.45],[74.89,72.12],[74.66,72.83],[75.16,72.86],[75.68,72.3],[75.29,71.34],[76.36,71.15],[75.9,71.87],[77.58,72.27],[79.65,72.32],[81.5,71.75],[80.61,72.58],[80.51,73.65],[82.25,73.85],[84.66,73.81],[86.82,73.94],[86.01,74.46],[87.17,75.12],[88.32,75.14],[90.26,75.64],[92.9,75.77],[93.23,76.05],[95.86,76.14],[96.68,75.92],[98.92,76.45],[100.76,76.43],[101.04,76.86],[101.99,77.29],[104.35,77.7],[106.07,77.37],[104.71,77.13],[106.97,76.97]],[[49.11,41.28],[49.62,40.57],[50.08,40.53],[50.39,40.26],[49.57,40.18],[49.4,39.4],[49.22,39.05],[48.86,38.82],[48.88,38.32],[49.2,37.58],[50.15,37.37],[50.84,36.87],[52.26,36.7],[53.83,36.97],[53.92,37.2],[53.74,37.91],[53.88,38.95],[53.1,39.29],[53.36,39.98],[52.69,40.03],[52.92,40.88],[53.86,40.63],[54.74,40.95],[54.01,41.55],[53.72,42.12],[52.92,41.87],[52.81,41.14],[52.5,41.78],[52.45,42.03],[52.69,42.44],[52.5,42.79],[51.34,43.13],[50.89,44.03],[50.34,44.28],[50.31,44.61],[51.28,44.51],[51.32,45.25],[52.17,45.41],[53.04,45.26],[53.22,46.23],[53.04,46.85],[52.04,46.8],[51.19,47.05],[50.03,46.61],[49.1,46.4],[48.65,45.81],[47.68,45.64],[46.68,44.61],[47.59,43.66],[47.49,42.99],[48.58,41.81],[49.11,41.28]],[[-93.84,77.52],[-94.3,77.49],[-96.17,77.56],[-96.44,77.83],[-94.42,77.82],[-93.72,77.63],[-93.84,77.52]],[[-110.19,77.7],[-112.05,77.41],[-113.53,77.73],[-112.72,78.05],[-111.26,78.15],[-109.85,78.0],[-110.19,77.7]],[[24.72,77.85],[22.49,77.44],[20.73,77.68],[21.42,77.94],[20.81,78.25],[22.88,78.45],[23.28,78.08],[24.72,77.85]],[[-109.66,78.6],[-110.88,78.41],[-112.54,78.41],[-112.53,78.55],[-111.5,78.85],[-110.96,78.8],[-109.66,78.6]],[[-95.83,78.06],[-97.31,77.85],[-98.12,78.08],[-98.55,78.46],[-98.63,78.87],[-97.34,78.83],[-96.75,78.77],[-95.56,78.42],[-95.83,78.06]],[[-100.06,78.32],[-99.67,77.91],[-101.3,78.02],[-102.95,78.34],[-105.18,78.38],[-104.21,78.68],[-105.42,78.92],[-105.49,79.3],[-103.53,79.17],[-100.83,78.8],[-100.06,78.32]],[[105.08,78.31],[99.44,77.92],[101.26,79.23],[102.09,79.35],[102.84,79.28],[105.37,78.71],[105.08,78.31]],[[18.25,79.7],[21.54,78.96],[19.03,78.56],[18.47,77.83],[17.59,77.64],[17.12,76.81],[15.91,76.77],[13.76,77.38],[14.67,77.74],[13.17,78.02],[11.22,78.87],[10.44,79.65],[13.17,80.01],[13.72,79.66],[15.14,79.67],[15.52,80.02],[16.99,80.05],[18.25,79.7]],[[25.45,80.41],[27.41,80.06],[25.92,79.52],[23.02,79.4],[20.08,79.57],[19.9,79.84],[18.46,79.86],[17.37,80.32],[20.46,80.6],[21.91,80.36],[22.92,80.66],[25.45,80.41]],[[51.14,80.55],[49.79,80.42],[48.89,80.34],[48.75,80.18],[47.59,80.01],[46.5,80.25],[47.07,80.56],[44.85,80.59],[46.8,80.77],[48.32,80.78],[48.52,80.51],[49.1,80.75],[50.04,80.92],[51.52,80.7],[51.14,80.55]],[[99.94,78.88],[97.76,78.76],[94.97,79.04],[93.31,79.43],[92.55,80.14],[91.18,80.34],[93.78,81.02],[95.94,81.25],[97.88,80.75],[100.19,79.78],[99.94,78.88]],[[-87.02,79.66],[-85.81,79.34],[-87.19,79.04],[-89.04,78.29],[-90.8,78.22],[-92.88,78.34],[-93.95,78.75],[-93.94,79.11],[-93.15,79.38],[-94.97,79.37],[-96.08,79.71],[-96.71,80.16],[-96.02,80.6],[-95.32,80.91],[-94.3,80.98],[-94.74,81.21],[-92.41,81.26],[-91.13,80.72],[-89.45,80.51],[-87.81,80.32],[-87.02,79.66]],[[-68.5,83.11],[-65.83,83.03],[-63.68,82.9],[-61.85,82.63],[-61.89,82.36],[-64.33,81.93],[-66.75,81.73],[-67.66,81.5],[-65.48,81.51],[-67.84,80.9],[-69.47,80.62],[-71.18,79.8],[-73.24,79.63],[-73.88,79.43],[-76.91,79.32],[-75.53,79.2],[-76.22,79.02],[-75.39,78.53],[-76.34,78.18],[-77.89,77.9],[-78.36,77.51],[-79.76,77.21],[-79.62,76.98],[-77.91,77.02],[-77.89,76.78],[-80.56,76.18],[-83.17,76.45],[-86.11,76.3],[-87.6,76.42],[-89.49,76.47],[-89.62,76.95],[-87.77,77.18],[-88.26,77.9],[-87.65,77.97],[-84.98,77.54],[-86.34,78.18],[-87.96,78.37],[-87.15,78.76],[-85.38,79.0],[-85.09,79.35],[-86.51,79.74],[-86.93,80.25],[-84.2,80.21],[-83.41,80.1],[-81.85,80.46],[-84.1,80.58],[-87.6,80.52],[-89.37,80.86],[-90.2,81.26],[-91.37,81.55],[-91.59,81.89],[-90.1,82.08],[-88.93,82.12],[-86.97,82.28],[-85.5,82.65],[-84.26,82.6],[-83.18,82.32],[-82.42,82.86],[-81.1,83.02],[-79.31,83.13],[-76.25,83.17],[-75.72,83.06],[-72.83,83.23],[-70.67,83.17],[-68.5,83.11]],[[-27.1,83.52],[-20.85,82.73],[-22.69,82.34],[-26.52,82.3],[-31.9,82.2],[-31.4,82.02],[-27.86,82.13],[-24.84,81.79],[-22.9,82.09],[-22.07,81.73],[-23.17,81.15],[-20.62,81.52],[-15.77,81.91],[-12.77,81.72],[-12.21,81.29],[-16.29,80.58],[-16.85,80.35],[-20.05,80.18],[-17.73,80.13],[-18.9,79.4],[-19.7,78.75],[-19.67,77.64],[-18.47,76.99],[-20.04,76.94],[-21.68,76.63],[-19.83,76.1],[-19.6,75.25],[-20.67,75.16],[-19.37,74.3],[-21.59,74.22],[-20.43,73.82],[-20.76,73.46],[-22.17,73.31],[-23.57,73.31],[-22.31,72.63],[-22.3,72.18],[-24.28,72.6],[-24.79,72.33],[-23.44,72.08],[-22.13,71.47],[-21.75,70.66],[-23.54,70.47],[-24.31,70.86],[-25.54,71.43],[-25.2,70.75],[-26.36,70.23],[-23.73,70.18],[-22.35,70.13],[-25.03,69.26],[-27.75,68.47],[-30.67,68.13],[-31.78,68.12],[-32.81,67.74],[-34.2,66.68],[-36.35,65.98],[-37.04,65.94],[-38.38,65.69],[-39.81,65.46],[-40.67,64.84],[-40.68,64.14],[-41.19,63.48],[-42.82,62.68],[-42.42,61.9],[-42.87,61.07],[-43.38,60.1],[-44.79,60.04],[-46.26,60.85],[-48.26,60.86],[-49.23,61.41],[-49.9,62.38],[-51.63,63.63],[-52.14,64.28],[-52.28,65.18],[-53.66,66.1],[-53.3,66.84],[-53.97,67.19],[-52.98,68.36],[-51.48,68.73],[-51.08,69.15],[-50.87,69.93],[-52.01,69.57],[-52.56,69.43],[-53.46,69.28],[-54.68,69.61],[-54.75,70.29],[-54.36,70.82],[-53.43,70.84],[-51.39,70.57],[-53.11,71.2],[-54.0,71.55],[-55,71.41],[-55.83,71.65],[-54.72,72.59],[-55.33,72.96],[-56.12,73.65],[-57.32,74.71],[-58.6,75.1],[-58.59,75.52],[-61.27,76.1],[-63.39,76.18],[-66.06,76.13],[-68.5,76.06],[-69.66,76.38],[-71.4,77.01],[-68.78,77.32],[-66.76,77.38],[-71.04,77.64],[-73.3,78.04],[-73.16,78.43],[-69.37,78.91],[-65.71,79.39],[-65.32,79.76],[-68.02,80.12],[-67.15,80.52],[-63.69,81.21],[-62.23,81.32],[-62.65,81.77],[-60.28,82.03],[-57.21,82.19],[-54.13,82.2],[-53.04,81.89],[-50.39,82.44],[-48.0,82.06],[-46.6,81.99],[-44.52,81.66],[-46.9,82.2],[-46.76,82.63],[-43.41,83.23],[-39.9,83.18],[-38.62,83.55],[-35.09,83.65],[-27.1,83.52]]];
;
/* === assets/js/shpernda.js === */
(() => {
  'use strict';
  const groups=['daily','music','articles','books','news','materials','figures','media'];
  const icon=path=>'<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+path+'"/></svg>';
  const send=icon('M12 15V3m-5 5 5-5 5 5M5 12H3v9h18v-9h-2');
  function button(kind,id,title){
    const esc=window.VK.esc;
    return '<button type="button" class="btn btn--ghost btn--sm vk-share" data-share="'+esc(title||'Vithkuqi___')+'" data-kind="'+esc(kind)+'" data-ref="'+esc(id)+'">'+send+'<span>Shpërndaje</span></button>';
  }
  function publicURL({kind,id,slide,original}){
    const base='https://vithkuqi.com/'; // Adresa publike kanonike
    const target=new URL(base);
    if(kind==='reference'){
      const el=document.getElementById(id);
      if(!el?.matches('#readingGrid .ref-card'))return '';
      if(target.protocol==='https:'&&document.querySelector('meta[name="vk-public"]')){
        const link=new URL('artikuj',base);
        link.hash=id;
        return link.href;
      }
      return el.querySelector('a[href^="https://"]')?.href||'';
    }
    // Mos dërgo skedarë lokalë, parametra të panelit apo adresën e serverit të provës.
    const host=target.hostname;
    if(target.protocol==='https:'&&!/^(localhost$|.*\.localhost$|.*\.local$|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|\[)/i.test(host)){
      const u=new URL('./',base);
      const pretty=window.VKShareRoute?.link(kind,id,slide,base);
      if(pretty)return pretty;
      if(id&&(kind==='post'||groups.includes(kind))){
        u.searchParams.set('lloji',kind);u.searchParams.set('id',id);
        if(kind==='post'&&Number.isInteger(slide)&&slide>=0)u.searchParams.set('foto',slide);
      }
      return u.href;
    }
    return '';
  }
  function instagramURL(original){
    try{
      const u=new URL(original);
      if(u.protocol==='https:'&&!u.port&&/^(www\.)?instagram\.com$/.test(u.hostname)&&/^\/(?:vithkuqi___\/)?(p|reel|tv)\/[\w-]+\/?$/.test(u.pathname))return u.origin+u.pathname;
    }catch{}
    return '';
  }

  // Kopertina ruan foton dhe shenjën e faqes; videoja publike vetjake mund të ndahet si skedar.
  async function card(canvas,info,story){
    const w=1080,h=story?1920:1350;
    canvas.width=w;canvas.height=h;
    const ctx=canvas.getContext('2d');
    const base=ctx.createLinearGradient(0,0,w,h);
    base.addColorStop(0,window.vkPaletteColor("--vk-remap-296e63","#296e63"));base.addColorStop(.6,window.vkPaletteColor("--vk-remap-142c38","#142c38"));base.addColorStop(1,window.vkPaletteColor("--vk-remap-15182a","#15182a"));
    ctx.fillStyle=base;ctx.fillRect(0,0,w,h);
    ctx.strokeStyle=window.vkPaletteColor("--vk-remap-c3edff-26","#c3edff26");ctx.lineWidth=2;
    for(let i=0;i<30;i++){ctx.beginPath();ctx.ellipse(850,400,270+i*21,140+i*22,-.5,0,Math.PI*2);ctx.stroke()}
    let photo=false;
    if(info.image){
      try{
        const local=await window.VK.fileBlob(info.image);
        const url=new URL(local?URL.createObjectURL(local):info.image,document.baseURI);
        if(!['data:','blob:'].includes(url.protocol)&&(url.origin!==location.origin||url.protocol==='file:'))throw Error();
        const img=new Image();
        try{img.src=url.href;await img.decode()}finally{if(local)URL.revokeObjectURL(url.href)}
        const k=Math.max(w/img.naturalWidth,h/img.naturalHeight),x=k*img.naturalWidth,y=k*img.naturalHeight;
        ctx.drawImage(img,(w-x)/2,(h-y)/2,x,y);photo=true;
      }catch{}
    }
    const shade=ctx.createLinearGradient(0,h*.34,0,h);
    shade.addColorStop(0,window.vkPaletteColor("--vk-remap-02151d-09","#02151d09"));shade.addColorStop(.65,window.vkPaletteColor("--vk-remap-02151d-c9","#02151dc9"));shade.addColorStop(1,window.vkPaletteColor("--vk-remap-02151d-f7","#02151df7"));
    ctx.fillStyle=shade;ctx.fillRect(0,0,w,h);
    if(info.video||info.attachment){
      const label=[info.video&&'VIDEO',info.attachment&&'PDF'].filter(Boolean).join('  ·  ');
      ctx.save();ctx.translate(76,h*.16);ctx.font='700 34px sans-serif';ctx.fillStyle=window.vkPaletteColor("--vk-remap-02151d-da","#02151dda");
      const width=ctx.measureText(label).width+119;
      if(ctx.roundRect){ctx.beginPath();ctx.roundRect(0,0,width,84,42);ctx.fill()}
      else ctx.fillRect(0,0,width,84);
      ctx.fillStyle=window.vkPaletteColor("--vk-remap-dcff94","#dcff94");ctx.fillText(label,85,54);
      ctx.beginPath();
      if(info.video){ctx.moveTo(34,23);ctx.lineTo(65,42);ctx.lineTo(34,61);ctx.fill()}
      else{ctx.strokeStyle=ctx.fillStyle;ctx.lineWidth=3;ctx.strokeRect(30,20,32,44);ctx.fillRect(36,33,20,3);ctx.fillRect(36,44,14,3)}
      ctx.restore();
    }
    ctx.save();ctx.translate(w/2,h/2);ctx.strokeStyle=window.vkPaletteColor("--vk-remap-dcff94","#dcff94");ctx.lineWidth=7;ctx.lineJoin='round';ctx.lineCap='round';
    ctx.shadowColor=window.vkPaletteColor("--vk-remap-071b1b","#071b1b");ctx.shadowBlur=10;
    ctx.beginPath();ctx.moveTo(-59,0);ctx.lineTo(-23,-59);ctx.lineTo(13,0);ctx.lineTo(51,0);ctx.lineTo(18,-50);ctx.lineTo(4,-27);ctx.stroke();
    ctx.textAlign='center';ctx.font='700 48px sans-serif';ctx.fillStyle='white';ctx.fillText('Vithkuqi___',0,60);ctx.restore();
    ctx.font='bold 66px Georgia, serif';ctx.fillStyle='white';
    const lines=[];
    for(const word of info.title.trim().split(/\s+/)){
      if(!lines.length||ctx.measureText(lines.at(-1)+' '+word).width>w-150)lines.push(word);
      else lines[lines.length-1]+=' '+word;
    }
    if(lines.length>3){lines.length=3;lines[2]+='…'}
    lines.forEach((line,i)=>ctx.fillText(line,76,h*.82-80*(lines.length-1-i),w-152));
    ctx.fillStyle=window.vkPaletteColor("--vk-remap-cbf89f","#cbf89f");ctx.font='600 33px sans-serif';ctx.fillText('@vithkuqi___',76,h*.82+66);
    const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.92));
    if(!blob)throw Error();
    return {photo,blob};
  }

  function publicItem(kind,id){
    return window.VK.visibleItems(kind).find(x=>String(x.id)===String(id)&&!x.draft&&!x.private&&
      (!x.visibility||x.visibility==='Publikuar')&&!window.VK.isSampleItem(x,kind)&&
      (!x.publishAt||new Date(x.publishAt).getTime()<=Date.now()));
  }
  const admin=()=>document.body.classList.contains('is-admin');
  async function originalFile(src,video){
    const type=video?'video/mp4':'application/pdf',max=25*1024*1024;
    let blob=await window.VK.fileBlob(src);
    if(!blob){
      const u=new URL(src,document.baseURI),base=new URL('.',document.baseURI);
      if(!/^https?:$/.test(u.protocol)||!u.href.startsWith(base.href)||
        !/^(assets\/uploads|media|materiale)\//.test(u.href.slice(base.href.length))||
        !(video?/\.mp4$/i:/\.pdf$/i).test(u.pathname))throw Error();
      const res=await fetch(u,{credentials:'omit',redirect:'error'});
      if(!res.ok||Number(res.headers.get('Content-Length'))>max)throw Error();
      blob=await res.blob();
    }
    if(!blob.size||blob.size>max||blob.type!==type)throw Error();
    return new File([blob],video?'vithkuqi.mp4':'vithkuqi.pdf',{type});
  }
  function open(info){
    if(document.getElementById('shareSheet'))return;
    const available=()=>info.isPublic?!!info.isPublic():!groups.includes(info.kind)||!!publicItem(info.kind,info.id);
    if(!available())return window.VK.toast('Materiali ende nuk është publik.');
    const original=instagramURL(info.instagramUrl||info.original);
    const url=publicURL({...info,original}),title=String(info.title||'Vithkuqi___');
    const text=title+' · @vithkuqi___';
    const full=[text,url].filter(Boolean).join('\n');
    const el=document.createElement('dialog');
    el.id='shareSheet';el.setAttribute('aria-labelledby','shareHeading');
    el.innerHTML='<header><h2 id="shareHeading">Shpërndaje</h2><button type="button" aria-label="Mbyll">'+icon('M5 5l14 14M19 5 5 19')+'</button></header><p class="sh-title"></p><div class="sh-choices"></div><h3>Lidhje dhe formate të tjera</h3><div class="sh-choices sh-formats"></div><div class="sh-preview"></div><p role="status"></p>';
    const $=s=>el.querySelector(s),status=$('[role=status]');
    $('.sh-title').textContent=title;
    $('header button').onclick=()=>el.close();
    el.onclose=()=>el.remove();
    el.onclick=e=>{if(e.target===el){const r=el.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)el.close()}};
    el.onkeydown=e=>e.stopPropagation();
    function control(parent,name,svg,action){
      const a=document.createElement(typeof action==='string'?'a':'button');
      a.innerHTML=svg;a.append(document.createTextNode(name));
      if(typeof action==='string'){a.href=action;a.rel='noopener noreferrer';a.target='_blank'}
      else{a.type='button';a.onclick=action}
      parent.append(a);return a;
    }
    const row=$('.sh-choices'),formats=$('.sh-formats'),preview=$('.sh-preview');
    el.addEventListener('click',e=>{
      if(!available()){e.preventDefault();e.stopImmediatePropagation();el.close();window.VK.toast('Materiali nuk është i disponueshëm.')}
    },true);
    const share=async data=>{try{await navigator.share(data)}catch(e){if(e.name!=='AbortError')status.textContent='Pajisja nuk e pranoi ndarjen. Provo kopjimin.'}};
    const copyIcon=icon('M8 8h13v13H8ZM4 15H3V3h12v1');
    async function copy(value){
      try{await navigator.clipboard.writeText(value);status.textContent='U kopjua.';return true}catch{
        const input=document.createElement('textarea');input.readOnly=true;input.value=value;preview.replaceChildren(input);input.select();status.textContent='Kopjo tekstin e zgjedhur.';return false;
      }
    }
    const native=()=>share({title,text,...(url?{url}:{})});
    const ig=icon('M8 3h8q5 0 5 5v8q0 5-5 5H8q-5 0-5-5V8q0-5 5-5ZM16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0M17 7h.1');
    const fb=icon('M14 22V13h3l1-4h-4V7q0-2 2-2h2V2h-4q-4 0-4 5v2H7v4h3v9Z');
    const wa=icon('M4 16a9 9 0 1 1 4 4l-6 2 2-6M9 7q-3 2 1 6t6 1l-2-1-1 1-4-4 1-1Z');
    const messenger=icon('M4 17a9 9 0 1 1 5 4l-5 1v-5ZM7 14l4-5 3 3 4-2-4 5-3-3Z');
    const storyIcon=icon('M6 2h12v20H6ZM10 18h4');
    const canShareFiles=file=>{try{return typeof navigator.share==='function'&&!!navigator.canShare?.({files:[file]})}catch{return false}};
    const prepared=new Map();
    let generation=0;
    const live=()=>el.isConnected&&el.open&&available()&&(!info.isPublic||info.isPublic());
    const ownedVideo=info.kind==='post'&&info.owned===true&&!!info.video;
    function getMedia(story){
      const key=(ownedVideo?'video-':'photo-')+(story?'story':'post');
      if(prepared.has(key))return prepared.get(key);
      const state={result:null,error:null};
      state.promise=(async()=>{
        // Only a public, explicitly owned post may supply its own same-origin MP4.
        // No remote video download. A cover is used when the MP4 cannot be shared.
        if(ownedVideo){
          try{const file=await originalFile(info.video,true);return {file,video:true,story}}
          catch{}
        }
        const canvas=document.createElement('canvas');
        const {photo,blob}=await card(canvas,{...info,title},story);
        const file=new File([blob],story?'vithkuqi-story.jpg':'vithkuqi-post.jpg',{type:'image/jpeg'});
        return {file,canvas,photo,story,coverOnly:!!info.video};
      })().then(result=>{state.result=result;return result},err=>{state.error=err;return null});
      prepared.set(key,state);return state;
    }
    function download(file){
      if(!live())return;
      const object=URL.createObjectURL(file),a=document.createElement('a');
      a.href=object;a.download=file.name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(object),30000);
      status.textContent='Skedari u përgatit për shkarkim.';
    }
    function sendMedia(result,target){
      if(!live()||!canShareFiles(result.file))return;
      // File-only for social feed/story targets: adding text can hide media destinations.
      // Messaging apps may accept the cover and caption/link together.
      const data={files:[result.file]},withCaption={...data,title,text:full};
      if(['WhatsApp','Messenger','Tjetër'].includes(target)){
        try{if(navigator.canShare?.(withCaption))Object.assign(data,withCaption)}catch{}
      }
      share(data);
    }
    function present(result,target,auto=false){
      if(!live())return;
      preview.replaceChildren();
      if(result.canvas){result.canvas.setAttribute('aria-label',title);preview.append(result.canvas)}
      const format=result.story?'Story':'Postim';
      const destination=target==='Tjetër'?'aplikacionin e dëshiruar':target;
      if(canShareFiles(result.file)){
        control(preview,result.video?'Shpërndaj videon':'Shpërndaj '+format.toLowerCase(),send,()=>sendMedia(result,target));
        status.textContent=(result.coverOnly?'Videoja nuk u hap si skedar; do të dërgohet kopertina. ':(!result.video&&!result.photo?'Do të dërgohet një kopertinë me titull. ':''))+
          'Zgjidh '+destination+' dhe '+format+' në menynë e telefonit.'+
          (result.video&&result.story?' Raportin e videos e përshtat aplikacioni pritës.':'');
        if(auto)sendMedia(result,target);
      }else{
        status.textContent='Ky shfletues nuk ndan skedarë drejtpërdrejt. Shkarko '+(result.video?'videon':'kopertinën')+' dhe hape në aplikacionin e zgjedhur.';
      }
      control(preview,result.video?'Shkarko videon':'Shkarko kopertinën',icon('M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5'),()=>download(result.file));
      if(url)control(preview,'Kopjo titullin dhe lidhjen',copyIcon,()=>copy(full));
      status.scrollIntoView({block:'nearest'});
    }
    function prepare(story,target='Tjetër'){
      if(!live())return;
      const ticket=++generation,state=getMedia(story);
      if(state.result){present(state.result,target,true);return}
      preview.replaceChildren();
      status.textContent='Po përgatitet '+(ownedVideo?'videoja ose kopertina':'kopertina')+'…';
      state.promise.then(result=>{
        if(ticket!==generation||!live())return;
        if(result)present(result,target,false);
        else status.textContent='Nuk u përgatit skedari. Përdor lidhjen me kopertinë ose provo përsëri.';
      });
    }
    // In a ready state the first tap opens the OS share menu immediately.
    // If a file needs time, a second explicit tap preserves transient activation.
    control(row,'Instagram · Postim',ig,()=>prepare(false,'Instagram'));
    control(row,'Facebook · Postim',fb,()=>prepare(false,'Facebook'));
    control(row,'Instagram · Story',ig,()=>prepare(true,'Instagram'));
    control(row,'Facebook · Story',fb,()=>prepare(true,'Facebook'));
    control(row,'WhatsApp',wa,()=>prepare(false,'WhatsApp'));
    control(row,'Messenger',messenger,()=>prepare(false,'Messenger'));
    control(row,'Më shumë · Media',send,()=>prepare(false,'Tjetër'));
    control(row,url?'Kopjo lidhjen':'Kopjo tekstin',copyIcon,()=>copy(url||text));
    if(url)control(formats,'Facebook · Lidhje me kopertinë',fb,'https://www.facebook.com/sharer/sharer.php?u='+encodeURIComponent(url)).className='sh-wide';
    if(navigator.share&&url)control(formats,'Shpërndaj lidhjen',send,native);
    if(url)control(formats,'WhatsApp · Lidhje',wa,'https://wa.me/?text='+encodeURIComponent(full));
    control(formats,'Story · 9:16',storyIcon,()=>prepare(true,'Tjetër'));
    if(original)control(formats,'Shiko në Instagram',ig,original);
    status.textContent='Postim ose Story: dërgohet skedari i medias, jo vetëm teksti. Zgjidh destinacionin në menynë e pajisjes.';
    if(!url)status.textContent='Kjo pamje lokale nuk ka ende adresë publike. Mund të ndash kopertinën.';
    if(admin()&&info.body)control(formats,'Kopjo përshkrimin',copyIcon,()=>admin()&&copy([title,info.body,'@vithkuqi___',url].filter(Boolean).join('\n\n'))).className='sh-wide';
    if(admin()&&navigator.share&&navigator.canShare){
      for(const [src,video] of [[info.video,true],[info.attachment,false]]){
        if(!src)continue;
        const name=video?'videon':'PDF-në';
        control(formats,'Përgatit '+name,send,async()=>{
          if(!admin())return;
          const waiting=document.createElement('span');
          preview.replaceChildren(waiting);status.textContent='Po përgatitet skedari…';
          try{
            const file=await originalFile(src,video);
            if(!waiting.isConnected||!admin()||!available())return;
            if(!navigator.canShare({files:[file]}))throw Error();
            preview.replaceChildren();
            control(preview,'Shpërndaj '+name,send,()=>admin()&&share({files:[file]}));
            status.textContent='Vetëm për administratorin. Do të dërgosh skedarin origjinal pa markë shtesë.';
          }catch{if(waiting.isConnected)status.textContent='Skedari nuk u hap ose pajisja nuk e mbështet. Përdor kartolinën ose lidhjen.'}
          status.scrollIntoView({block:'nearest'});
        });
      }
    }
    (document.fullscreenElement||document.body).append(el);el.showModal();
    // Warm image covers, never prefetch large videos on dialog open.
    if(!ownedVideo){getMedia(false);getMedia(true);}
  }
  function item(el){
    const kind=el.dataset.kind,id=el.dataset.ref;
    const row=groups.includes(kind)&&publicItem(kind,id);
    open({kind,id,title:el.dataset.share,image:row&&(row.cover||row.image||row.photo||row.thumb||(row.type==='photo'?row.src:'')),
      ...(kind==='daily'&&row?{video:row.video,attachment:row.attachment,instagramUrl:row.instagramUrl,body:row.body}:{})});
  }
  window.VKShare={open,button,item};
  addEventListener('vk-ready',()=>{
    for(const ref of document.querySelectorAll('#readingGrid .ref-card[id]')){
      ref.insertAdjacentHTML('beforeend',button('reference',ref.id,ref.querySelector('h4').textContent));
      if(location.hash==='#'+ref.id&&window.VKPages.key==='artikuj')requestAnimationFrame(()=>ref.scrollIntoView({block:'center'}));
    }
    const p=window.VKShareRoute?.params()||new URLSearchParams(location.search),kind=p.get('lloji'),id=p.get('id');
    if(!groups.includes(kind)||!id)return;
    const row=publicItem(kind,id);
    if(row)window.VK.readItem(kind,row.id);
    else window.VK.toast('Materiali nuk është i disponueshëm.');
  },{once:true});
})();
;
/* === assets/js/faqet.js === */
/* Çdo koleksion ka adresën e vet, me të njëjtët lexues, arkiv e panel redaktimi. */
(() => {
 'use strict';
 const get=id=>document.getElementById(id);
 const pages={muzeu:'Muzeu digjital',fjalori:'Fjalori',diaspora:'Diaspora',lajme:'Arkivi',foto:'Foto',video:'Video dhe Reels',artikuj:'Libra dhe artikuj',kishat:'Kishat 3D',materiale:'Postera & broshura',alfabeti:'Alfabeti i Vithkuqit',figurat:'Figurat e shquara',forumi:'Agoraja e Vithkuqit',investime:'Investime',promovim:'Promovim'};
 const params=window.VKShareRoute?.params()||new URLSearchParams(location.search);
 const rooms=['muzeu','fjalori','diaspora'];
 const hashRoom=!params.has('faqja')&&rooms.includes(location.hash.slice(1));
 if(hashRoom)params.set('faqja',location.hash.slice(1));
 addEventListener('hashchange',()=>{
   const id=location.hash.slice(1);
   if(rooms.includes(id)&&id!==key)location.replace(url(id));
   else if(hashRoom&&id!==key)location.reload();
 });
 if(params.get('faqja')==='biblioteka')params.set('faqja','artikuj');
 const route=Object.hasOwn(pages,params.get('faqja'))?params.get('faqja'):'';
 const key=['foto','video'].includes(route)?'lajme':route;
 const current=get(key);
 const url=id=>'index.html?faqja='+id;
 const norm=s=>String(s??'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
 const dateKey=value=>{
   const s=String(value||'').trim(),rev=s.match(/^(\d{1,2})[.\/-](\d{1,2})[.\/-](\d{4})/);
   return rev?rev[3]+'-'+rev[2].padStart(2,'0')+'-'+rev[1].padStart(2,'0'):s.match(/^\d{4}(?:-\d\d-\d\d)?/)?.[0]||'';
 };
 const link=(id,label)=>{
   const a=document.createElement('a');a.href=url(id);a.textContent=label;
   if(route===id)a.setAttribute('aria-current','page');
   return a;
 };
 const narrow=matchMedia('(max-width:1020px)');
 const grids={lajme:'newsGrid',artikuj:'readingGrid',kishat:'churchGrid',materiale:'matGrid',figurat:'figTimeline',forumi:'forumList',investime:'investGrid',promovim:'promoGrid'};
 const body=document.body;
 body.classList.add(key?'collection':'front');
 body.dataset.page=route||'kreu';
 for(const a of document.querySelectorAll('#pillnav a,#menuLinks a,.brand[href]')){
   const id=a.getAttribute('href').slice(1);
   if(Object.hasOwn(pages,id)){
     a.dataset.destination=id;a.href=url(id);
     if(id===key)a.setAttribute('aria-current','page');
   }else if(id==='kreu'&&key)a.href='index.html';
 }
 const archiveLinks=document.createElement('nav');archiveLinks.className='archive-links';
 for(const id of ['lajme','foto','video'])if(key||id!=='lajme')archiveLinks.append(link(id,pages[id]));
 get('lajme').querySelector('h2').after(archiveLinks);
 const isArchive=key==='lajme';
 let from,until,sort,q,counter,dates,types;
 const refresh=()=>key==='artikuj'?readingList():isArchive?window.vkInjectNews?.():window.VK?.renderCollection?.(key);
 function filter(records,findDate,findText=()=>'',findType=()=>true){
   const terms=norm(q?.value).trim().split(/\s+/).filter(Boolean);
   const lo=from?.value,hi=until?.value;
   const rows=records.filter(row=>{
     const stamp=key==='artikuj'?findDate(row).slice(0,4):findDate(row);
     if((lo||hi)&&(!stamp||lo&&stamp<lo||hi&&stamp>hi))return false;
     return findType(row)&&(!terms.length||terms.every(t=>norm(findText(row)).includes(t)));
   });
   if(sort?.value){
     const sign=sort.value==='asc'?1:-1;
     rows.sort((a,b)=>{
       const x=findDate(a),y=findDate(b);
       return x&&y?sign*x.localeCompare(y):Number(!!y)-Number(!!x);
     });
   }
   return rows;
 }
 if(key){
   const family=document.querySelector('.room-family');if(family)family.hidden=true;
   for(const el of document.querySelectorAll('#kreu>section'))if(el!==current)el.classList.add('other-page');
   current.classList.add('current-page');
   const heading=current.querySelector('h2');
   if(route==='foto'||route==='video')heading.textContent=pages[route];
   document.title=pages[route]+' · Vithkuqi___';
   const trail=document.createElement('nav');
   trail.className='trail';trail.innerHTML='<a href="index.html#'+(rooms.includes(key)?'collections':key)+'">← Kreu</a><span aria-hidden="true">/</span><span>'+pages[route]+'</span>';
   current.before(trail);
   if(!['alfabeti','muzeu','fjalori','diaspora'].includes(key)){
     const head=current.querySelector('.sec__head');
     let controls=document.createElement('div');
     controls.className='collection-controls';
     const year=['artikuj','figurat'].includes(key);
     const dt=year?'number" min="1" max="9999" placeholder="Viti':'date';
     dates=year||['lajme','artikuj','materiale','forumi'].includes(key);
     controls.innerHTML=(isArchive||key==='figurat'?'':'<input type="search" id="localQuery" aria-label="Kërko" placeholder="Kërko këtu…" autocomplete="off">')
       +(dates?'<label>Nga<input id="startDate" type="'+dt+'"></label><label>Deri<input id="endDate" type="'+dt+'"></label><select id="sortDate" aria-label="Renditja"><option value="">Renditja fillestare</option><option value="desc">Më të rejat</option><option value="asc">Më të vjetrat</option></select>':'')
       +(key==='artikuj'?'<select id="bookType" aria-label="Lloji"><option value="book" selected>Libra</option><option value="article">Artikuj</option><option value="study">Studime</option><option value="ref">Referenca</option><option value="">Të gjitha</option></select>':'')
       +'<button id="resetPage" type="button">Pastro filtrat</button>';
     if(isArchive)controls.prepend(get('archiveSearch'),get('archiveTopic'));
     if(key==='figurat')controls.prepend(get('figQuery'));
     const chips=head.querySelector('.chips,.seg');
     if(chips)chips.before(controls);else head.append(controls);
     q=get('localQuery');from=get('startDate');until=get('endDate');sort=get('sortDate');types=get('bookType');
     if(types){
       const category=params.get('lloji');
       types.value=location.hash&&get(location.hash.slice(1))?.matches('.ref-card')?'ref':
         category!==null&&Array.from(types.options).some(o=>o.value===category)?category:'book';
     }
     for(const el of [q,from,until,sort,types])el?.addEventListener('input',refresh);
     counter=document.createElement('p');counter.className='collection-count';counter.setAttribute('role','status');head.append(counter);
     get('resetPage').onclick=()=>{
       controls.querySelectorAll('input,select').forEach(el=>el.value='');
       if(types)types.value='book';
       const first=head.querySelector('[data-mcat],[data-fcat],[data-ncat],#forumSeg button');
       if(isArchive)window.vkInjectNews(window.VKPages.format);
       else if(first)first.click();else refresh();
     };
   }
 }else{
   for(const [id,grid] of Object.entries(grids)){
     const sec=get(id);
     const more=link(id,'Shiko më shumë');more.className='open-collection';
     more.setAttribute('aria-label','Shiko më shumë · '+pages[id]);
     sec.append(more);
   }
   const glyphLink=link('alfabeti','Shiko më shumë');glyphLink.className='open-collection';
   get('alfabeti').append(glyphLink);
 }
 function readingList(){
   const records=[];
   for(const [section,col,kind] of [['articlesGrid','articles','article'],['shelf','books','book']]){
     const data=new Map((window.VK?.DB?.[col]||[]).map(item=>[String(item.id),item]));
     for(const el of get(section).children){
       if(el.matches('.empty')){el.hidden=true;continue;}
       const id=el.dataset[kind]||el.querySelector('[data-'+kind+']')?.dataset[kind];
       const item=data.get(id)||{};
       records.push({el,kind,access:'read',date:dateKey(item.date||item.year),
         text:[el.textContent,item.title,item.body,item.tags,item.description,item.author,item.year].join(' ')});
     }
   }
   const refs=[...get('readingGrid').querySelectorAll('.ref-card')];
   for(const el of refs)records.push({el,kind:el.dataset.kind,access:'ref',date:el.dataset.year||'',text:el.textContent});
   if(!key){
     const books=records.filter(r=>r.kind==='book'&&r.access==='read');
     const preview=(books.length?books:records).slice(0,narrow.matches?2:3);
     records.forEach(r=>r.el.hidden=!preview.includes(r));
     return;
   }
   const chosen=types.value;
   get('artikuj').dataset.reading=chosen;
   const result=filter(records,r=>r.date,r=>r.text,r=>chosen==='book'?r.kind==='book'&&r.access==='read':!chosen||r.kind===chosen||r.access===chosen);
   records.forEach(r=>r.el.hidden=true);
   result.forEach((r,i)=>{r.el.hidden=false;r.el.style.order=String(i);});
   counter.textContent=result.length?result.length+(result.length===1?' rezultat':' rezultate'):'Asnjë rezultat. Provo të ndryshosh filtrat.';
 }
 const bindings={materiale:['materials','mat'],figurat:['figures','figure'],kishat:['churches','church'],investime:['investments','invest'],promovim:['promos','promo'],forumi:['forum','thread']};
 function attach(id){
   const grid=get(grids[id]);
   if(id==='artikuj'){
     const observer=new MutationObserver(readingList);
     for(const section of ['articlesGrid','shelf'])observer.observe(get(section),{childList:true});
     if(!key)narrow.addEventListener('change',readingList);
     readingList();return;
   }
   function update(){
     const cards=[...grid.children].filter(el=>!el.matches('.empty,.vkig-queue,.vkig-note'));
     if(!key){
       const max=(narrow.matches||id==='figurat')?2:3;
       cards.forEach((el,i)=>el.hidden=i>=max);
       return;
     }
     if(id!==key||isArchive)return;
     const [col,attr]=bindings[id],data=window.VK?.DB?.[col]||[];
     const records=cards.map(el=>{
       const value=el.dataset[attr]||el.querySelector('[data-'+attr+']')?.dataset[attr];
       const item=data.find(e=>String(e.id)===value)||{};
       const d=item.year||item.date||item.born;
       return {el,date:dateKey(d),text:[el.textContent,item.title,item.body,item.tags,item.description,item.author].join(' ')};
     });
     const result=filter(records,r=>r.date,r=>r.text);
     records.forEach(r=>{r.el.hidden=!result.includes(r);r.el.style.order='';});
     result.forEach((r,i)=>r.el.style.order=String(i));
     const empty=grid.querySelector('.empty');if(empty)empty.hidden=true;
     counter.textContent=result.length?result.length+' rezultate':'Asnjë rezultat. Provo të ndryshosh filtrat.';
   }
   new MutationObserver(update).observe(grid,{childList:true});update();
   if(!key)narrow.addEventListener('change',update);
 }
 for(const id in grids)if(!key||id===key)attach(id);
 if(key==='materiale'&&params.has('id'))addEventListener('vk-ready',()=>{
   const id=params.get('id');
   const item=window.VK.visibleItems('materials').find(m=>m.id===id&&m.tekst&&!m.private);
   if(item)window.VK.readItem('materials',item.id);
   else window.VK.toast('Ky material nuk është i disponueshëm.');
 },{once:true});
 window.VKPages={key,route,dateKey,
   format:route==='foto'?'Foto':route==='video'?'Video':'Të gjitha',
   archive(rows){return isArchive?filter(rows,p=>dateKey(p.date)):rows;},
   count(n){if(isArchive&&counter)counter.textContent=n+' rezultate';}};
})();
;
/* === assets/js/app.js === */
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
const paras = t => String(t||'').split(/\n{2,}|\n/).filter(p=>p.trim()).map(p => p.startsWith('## ') ? `<h3 class="prose__heading">${esc(p.slice(3))}</h3>` : `<p>${esc(p)}</p>`).join('');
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
const img = (src, seed, label) => src || ph(seed, label);

function toast(msg) {
  const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg;
  $('#toasts').append(t);
  setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 400); }, 2600);
}

const adminX = (col, id) => `<div class="admin-x"><button data-aedit="${col}" data-id="${id}" title="Ndrysho">✎</button><button data-adel="${col}" data-id="${id}" title="Fshi">✕</button></div>`;

/* ---------- Video / embed ---------- */
function embed(src, poster) {
  if (!src) return `<img src="${poster}" alt="">`;
  const yt = src.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|shorts\/|embed\/))([\w-]{6,})/);
  if (yt) return `<iframe src="https://www.youtube-nocookie.com/embed/${yt[1]}?autoplay=1&rel=0" allow="autoplay; encrypted-media; fullscreen" allowfullscreen></iframe>`;
  if (/^data:video|\.(mp4|webm|mov)(\?|$)/i.test(src)) return `<video src="${esc(src)}" controls autoplay playsinline poster="${poster}"></video>`;
  if (/^data:image|\.(jpe?g|png|webp|gif|avif)(\?|$)/i.test(src)) return `<img src="${esc(src)}" alt="">`;
  return `<img src="${poster}" alt=""><p style="padding:16px;text-align:center"><a class="btn btn--primary btn--sm" href="${esc(src)}" target="_blank" rel="noopener"><span>Hape linkun</span><i>↗</i></a></p>`;
}

/* ---------- Modal ---------- */
const modal = $('#modal');
const editAction=(col,id)=>isAdmin()&&id?'<div class="admin-x" style="position:static;display:flex;justify-content:flex-end;margin:0 0 12px"><button type="button" data-aedit="'+esc(col)+'" data-id="'+esc(id)+'" title="Redakto përmbajtjen" style="width:auto;padding:0 10px">✎ Edito</button></div>':'';
function openModal(html, cls = '', record = null) {
  $('#modalBody').innerHTML = (record?editAction(record[0],record[1]):'')+html;
  $('#modalBody').querySelectorAll('[data-album][data-subject]').forEach(el=>window.VKFillAlbum?.(el));
  modal.classList.toggle('wide', cls === 'wide');
  modal.classList.add('open'); modal.setAttribute('aria-hidden', 'false');
  document.body.classList.add('lock');
  $('.modal__sheet').scrollTop = 0;
}
function closeModal() {
  $$('audio,video',modal).forEach(v=>v.pause());
  modal.classList.remove('open'); modal.setAttribute('aria-hidden', 'true');
  document.body.classList.remove('lock');
  setTimeout(() => { if (!modal.classList.contains('open')) $('#modalBody').innerHTML = ''; }, 600);
}
modal.addEventListener('click', e => { if (e.target.closest('[data-close]')) closeModal(); });
addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    if ($('#cinema')?.classList.contains('open')) { window.vkCloseCinema?.(); return; }
    const z = $('#rbookZoom');
    if (z && !z.hidden) { closeBookZoom(); return; }
    if ($('#bookViewer')?.classList.contains('open')) { closeBookViewer(); return; }
    closeViewer(); closeModal(); closeSearch(); closeMenu();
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
const sectionCollections = {lajme:['news','media'],artikuj:['books','articles'],kishat:['churches'],materiale:['materials'],alfabeti:[],figurat:['figures'],sot:['daily'],muzika:['music'],fjalori:['words'],diaspora:['diaspora'],investime:['investments','ledger'],promovim:['promos']};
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
  $$('[data-ig]').forEach(a => a.href = s.instagram || '#');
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
        <h3>${esc(n.title)}</h3>
        <p>${esc(n.summary)}</p>
      </div>
    </article>`).join('') : '';
  try { window.vkInjectNews?.(newsFilter); } catch (e) { console.error(e); }
}

const newsDetail = n => `<div class="modal__hero"><img src="${img(n.image, n.id, '')}" alt=""></div>
    <div class="meta">${n.category ? `<span class="tag" data-bind="category">${esc(n.category)}</span>` : ''}<span>${fmtDate(n.date)}</span></div>
    <h2 data-bind="title">${esc(n.title)}</h2><div class="prose" data-bind="body">${paras(n.body || n.summary)}</div>${shareBtns('news',n)}`;
function openNews(id) { const n = DB.news.find(x => x.id === id); if (n) openModal(newsDetail(n),'',['news',n.id]); }

function shareBtns(kind,item) {
  return window.VKShare.button(kind,item.id,item.title||item.name);
}

function mediaDetail(m, autoplay = true) {
  const poster = img(m.thumb, m.id, '');
  const isIg = /instagram\.com\/(?:[\w.]+\/)?(p|reel|tv)\//.test(m.src || '');
  let hero = m.type === 'photo' ? `<img src="${img(m.src, m.id, '')}" alt="">` : embed(m.src, poster);
  if (!autoplay) hero = hero.replace('autoplay=1', 'autoplay=0').replace(' autoplay ', ' ');
  return `<div class="modal__hero ${isIg ? 'ig' : ''}">${hero}</div><div class="meta"><span>${fmtDate(m.date)}</span></div><h2 data-bind="title">${esc(m.title)}</h2><div class="prose" data-bind="caption"><p>${esc(m.caption || '')}</p></div>${shareBtns('media',m)}`;
}
function openMedia(id) { const m = DB.media.find(x => x.id === id); if (m) openModal(mediaDetail(m),'',['media',m.id]); }

function articleMedia(row, preview=false) {
  const src=String(row.image||'').trim();
  if (!/^(?:https:\/\/|(?:assets|media|materiale)\/|data:(?:video|image)\/)/i.test(src)) return '';
  const yt=src.match(/^https:\/\/(?:www\.|m\.)?(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|shorts\/|embed\/))([\w-]{11})(?:[?&#/]|$)/);
  const attr=esc(src), alt=esc(row.caption||'');
  if (yt) return preview ? '<span class="tag">YouTube</span>' : `<iframe loading="lazy" title="${alt||'Video'}" allowfullscreen src="https://www.youtube-nocookie.com/embed/${yt[1]}"></iframe>`;
  if (/^data:video|\.(mp4|webm|mov)([?#]|$)/i.test(src)) return `<video src="${attr}" playsinline preload="metadata" ${preview?'muted':'controls'}></video>`;
  return `<img loading="lazy" src="${attr}" alt="${alt}">`;
}
function articleCover(a){
  const media=articleMedia(a.cover?{image:a.cover}:a.attachments?.[0]||{},true);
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
      ${articleCover(a)}
      <div class="acard__body">
        <div class="meta">${a.author&&(isAdmin()||!/^(?:Redaksia|Arkivi)(?:\s|$)/i.test(a.author))?'<span>'+esc(isAdmin()?a.author:a.author.replace(/\s*·\s*(?:Redaksia|Arkivi)(?:\s+.*)?$/i,''))+'</span><span>·</span>':''}<span>${fmtDate(a.date)}</span><span>·</span><span>${Math.max(1, Math.round(String(a.body || '').split(/\s+/).length / 200))} min lexim</span></div>
        <h3>${esc(a.title)}</h3><p>${esc(a.excerpt)}</p>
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
  const evBtns = isEv ? `<div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:22px"><button type="button" class="btn btn--primary btn--sm" data-open-evetari="book"><span>📖 Shfleto Ëvetarin origjinal (1844)</span><i>→</i></button><button type="button" class="btn btn--ghost btn--sm" data-open-evetari="preface"><span>📜 Lexo Parathënien e plotë</span></button></div>` : '';
  return `${a.cover?`<div class="modal__hero">${articleMedia({image:a.cover})}</div>`:''}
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
        <h3>${esc(c.name)}</h3><p>${esc(c.year ? c.year + ' · ' : '')}${esc(c.short || '')}</p>
        <span class="acard__more">Hyr brenda</span>
      </div>
    </article>`).join('') : '<div class="empty">Asnjë kishë ende.</div>';
}
const churchSrc = c => c.html ? { srcdoc: c.html } : (c.file || c.link) ? { src: c.file || c.link } : null;
function churchDetail(c) {
  return `<div class="modal__hero"><img src="${img(c.cover, c.id, '')}" alt=""></div>
    <div class="meta">${c.year ? `<span data-bind="year">${esc(c.year)}</span>` : ''}</div>
    <h2 translate="no" data-bind="name">${esc(c.name)}</h2><div class="prose" data-bind="description">${paras(c.description || c.short)}</div>
    <div data-album="${esc(c.name)}" data-subject="church" hidden></div>
    ${churchSrc(c) ? `<button class="btn btn--primary" data-viewer="${c.id}"><span>Hap prezantimin 3D</span><i>◉</i></button>` : '<p class="fine">Prezantimi do shtohet së shpejti.</p>'}`;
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
      <div class="mat__paper"><img loading="lazy" decoding="async" class="mat__pg" src="${img(m.cover, m.id, m.title)}" alt="${esc(m.title)} — ${esc(KIND_LBL(m.kind))}"></div>
      <div class="mat__body">
        <div class="mat__tags">${items.map(x => `<span class="tag ${x.kind === 'Fletëpalosje' ? 'tag--hot' : ''}">${esc(KIND_LBL(x.kind))}</span>`).join('')}</div>
        <h3 data-bind="title">${esc(m.title)}</h3>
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
  $('#matGrid').innerHTML = list.length ? list.map(matCard).join('') : '<div class="empty">Postera dhe fletëpalosje të kishave do shtohen së shpejti.</div>';
}

// pdf.js ngarkohet vetëm kur duhet
let pdfjsP;
function pdfjs() {
  return pdfjsP ||= new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
    s.onload = async () => {
      // worker-i nga CDN ngarkohet si blob, që të funksionojë nga çdo domain
      try {
        const code = await (await fetch('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js')).text();
        window.pdfjsLib.GlobalWorkerOptions.workerSrc = URL.createObjectURL(new Blob([code], { type: 'text/javascript' }));
        // Çdo dokument përdor worker-in e vet, që mund të mbyllet pas përpunimit.
      } catch { window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js'; }
      res(window.pdfjsLib);
    };
    s.onerror = () => { pdfjsP = null; rej(new Error('pdf.js nuk u ngarkua')); };
    document.head.append(s);
  });
}
const dataBytes = u => { const b = atob(u.slice(u.indexOf(',') + 1)); const a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; };
// Burimi i një skedari: "idb:<çelës>" (në pajisje), data: URL, ose link/rrugë
async function fileBlob(src) {
  if (src instanceof Blob) return src;
  if(String(src).startsWith('privatepdf:')){if(!isAdmin()||!window.VK?.privateMaterialPDF)throw Error('PDF privat.');return window.VK.privateMaterialPDF(src);}
  if (String(src).startsWith('idb:')) { const b = await Store.getFile(src.slice(4)); if (!b) throw new Error('skedari nuk gjendet në këtë pajisje'); return b; }
  if (String(src).startsWith('data:')) return new Blob([dataBytes(src)], { type: src.slice(5, src.indexOf(';')) });
  return null;
}
async function pdfDoc(src) {
  const lib = await pdfjs(); const b = await fileBlob(src);
  const source = b ? { data: new Uint8Array(await b.arrayBuffer()) } : { url: src, rangeChunkSize: 1 << 20 };
  return lib.getDocument({ ...source, isEvalSupported: false }).promise;
}
async function renderPage(doc, n, width) {
  const p = await doc.getPage(n), v1 = p.getViewport({ scale: 1 });
  const vp = p.getViewport({ scale: width / v1.width });
  const c = document.createElement('canvas'); c.width = Math.round(vp.width); c.height = Math.round(vp.height);
  await p.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
  return c;
}
async function pdfThumb(src, width = 900) {
  const doc = await pdfDoc(src);
  try { const c = await renderPage(doc, 1, width); return { cover: c.toDataURL('image/jpeg', .82), pages: doc.numPages }; }
  finally { await doc.destroy(); }
}

// Përgatit faqet e reja nga vetë PDF-ja; origjinali mbetet në arkivin privat.
async function prepareMaterialPDF(file, progress = () => {}) {
  if (!(file instanceof Blob) || !file.size || file.size > 95*1048576 ||
      (file.type && file.type !== 'application/pdf') ||
      !/\.pdf$/i.test(file.name || '') || await file.slice(0,5).text() !== '%PDF-')
    throw Error('Zgjidh një PDF të vlefshëm deri në 95 MB.');
  const doc = await pdfDoc(file);
  const scaled = (canvas,max,quality) => {
    const ratio = Math.min(1,max/Math.max(canvas.width,canvas.height));
    const c = document.createElement('canvas');
    c.width=Math.max(1,Math.round(canvas.width*ratio)); c.height=Math.max(1,Math.round(canvas.height*ratio));
    c.getContext('2d').drawImage(canvas,0,0,c.width,c.height);
    const result=c.toDataURL('image/webp',quality); c.width=c.height=0; return result;
  };
  try {
    if (!doc.numPages || doc.numPages > 16) throw Error('Për posterat dhe broshurat lejohen deri në 16 faqe.');
    const faqet=[], secs=[]; let cover='';
    for(let n=1;n<=doc.numPages;n++){
      progress(n,doc.numPages);
      const page=await doc.getPage(n), v=page.getViewport({scale:1});
      const c=await renderPage(doc,n,Math.max(1,Math.round(v.width*3600/Math.max(v.width,v.height))));
      faqet.push({s:scaled(c,1600,.85),l:scaled(c,3600,.91)});
      if(n===1)cover=scaled(c,900,.86);
      c.width=c.height=0;
      // Tekst burimor vetëm kur rendi i tekstit është i disponueshëm në PDF.
      try {
        const t=await page.getTextContent();
        const raw=t.items.map(x=>x.str+(x.hasEOL?'\n':' ')).join('').trim();
        if(raw)secs.push({h:'Faqja '+n,p:raw.split(/\n\s*\n/).map(x=>x.trim()).filter(Boolean)});
      }catch{}
      page.cleanup();
    }
    return {cover,pages:doc.numPages,materialData:{faqet,rawText:secs}};
  }finally{await doc.destroy();}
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
  openModal(`<div class="pdfv">
    <div class="pdfv__head"><div><span class="tag ${m.kind === 'Fletëpalosje' ? 'tag--hot' : ''}">${esc(m.kind || 'Dokument')}</span>
      <h2>${esc(m.title)}</h2>${m.about ? `<div class="meta"><span>${esc(m.about)}</span></div>` : ''}</div>
      ${canDl(m) && m.pdf ? `<button class="btn btn--primary" data-dl="${m.id}"><span>Shkarko PDF</span><i>⬇</i></button>` : ''}</div>
    ${shareBtns('materials',m)}
    ${m.description ? `<div class="prose"><p>${esc(m.description)}</p></div>` : ''}
    <div class="pdfv__tabs seg"><button class="on" data-pdftab="doc">📄 Dokumenti</button><button data-pdftab="txt">📝 Teksti${curLang() !== 'sq' ? ' (i përkthyer)' : ''}</button></div>
    <p class="fine pdfv__hint">Prek faqen për ta zmadhuar (1× → 2× → 4×). Postera të mëdhenj A0/A1 shfaqen me cilësi të plotë kur zmadhon.</p>
    <div class="pdfv__pages notranslate" translate="no" id="pdfPages"><div class="pdfv__load"><span></span>Duke hapur dokumentin…</div></div>
    <div class="pdfv__text" id="pdfText" hidden><div class="pdfv__load"><span></span>Duke nxjerrë tekstin…</div></div></div>`, 'wide',['materials',m.id]);
  const box = $('#pdfPages'), tbox = $('#pdfText');
  $$('[data-pdftab]').forEach(b => b.onclick = () => {
    $$('[data-pdftab]').forEach(x => x.classList.toggle('on', x === b));
    const txt = b.dataset.pdftab === 'txt'; tbox.hidden = !txt; box.hidden = txt; $('.pdfv__hint').hidden = txt;
  });
  if (!m.pdf) { box.innerHTML = m.cover ? `<img src="${esc(m.cover)}" alt="">` : '<div class="empty">Dokumenti nuk është ngarkuar ende.</div>'; tbox.innerHTML = ''; return; }
  try {
    const doc = await pdfDoc(m.pdf);
    // Teksti i PDF-së (Google e përkthen automatikisht në gjuhën e zgjedhur)
    pdfText(doc).then(pages => {
      if (!tbox.isConnected) return;
      const has = pages.some(p => p.trim());
      tbox.innerHTML = has ? (curLang() !== 'sq' ? '<p class="fine">Dokumenti origjinal është në shqip. Teksti më poshtë përkthehet automatikisht.</p>' : '')
        + pages.map((p, i) => p.trim() ? `<section><small class="notranslate" translate="no">Faqja ${i + 1}</small>${paras(p)}</section>` : '').join('')
        : '<div class="empty">Ky dokument nuk ka tekst të lexueshëm (është vetëm imazh).</div>';
    }).catch(() => { tbox.innerHTML = '<div class="empty">Teksti nuk u nxorr dot.</div>'; });
    if (curLang() !== 'sq') { const tb = $('[data-pdftab="txt"]'); if (tb) tb.click(); }
    const baseW = Math.min(2400, Math.max(900, box.clientWidth * (devicePixelRatio || 1) * 1.25));
    box.innerHTML = '';
    for (let n = 1; n <= doc.numPages; n++) {
      if (!$('#pdfPages')) return; // modali u mbyll
      const wrap = document.createElement('div'); wrap.className = 'pdfv__page'; wrap.dataset.z = '1'; wrap.title = `Faqja ${n}`;
      const c = await renderPage(doc, n, baseW); wrap.append(c);
      wrap.oncontextmenu = e => { if (!canDl(m)) e.preventDefault(); };
      // zmadhim me cilësi: rivizato faqen me rezolucion më të lartë
      wrap.zoom = async () => {
        const z = { 1: 2, 2: 4, 4: 1 }[wrap.dataset.z] || 1; wrap.dataset.z = z;
        if (z > 1) {
          const want = Math.min(6000, baseW * z * .75);
          if ((wrap.firstChild.width || 0) < want - 10) { wrap.classList.add('busy'); try { wrap.firstChild.replaceWith(await renderPage(doc, n, want)); } catch {} wrap.classList.remove('busy'); }
        }
      };
      box.append(wrap);
    }
  } catch (err) {
    box.innerHTML = m.cover ? `<img src="${esc(m.cover)}" alt="">` : `<div class="empty">Dokumenti nuk u hap (${esc(err.message)}).</div>`;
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
  const box = $('#pdfPages'), tbox = $('#pdfText');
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
    $$('.pdfv__page', box).forEach(w => {
      if (!canDl(x)) w.oncontextmenu = e => e.preventDefault();
      w.zoom = () => {
        const z = w.dataset.z === '1' ? 2 : 1; w.dataset.z = z;
        const im = w.querySelector('img');
        if (z > 1 && im.dataset.big && !im.dataset.hi) { w.classList.add('busy'); const hi = new Image(); hi.onload = () => { im.src = hi.src; im.dataset.hi = 1; w.classList.remove('busy'); }; hi.onerror = () => w.classList.remove('busy'); hi.src = im.dataset.big; }
      };
    });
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
      <div class="read__size"><button data-rs="-1" aria-label="Shkronja më të vogla">A−</button><button data-rs="1" aria-label="Shkronja më të mëdha">A+</button></div></div>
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
  if(!(d.tekst?.sq?.length||d.tekst?.en?.length)){
    const t=$$('[data-pdftab]').find(b=>b.dataset.pdftab===cur.id);
    if(t)t.click();
  }
}

// Nxjerr tekstin e çdo faqeje, duke ruajtur rreshtat
async function pdfText(doc) {
  const out = [];
  for (let n = 1; n <= doc.numPages; n++) {
    const tc = await (await doc.getPage(n)).getTextContent();
    let s = '', lastY = null;
    for (const it of tc.items) {
      const y = it.transform ? Math.round(it.transform[5]) : null;
      if (lastY !== null && y !== null && Math.abs(y - lastY) > 2 && !s.endsWith('\n')) s += Math.abs(y - lastY) > (it.height || 10) * 1.8 ? '\n\n' : '\n';
      s += it.str; if (it.hasEOL) s += '\n'; lastY = y;
    }
    out.push(s.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n'));
  }
  return out;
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
        ${f.portrait ? `<div class="fig__img"><img loading="lazy" src="${esc(f.portrait)}" alt="${esc(f.name)}"></div>` : ''}
        <div class="fig__body">
          <span class="tag">${esc(f.category || '')}</span>
          <h3 translate="no">${esc(f.name)}</h3>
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
  const extras=(f.photos||[]).filter(ph=>(typeof ph==='string'?ph:ph.src)!==f.portrait&&!/^media\/(foto|mini)\//.test(typeof ph==='string'?ph:ph.src));
  const extraPhotos = extras.length ? `<div class="figd__photos" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:10px;margin:18px 0">${extras.map(ph => `<a href="${esc(typeof ph === 'string' ? ph : ph.src)}" target="_blank" rel="noopener" style="display:block;border-radius:12px;overflow:hidden;border:1px solid var(--line);background:var(--bg2)"><img src="${esc(typeof ph === 'string' ? ph : ph.src)}" alt="${esc((typeof ph === 'object' && ph.caption) || f.name)}" loading="lazy" style="width:100%;height:140px;object-fit:cover;display:block">${typeof ph === 'object' && ph.caption ? `<small style="display:block;padding:6px 8px;font-size:11.5px;color:var(--mute)">${esc(ph.caption)}</small>` : ''}</a>`).join('')}</div>` : '';
  return `<div class="figd">${f.portrait ? `<img class="figd__img" style="object-fit:contain" src="${esc(f.portrait)}" alt="${esc(sourced?f.portraitCaption:f.name)}">` : ''}
    <div><span class="tag" data-bind="category">${esc(f.category || '')}</span>
    <h2 translate="no" data-bind="name">${esc(f.name)}</h2>
    <div class="meta"><span>${esc(f.activeYears?f.activeYears+(f.died?' · Vdiq më '+f.died:''):[f.born,f.died].filter(Boolean).join(' – '))}</span>${f.role ? `<span><span data-bind="role">${esc(f.role)}</span></span>` : ''}</div>
    ${sourced?`<details class="figure-credit"><summary>Kreditë</summary><a href="${esc(f.portraitSource)}" target="_blank" rel="noopener noreferrer">${esc(f.portraitCaption)} ↗</a></details>`:""}
    ${f.quote ? `<blockquote class="figd__quote" data-bind="quote">“${esc(f.quote)}”</blockquote>` : ''}</div></div>
    <div class="prose" data-bind="bio">${paras(f.bio || f.short)}</div>
    <div data-album="${esc(f.name)}" data-subject="figure" hidden></div>
    ${extraPhotos}
    ${f.credit&&(isAdmin()||/copyright|creative commons|cc[\s-]by|licen[cs]|foto\s*:|photo\s*:|©/i.test(f.credit))?'<details class="figure-credit"'+(isAdmin()?' open':'')+'><summary>Kreditë</summary>'+esc(f.credit)+'</details>':''}
    ${isAdmin()&&f.sources?.length?`<div class="reference-list"><strong>Burime</strong>${f.sources.filter(x=>/^https:\/\//i.test(x.url)).map(x=>`<a href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">${esc(x.title)} ↗</a>`).join('')}</div>`:''}

    ${f.legacy ? `<div class="figd__legacy"><b>Trashëgimia</b><p data-bind="legacy">${esc(f.legacy)}</p></div>` : ''}
    ${(matBtns || evBtns) ? `<div class="figd__mats">${evBtns}${matBtns}</div>` : ''}${shareBtns('figures',f)}`;
}
function openFigure(id) { const f = (DB.figures || []).find(x => x.id === id); if (f) openModal(figureDetail(f),'',['figures',f.id]); }

const isEvetari = b => b && (b.flipbook === 'evetari-1844' || b.id === 'b1' || /[eë]vetar/i.test(b.title || ''));
const bookCoverOf = b => (isEvetari(b) && !b.cover) ? 'materiale/kopertina/evetari-1844.webp' : b.cover;

function renderBooks() {
  const list = visibleItems('books').slice().sort((a,b)=>(parseInt(a.year,10)||Infinity)-(parseInt(b.year,10)||Infinity));
  const shelf = $('#shelf');
  const solo = list.length === 1 && isEvetari(list[0]);
  shelf.classList.toggle('shelf--featured', solo);
  if (solo) {
    const b = list[0];
    shelf.innerHTML = `<article class="book-showcase" data-reveal>
      ${adminX('books', b.id)}
      <div class="book book--real" data-book="${b.id}" style="margin:0">
        <div class="book__cover"><span class="book__badge">✦ Shfleto 3D · 8 f.</span><img loading="lazy" src="${img(bookCoverOf(b), b.id, b.title)}" alt="${esc(b.title)}"></div>
      </div>
      <div class="book-showcase__body">
        <div class="meta"><span class="tag tag--hot">Botimi origjinal · ${esc(b.year || '1844')}</span><span>${esc(b.author)}</span></div>
        <h3>${esc(b.title)} — Abetarja e parë e shqipes</h3>
        <p>${esc(b.description)}</p>
        <div class="book-showcase__btns">
          <button type="button" class="btn btn--primary" data-open-evetari="book"><span>📖 Shfleto si libër real</span><i>→</i></button>
          <button type="button" class="btn btn--ghost" data-open-evetari="preface"><span>📜 Lexo Parathënien</span></button>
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
      <div class="book__cover">${ev ? '<span class="book__badge">✦ Shfleto 3D · 18 f.</span>' : ''}<img loading="lazy" src="${img(bookCoverOf(b), b.id, b.title)}" alt="${esc(b.title)}"></div>
      <div><h4>${esc(b.title)}</h4><small>${esc(b.author)}${b.year ? ' · ' + esc(b.year) : ''}</small></div>
    </div>`;
  }).join('') : '<div class="empty">Asnjë libër ende.</div>';
}

const bookDetail = b => {
  const ev = isEvetari(b);
  const href = b.link || (ev ? 'materiale/libra/evetari-1844.pdf' : '');
  return `<div class="bookd">
    <img src="${img(bookCoverOf(b), b.id, b.title)}" alt="" style="border-radius:4px 12px 12px 4px;box-shadow:0 30px 50px -20px rgba(0,0,0,.6);aspect-ratio:2/3;object-fit:cover;width:100%">
    <div><div class="meta"><span data-bind="author">${esc(b.author)}</span>${b.year ? `<span>· ${esc(b.year)}</span>` : ''}</div><h2 style="margin-top:8px" data-bind="title">${esc(b.title)}</h2><div class="prose" data-bind="description">${paras(b.description)}</div>
    <div style="display:flex;gap:10px;flex-wrap:wrap">
      ${ev ? `<button type="button" class="btn btn--primary" data-open-evetari="book"><span>📖 Shfleto si libër real</span><i>→</i></button><button type="button" class="btn btn--ghost" data-open-evetari="preface"><span>📜 Parathënia</span></button>` : ''}
      ${href && canDl() ? `<a class="btn ${ev ? 'btn--ghost' : 'btn--primary'}" href="${esc(href)}" target="_blank" rel="noopener"><span>${ev ? 'Shkarko PDF' : 'Lexo / Shkarko'}</span><i>↗</i></a>` : (!ev ? '<p class="fine">Linku i librit do shtohet së shpejti.</p>' : '')}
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
        <button type="button" data-prs="-1" aria-label="Shkronja më të vogla">A−</button>
        <button type="button" data-prs="1" aria-label="Shkronja më të mëdha">A+</button>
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
  $('#rbookDl').hidden=!(canDl()&&D.pdf); if(!$('#rbookDl').hidden)$('#rbookDl').href=D.pdf;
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
        <h4>${isAdmin() && isSampleItem(t, 'forum') ? '<span class="sample-pill notranslate" translate="no" style="margin-right:6px">👁 Shembull</span>' : ''}${t.pinned ? '<span class="pin">📌 </span>' : ''}${esc(t.title)}</h4><p>${esc(t.body)}</p></div></div>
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
    </form>` : `<p class="fine">Për pyetje ose mendime, na shkruani në <a href="${esc(DB.settings.instagram || '#')}" target="_blank" rel="noopener" style="color:var(--ember)">Instagram</a>.</p>`}</div>`);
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
    catch { toast('Tema nuk u dërgua. Provo përsëri.'); }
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
    catch { toast('Përgjigjja nuk u dërgua. Provo përsëri.'); }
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
    [raised, 'mbledhur gjithsej', true], [goal, 'objektivi i përbashkët', true], [active, 'thirrje aktive'], [L.length - active, 'projekte të përfunduara']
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
          ${x.status !== 'Përfunduar' ? `<a class="btn btn--primary btn--sm" href="${esc(/^\S+@\S+$/.test(contact) ? 'mailto:' + contact : contact)}" target="_blank" rel="noopener"><span>Kontribuo</span><i>→</i></a>` : ''}
          <button class="btn btn--ghost btn--sm" data-share="${esc(x.title)}"><span>Shpërndaje</span></button>
        </div>
      </div></article>`;
}

const promoCard = (p, i = 0) => `
    <article class="card pcard${sampleCls(p, 'promos')}" data-promo="${esc(p.id)}" data-reveal style="transition-delay:${(i % 4) * 80}ms" data-tilt>
      ${samplePill(p, 'promos')}${adminX('promos', p.id)}
      <div class="media-fill"><img loading="lazy" src="${img(p.image, p.id, '')}" alt=""></div>
      <div class="pcard__body"><span class="meta" data-bind="category">${esc(p.category)}</span><h3 data-bind="name">${esc(p.name)}</h3><p data-bind="description">${esc(p.description)}</p>
      <div class="pcard__links">${p.link ? `<a class="btn btn--ghost btn--sm" href="${esc(p.link)}" target="_blank" rel="noopener"><span>Shiko</span><i>↗</i></a>` : ''}${p.phone ? `<a class="btn btn--primary btn--sm" href="tel:${esc(p.phone.replace(/\s/g, ''))}"><span>Telefono</span></a>` : ''}</div></div>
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
        a.setAttribute('aria-disabled','true');
        a.setAttribute('tabindex','-1');
      } else if (a.dataset.roomHref) {
        a.setAttribute('href',a.dataset.roomHref);
        delete a.dataset.roomHref;
        a.removeAttribute('aria-disabled');
        a.removeAttribute('tabindex');
      }
    }
  }
  // Rinumëro automatikisht seksionet e dukshme (01, 02, 03…) që të mos ketë kapërcime numrash
  let sn = 0;
  $$('main > section:not([hidden])').forEach(sec => {
    const ey = sec.querySelector('.sec__head .eyebrow, .hscroll__sticky .eyebrow');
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
  let el;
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
  if ((el = t.closest('[data-media]'))) { if (!hsDragged) openMedia(el.dataset.media); return; }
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
  const on = $('#forumSeg button.on'), blob = $('#forumSeg .seg__blob'); if (!on) return;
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

/* Scroll i butë me inerci (Lenis) — vetëm në PC me maus */
let lenis = null;
function smoothScroll() {
  if (reduce || !fine) return;
  const s = document.createElement('script');
  s.src = 'https://cdn.jsdelivr.net/npm/lenis@1.1.13/dist/lenis.min.js';
  s.onload = () => {
    if (!window.Lenis) return;
    $$('.modal__sheet,#menu,#search,#admin,#viewer,.hscroll__track').forEach(e => e.setAttribute('data-lenis-prevent', ''));
    lenis = new Lenis({ lerp: .085, smoothWheel: true, wheelMultiplier: 1 });
    (function raf(t) { lenis.raf(t); requestAnimationFrame(raf); })(performance.now());
    new MutationObserver(() => document.body.classList.contains('lock') ? lenis.stop() : lenis.start()).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  };
  document.head.append(s);
  // lidhjet #seksion rrëshqasin butë
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]'); if (!a || !lenis) return;
    const id = a.getAttribute('href'); if (id === '#' || id === '#admin') return;
    const t = id === '#kreu' ? 0 : document.getElementById(id.slice(1)); if (t === null) return;
    e.preventDefault(); lenis.scrollTo(t, { offset: -70, duration: 1.4 });
  });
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
let hsActive = false, hsDragged = false;
function setupHScroll() {}

/* ---------- Scroll: header, progres, parallax, nav aktive ---------- */
const top = $('#top'), prog = $('#progress');
const secIds = ['kreu', 'lajme', 'artikuj', 'kishat', 'materiale', 'alfabeti', 'figurat', 'forumi', 'investime', 'promovim'];
let ticking = false;
function onScroll() {
  const y = scrollY, h = document.documentElement.scrollHeight - innerHeight;
  prog.style.transform = `scaleX(${h > 0 ? y / h : 0})`;
  top.classList.toggle('scrolled', y > 40);
  if (!reduce) $$('[data-speed]').forEach(el => { if (y < innerHeight * 1.2) el.style.transform = `translateY(${y * el.dataset.speed}px)`; });
  // seksioni aktiv
  let cur = 'kreu';
  for (const id of secIds) { const el = document.getElementById(id); if (el && !el.hidden && el.getBoundingClientRect().top < innerHeight * .4) cur = id; }
  setActive(window.VKPages.key||cur);
  ticking = false;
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

// Pamja (e çelët / e errët / auto) — zgjidhet te Menyja › Cilësimet
const sysLight = matchMedia('(prefers-color-scheme: light)');
let themePref = 'dark'; try { themePref = localStorage.getItem('vk_theme') || 'dark'; } catch {}
function setTheme(pref) {
  themePref = pref;
  const t = pref === 'auto' ? (sysLight.matches ? 'light' : 'dark') : pref;
  document.documentElement.dataset.theme = t;
  window.VKPaletteThemeColor?.();
  $$('[data-theme-set]').forEach(b => { const on = b.dataset.themeSet === pref; b.classList.toggle('on', on); b.setAttribute('aria-checked', on); });
  try { localStorage.setItem('vk_theme', pref); } catch {}
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-theme-set]'); if (!b) return;
  const go = () => setTheme(b.dataset.themeSet);
  if (document.startViewTransition && !reduce) document.startViewTransition(go); else go();
});
sysLight.addEventListener?.('change', () => { if (themePref === 'auto') setTheme('auto'); });
setTheme(themePref);

const search = $('#search');
function openSearch() {
  const input = $('#searchInput');
  search.classList.add('open');
  search.setAttribute('aria-hidden', 'false');
  document.body.classList.add('lock');
  runSearch(input.value);
  setTimeout(() => { if (search.classList.contains('open')) input.focus(); }, 50);
}
function closeSearch() { if (!search.classList.contains('open')) return; search.classList.remove('open'); search.setAttribute('aria-hidden', 'true'); document.body.classList.remove('lock'); }
$('#searchBtn').addEventListener('click', openSearch);
search.addEventListener('click', e => { if (e.target.closest('[data-close-search]') || e.target === search) closeSearch(); });
addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openSearch(); } });
const searchText = value => String(value ?? '').toLowerCase().replace(/ë/g, 'e').replace(/ç/g, 'c');
function runSearch(q) {
  q = searchText(q.trim());
  const rawPool = [
    ...(visibleItems('books').some(isEvetari)?[['Parathënie', 'Fare i ri (1845) — Për djemtë e rinj shqiptarë!', 'Naum Panajot Veqilharxhi · Bredhasi', () => openRealBook('preface')]]:[]),
    ...(window.VKDaily?.search()||[]),
    ...(window.VKMusic?.search()||[]),
    ...(window.VKDiscover?.search()||[]),
    ...(window.vkSearchPool?.() || []),
    ...visibleItems('news').map(x => ['Lajm', x.title, x.summary, () => openNews(x.id)]),
    ...visibleItems('articles').map(x => ['Artikull', x.title, x.excerpt, () => openArticle(x.id)]),
    ...visibleItems('books').map(x => ['Libër', x.title, x.author, () => openBook(x.id)]),
    ...visibleItems('media').map(x => [x.type === 'video' ? 'Video' : 'Foto', x.title, x.caption, () => openMedia(x.id)]),
    ...(isAdmin() ? allThreads() : allThreads().filter(x => x._src === 'user' || !isSampleItem(x, 'forum'))).map(x => [{ forum: 'Forum', pyetje: 'Pyetje', debat: 'Debat', thirrje: 'Thirrje' }[x.type], x.title, x.body, () => openThread(x.id)]),
    ...visibleItems('investments').map(x => ['Investim', x.title, x.description, () => { location.hash = 'investime'; }]),
    ...visibleItems('promos').map(x => ['Promovim', x.name, x.description, () => { location.hash = 'promovim'; }]),
    ...visibleItems('churches').map(x => ['Kishë', x.name, x.short, () => openChurch(x.id)]),
    ...visibleItems('materials').map(x => [x.kind || 'Dokument', x.title, x.about, () => openMaterial(x.id)]),
    ...visibleItems('figures').map(x => ['Figurë', x.name, x.short, () => openFigure(x.id)])
  ];
  const res = (q ? rawPool.filter(p => searchText([p[1], p[2]].join(' ')).includes(q)) : rawPool).slice(0, 35);
  const box = $('#searchResults'); box.innerHTML = '';
  res.forEach(([k, t, d, fn]) => {
    const el = document.createElement('div'); el.className = 'sres';
    el.innerHTML = `<div><small>${esc(k)}</small><b>${esc(t)}</b><span class="fine">${esc(String(d || '').slice(0, 90))}</span></div>`;
    el.onclick = () => { closeSearch(); fn(); }; box.append(el);
  });
  if (!res.length) box.innerHTML = '<div class="empty">Asnjë rezultat.</div>';
}
let searchFrame=0;
function syncSearch(){
  if(searchFrame||!search.classList.contains('open'))return;
  searchFrame=requestAnimationFrame(()=>{
    searchFrame=0;
    if(search.classList.contains('open'))runSearch($('#searchInput').value);
  });
}
$('#searchInput').addEventListener('input',syncSearch);
window.addEventListener('vk-archive',syncSearch);
window.addEventListener('vk-content',syncSearch);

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
  let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { setupHScroll(); curSec = ''; onScroll(); moveSeg(); }, 150); });
  addEventListener('orientationchange', () => setTimeout(() => { setupHScroll(); onScroll(); }, 300));
  document.fonts?.ready.then(() => { setupHScroll(); moveSeg(); curSec = ''; onScroll(); });
}

/* API për panelin e adminit */
window.VK = {
  sectionStatus,
  get DB() { return DB; }, set DB(v) { DB = v; },
  get USER() { return USER; },
  readItem(col,id){ ({daily:window.VKDaily?.open,music:window.VKMusic?.open,news:openNews,media:openMedia,figures:openFigure,materials:openMaterial,books:openBook,articles:openArticle})[col]?.(id); },
  renderCollection(key) {
    ({artikuj:renderArticles,kishat:renderChurches,materiale:renderMaterials,biblioteka:renderBooks,figurat:renderFigures,forumi:renderForum,investime:renderInvest,promovim:renderPromo})[key]?.();
    observe();
  },
  Store, saveDB, saveUser, renderAll, visibleItems, toast, openModal, closeModal, editAction, uid, esc, clone, ph, openViewer, openRealBook, isSampleItem, isScheduledFuture, fmtSched, pdfThumb, prepareMaterialPDF, fileBlob,
  detail: { materials: matCard, news: newsDetail, articles: articleDetail, books: bookDetail, media: m => mediaDetail(m, false), churches: churchDetail, figures: figureDetail, investments: investCard, promos: promoCard }
};

boot();
})();
;
/* === assets/js/sot.js === */
/* Postimet e ditës kanë filtra të pavarur nga arkivi fotografik. */
(() => {
  'use strict';
  const root=document.getElementById('sot');
  if(!root)return;
  const narrow=matchMedia('(max-width:1020px)');
  const kinds={Lajm:'Lajme',Thirrje:'Thirrje',Njoftim:'Njoftime'};
  const admin=()=>document.body.classList.contains('is-admin');
  const day=p=>String(p.date||p.publishAt||'').slice(0,10);
  const fmt=new Intl.DateTimeFormat('sq-AL',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});
  const coming=p=>p.visibility==='Së shpejti';
  const hidden=p=>p.visibility==='Fshehur'||p.private||p.draft;
  const DAY_MS=86400000;
  const clock=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Tirane',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
  function timestamp(value){
    const str=String(value||'');
    if(!str)return NaN;
    // datetime-local from admin is a Tirana wall-clock time, unlike ISO with offset.
    if(/^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}(?::\d{2})?)?$/.test(str)){
      const utc=Date.parse(str.length===10?str+'T00:00:00Z':str+'Z');
      let t=utc;
      for(let n=0;n<3;n++){
        const shown=Date.parse(clock.format(t).replace(' ','T')+'Z');
        t+=utc-shown;
      }
      return t;
    }
    return Date.parse(str);
  }
  const starts=p=>timestamp(p.publishAt||p.publishedAt||p.date);
  const scheduled=p=>starts(p)>Date.now()||!Number.isFinite(starts(p));
  const current=p=>!hidden(p)&&!coming(p)&&!scheduled(p)&&Date.now()<starts(p)+DAY_MS;
  const expired=p=>!hidden(p)&&!coming(p)&&!scheduled(p)&&Date.now()>=starts(p)+DAY_MS;
  function rows(){
    if(!Array.isArray(window.VK.DB.daily))return [];
    return window.VK.visibleItems('daily').filter(p=>p&&p.id&&(admin()||(!hidden(p)&&!scheduled(p))))
      .reverse().sort((a,b)=>Number(!!b.pinned)-Number(!!a.pinned)||day(b).localeCompare(day(a))||
        String(b.publishAt||'').localeCompare(String(a.publishAt||'')));
  }
  const icon=d=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'"/></svg>';
  const pin=icon('m15 3 6 6m-5-5-7 4-3-1-2 2 11 11 2-2-1-3 4-7M3 21l7-7');
  const arrow=icon('M5 12h14m-6-6 6 6-6 6');
  const dateIcon=icon('M4 5h16v16H4zM8 3v5m8-5v5M4 11h16');
  function meta(p){
    const date=day(p), stamp=Date.parse(date+'T00:00:00Z');
    const when=Number.isFinite(stamp)?'<time datetime="'+window.VK.esc(date)+'">'+fmt.format(stamp)+'</time>':'';
    const state=hidden(p)?'Fshehur':scheduled(p)?'Planifikuar':coming(p)?'Së shpejti':'';
    return '<div class="sot-meta">'+(p.pinned?'<span class="sot-pin">'+pin+' Fiksuar</span>':'')+
      '<span>'+window.VK.esc(p.kind||'Lajm')+'</span>'+when+(state?'<strong>'+state+'</strong>':'')+'</div>';
  }
  function picture(p){
    const src=p.image;
    if(typeof src!=='string'||!/^(?:https:\/\/|(?:assets|media|materiale)\/|data:image\/(?:png|webp|jpe?g|avif|gif);base64,)/i.test(src))return '';
    return '<img class="sot-photo" src="'+window.VK.esc(src)+'" alt="" loading="lazy" decoding="async">';
  }
  const calendar=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Tirane',year:'numeric',month:'2-digit',day:'2-digit'});
  const today=()=>calendar.format(new Date());
  function instagram(url){
    const m=String(url||'').match(/^https:\/\/(?:www\.)?instagram\.com\/(?:vithkuqi___\/)?(p|reel|tv)\/([\w-]+)\/?(?:[?#].*)?$/i);
    return m?{code:m[2],reel:m[1]==='reel',url:'https://www.instagram.com/'+m[1]+'/'+m[2]+'/'}:null;
  }
  function media(p){
    const ig=instagram(p.instagramUrl);
    const source=ig&&window.vkChroniclesAPI?.live().find(r=>!r.scheduled&&(r.id===ig.code||instagram(r.url)?.code===ig.code));
    const clip=source?.media?.find(m=>m.t==='vid'&&m.v);
    const image=p.image||source?.thumb||source?.full||'';
    const video=p.video||(!p.image&&clip?.v)||'';
    const pdf=typeof p.attachment==='string'&&/^(?:assets\/uploads\/[\w-]+\.pdf$|data:application\/pdf;base64,)/i.test(p.attachment)?p.attachment:'';
    return {source,ig,pdf,image,video:/^(?:(?:https:\/\/|(?:assets|materiale)\/)[^<>"']+\.mp4(?:[?#].*)?$|data:video\/mp4;base64,|media\/[\w./-]+\.(?:mp4|webm)$|blob:)/i.test(video)?video:''};
  }
  function archive(){
    return rows().filter(expired).map(p=>{
      const {image,video,source,ig,pdf}=media(p);
      const reel=p.format==='Reel'||(!['Video','Foto'].includes(p.format)&&ig?.reel);
      const isVideo=!!(video||reel||p.format==='Video'||(!p.image&&source?.is_video));
      return {manual:'daily',id:p.id,title:p.title,body:p.body,category:p.kind||'Lajm',date:day(p),
        full:image,video,is_video:isVideo,reel:!!reel,mine:true,linked:source?.id,attachment:!!pdf,
        media:!p.image&&!p.video?source?.media:undefined,topics:[...new Set([p.kind||'Lajm',...(source?.topics||[])])]};
    });
  }
  function activeLinks(){return rows().filter(current).map(p=>media(p).source?.id).filter(Boolean);}
  function preview(p){
    const {image,video,ig,pdf}=media(p);
    const label=p.format==='Reel'||(ig?.reel&&p.format!=='Video')?'Reel':video?'Video':pdf?'PDF':'';
    return picture({image})+(label?'<span class="sot-format">'+label+'</span>':'');
  }
  function openDocument(path){
    if(!path.startsWith('data:'))return window.open(path,'_blank','noopener,noreferrer');
    try{
      const bytes=Uint8Array.from(atob(path.split(',')[1]),c=>c.charCodeAt(0));
      const url=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'}));
      window.open(url,'_blank','noopener,noreferrer');
      setTimeout(()=>URL.revokeObjectURL(url),120000);
    }catch{window.VK.toast('Dokumenti nuk u hap dot.')}
  }
  function open(id,play=false){
    const p=rows().find(row=>String(row.id)===String(id));
    if(!p||(!admin()&&coming(p)))return;
    const V=window.VK;
    const share=!hidden(p)&&!scheduled(p)&&!coming(p)&&window.VKShare?window.VKShare.button('daily',p.id,p.title):'';
    const {source,ig,pdf,image,video}=media(p);
    const player=video?'<video class="sot-photo" controls controlslist="nodownload" playsinline preload="metadata" src="'+V.esc(video)+'"></video>':picture({image});
    const extra=(source?'<button type="button" class="chip" data-album>Hap postimin e plotë</button>':
      ig?'<a class="chip" target="_blank" rel="noopener noreferrer" href="'+V.esc(ig.url)+'">Hap në Instagram ↗</a>':'')+
      (pdf?'<button type="button" class="chip" data-doc>Lexo dokumentin · PDF</button>':'');
    V.openModal('<article class="sot-detail">'+meta(p)+'<h2>'+V.esc(p.title)+'</h2>'+player+
      '<div class="prose"><p>'+V.esc(p.body||'').replace(/\n+/g,'</p><p>')+'</p></div><div class="sot-actions">'+extra+share+'</div></article>','',['daily',p.id]);
    const panel=document.querySelector('.sot-detail');
    panel.querySelector('[data-doc]')?.addEventListener('click',()=>openDocument(pdf));
    panel.querySelector('[data-album]')?.addEventListener('click',()=>{
      V.closeModal();
      window.vkChroniclesAPI.openCinema(source.id);
    });
    const movie=panel.querySelector('video');
    if(movie&&play){
      movie.play().catch(()=>{});
      if(movie.requestFullscreen)movie.requestFullscreen().catch(()=>{});
      else if(movie.webkitEnterFullscreen)movie.addEventListener('loadedmetadata',()=>movie.webkitEnterFullscreen(),{once:true});
    }
    document.querySelector('#modal .modal__close')?.focus({preventScroll:true});
  }
  function search(){
    return rows().filter(p=>admin()||!coming(p)).map(p=>[p.kind||'Lajm',p.title,p.body,()=>open(p.id)]);
  }
  function card(p){
    const esc=window.VK.esc, id=esc(p.id);
    const edit=admin()?'<div class="admin-x"><button type="button" data-aedit="daily" data-id="'+id+'">Redakto</button></div>':'';
    const teaser=coming(p)&&!admin();
    return '<article class="sot-card" data-kind="'+esc(p.kind)+'"'+(p.pinned?' data-pin':'')+'>'+
      (teaser?'':preview(p))+'<div class="sot-copy">'+meta(p)+'<h3>'+esc(p.title)+'</h3>'+
      (teaser?'':'<p>'+esc(p.body)+'</p><button class="sot-read" type="button" data-daily="'+id+
        '" aria-label="Lexo postimin '+esc(p.title)+'">Lexo postimin '+arrow+'</button>')+edit+'</div></article>';
  }
  let kind='',date='',expanded=false,history=false;
  const historyMode=()=>history||!!date||!!kind;
  function showResults(){
    const list=root.querySelector('.sot-grid');
    if(!list)return;
    const posts=rows().filter(p=>((admin()&&historyMode())||current(p))&&(!kind||p.kind===kind)&&(!date||day(p)===date));
    const preview=posts.length;
    const shown=posts;
    list.innerHTML=shown.map(card).join('');
    list.dataset.count=String(shown.length);
    for(const b of root.querySelectorAll('[data-sot-filter]'))b.setAttribute('aria-pressed',String(kind===b.dataset.sotFilter));
    root.querySelector('.sot-clear').hidden=!date&&!kind;
    const toggle=root.querySelector('.sot-history');
    toggle.setAttribute('aria-pressed',String(historyMode()));
    toggle.textContent=historyMode()?'Kthehu te sot':'Të gjitha ditët';
    const status=root.querySelector('.sot-status');
    status.textContent=posts.length?(shown.length+' nga '+posts.length+' postime'):historyMode()?'Asnjë postim për këta filtra.':'Sot nuk ka ende postime.';
    status.classList.toggle('sot-sr',posts.length>0);
    const more=root.querySelector('.sot-more');
    more.hidden=posts.length<=preview;
    more.setAttribute('aria-expanded',String(expanded));
    more.textContent=expanded?'Shfaq më pak':'Shiko më shumë';
  }
  function render(){
    const now=Date.now();
    next=Math.min(Infinity,...(window.VK.DB.daily||[]).flatMap(p=>[starts(p),starts(p)+DAY_MS]).filter(t=>t>now));
    clearTimeout(boundaryTimer);
    if(Number.isFinite(next))boundaryTimer=setTimeout(refresh,Math.min(2147483647,Math.max(1,next-now+10)));
    const list=admin()?rows():rows().filter(current), hasPosts=list.length>0;
    root.hidden=!hasPosts&&!admin();
    for(const link of document.querySelectorAll('a[href="#sot"],a[href="index.html#sot"],a[data-destination="sot"]')){
      link.hidden=root.hidden;
      if(window.VKPages?.key&&link.getAttribute('href')==='#sot')link.href='index.html#sot';
    }
    if(root.hidden){root.replaceChildren();kind=date='';expanded=false;return;}
    root.setAttribute('aria-labelledby','sotTitle');
    const available=Object.keys(kinds).filter(k=>list.some(p=>p.kind===k));
    if(!available.includes(kind))kind='';
    root.innerHTML='<div class="sec__head sec__head--row"><h2 class="sec__title" id="sotTitle">Postimet e <em>ditës</em></h2>'+
      (admin()?'<div class="admin-x"><button type="button" data-aedit="daily">+ Shto postim</button></div>':'')+'</div>';
    if(!hasPosts){
      root.insertAdjacentHTML('beforeend','<p class="fine">Shto lajmin, thirrjen ose njoftimin e parë.</p>');
      return;
    }
    const filters=available.length>1?['',...available].map(k=>'<button type="button" class="chip" data-sot-filter="'+k+'">'+(k?kinds[k]:'Të gjitha')+'</button>').join(''):'';
    root.insertAdjacentHTML('beforeend','<div class="sot-filters" role="group" aria-label="Filtro postimet e ditës"><button type="button" class="chip sot-history">Të gjitha ditët</button>'+filters+
      '<label>'+dateIcon+' Data <input type="date" aria-label="Data e postimit"></label><button type="button" class="sot-clear">Pastro filtrat</button></div>'+
      '<div class="sot-status" role="status"></div><div class="sot-grid" id="sotGrid"></div>'+
      '<button type="button" class="sot-more" aria-controls="sotGrid" hidden></button>');
    root.querySelector('input').value=date;
    if(!admin())root.querySelector('.sot-filters').hidden=true;
    showResults();
  }
  root.addEventListener('click',event=>{
    const b=event.target.closest('button');
    if(!b)return;
    if(b.hasAttribute('data-daily'))return open(b.dataset.daily,true);
    if(b.matches('.sot-history')){
      history=!historyMode();kind=date='';expanded=false;root.querySelector('input').value='';
    }else
    if(b.hasAttribute('data-sot-filter')){kind=b.dataset.sotFilter;expanded=false;}
    else if(b.matches('.sot-clear')){kind=date='';expanded=false;root.querySelector('input').value='';}
    else if(b.matches('.sot-more'))expanded=!expanded;
    else return;
    showResults();
    if(b.hidden)root.querySelector('input')?.focus({preventScroll:true});
    if(b.matches('.sot-more')&&!expanded)root.scrollIntoView({block:'start'});
  });
  root.addEventListener('change',event=>{
    if(!event.target.matches('input[type=date]'))return;
    date=event.target.value;expanded=false;showResults();
  });
  root.addEventListener('error',event=>{if(event.target.matches('.sot-photo'))event.target.hidden=true},true);
  document.getElementById('newsGrid')?.addEventListener('click',e=>{
    const button=e.target.closest('[data-daily]');
    if(button)open(button.dataset.daily,true);
  });
  window.VKDaily={open,search,render,archive,activeLinks};
  let lastDay=today(),next=Infinity,boundaryTimer;
  function refresh(){
    if(document.hidden||!window.VK?.DB)return;
    if(lastDay===today()&&Date.now()<next)return;
    lastDay=today();render();window.vkInjectNews?.();
  }
  addEventListener('vk-archive',()=>{if(window.VK.DB?.daily?.some(p=>p.instagramUrl))render()});
  document.addEventListener('visibilitychange',refresh);
  setInterval(refresh,30000);
  narrow.addEventListener('change',showResults);
  addEventListener('vk-content',render);
  addEventListener('vk-ready',render,{once:true});
  if(document.body.classList.contains('ready'))render();
})();
;
/* === assets/js/muzika.js === */
/* Muzika — skedari i zërit ose i videos kërkohet vetëm pas zgjedhjes së këngës. */
(() => {
  'use strict';
  const root=document.getElementById('muzika');
  if(!root)return;
  const admin=()=>document.body.classList.contains('is-admin');
  const esc=s=>window.VK.esc(String(s??''));
  const records=()=>window.VK.visibleItems('music').filter(p=>p&&p.id&&(admin()||p.visibility!=='Fshehur'));
  const clean=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
  const byline=p=>[p.artist,p.year].filter(Boolean).join(' · ');
  function source(s,type){
    if(typeof s!=='string')return '';
    if(/^(?:https:\/\/|(?:assets|media|materiale)\/)/i.test(s))return s;
    const format={audio:/^data:audio\/(?:mpeg|mp3|mp4|m4a|x-m4a|ogg|wav|x-wav|webm);base64,/i,
      video:/^data:video\/mp4;base64,/i,image:/^data:image\/(?:gif|png|jpe?g|webp|avif);base64,/i};
    return format[type].test(s)?s:'';
  }
  const playable=p=>(admin()||p.visibility!=='Së shpejti')&&(source(p.audio,'audio')||source(p.video,'video'));
  const icons={
    note:'M9 17V5l11-2v12M9 17a3 3 0 1 1-6 0 3 3 0 1 1 6 0m11-2a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
    play:'M7 4l12 8-12 8z',pause:'M8 5v14M16 5v14',sound:'M3 9h4l5-4v14l-5-4H3zM16 8q4 4 0 8M19 5q7 7 0 14',
    muted:'M3 9h4l5-4v14l-5-4H3zM16 10l5 5m0-5-5 5',full:'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5'
  };
  const icon=name=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[name]+'"/></svg>';
  const clock=s=>Number.isFinite(s)?Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0'):'–:––';
  const artwork=p=>'<div class="muz-art">'+icon('note')+'</div>';
  function loadCovers(container,items){
    container.querySelectorAll('.muz-art').forEach((el,i)=>{
      const src=source(items[i]?.cover,'image');
      if(!src)return;
      const img=new Image();img.alt='';img.loading='lazy';img.decoding='async';img.onerror=()=>img.remove();
      el.append(img);img.src=src;
    });
  }
  function open(id){
    const p=records().find(r=>String(r.id)===String(id));
    if(!p||!playable(p))return;
    const video=source(p.video,'video'),audio=source(p.audio,'audio')||video;
    window.VK.openModal('<article class="muz-player"><div class="muz-stage">'+artwork(p)+'</div>'+
      '<h2>'+esc(p.title)+'</h2><p>'+esc(byline(p))+'</p>'+
      (video?'<div class="muz-tabs" role="group" aria-label="Mënyra e dëgjimit"><button type="button" data-mode="audio">Audio</button><button type="button" data-mode="video">Video</button></div>':'')+
      '<div class="muz-controls"><button type="button" class="muz-play"></button><input type="range" min="0" max="0" step="0.1" value="0" aria-label="Pozicioni i këngës" disabled>'+
      '<output aria-live="off">0:00</output><button class="muz-mute" type="button"></button><button class="muz-full" aria-label="Ekran i plotë" type="button" hidden>'+icon('full')+'</button></div>'+
      '<p class="muz-message" role="status"></p><p class="muz-copy">'+esc(p.description)+'</p></article>','',['music',p.id]);
    const panel=document.querySelector('#modalBody .muz-player');
    const $=sel=>panel.querySelector(sel);
    const stage=$('.muz-stage'),seek=$('input'),toggle=$('.muz-play'),sound=$('.muz-mute'),full=$('.muz-full'),message=$('.muz-message');
    loadCovers(stage,[p]);
    let media, mode='',position=0;
    function sync(){
      const duration=media.duration;
      seek.disabled=!Number.isFinite(duration)||duration<=0;
      seek.max=seek.disabled?0:duration;
      seek.value=media.currentTime;
      const label=clock(media.currentTime)+' / '+clock(duration);
      $('output').textContent=label;seek.setAttribute('aria-valuetext',label);
    }
    function buttons(){
      toggle.innerHTML=icon(media.paused?'play':'pause');
      toggle.setAttribute('aria-label',media.paused?'Luaj':'Ndalo');
      sound.innerHTML=icon(media.muted?'muted':'sound');
      sound.setAttribute('aria-label',media.muted?'Aktivizo zërin':'Fik zërin');
    }
    function play(){
      const item=media;
      message.textContent='';
      item.play().catch(error=>{
        if(media!==item||error.name==='AbortError')return;
        message.textContent=error.name==='NotAllowedError'?'Shtyp Luaj për të vazhduar.':'Skedari nuk mund të luhet.';
        buttons();
      });
    }
    function select(next){
      if(mode===next)return;
      const resume=!media||!media.paused;
      const muted=!!media?.muted;
      if(media){
        if(media.readyState>=1)position=media.currentTime;
        media.pause();media.remove();media.removeAttribute('src');media.load();
      }
      mode=next;
      const item=media=document.createElement(mode);
      item.playsInline=true;item.muted=muted;
      message.textContent='';
      $('.muz-art').hidden=mode==='video';
      full.hidden=mode!=='video'||!(panel.requestFullscreen||item.webkitEnterFullscreen);
      panel.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(mode===b.dataset.mode)));
      item.onloadedmetadata=()=>{
        if(item!==media)return;
        if(position>0)item.currentTime=Number.isFinite(item.duration)?Math.min(position,item.duration):position;
        sync();
      };
      item.onplay=item.onpause=item.onended=buttons;
      item.ontimeupdate=item.ondurationchange=sync;
      item.onerror=()=>{if(item===media)message.textContent='Skedari nuk mund të luhet.'};
      item.src=mode==='video'?video:audio;
      stage.append(item);buttons();sync();
      if(resume)play();
    }
    panel.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>select(b.dataset.mode));
    toggle.onclick=()=>media.paused?play():media.pause();
    seek.oninput=()=>{media.currentTime=Number(seek.value);sync()};
    sound.onclick=()=>{media.muted=!media.muted;buttons()};
    full.onclick=async()=>{
      try{
        if(document.fullscreenElement===panel)await document.exitFullscreen();
        else if(panel.requestFullscreen)await panel.requestFullscreen();
        else media.webkitEnterFullscreen();
      }catch{message.textContent='Ekrani i plotë nuk është i disponueshëm.'}
    };
    select('audio');
    toggle.focus({preventScroll:true});
  }
  function search(){
    return records().filter(playable).map(p=>['Muzikë',p.title,[byline(p),p.description].filter(Boolean).join(' · '),()=>open(p.id)]);
  }
  let query='',more=false;
  function results(){
    const matches=records().filter(p=>clean([p.title,p.artist,p.year,p.description].join(' ')).includes(clean(query)));
    const items=more?matches:matches.slice(0,3);
    const list=root.querySelector('.muz-list');
    list.innerHTML=items.map(p=>{
      const ready=!!playable(p),id=esc(p.id);
      const tag=ready?'button':'div';
      return '<article><'+tag+' class="muz-track"'+(ready?' type="button" data-track="'+id+'"':'')+'>'+
        artwork(p)+'<span><b>'+esc(p.title)+'</b><small>'+esc(byline(p))+'</small>'+
        (!ready?'<small>Së shpejti</small>':admin()&&p.visibility&&p.visibility!=='Publikuar'?'<small>'+esc(p.visibility)+'</small>':'')+'</span>'+
        (ready?'<span class="muz-start">'+icon('play')+'<span>Luaj</span></span>':'')+'</'+tag+'>'+
        (admin()?'<div class="admin-x"><button type="button" data-aedit="music" data-id="'+id+'">Redakto</button></div>':'')+'</article>';
    }).join('');
    loadCovers(list,items);
    const expand=root.querySelector('.muz-more');
    expand.hidden=matches.length<=3;
    expand.setAttribute('aria-expanded',String(more));
    expand.textContent=more?'Shfaq më pak':'Shiko më shumë';
    root.querySelector('.muz-empty').textContent=items.length?'':records().length?'Nuk u gjet asnjë këngë.':'Së shpejti';
  }
  function render(){
    const hasTracks=records().length>0;
    if(!hasTracks){
      query='';more=false;
      if(root.dataset.emptyFor===String(admin())&&root.querySelector('.muz-empty'))return;
    }
    root.dataset.emptyFor=hasTracks?'':String(admin());
    root.setAttribute('aria-labelledby','musicTitle');
    root.innerHTML='<div class="sec__head sec__head--row"><h2 id="musicTitle" class="sec__title">Muzika e Vithkuqit</h2>'+
      (admin()?'<div class="admin-x"><button type="button" data-aedit="music">+ Shto këngë</button></div>':'')+
      (hasTracks?'<input type="search" aria-label="Kërko në muzikë" placeholder="Kënga, interpretuesi, viti…" value="'+esc(query)+'">':'')+'</div>'+
      '<div class="muz-list" id="muzList"></div><p class="muz-empty" role="status"></p><button type="button" aria-controls="muzList" class="muz-more" hidden></button>';
    results();
  }
  root.addEventListener('input',e=>{if(e.target.type==='search'){query=e.target.value;more=false;results()}});
  root.addEventListener('click',e=>{
    const b=e.target.closest('button');
    if(!b)return;
    if(b.hasAttribute('data-track'))open(b.dataset.track);
    if(b.matches('.muz-more')){more=!more;results();if(!more)root.scrollIntoView({block:'start'})}
  });
  window.VKMusic={search,open,render};
  addEventListener('vk-content',render);
  addEventListener('vk-ready',render,{once:true});
  if(document.body.classList.contains('ready'))render();
})();
;
/* === assets/js/drita.js === */
// Pozicioni i diellit në Vithkuq nga koha UTC, edhe pa lidhje me shërbimin e motit.
(() => {
  'use strict';
  const rad=Math.PI/180,clamp=n=>Math.max(0,Math.min(1,n));
  const demo=new URLSearchParams(location.search).get('moti');
  // Faza mesatare hënore, pa kërkesa në rrjet. Vendndodhja në qiell është ilustrative.
  function moon(ctx,w,h,clouds){
    const age=(Date.now()/86400000+2440587.5-2451550.09765)/29.530588853;
    const angle=(age-Math.floor(age))*2*Math.PI, k=Math.cos(angle);
    if(k>.994||clouds>.94)return;
    const r=Math.max(6,Math.min(w,h)*.022);
    ctx.save();ctx.translate(w*.36,h*.115);
    ctx.globalAlpha=.86*(1-clouds)**1.6;
    const halo=ctx.createRadialGradient(0,0,r*.4,0,0,r*4);
    halo.addColorStop(0,'rgba(196,224,255,'+(.095*(1-k))+')');halo.addColorStop(1,'rgba(154,191,250,0)');
    ctx.fillStyle=halo;ctx.fillRect(-4*r,-4*r,8*r,8*r);
    if(angle>Math.PI)ctx.scale(-1,1);
    ctx.fillStyle='#fff8dc';ctx.beginPath();ctx.arc(0,0,r,-Math.PI/2,Math.PI/2);
    for(let j=0;j<=60;j++){
      const a=Math.PI*(.5-j/60);
      ctx.lineTo(r*k*Math.cos(a),r*Math.sin(a));
    }
    ctx.fill();ctx.restore();
  }
  function solar(date){
    const t=date.getTime()/86400000-10957.5;
    const anomaly=(357.529+.98560028*t)*rad;
    const mean=280.459+.98564736*t;
    const longitude=(mean+1.915*Math.sin(anomaly)+.02*Math.sin(2*anomaly))*rad;
    const tilt=(23.439-.00000036*t)*rad;
    const dec=Math.asin(Math.sin(tilt)*Math.sin(longitude));
    const asc=Math.atan2(Math.cos(tilt)*Math.sin(longitude),Math.cos(longitude))/rad;
    const hour=(date.getUTCHours()+date.getUTCMinutes()/60+(20.58279+mean-asc)/15+24)%24;
    const lat=40.52458*rad;
    const altitude=Math.asin(Math.sin(lat)*Math.sin(dec)+Math.cos(lat)*Math.cos(dec)*Math.cos((hour-12)*15*rad))/rad;
    return {hour,altitude};
  }
  // Fotot e ballinës me maskë qielli të përgatitur (_burime/maska_qiellit.py).
  const SCENES={
    'DLdlKyvo762_slide_1.webp':{mask:'assets/img/qielli-ballina.png'},
    'ballina-dimer.webp':{mask:'assets/img/qielli-ballina-dimer.png',exact:true}
  };
  let enabled=true,clouds=0,photo,state,frame=0,scene=null,mask=null;
  try{enabled=localStorage.getItem('vkWeather')!=='off'}catch{}
  const hero=document.getElementById('hero'),bg=document.getElementById('heroImg');
  const layer=document.createElement('canvas');
  layer.className='vk-horizon';layer.setAttribute('aria-hidden','true');
  bg?.append(layer);
  function now(){
    const {hour,altitude}=demo==='nate'?{hour:23,altitude:-30}:demo==='diell'?{hour:12,altitude:45}:solar(new Date());
    return {hour,altitude,enabled,phase:!enabled?'day':altitude< -6?'night':altitude<4?'dusk':'day'};
  }
  // Gjenero yje të qëndrueshme për të njëjtin horizont, pa animacion të vazhdueshëm.
  function stars(ctx,w,h,visibility){
    let seed=15847;
    const random=()=>((seed=Math.imul(seed,16807)>>>0)/4294967296);
    for(let i=0;i<w*h/1100;i++){
      const x=random()*w,y=random()*h,r=.32+random()**5*1.15;
      ctx.globalAlpha=visibility*(.26+.74*random());
      ctx.fillStyle=i%7===0?'#ffdfa8':'#dfedff';
      if(r>1.2){ctx.shadowBlur=6;ctx.shadowColor='#9fccff'}
      ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;
    }
    ctx.globalAlpha=1;
  }
  function skyline(img){
    // file:// ndalon leximin e pikselëve. Profili i manastirit ruhet në përqindje të fotos.
    if(img.src.endsWith('/DLdlKyvo762_slide_1.webp'))return [27,26,30,32,32,27,26,27,27,26,26,22,19,21,22,21,21,21,19,18,18,15,15,14,11,13,14,13,13,13,14,16,17,19,19,17,24,22,25,24,29,31,32];
    try{
      const c=document.createElement('canvas');c.width=180;c.height=120;
      const g=c.getContext('2d');g.drawImage(img,0,0,180,120);
      const pixels=g.getImageData(0,0,180,67).data;
      return Array.from({length:180},(_,x)=>{
        let y=0;
        for(;y<66;y++){
          const i=4*(y*180+x),r=pixels[i],g=pixels[i+1],b=pixels[i+2];
          if(b<110||b<r-5||b<g-6||g<b*.53)break;
        }
        return Math.max(0,y-1)/1.2;
      });
    }catch{return null}
  }
  // The outline locates the ridge. A colour key recovers sky visible between
  // twigs without eroding the canopy or projecting stars onto the mountains.
  let canopy;
  function treeMask(img,outline){
    const c=document.createElement('canvas');
    const w=c.width=Math.min(img.naturalWidth,2400);
    const h=c.height=Math.round(w*img.naturalHeight/img.naturalWidth);
    const g=c.getContext('2d',{willReadFrequently:true});
    if(!g)return outline;
    g.drawImage(outline,0,0,w,h);
    const top=Math.ceil(h*.46);
    if(location.protocol!=='file:'){
      try{
        const matte=g.getImageData(0,0,w,top);
        g.drawImage(img,0,0,w,h);
        const rgb=g.getImageData(0,0,w,top).data,alpha=matte.data;
        const soft=t=>{const a=clamp(t);return a*a*(3-2*a)};
        for(let x=0;x<w;x++){
          let edge=0;
          while(edge<top&&alpha[(edge*w+x)*4+3]>130)edge++;
          const start=Math.max(0,edge-Math.ceil(h*.009));
          const end=Math.min(top,edge+Math.ceil(h*.068));
          for(let y=start;y<end;y++){
            const i=(y*w+x)*4;
            const red=rgb[i],green=rgb[i+1],blue=rgb[i+2];
            const cool=soft((blue-red-4)/26)*soft((blue-green+1)/13);
            const light=soft((blue-78)/80);
            const haze=soft((Math.min(red,green,blue)-157)/63);
            const coverage=Math.max(cool*light,haze);
            const band=1-soft((y-edge-h*.016)/(h*.052));
            alpha[i+3]=Math.round(255*Math.max(alpha[i+3]/255,band*soft(coverage*1.55)));
          }
        }
        g.clearRect(0,0,w,h);g.putImageData(matte,0,0);
        return c;
      }catch{g.clearRect(0,0,w,h);g.drawImage(outline,0,0,w,h)}
    }
    // Local file previews cannot sample pixels. Feather only the skyline.
    g.save();g.globalAlpha=.54;
    g.filter='blur('+Math.max(1,w*.0009)+'px)';
    g.drawImage(outline,0,h*.002,w,h);
    g.globalAlpha=.24;g.filter='blur('+Math.max(2,w*.004)+'px)';
    g.drawImage(outline,0,h*.006,w,h);
    g.restore();
    return c;
  }
  // Vetëm qielli i lidhur me skajin e sipërm. Kjo mbron fasadat dhe borën.
  function coverMask(img){
    const canvas=document.createElement('canvas');
    const w=canvas.width=Math.min(1600,img.naturalWidth);
    const h=canvas.height=Math.max(1,Math.round(w*img.naturalHeight/img.naturalWidth));
    const ctx=canvas.getContext('2d',{willReadFrequently:true});
    if(!ctx||w<20||h<20)return null;
    const limit=Math.ceil(h*.62);
    ctx.drawImage(img,0,0,w,h);
    let pixels;
    try{pixels=ctx.getImageData(0,0,w,limit).data;}catch{return null;}
    const matte=ctx.createImageData(w,limit);
    const seen=new Uint8Array(w*limit),queue=new Uint32Array(w*limit);
    let front=0,end=0;
    function visit(i){
      if(seen[i])return;
      seen[i]=1;
      const j=i*4,r=pixels[j],g=pixels[j+1],b=pixels[j+2];
      const blue=b>110&&b-r>16&&b-g>3&&g>b*.47;
      const cloud=i<w*h*.4&&Math.min(r,g,b)>164&&Math.max(r,g,b)-Math.min(r,g,b)<43;
      if(pixels[j+3]<128||(!blue&&!cloud))return;
      matte.data[j+3]=255;queue[end++]=i;
    }
    for(let x=0;x<w;x++)visit(x);
    while(front<end){
      const i=queue[front++];
      if(i%w)visit(i-1);
      if(i%w<w-1)visit(i+1);
      if(i>=w)visit(i-w);
      if(i+w<seen.length)visit(i+w);
    }
    ctx.clearRect(0,0,w,h);
    // Pa horizont të dallueshëm ruaj foton, për shembull një ikonë ose një portret.
    if(end<w*h*.008||end>seen.length*.93)return canvas;
    ctx.putImageData(matte,0,0);
    const soft=document.createElement('canvas');
    soft.width=w;soft.height=h;
    const out=soft.getContext('2d');
    out.filter='blur('+Math.max(.7,w/1250)+'px)';
    out.drawImage(canvas,0,0);
    return soft;
  }
  let ridge;
  function render(){
    frame=0;
    if(!bg||!photo||!state||state.phase==='day'||hero.dataset.fit==='icon'||!bg.clientWidth){
      layer.hidden=true;return;
    }
    const w=bg.clientWidth,h=bg.clientHeight,d=Math.min(document.documentElement.dataset.compact?1.35:2,devicePixelRatio||1);
    layer.width=Math.round(w*d);layer.height=Math.round(h*d);
    const ctx=layer.getContext('2d');if(!ctx)return;
    ctx.scale(d,d);layer.hidden=false;
    const css=getComputedStyle(bg);
    const crop=window.VKCoverPosition.geometry(w,h,photo.naturalWidth,photo.naturalHeight,Number(bg.dataset.coverZoom)||100,parseFloat(css.backgroundPositionX),parseFloat(css.backgroundPositionY));
    if(!crop){layer.hidden=true;return;}
    const {W,H,ox,oy}=crop;
    if(!scene&&canopy===undefined)canopy=coverMask(photo);
    if(!canopy&&ridge===undefined)ridge=skyline(photo);
    const night=state.phase==='night';
    const light=ctx.createLinearGradient(0,0,0,h*.38);
    light.addColorStop(0,night?'#01040c':'#253358');
    light.addColorStop(.55,night?'#08152d':'#de8960');
    light.addColorStop(1,night?'#344963':'#ffd8ac');
    const outline=ctx.createLinearGradient(0,0,0,h*.22);
    outline.addColorStop(0,'#01040c');outline.addColorStop(1,'#01040c00');
    const masked=!!canopy||(mask?.complete&&mask.naturalWidth>0);
    // Për maskën e saktë mos vizato yje mbi degë a male para ngarkimit.
    if(scene?.exact&&!masked){layer.hidden=true;return}
    if(ridge&&!masked){
      ctx.beginPath();ctx.moveTo(ox,oy);
      ridge.forEach((v,i)=>ctx.lineTo(ox+W*i/(ridge.length-1),oy+H*v/100));
      ctx.lineTo(ox+W,oy);ctx.closePath();ctx.clip();
    }
    ctx.fillStyle=ridge||masked?light:outline;ctx.globalAlpha=night?.97:.55;ctx.fillRect(0,0,w,h);
    if(night){stars(ctx,w,ridge||masked?h*.57:h*.08,(1-clouds)**1.7);moon(ctx,w,h,clouds)}
    ctx.globalAlpha=1;
    if(masked){
      // Maska ndjek çdo degë dhe majë mali; buza e saj është e zbutur që të mos duket prerja.
      ctx.globalCompositeOperation='destination-in';
      canopy ||= scene?.exact?mask:treeMask(photo,mask);
      ctx.imageSmoothingQuality='high';
      ctx.drawImage(canopy,ox,oy,W,H);
      ctx.globalCompositeOperation='source-over';
    }
  }
  function queue(){if(bg&&!frame)frame=requestAnimationFrame(render)}
  function sync(){
    const next=now();
    document.documentElement.dataset.sky=next.phase;
    if(hero)hero.dataset.phase=next.phase;
    if(next.phase!==state?.phase)queue();
    state=next;
    window.dispatchEvent(new CustomEvent('vk-light',{detail:next}));
  }
  window.VKLight={now,stars,cover(img){
    photo=img;ridge=undefined;canopy=undefined;
    const name=decodeURIComponent(img.src.split(/[?#]/)[0].split('/').pop()||'');
    const next=SCENES[name]||null;
    if(next!==scene){
      scene=next;mask=null;
      if(scene?.mask){
        const m=window.VKCanopy?.src.endsWith('/'+scene.mask)?window.VKCanopy:new Image();
        m.decoding='async';m.onload=queue;if(!m.src)m.src=scene.mask;mask=m;
      }
    }
    // Vizato qiellin në të njëjtën kornizë me fotografinë e parë.
    cancelAnimationFrame(frame);render();
  }};
  addEventListener('vk-weather',e=>{
    enabled=e.detail.enabled;
    const n=clamp(e.detail.cloudCover||0);
    if(n!==clouds){clouds=n;queue()}
    sync();
  });
  addEventListener('storage',e=>{if(e.key==='vkWeather'){enabled=e.newValue!=='off';sync()}});
  if(bg)new ResizeObserver(queue).observe(bg);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync()});
  setInterval(()=>{if(!document.hidden)sync()},60000);
  sync();
})();
;
/* === assets/js/moti.js === */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const hero=$('hero'), canvas=$('reshje'), status=$('motiSot'), toggle=$('motiEfekt'), settings=$('weatherSwitch');
  if(!hero||!canvas||!status||!toggle) return;
  const ctx=canvas.getContext('2d');
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const compact=document.documentElement.dataset.compact==='1';
  const demo=new URLSearchParams(location.search).get('moti');
  const url='https://api.open-meteo.com/v1/forecast?latitude=40.52458&longitude=20.58279&current=temperature_2m,weather_code,rain,showers,snowfall,cloud_cover,wind_speed_10m,wind_direction_10m,is_day&timezone=Europe%2FTirane&hourly=snow_depth,snowfall,rain,showers&forecast_days=1';
  const air=document.createElement('div'), mist=document.createElement('canvas');
  air.className='vk-air';
  air.setAttribute('aria-hidden','true');
  air.append(mist);
  // Shtresa mbetet te ekrani edhe kur lexohet arkivi më poshtë.
  const sky=document.createElement('div');
  sky.className='vk-weather-layer';
  sky.setAttribute('aria-hidden','true');
  sky.append(air,canvas);
  document.body.append(sky);
  let weatherDirection=255;
  let enabled=true, mode='', night=window.VKLight.now().phase==='night', clouds=0, cloudCover=0, sun=75;
  let frame=0, last=0, wind=0, intensity=1, w=0, h=0, depth=0, drops=[], gust=0;
  const wet=()=>['snow','rain','storm'].includes(mode);
  try {enabled=localStorage.getItem('vkWeather')!=='off';}catch{}

  // A seamless bank of mist is generated once. Only the compositor moves it.
  function vapour(){
    const W=compact?384:768,H=W/4;
    if(mist.width===W)return;
    const c=mist.getContext('2d'); if(!c)return;
    mist.width=W;mist.height=H;
    const pixels=c.createImageData(W,H),cloud=new Float32Array(W*H);
    const ease=t=>t*t*(3-2*t);
    const mix=(a,b,t)=>a+(b-a)*t;
    for(let layer=0;layer<7;layer++){
      const cols=5<<layer,rows=3<<layer;
      const field=Float32Array.from({length:cols*(rows+1)},()=>Math.random()-.5);
      for(let y=0;y<H;y++){
        const v=y/H*rows,j=Math.floor(v)*cols,fy=ease(v%1);
        for(let x=0;x<W;x++){
          const u=x/W*cols,k=j+Math.floor(u),n=j+(Math.floor(u)+1)%cols,fx=ease(u%1);
          cloud[y*W+x]+=mix(mix(field[k],field[n],fx),mix(field[k+cols],field[n+cols],fx),fy)*.58**layer;
        }
      }
    }
    for(let i=0;i<cloud.length;i++){
      const a=cloud[i], k=i*4, y=Math.floor(i/W)/H;
      pixels.data[k]=208+a*52;
      pixels.data[k+1]=221+a*43;
      pixels.data[k+2]=231+a*35;
      pixels.data[k+3]=Math.max(0,.44+a*1.3)*230*(1-ease(y));
    }
    c.putImageData(pixels,0,0);
  }

  function resize(){
    dirty=true;w=sky.clientWidth;h=sky.clientHeight;
    ripples.length=0;
    if(!w||!h||!ctx||!wet()||!enabled||motion.matches)return;
    const ratio=Math.min(devicePixelRatio||1,compact?1.25:2,3840/w,2160/h,Math.sqrt((compact?1100000:4200000)/(w*h)));
    canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
    ctx.setTransform(ratio,0,0,ratio,0,0);
    const base=Math.min(compact?112:400,Math.max(42,w*h*(compact?.7:1)/(mode==='snow'?3150:2600)));
    const count=Math.min(compact?225:850,Math.round(base*intensity));
    drops=Array.from({length:count},()=>({
      x:Math.random()*w,y:Math.random()*h,z:.22+.78*Math.random()**1.65,
      phase:Math.random()*Math.PI*2,flutter:Math.random()+.6,
      mass:.68+Math.random()*.62,kind:Math.floor(Math.random()*4)
    })).sort((a,b)=>a.z-b.z);
  }
  // Tekstura të vogla të parapërgatitura për tri thellësi fokusi.
  function sprite(width,height,paint){
    const tile=document.createElement('canvas');
    tile.width=width;tile.height=height;
    const c=tile.getContext('2d');
    if(c)paint(c);
    return tile;
  }
  const flakes=Array.from({length:6},(_,i)=>sprite(64,64,c=>{
    const blur=i===5,far=i===4;
    const g=c.createRadialGradient(30,29,0,32,32,32);
    g.addColorStop(0,'#fff');g.addColorStop(blur?.24:.42,blur?'#f8fdffad':'#f7fbfff2');
    g.addColorStop(.69,blur?'#e2f3ff44':'#e2f3ff88');g.addColorStop(1,'#d4eeff00');
    c.fillStyle=g;c.fillRect(0,0,64,64);
    if(blur||far)return;
    c.translate(32,32);c.rotate(i*1.78);c.fillStyle='#fbfdffed';
    c.shadowColor='#ecf7ff';c.shadowBlur=3;
    for(let n=0;n<9;n++){
      c.rotate(2.4);
      c.beginPath();c.ellipse(9+6*Math.sin(n*1.7+i),0,10,4+n%4,.38,0,Math.PI*2);c.fill();
    }
  }));
  const streak=sprite(16,96,c=>{
    const g=c.createLinearGradient(0,0,0,96);
    for(const [p,v] of [[0,'#def3ff00'],[.5,'#d9eeff99'],[.91,'#effafff5'],[1,'#d0efff00']])g.addColorStop(p,v);
    c.fillStyle=g;c.shadowColor='#b3d8ff';c.shadowBlur=3;
    c.beginPath();c.moveTo(7,0);c.lineTo(9,0);c.lineTo(12,92);c.quadraticCurveTo(8,100,4,92);c.fill();
  });
  const bead=sprite(48,48,c=>{
    const g=c.createRadialGradient(19,16,2,24,24,22);
    for(const [p,v] of [[0,'#edfaffaa'],[.36,'#6a93ab33'],[.71,'#15304399'],[.9,'#c6e7f9aa'],[1,'#e8fbff00']])g.addColorStop(p,v);
    c.fillStyle=g;c.fillRect(0,0,48,48);c.fillStyle='#fff';
    c.beginPath();c.ellipse(15,13,6,3,-.55,0,Math.PI*2);c.fill();
    c.beginPath();c.arc(30,36,3,0,Math.PI*2);c.fill();
  });

  // Një profil për skajet e ekspozuara. Maskat qëndrojnë jashtë DOM-it.
  const title=$('heroTitle');
  let edges=[],dirty=true,coverVisible=true;
  const invalidate=()=>{dirty=true;};
  new MutationObserver(invalidate).observe(hero,{attributes:true,attributeFilter:['data-festa','data-fit']});
  const overHero=new IntersectionObserver(([entry])=>{coverVisible=entry.isIntersecting;});
  overHero.observe(hero);
  const sizes=new ResizeObserver(invalidate);
  for(const node of [hero,title,hero.querySelector('.atlas-launch')])if(node)sizes.observe(node);
  if(title)new MutationObserver(invalidate).observe(title,{childList:true,characterData:true,subtree:true});
  new MutationObserver(invalidate).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme','lang']});
  document.fonts?.addEventListener('loadingdone',invalidate);
  const grain=n=>{const r=Math.sin(n*127.1+311.7)*43758.5453;return r-Math.floor(r);};
  function capture(node,isTitle){
    if(!node)return;
    const box=node.getBoundingClientRect();
    if(!box.width||!box.height)return;
    const W=Math.ceil(box.width),H=Math.ceil(box.height),pad=20;
    const surface=document.createElement('canvas');
    surface.width=W;surface.height=H+pad*2;
    const c=surface.getContext('2d',{willReadFrequently:true});
    if(!c)return;
    if(isTitle){
      // Matja e veçantë e secilit fragment ruan edhe vijat e fundit.
      const walker=document.createTreeWalker(node,NodeFilter.SHOW_TEXT);
      const range=document.createRange();
      for(let text=walker.nextNode();text;text=walker.nextNode()){
        if(!text.data.trim())continue;
        const style=getComputedStyle(text.parentElement);
        c.font=style.fontWeight+' '+style.fontSize+' '+style.fontFamily;
        c.letterSpacing=style.letterSpacing==='normal'?'0px':style.letterSpacing;
        range.selectNodeContents(text);
        const metrics=c.measureText(text.data),r=range.getBoundingClientRect();
        const baseline=r.top-box.top+pad+(r.height+metrics.fontBoundingBoxAscent-metrics.fontBoundingBoxDescent)/2;
        if(!Number.isFinite(baseline)||!metrics.width)continue;
        c.save();c.translate(r.left-box.left,baseline);c.scale(r.width/metrics.width,1);
        c.fillText(text.data,0,0);c.restore();
      }
    }else{
      const r=H*.5;c.beginPath();c.moveTo(r,pad);
      c.arcTo(W,pad,W,pad+H,r);c.arcTo(W,pad+H,0,pad+H,r);
      c.arcTo(0,pad+H,0,pad,r);c.arcTo(0,pad,W,pad,r);c.fill();
    }
    const rgba=c.getImageData(0,0,W,surface.height).data;
    const top=new Float32Array(W),base=new Float32Array(W),load=new Float32Array(W),beads=[];
    for(let x=0;x<W;x++){
      for(let j=x*4+3,y=0;j<rgba.length;y++,j+=4*W){
        if(rgba[j]<112)continue;
        if(!top[x])top[x]=y;
        base[x]=y;
      }
    }
    const peak=isTitle?Math.min(10,Math.max(4,H*.081)):4.7;
    const covered=isTitle&&hero.dataset.festa==='Viti i Ri'?parseFloat(getComputedStyle(node).fontSize)*.63:0;
    let previous=-20;
    for(let x=1;x<W-1;x++){
      if(!top[x])continue;
      const slope=Math.max(Math.abs(top[x-1]-top[x]),Math.abs(top[x]-top[x+1]));
      load[x]=slope>=3||x<covered?0:peak*(.66+.18*Math.sin(x*.18)+.17*Math.sin(x*.052)+.15*grain(x))/(1+.36*slope);
      if(x-previous>(isTitle?14:24)&&Math.abs(base[x-1]-base[x+1])<=3&&grain(x+3)>.57){
        beads.push({x,y:base[x],r:.85+grain(x)*1.45,phase:grain(x-2)});previous=x;
      }
    }
    // E njëjta sipërfaqe tani shërben si teksturë e vogël për shtresën e borës.
    surface.width=W*2;surface.height=(H+2*pad)*2;c.scale(2,2);
    edges.push({node,W,H,pad,surface,c,peak,top,load,beads,built:-1});
  }
  function frost(e,level){
    const {c,W,H,load,top,pad}=e;
    const thin=H<90;
    c.clearRect(0,0,W,H+2*pad);
    c.lineCap='round';
    for(let pass=0;pass<3;pass++){
      c.strokeStyle=['#25547770','#c2dced','#f8fdff'][pass];
      c.lineWidth=(thin?[1.65,2.35,1.7]:[2,2.6,2.1])[pass];
      c.beginPath();
      for(let i=1;i<W-1;i++){
        const d=load[i]*level;
        if(d<.55)continue;
        const y=top[i],hang=grain(i+47);
        c.moveTo(i,y+(pass===0?(thin?1:1.65):pass===1?.65+hang*.55:-d*.32));
        c.lineTo(i,y-(pass===0?0:pass===1?d*.68:d));
      }
      c.stroke();
    }
    c.fillStyle='#ffffffed';
    for(let x=1;x<W-1;x+=2){
      if(load[x]*level<1||grain(x+11)<.52)continue;
      c.beginPath();c.arc(x,top[x]-load[x]*level-.75,grain(x-7)*1.05+.32,0,2*Math.PI);c.fill();
    }
  }
  function droplets(edge,now){
    for(const b of edge.beads){
      const phase=(b.phase+now*(.00014+.00014*b.phase)*intensity)%1;
      const t=Math.max(0,(phase-.945)*3.3);
      const r=b.r*(.45+Math.min(.55,phase*.8));
      const y=b.y+r*phase+460*t*t,x=b.x+t*t*gust;
      ctx.globalAlpha=.9*(1-t*4.5);
      const ry=r*(1+phase*.37+t*2);
      ctx.drawImage(bead,x-r,y-ry,r*2,ry*2);
    }
  }
  function cover(now,snow){
    if(!coverVisible)return [];
    if(dirty){
      edges=[];capture(title,true);capture(hero.querySelector('.atlas-launch'),false);dirty=false;
    }
    for(const e of edges){
      const rect=e.node.getBoundingClientRect();
      e.x=rect.left;e.y=rect.top-e.pad;e.visible=rect.height&&rect.bottom>-25&&rect.top<h+18&&Math.abs(rect.width-e.W)<2;
      if(!e.visible)continue;
      ctx.save();ctx.translate(e.x,e.y);
      if(snow){
        const stage=Math.round(Math.min(1,.38+depth*.059)*20);
        if(e.built!==stage){frost(e,stage/20);e.built=stage;}
        ctx.drawImage(e.surface,0,0,e.W,e.H+2*e.pad);
      }else droplets(e,now);
      ctx.restore();
    }
    return edges;
  }
  function snowBank(dt){
    depth=Math.min(Math.min(w<760?15:27,h*.042),depth+.56*dt*intensity);
    if(depth<.25)return;
    for(let layer=0;layer<2;layer++){
      const g=ctx.createLinearGradient(0,h-depth*(layer?.72:1.14),0,h);
      g.addColorStop(0,'#fff');g.addColorStop(.32,layer?'#f6fbff':'#deedf8');g.addColorStop(1,layer?'#bcd3e7':'#7296b8');
      ctx.globalAlpha=Math.min(.92,depth*.29);ctx.fillStyle=g;
      ctx.beginPath();ctx.moveTo(0,h);
      for(let x=0;x<w+2;x+=2){
        const u=x+layer*385;
        const bank=.86+.22*Math.sin(u*.013)+.11*Math.cos(u*.048)+.06*Math.sin(u*.12)+.042*grain(u);
        ctx.lineTo(x,h-depth*bank*(layer?.62:1));
      }
      ctx.lineTo(w,h);ctx.closePath();ctx.fill();
      ctx.strokeStyle='#ffffffe3';ctx.lineWidth=.85;ctx.stroke();
    }
  }
  // Profil i butë i pellgut. Goditjet në sipërfaqe lënë valë dhe pikla.
  const ripples=[];
  function surface(x,t){
    return h-depth*(.82+.11*Math.sin(x*.018+t*.65)+.08*Math.cos(x*.047-t*.8))+
      .55*Math.cos(x*.14+t*3)+.38*Math.sin(t*5-x*.23);
  }
  function impact(x,now,z){
    if(ripples.length>=Math.min(74,Math.ceil(w/24)) || z<.45 || Math.random()>.42)return;
    ripples.push({x,born:now,z,velocity:55+80*z,span:9+Math.random()*14});
  }
  function puddle(now){
    const t=now*.001;
    const g=ctx.createLinearGradient(0,h-depth*1.15,0,h);
    g.addColorStop(0,'#b7e2f6ab');
    g.addColorStop(.24,'#83c0d892');
    g.addColorStop(.58,'#427c9785');
    g.addColorStop(1,'#183744d6');
    ctx.fillStyle=g;ctx.globalAlpha=.86;
    ctx.beginPath();
    for(let x=0;x<=w+4;x+=4)ctx.lineTo(x,surface(x,t));
    ctx.strokeStyle='#cbf0ffa1';ctx.lineWidth=1.2;ctx.stroke();
    ctx.lineTo(w,h);ctx.lineTo(0,h);ctx.closePath();ctx.fill();
    for(let i=ripples.length-1;i>=0;i--){
      const s=ripples[i], age=(now-s.born)*.001;
      if(age>.62){ripples.splice(i,1);continue;}
      const at=surface(s.x,t)+Math.min(5,depth*.25), progress=age/.62;
      ctx.globalAlpha=.68*(1-progress)**1.5;
      ctx.strokeStyle='#e1f8ff';ctx.lineWidth=.9;
      ctx.beginPath();
      ctx.ellipse(s.x,at,progress*s.span*1.8,progress*3+.2,0,0,2*Math.PI);
      ctx.stroke();
      // Rënia pas kërcimit ndjek një parabolë me përshpejtim konstant.
      for(const side of [-1,1]){
        const y=at-age*s.velocity*(side<0 ? .81:1)+365*age*age;
        if(y>=at)continue;
        ctx.beginPath();ctx.fillStyle='#e7faff';
        ctx.arc(s.x+side*s.span*age*2,y,.45+s.z*.95,0,Math.PI*2);
        ctx.fill();
      }
    }
  }
  function draw(now){
    frame=requestAnimationFrame(draw);
    if(now-last<(compact?32:w*h>2200000?30:15))return;
    const dt=Math.min(.07,(now-last)/1000);last=now;
    if(!w||!h)return;
    const snow=mode==='snow';
    ctx.clearRect(0,0,w,h);
    if(!snow)depth=Math.min(w<760?11:19,depth+.65*dt*intensity);
    const drift=gust*(1+.16*Math.sin(now/1700)+.08*Math.sin(now/370));
    ctx.lineCap='round';
    const ledges=cover(now,snow);
    for(const p of drops){
      const z=p.z;
      const sway=Math.sin(now*.001*p.flutter+p.phase);
      const eddy=Math.sin(p.y*.009+now*.00084)+.65*Math.cos(p.x*.007-now*.0012);
      const speed=snow?(18+78*z)*p.mass+5*sway:190+810*z*p.mass;
      const dx=snow?(drift*.58+26*sway+17*eddy)*z:drift*(z+.18)+eddy*6;
      const from=p.y;
      p.y+=dt*speed;
      p.x+=dt*dx;
      // Grimcat e planit të mesëm prekin skajin, ato më afër kalojnë përpara.
      if(z>.32&&z<.84&&window.VKLand?.(p.x,from,p.y)){p.y=-26;p.x=Math.random()*w;continue}
      if(z>.32&&z<.84)for(const e of ledges){
        if(!e.visible||p.x<e.x||p.x>=e.x+e.W)continue;
        const i=Math.floor(p.x-e.x),y=e.y+e.top[i];
        if(!e.top[i]||from>y||p.y<y)continue;
        if(snow){
          if(e.load[i]>0){e.load[i]=Math.min(e.peak*1.45,e.load[i]+.62);e.built=-1;}
        }
        p.y=-26;p.x=Math.random()*w;break;
      }
      if(p.y>=(snow?h-depth*.78:surface(p.x,now*.001))){
        if(!snow)impact(p.x,now,z);
        p.y=-26;p.x=Math.random()*w;
      }
      if(p.x>w+12)p.x=-12;
      if(p.x< -12)p.x=w+12;
      const fade=w<700 ? .69-.24*p.y/h : .47+.26*Math.abs(2*p.x/w-1);
      if(snow){
        const near=z>.91;
        const r=(1+4.4*z*z)*p.mass*(near?1.94:1);
        const ry=r*(near?1:.84+.16*sway);
        ctx.globalAlpha=fade*(.58+z*.59)*(near?.5:1)*(.9+.1*sway);
        const tile=flakes[near?5:z<.46?4:p.kind];
        if(z<.46||near)ctx.drawImage(tile,p.x-r,p.y-ry,r*2,ry*2);
        else{
          ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.phase+sway*1.4);
          ctx.drawImage(tile,-r,-ry,r*2,ry*2);ctx.restore();
        }
      }else{
        const length=(.014+.014*z)*Math.hypot(speed,dx);
        const width=(1.48+2.35*z*z)*p.mass;
        ctx.globalAlpha=fade*(.29+.46*z)*(.93+.07*sway);
        ctx.save();ctx.translate(p.x,p.y);ctx.rotate(-Math.atan2(dx,speed));
        ctx.drawImage(streak,-width/2,-length,width,length);
        ctx.restore();
      }
    }
    if(snow)snowBank(dt);else puddle(now);
    ctx.globalAlpha=1;
  }
  function sync(){
    cancelAnimationFrame(frame);
    toggle.hidden=false;
    toggle.textContent=enabled?'Fik efektet':'Ndiz efektet';
    toggle.setAttribute('aria-pressed',String(enabled));
    if(settings){
      settings.setAttribute('aria-checked',String(enabled));
      const label=settings.querySelector('span');
      if(label)label.textContent=enabled?'Aktiv':'Joaktiv';
    }
    window.dispatchEvent(new CustomEvent('vk-weather',{detail:{enabled,mode,night,cloudCover,wind,intensity,direction:weatherDirection}}));
    const on=enabled&&!!mode;
    const visible=!document.body.classList.contains('lock')&&!document.hidden;
    sky.dataset.weather=on?mode:'';
    sky.classList.toggle('weather-night',on&&night);
    hero.dataset.weather=on?mode:'';
    hero.classList.toggle('weather-night',on&&night);
    air.hidden=!on;
    air.style.animationPlayState=visible?'running':'paused';
    if(on){
      if(clouds>0&&(!window.VKPrecipitation||mode==='fog'))vapour();
      mist.style.opacity=String(window.VKPrecipitation&&mode!=='fog'?0:clouds);
      mist.style.animationDuration=Math.max(26,89-wind*2.1)+'s';
      mist.style.animationDirection=gust<0?'reverse':'normal';
      air.style.setProperty('--sun',sun+'%');
    }
    if(!on||!ctx||!wet()||motion.matches){
      depth=0;ripples.length=0;edges=[];dirty=true;canvas.width=canvas.height=1;drops=[];
    }else if(visible){
      if(!drops.length)resize();
      last=performance.now();
      frame=requestAnimationFrame(draw);
    }
  }

  const names={snow:'Borë',rain:'Shi',storm:'Stuhi',fog:'Mjegull',clear:'Kthjellët',cloud:'Vranët',night:'Natë e kthjellët'};
  const kinds={bore:'snow',shi:'rain',stuhi:'storm',mjegull:'fog',diell:'clear',re:'cloud',nate:'night'};
  const signs={
    snow:'M12 2v20M3 7l18 10M3 17 21 7M9 4l3 3 3-3M9 20l3-3 3 3',
    rain:'M5 14a4 4 0 1 1 1-8 6 6 0 0 1 11 1 4 4 0 1 1 1 7H5M8 17l-2 4m7-4-2 4m7-4-2 4',
    storm:'M5 14a4 4 0 1 1 1-8 6 6 0 0 1 11 1 4 4 0 1 1 1 7M13 11l-4 6h5l-3 5',
    cloud:'M6 18A5 5 0 1 1 6 8a6 6 0 0 1 11.5 1A4.5 4.5 0 0 1 18 18H6',
    fog:'M4 7h16M2 12h16M6 17h16',
    clear:'M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5',
    night:'M21 14A9 9 0 0 1 10 3a9 9 0 1 0 11 11Z'
  };
  function show(kind,label){
    if(mode!==kind){dirty=true;depth=kind==='snow'?1:(kind==='rain'||kind==='storm')?3:0;drops=[];}
    mode=kind;
    status.textContent=label;
    if(signs[kind]){
      const icon=document.querySelector('#weatherButton svg:first-child');
      icon?.querySelector('path')?.setAttribute('d',signs[kind]);
      icon?.querySelectorAll('path:not(:first-child)').forEach(path=>path.remove());
    }
    sync();
  }
  function weather(c,stale=''){
    const code=c.weather_code;
    if(!Number.isFinite(c.temperature_2m)||!Number.isFinite(code))throw Error();
    const snow=c.snowfall>0||[71,73,75,77,85,86].includes(code);
    const rain=c.rain>0||c.showers>0||code>=51&&code<=67||code>=80&&code<=82;
    night=window.VKLight.now().altitude<0;
    cloudCover=(c.cloud_cover??(code?70:0))/100;
    weatherDirection=c.wind_direction_10m??255;
    wind=Math.max(0,c.wind_speed_10m||0);
    gust=-Math.sin((c.wind_direction_10m??255)*Math.PI/180)*Math.min(wind,55)*4;
    intensity=window.VKPrecipitation?.(c)??1;
    const kind=snow?'snow':code>=95?'storm':rain?'rain':[45,48].includes(code)?'fog':code>=2?'cloud':night?'night':'clear';
    clouds=kind==='fog'? .72:Math.min(.56,Math.max(0,(c.cloud_cover??(code?70:0))*.0056))*(night? .44:1);
    sun=70+Math.max(0,Math.min(1,(Number(c.time?.slice(11,13)||12)-6)/13))*22;
    const label=code===1?'Kryesisht kthjellët':code===2?'Pjesërisht me re':names[kind];
    status.title=(stale?'Leximi i fundit':'Vithkuq')+' · '+(c.time||'').slice(11,16)+' · Era '+Math.round(wind)+' km/h';
    drops=[];
    show(kind,(stale||'Vithkuq')+' · '+Math.round(c.temperature_2m)+' °C · '+label);
  }
  // Open-Meteo raporton trashësinë në metra në çastin e matjes dhe
  // reshjet e borës në cm për orën para secilës vulë kohore lokale.
  const degrees=$('degrees');
  const snowLabel=document.createElement('span');
  snowLabel.id='vkSnowToday';
  snowLabel.translate=false;
  snowLabel.setAttribute('aria-hidden','true');
  const weatherReadout=document.createElement('span');
  weatherReadout.className='vk-weather-readout';
  degrees.replaceWith(weatherReadout);
  weatherReadout.append(degrees,snowLabel);
  const scrollLabel=snowLabel.cloneNode(false);
  scrollLabel.id='vkSnowScroll';
  document.body.append(scrollLabel);
  const snowPanel=document.createElement('span');
  snowPanel.className='vk-snow-data';
  snowPanel.id='vkSnowDetails';
  $('weatherButton').setAttribute('aria-describedby',snowPanel.id);
  status.after(snowPanel);
  function reading(label){
    const row=document.createElement('span'),name=document.createElement('span'),value=document.createElement('strong');
    name.textContent=label;
    value.translate=false;
    row.append(name,value);
    snowPanel.append(row);
    return value;
  }
  const wetDay=reading('Shi i rënë sot'),daily=reading('Borë e rënë sot'),ground=reading('Shtresa në tokë');
  const note=document.createElement('small');
  snowPanel.append(note);
  const localDay=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Tirane'}).format(new Date());
  let dateOfReading='';
  const valid=x=>Number.isFinite(x)&&x>=0;
  function snowData(data){
    const now=data?.current?.time,hourly=data?.hourly;
    dateOfReading=localDay();
    let total=null,mm=null,depthCm=null,until='';
    if(typeof now==='string'&&Array.isArray(hourly?.time)){
      const day=now.slice(0,10);
      const done=hourly.time.map((t,i)=>({t,i})).filter(({t})=>typeof t==='string'&&t.startsWith(day+'T')&&t<=now);
      const end=done.at(-1);
      if(end && end.t.slice(11,13)===now.slice(11,13)){
        until=end.t.slice(11,16);
        const metres=hourly.snow_depth?.[end.i];
        if(valid(metres))depthCm=metres*100;
        // Mos përfshi intervalin 23:00–00:00 të ditës së djeshme,
        // orën në vazhdim ose një parashikim për më vonë.
        const hours=done.filter(({t})=>t>day+'T00:00');
        const complete=hours.length>0&&done[0].t.endsWith('T00:00');
        if(complete&&hours.every(({i})=>valid(hourly.rain?.[i])&&valid(hourly.showers?.[i]))){
          mm=hours.reduce((sum,{i})=>sum+hourly.rain[i]+hourly.showers[i],0);
        }
        if(complete&&hours.every(({i})=>valid(hourly.snowfall?.[i]))){
          total=hours.reduce((sum,{i})=>sum+hourly.snowfall[i],0);
        }
      }
    }
    const badges=[];
    for(const [el,value,unit,icon] of [[wetDay,mm,'mm','☂'],[daily,total,'cm','❄'],[ground,depthCm,'cm','']]){
      el.parentElement.hidden=!(value>0);
      el.textContent=value>0?((value<.05?'<0,1':value.toLocaleString('sq-AL',{maximumFractionDigits:1}))+' '+unit):'';
      if(icon&&value>0)badges.push(icon+'\u00a0'+el.textContent.replace(' ','\u00a0'));
    }
    snowPanel.hidden=!(total>0||mm>0||depthCm>0);
    note.textContent=snowPanel.hidden?'':'Vlerësim deri në orën '+until+' · Vithkuq';
    snowLabel.hidden=scrollLabel.hidden=!badges.length;
    snowLabel.textContent=scrollLabel.textContent=badges.join('  ');
    snowLabel.title=badges.join(' · ');
  }
  snowData(null);
  window.addEventListener('vk-snow-data',e=>snowData(e.detail));
  let loading=false,received=0;
  async function refresh(){
    if(loading)return;
    loading=true;
    try{
      const request=window.VKFirstWeather;
      window.VKFirstWeather=null;
      const data=await (request||window.VKForecast?.()||fetch(url).then(r=>r.json()));
      if(!data?.current)throw Error();
      const current=data.current;
      window.dispatchEvent(new CustomEvent('vk-snow-data',{detail:data}));
      weather(current);
      received=Date.now();
      try{localStorage.setItem('vkLastWeather',JSON.stringify({at:received,current,hourly:data.hourly}));}catch{}
    }catch{
      try{
        const previous=JSON.parse(localStorage.getItem('vkLastWeather'));
        const age=Date.now()-previous.at;
        if(age>=0&&age<3600000){
          const day=localDay();
          snowData(previous.current?.time?.startsWith(day+'T')?previous:null);
          weather(previous.current,'Leximi i fundit në '+new Date(previous.at).toLocaleTimeString('sq-AL',{timeZone:'Europe/Tirane',hour:'2-digit',minute:'2-digit'}));
          return;
        }
      }catch{}
      snowData(null);status.title='';show('','Moti në Vithkuq s’u ngarkua');
    }finally{loading=false;}
  }
  function change(){
    enabled=!enabled;
    try{localStorage.setItem('vkWeather',enabled?'on':'off');}catch{}
    sync();
  }
  toggle.onclick=change;
  if(settings)settings.onclick=change;
  addEventListener('storage',e=>{if(e.key==='vkWeather'){enabled=e.newValue!=='off';sync();}});
  new ResizeObserver(resize).observe(sky);
  let locked=document.body.classList.contains('lock');
  new MutationObserver(()=>{
    const next=document.body.classList.contains('lock');
    if(locked!==next){locked=next;sync()}
  }).observe(document.body,{attributes:true,attributeFilter:['class']});
  document.addEventListener('visibilitychange',sync);
  motion.addEventListener('change',sync);
  resize();
  sync();
  if(Object.hasOwn(kinds,demo)){
    night=window.VKLight.now().altitude<0;cloudCover=demo==='nate'||demo==='diell'?0:.87;gust=demo==='stuhi'?175:48;wind=12;
    clouds=demo==='mjegull'? .72:demo==='nate'?0:demo==='diell'? .06:.49;
    intensity=demo==='stuhi'?1.55:1;
    show(kinds[demo],'Provë · '+names[kinds[demo]]);
  }else{
    const checkDate=()=>{
      if(!document.hidden&&dateOfReading!==localDay()){
        snowData(null);
        refresh();
      }
    };
    function applySaved(){
      const saved=window.VKFreshWeather?.();
      if(!saved)return false;
      if(saved.at>received){
        received=saved.at;
        weather(saved.current);
        snowData(saved.current.time?.startsWith(localDay()+'T')?saved:null);
      }
      return true;
    }
    const cached=applySaved();
    const initial=cached?Promise.resolve():refresh();
    const update=()=>{if(!document.hidden&&!applySaved())refresh()};
    addEventListener('storage',e=>{if(e.key==='vkLastWeather')applySaved()});
    document.addEventListener('visibilitychange',update);
    // Pa matje të ruajtur, mos e blloko faqen në një rrjet të ngadaltë.
    if(enabled&&!cached)window.VKWeatherReady=Promise.race([initial,new Promise(done=>setTimeout(done,280))]);
    setInterval(update,60000);addEventListener('online',update);
    setInterval(checkDate,60000);
    document.addEventListener('visibilitychange',checkDate);
  }
})();
;
/* === assets/js/festat.js === */
/* Miniaturat e festave. Vizatimet dhe ngjyrat janë pjesë e faqes. */
(()=>{
 'use strict';
 const many=(n,draw)=>Array.from({length:n},(_,i)=>draw(i)).join('');
 const gleam=(x,y,size=1)=>`<g transform="translate(${x} ${y}) scale(${size})"><path class="vkfs-glint" fill="#fffde4" d="M0-6Q.3-.4 4.8 0 .3.4 0 6-.3.4-4.8 0-.3-.4 0-6Z"/></g>`;
 const gold='<linearGradient id="gold" x2=".8" y2="1"><stop stop-color="#fffad0"/><stop offset=".23" stop-color="#fbd16a"/><stop offset=".48" stop-color="#ba6817"/><stop offset=".68" stop-color="#ffe9a0"/><stop offset="1" stop-color="#cc781c"/></linearGradient>';
 const pearl='<radialGradient id="snow" cx=".38" cy=".22" r=".87"><stop stop-color="#fff"/><stop offset=".5" stop-color="#fffbee"/><stop offset=".81" stop-color="#d6d7dd"/><stop offset="1" stop-color="#9c9bac"/></radialGradient>';
 const glow='<radialGradient id="glow"><stop stop-color="#ffe291" stop-opacity=".7"/><stop offset="1" stop-color="#ffd070" stop-opacity="0"/></radialGradient>';
 function drawing(prefix,defs,body){
   return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 76 76" width="76" height="76" focusable="false" aria-hidden="true" class="vkfs-art" style="pointer-events:none;overflow:visible">
    <style>@media(prefers-reduced-motion:no-preference){
     @keyframes vkfsFlare{0%,100%{opacity:.42;transform:scale(.66)}50%{opacity:1;transform:scale(1.03)}}
     @keyframes vkfsSway{0%,100%{transform:rotate(-2deg)}50%{transform:rotate(2deg)}}
     .vkfs-glint{animation:vkfsFlare 2.9s ease-in-out infinite;transform-box:fill-box;transform-origin:center}
     .vkfs-sway{animation:vkfsSway 5.8s ease-in-out infinite;transform-origin:38px 9px}
    }</style>
    <defs>${defs}</defs><g stroke-linejoin="round" stroke-linecap="round">${body}</g></svg>`
    .replaceAll('id="','id="vkfs-'+prefix+'-').replaceAll('url(#','url(#vkfs-'+prefix+'-');
 }
 const branch=(x,y,angle,s)=>`<g transform="translate(${x} ${y}) rotate(${angle}) scale(${s})"><path d="M0 0Q13-1 30 0" fill="none" stroke="#92603c" stroke-width="1.65"/>${many(15,i=>{
   const a=i*1.7,b=8-i*.32;
   return `<path d="M${a} 0q5 -1 9 ${b}M${a} 0q5 -4 8 ${-b}" fill="none" stroke="${['#123c34','#21705a','#509764','#83b277','#3c7651'][i%5]}" stroke-width="1.45"/>`;
 })}</g>`;
 const christmas=drawing('noel',gold+glow,`
   <circle cx="41" cy="46" r="33" fill="url(#glow)"/>
   <g class="vkfs-sway">
    <path d="M41 7V23" stroke="#fed58a" stroke-width=".9"/>
    <circle cx="41" cy="22" r="2" fill="none" stroke="#ffe095" stroke-width="1.4"/>
    <g transform="translate(41 48)">
     <path d="M0-25 7-9 26-8 11 4 16 22 0 12-16 22-11 4-26-8-7-9Z" fill="url(#gold)" stroke="#ffe6ac" stroke-width="1.2"/>
     ${many(5,i=>`<g transform="rotate(${i*72})"><path d="M0 0-7.05-9.7 0-25Z" fill="${['#fff0ad','#fff8dc','#fec447','#e69928','#ffd768'][i]}"/><path d="M0 0 7.05-9.7 0-25Z" fill="${['#eb9822','#c26311','#99450e','#ffdf7d','#d48113'][i]}"/><path d="M0 0V-24" stroke="#fff4c7" stroke-width=".55"/></g>`)}
    </g>${gleam(34,39,1.1)}${gleam(55,65,.7)}
   </g>
   <path d="M3 1Q33 13 70 8" fill="none" stroke="#734425" stroke-width="2"/>
   ${branch(8,3,76,.9)}${branch(12,5,38,1.1)}${branch(39,9,158,.82)}${branch(16,6,2,1)}${branch(45,9,22,.9)}${branch(39,10,-5,1)}
   <g fill="#be2232" stroke="#f47557" stroke-width=".55"><circle cx="21" cy="10" r="3.5"/><circle cx="27" cy="9" r="3"/><circle cx="25" cy="14" r="3.4"/></g>
   <path stroke="#ffcab2" stroke-width="1.4" d="M19 9h.6m6.3-1h.4m-3 5h.55"/>${gleam(60,9,.7)}
 `);
 const hat=drawing('hat',pearl+`
   <linearGradient id="felt" x1=".05" x2=".95" y1=".25" y2=".52"><stop stop-color="#ac0d22"/><stop offset=".3" stop-color="#ff5140"/><stop offset=".63" stop-color="#eb1727"/><stop offset="1" stop-color="#8c0619"/></linearGradient>
   <pattern id="knit" width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(16)"><path d="M.5.6 1.4 2l1-1.5" fill="none" stroke="#ffd8b7" stroke-opacity=".22" stroke-width=".58"/></pattern>
   <path id="cap" d="M9 45C12 33 23 18 36 13Q45 7 54 11C62 14 65 27 66 36L60 38 52 26Q57 37 51 54Z"/>`,`
   <use href="#cap" fill="url(#felt)"/>
   <path d="M52 25Q57 28 61 37L67 36Q65 20 57 14Q62 23 62 30L53 21Z" fill="#8d071a"/>
   <path d="M16 36Q30 13 48 12 31 19 28 32L35 25Q28 36 27 42Z" fill="#ff9170" opacity=".36"/>
   <path d="M36 47C46 44 45 29 51 23Q54 30 48 42L54 37 51 51Z" fill="#97061b" opacity=".55"/>
   <path d="M28 39Q43 34 47 27Q42 37 30 41M13 35Q24 32 27 29L20 38Z" fill="#b50a22" opacity=".38"/>
   <use href="#cap" fill="url(#knit)"/>
   <path id="cuff" d="M6 40Q7 37 11 38 14 35 18 37Q20 35 23 37Q26 36 29 38Q32 37 35 40Q39 39 41 42Q44 41 47 45Q50 44 52 48Q57 49 56 53Q59 56 56 59Q57 63 53 64Q50 68 46 64Q42 65 40 62Q37 63 34 59Q30 60 28 57Q24 58 21 55Q17 56 14 54Q11 56 8 54Q4 55 3 51Q0 49 3 45Q2 42 6 40Z" fill="url(#snow)"/>
   <path d="M5 47Q8 40 16 41M19 40Q32 39 43 47M9 51Q15 50 19 52M32 54Q44 56 49 62" stroke="#fff" stroke-width="1.3" opacity=".69" fill="none"/>
   <g transform="translate(64 40)">
    <path d="M-9-1Q-11-6-6-7Q-5-11-1-9Q2-12 5-8Q10-8 9-3Q13 1 9 4Q9 8 5 8Q3 12-1 9Q-6 11-7 6Q-12 6-9-1" fill="url(#snow)"/>
    ${many(16,i=>`<path transform="rotate(${22.5*i})" d="M0-7q1-1 1-3" stroke="${i<6||i>11?'#fffbf3':'#d1d1dc'}" stroke-width="1.35"/>`)}
    ${gleam(-3,-4,.6)}
   </g>`).replaceAll('href="#cap"','href="#vkfs-hat-cap"');
 const baptism=drawing('water',gold+pearl+glow+`
   <linearGradient id="water" x2="0" y2="1"><stop stop-color="#d1ffff"/><stop offset=".33" stop-color="#50d4ec"/><stop offset="1" stop-color="#1262b4"/></linearGradient>`,`
   <circle cx="30" cy="36" r="35" fill="url(#glow)"/>
   <path d="M3 58Q12 53 23 56T45 56Q61 52 74 57Q63 64 52 62Q58 66 69 64Q50 73 23 67Q14 65 3 68L15 62Q9 62 3 58Z" fill="url(#water)"/>
   <path d="M23 58V37H12A4 4 0 1 1 6 32A4 4 0 0 1 12 27H23V19A4 4 0 0 1 23 11A5 5 0 0 1 33 11A4 4 0 0 1 33 19V27H43A4 4 0 1 1 49 32A4 4 0 0 1 43 37H33V58Z" fill="url(#gold)" stroke="#ffefc1" stroke-width="1.1"/>
   <path d="M26 57V34H10V30H26V12H30V30H45V34H30V57" fill="#7f320d" stroke="#f9cd6f" stroke-width=".75"/>
   <path d="M28 13V57M11 32H45" stroke="#ffda70" stroke-width="1.2"/>
   <path d="M28 26 34 32 28 38 22 32Z" fill="#129ac7" stroke="#ffefb1" stroke-width="1.4"/>
   <path d="M5 58Q14 54 25 58T50 57Q63 53 72 57M13 64Q20 61 28 63T45 63M36 68Q45 70 57 67" fill="none" stroke="#ecffff" stroke-width="1.6"/>
   <g fill="url(#snow)" stroke="#fff" stroke-width=".55"><path d="M55 17Q52 5 43 2Q41 8 45 13Q44 15 48 18L56 22Z"/>
    <path d="M39 22Q42 15 47 18L51 19Q55 9 71 4Q70 10 64 13L68 13Q67 17 60 19L64 20Q61 23 58 23L71 31 62 32 56 27Q50 30 45 25L42 22Z"/>
   </g><path d="M40 20 36 22 41 22Z" fill="#ffca5d"/><circle cx="44" cy="20" r=".9" fill="#334858"/>
   ${gleam(22,13,.82)}${gleam(49,57,1.1)}${gleam(17,65,.65)}
 `);
 const flags=drawing('fair',gold,`
   <g class="vkfs-sway"><path d="M2 8Q38 33 74 8" fill="none" stroke="#fff3bb" stroke-width="1.5"/>
   ${many(5,i=>`<g transform="translate(${10+i*14} ${[13,18.8,20.5,18.8,13][i]}) rotate(${[27,14,0,-14,-27][i]})">
   <path d="M-6 0H6L0 20Z" fill="${['#e83437','#09b9ae','url(#gold)','#ed3b44','#11b1a8'][i]}" stroke="#ffedb6" stroke-width=".65"/>
   <path d="M0 0H6L0 20Z" fill="#4e1b0c" opacity=".23"/>
   <path d="M-5 3H5M-2 7H2L0 11Z" stroke="#fff5d5" stroke-width=".75" fill="none"/></g>`)}
   </g>
   <path d="M6 42Q40 70 71 42" stroke="url(#gold)" stroke-width="1.25" fill="none"/>
   ${many(7,i=>`<g transform="translate(${9+i*9.7} ${[44,50,54,56,54,51,45][i]})"><path d="M0 0V5" stroke="#ffd582"/><circle cy="8" r="3.4" fill="${['#ffe79d','#ff706a','#74eeeb'][i%3]}"/><circle cx="-1" cy="7" r="1.2" fill="#fffbd8"/></g>`)}
   ${gleam(38,64,1.14)}${gleam(12,15,.88)}${gleam(60,39,.95)}
 `);
 const burst=(x,y,s,color)=>`<g transform="translate(${x} ${y}) scale(${s})">
   <circle r="30" fill="url(#glow)" opacity=".68"/>
   ${many(15,i=>`<g transform="rotate(${i*24})"><path fill="none" d="M0-4Q-2-13 1-${i%2?17:22}" stroke="${i%3?color:'#ffeed0'}" stroke-width="${i%2?1.4:2}"/><circle cx="2.6" cy="-${i%2?21:27}" r="${i%3?1.3:1.9}" fill="${i%2?'#fff1ba':color}"/></g>`)}
   ${gleam(0,0,1.2)}${gleam(15,-22,.7)}${gleam(-23,12,.73)}
 </g>`;
 const fireworks=drawing('fete',glow,`
   <path d="M40 73Q38 47 27 34M55 69Q53 59 59 46" fill="none" stroke="#ffe6a0" stroke-dasharray="2 3" stroke-width="1.5"/>
   ${burst(28,30,.97,'#ffbf44')}${burst(57,45,.61,'#ff8578')}${burst(60,13,.4,'#79efe6')}${gleam(21,65,.85)}
 `);
 const themes=new Map([['Krishtlindje',hat],['Viti i Ri',hat],['Theofania',baptism],['Festë e fshatit',flags],['Tjetër',fireworks]]);
 window.VKFestat=theme=>themes.get(theme)||'';
})();
;
/* === assets/js/pamja.js === */
(() => {
  const get = id => document.getElementById(id);
  const hero=get('hero'),bg=get('heroImg'),badge=get('coverMark');

  const fallback=window.VKCoverPosition.FALLBACK;
  const date=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Tirane',year:'numeric',month:'2-digit',day:'2-digit'});
  const usable=s=>typeof s==='string'&&/^(?:data:image\/(?:png|webp|jpeg|gif);base64,|(?:assets|media|materiale)\/[^"'()\\]+$|https:\/\/[^"'()\\]+$)/i.test(s);
  function holiday(day){
    const d=day.slice(5);
    if(d>='12-24'&&d<='12-26')return 'Krishtlindje';
    if(d==='12-31'||d<='01-02')return 'Viti i Ri';
    if(d==='01-06')return 'Theofania';
    return ''
  }
  let day='',serial=0,coverPhoto=null,coverZoom=100,coverSource='',coverItemId='';
  function sizeCover(){
    if(!coverPhoto||coverZoom===100||hero.dataset.fit==='icon'){bg.style.backgroundSize='';return;}
    const b=window.VKCoverPosition.geometry(bg.clientWidth,bg.clientHeight,coverPhoto.naturalWidth,coverPhoto.naturalHeight,coverZoom);
    if(b)bg.style.backgroundSize=b.W+'px '+b.H+'px';
  }
  if(bg)new ResizeObserver(sizeCover).observe(bg);
  window.VKHomeCover={
    state(){if(!coverPhoto||!bg)return null;const css=getComputedStyle(bg).backgroundPosition.split(/\s+/).map(parseFloat);return {source:coverSource,itemId:coverItemId,x:Number.isFinite(css[0])?css[0]:50,y:Number.isFinite(css[1])?css[1]:50,zoom:coverZoom,w:bg.clientWidth,h:bg.clientHeight,nw:coverPhoto.naturalWidth,nh:coverPhoto.naturalHeight,full:hero.dataset.fit==='icon'};},
    apply(item){if(!coverPhoto||hero.dataset.fit==='icon')return;const q=window.VKCoverPosition.resolve(item,matchMedia('(max-width:650px)').matches,bg.dataset.custom==='true');coverZoom=q.zoom;bg.dataset.coverZoom=String(q.zoom);bg.style.backgroundPosition=q.automatic?'':q.x+'% '+q.y+'%';sizeCover();window.VKLight.cover(coverPhoto);dispatchEvent(new Event('vk-cover-ready'));}
  };
  const previewTheme=new Map([
    ['krishtlindje','Krishtlindje'],['viti-ri','Viti i Ri'],
    ['theofania','Theofania'],['fshati','Festë e fshatit']
  ]).get(new URLSearchParams(location.search).get('festa'));
  async function refresh(){
    if(!document.body.classList.contains('front'))return;
    const id=++serial,s=window.VK.DB.settings;
    day=date.format(new Date());
    const item=(window.VK.DB.covers||[]).find(c=>!c.private&&!c.draft&&usable(c.image))||{};
    const photo=new Image();
    photo.fetchPriority='high';
    const selectedSource=item.image||(usable(s.heroImage)&&s.heroImage!=='assets/img/ballina.webp'?s.heroImage:fallback);
    photo.src=selectedSource;
    let failed=false;
    try{await photo.decode()}catch{
      if(id!==serial)return;
      failed=true;photo.src=fallback;
      try{await photo.decode()}catch{return}
    }
    if(id!==serial)return;
    const waits=[window.VKWeatherReady];
    if(window.VKLight.now().phase!=='day'&&window.VKCanopy&&photo.src.endsWith('/ballina-dimer.webp')){
      waits.push(Promise.race([window.VKCanopy.decode().catch(()=>{}),new Promise(done=>setTimeout(done,350))]));
    }
    await Promise.all(waits);
    if(id!==serial)return;
    const theme=previewTheme||(item.theme==='Pa festë'?'':item.theme)||(item.theme==='Pa festë'||s.hideHolidayIcons?'':holiday(day));
    const icon=window.VKFestat?.(theme)||'';
    hero.dataset.festa=icon?theme:'';
    badge.innerHTML=icon;badge.hidden=!icon;
    badge.setAttribute('aria-label',icon?theme:'');
    hero.querySelector('.cover-icon')?.remove();
    const fit=item.iconFit&&!failed;
    if(fit){
      hero.dataset.fit='icon';
      photo.className='cover-icon';photo.alt=item.title||'Ikonë';photo.draggable=false;
      hero.querySelector('.hero__content').before(photo);
    }else delete hero.dataset.fit;
    bg.dataset.custom=String(!photo.src.endsWith(fallback));
    bg.style.backgroundImage='url("'+photo.src+'")';
    const crop=window.VKCoverPosition.resolve(failed?{}:item,matchMedia('(max-width:650px)').matches,bg.dataset.custom==='true');
    coverSource=failed?fallback:selectedSource;coverItemId=failed?'':item.id||'';
    coverPhoto=photo;coverZoom=fit?100:crop.zoom;bg.dataset.coverZoom=String(coverZoom);
    bg.style.backgroundPosition=fit?'center':crop.automatic?'':crop.x+'% '+crop.y+'%';
    sizeCover();
    bg.setAttribute('role','img');
    bg.setAttribute('aria-label',failed||photo.src.endsWith(fallback)?'Panoramë dimërore e Vithkuqit':item.title||'Vithkuqi');
    window.VKLight.cover(photo);dispatchEvent(new Event('vk-cover-ready'));
  }
  addEventListener('vk-covers',refresh);
  if(document.body.classList.contains('ready'))refresh();
  else addEventListener('vk-ready',refresh,{once:true});
  if(document.body.classList.contains('front')){
    const clock=()=>{if(!document.hidden&&day!==date.format(new Date()))refresh()};
    setInterval(clock,60000);document.addEventListener('visibilitychange',clock)
  }
  const weather = get('weatherButton'), panel=get('weatherDetails');
  function openWeather(value) {
    panel.hidden=!value;
    weather.setAttribute('aria-expanded',String(value));
  }
  weather.onclick=()=>openWeather(panel.hidden);
  document.addEventListener('click',e=>{if (!e.target.closest('.weather')) openWeather(false);});
  document.addEventListener('keydown',e=>{if(e.key==='Escape')openWeather(false);});
  function updateWeather() {
    const value=get('motiSot').textContent.match(/-?\d+\s*°C/);
    get('degrees').textContent=value && !get('motiSot').textContent.startsWith('Leximi') ? value[0] : 'Moti';
    weather.setAttribute('aria-label',get('motiSot').textContent);
  }
  new MutationObserver(updateWeather).observe(get('motiSot'),{childList:true});
  updateWeather();
})();

(() => {
  const tools=document.getElementById('floatTools'),up=document.getElementById('goUp');
  const topBar=document.getElementById('top');
  function placeTools(){
    const action=document.querySelector('#hero .atlas-launch')?.getBoundingClientRect();
    const near=action?.width>0&&action.bottom>innerHeight-140&&action.top<innerHeight;
    tools.style.bottom=near?Math.round(innerHeight-action.top+12)+'px':'';
  }
  addEventListener('resize',placeTools,{passive:true});
  let idle,hovering=false;
  function reveal(event){
    if(document.documentElement.classList.contains('tour-open'))return;
    up.hidden=scrollY<80;
    placeTools();
    if(event?.type==='scroll'||event?.type==='wheel')tools.classList.toggle('moving',scrollY>2);
    topBar.classList.remove('idle');
    topBar.classList.add('moving');
    clearTimeout(idle);
    if(!hovering)idle=setTimeout(()=>{
      topBar.classList.remove('moving');
      topBar.classList.toggle('idle',scrollY>2);
      tools.classList.remove('moving');
    },event?1550:2700);
  }
  addEventListener('scroll',reveal,{passive:true});
  addEventListener('wheel',reveal,{passive:true});
  // Riktheje menunë edhe në një faqe që nuk ka vend për të lëvizur.
  addEventListener('pointermove',e=>{
    if(e.pointerType==='mouse'&&e.clientY<64&&topBar.classList.contains('idle'))reveal(e);
  },{passive:true});
  addEventListener('pointerdown',e=>{
    if(e.pointerType!=='mouse'&&!document.body.classList.contains('lock')&&(e.clientY<90||document.documentElement.scrollHeight<=innerHeight))reveal(e);
  },{passive:true});
  for(const el of [tools,...topBar.children]){
    el.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'){hovering=true;clearTimeout(idle)}});
    el.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse'){hovering=false;reveal(e)}});
  }
  addEventListener('pageshow',()=>reveal());
  reveal();
  up.onclick=()=>window.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  if(matchMedia('(hover:hover) and (prefers-reduced-motion:no-preference)').matches){
    let frame;
    document.addEventListener('pointermove',e=>{
      const tile=e.target.closest('.vk-kronike-card,.fig__card,.ref-card,.mat,.book-showcase,.acard,.destination');
      if(!tile||frame)return;
      frame=requestAnimationFrame(()=>{
        const r=tile.getBoundingClientRect();
        tile.style.setProperty('--gx',Math.round(e.clientX-r.left)+'px');
        tile.style.setProperty('--gy',Math.round(e.clientY-r.top)+'px');
        frame=0;
      });
    },{passive:true});
  }
})();
;
/* === assets/js/planimetria.js === */
(() => {
  'use strict';
  const wings=[
    {title:'Ikonografia',shapes:['octagon','apse','panorama']},
    {title:'Libra dhe dorëshkrime',shapes:['library','fan','octagon']},
    {title:'Etnografia',shapes:['atrium','panorama','fan']},
    {title:'Dokumente historike',shapes:['fan','library','apse']},
    {title:'Fotografi',shapes:['panorama','octagon','atrium']}
  ];
  const isVolume=kind=>/libr|dor[eë]shkrim|kodik/i.test(kind||'');
  function section(kind){
    if(/ikon|afresk/i.test(kind))return 0;
    if(isVolume(kind))return 1;
    if(/dokument|histori gojore/i.test(kind))return 3;
    if(/foto/i.test(kind))return 4;
    return 2;
  }
  function preferred(kind){
    if(/monedh|objekt/i.test(kind))return [5,6,0,2,3,1,4];
    return [0,1,2,3,4,5,6];
  }
  // Legacy slot numbers refer to these IDs, never to the new menu order.
  const ids=['ikonografia','libra','etnografia','dokumente','fotografi'];
  const kinds=['Ikona e afreske','Libra','Kostume','Dokumente historike','Fotografi'];
  const scans=new Set(['b1','b-fare-i-ri-1845','b-dine1908-1','b-grameno1909']);
  const mio=new Set(['C-ktRGLsge9','C-ks6IBsz_e','C-qgf6aOwYR','DA8RyMqO8s3']);
  const sacred=new Set(['DLdm7QLI_dM','DLdnVJZIcF3','DOJLsEYiB6z','DMDRi81oqhd','C89NbGluJzb','C87cklpM0yE','C8saOkHO9yZ','C8kc3UTO4n2','C7wzrL1MsnO','C7LoHbCulDn','DL-vOO2okE1']);
  const themes=[
    ['mio','Fototeka Mio','Fotografi','Pamje nga arkivi i Vangjush Mios dhe variante të ngjyrosura.','panorama'],
    ['arsimi','Arsimi','Dokumente historike','Shkollat, mësuesit dhe dëftesat e Vithkuqit.','library'],
    ['diaspora','Diaspora','Fotografi','Fotografi, letra dhe rrëfime nga mërgimi.','fan'],
    ['muzika','Muzika','Objekte','Instrumente, partitura dhe kujtime muzikore.','octagon'],
    ['arkeologjia','Arkeologjia','Objekte','Gjetje dhe gjurmë të vendbanimeve të hershme.','atrium']
  ];
  const defaults=()=>[
    {id:'rilindas',name:'Dhoma e Rilindasve',kind:'Libra',description:'Botime të Rilindjes Kombëtare, sipas vitit të botimit.'},
    ...wings.map(({title},i)=>({id:ids[i],name:title,kind:kinds[i],description:''})),
    ...themes.map(([id,name,kind,description])=>({id,name,kind,description}))
  ];
  const bookRoom=o=>o.roomId??(scans.has(o.id)?'rilindas':'');
  function seed(db){
    if(!Array.isArray(db.museumRooms))db.museumRooms=defaults();
    const exists=db.museumRooms.some(r=>r.id==='rilindas');
    for(const o of db.books||[])if(scans.has(o.id)&&o.roomId==null)o.roomId=exists?'rilindas':'';
    return db;
  }
  function rooms(records,db=window.VK?.DB){
    const definitions=Array.isArray(db?.museumRooms)?db.museumRooms:defaults();
    const active=new Map();
    for(const item of records||[]){
      const roomId=targetId(item);
      if(roomId&&!active.has(roomId))active.set(roomId,item.kind);
    }
    return definitions.filter(r=>r?.id&&r.name&&(!r.visibility||r.visibility==='Publikuar'))
      .filter(r=>!records||active.has(r.id)||!['rilindas','libra','dokumente','fotografi'].includes(r.id))
      .map(r=>({...r,title:r.name,style:section(r.kind==='auto'?active.get(r.id):r.kind)}));
  }
  function inheritedRoom(o){
    const id=/^auto-([1-5])$/.exec(o.gallerySlot)?.[1]||/^([1-3])-[1-7]$/.exec(o.gallerySlot)?.[1];
    return id?ids[Number(id)-1]:o.gallerySlot==='auto'?ids[section(o.category)]:'';
  }
  function targetId({o,col,img,kind}){
    if(!img||o.private||o.draft||(o.visibility&&o.visibility!=='Publikuar'))return '';
    if(col==='post'&&o.mine&&!o.scheduled&&!o.prit&&o.visibility==='Publikuar'&&
      window.VK?.sectionStatus?.('lajme')==='Publikuar'){
      if(mio.has(o.id))return 'mio';
      if(sacred.has(o.id))return 'ikonografia';
    }
    if(col==='books')return bookRoom(o);
    if(col!=='museum'||!/^([1-3]-[1-7]|auto(?:-[1-5])?)$/.test(o.gallerySlot))return '';
    return o.roomId||inheritedRoom({gallerySlot:o.gallerySlot,category:kind});
  }
  function build(records,defs=rooms(records)){
    const make=()=>Array(7).fill(null);
    const sections=defs.map(()=>({first:make(),groups:new Map()}));
    const byId=new Map(defs.map((r,i)=>[r.id,sections[i]]));
    const groupKey=item=>JSON.stringify([item.kind,String(item.o.exhibition||'').trim().normalize('NFC').toLowerCase()]);
    for(const item of records){
      const target=byId.get(targetId(item));
      if(!target)continue;
      const manual=/^([1-3])-([1-7])$/.exec(item.o.gallerySlot);
      if(manual&&!target.first[manual[2]-1])target.first[manual[2]-1]=item;
      else {
        const key=groupKey(item);
        if(!target.groups.has(key))target.groups.set(key,[]);
        target.groups.get(key).push(item);
      }
    }
    return sections.flatMap(({first,groups},wing)=>{
      const {id,title,style,kind}=defs[wing],pages=[];
      const fixed=new Set(first.filter(Boolean).map(groupKey));
      const label=item=>String(item.o.exhibition||'').trim()||title;
      if(fixed.size||!groups.size)pages.push({items:first,title:fixed.size===1?label(first.find(Boolean)):title});
      for(const [key,queue] of groups){
        let page=fixed.size===1&&fixed.has(key)?first:null;
        if(section(queue[0].kind)===1){
          const year=o=>Number(String(o.year).match(/\d{4}/)?.[0]||Infinity);
          queue.sort((a,b)=>year(a)-year(b));
        }
        for(const item of queue){
          if(!page||!page.includes(null)){
            page=make();
            pages.push({items:page,title:label(item)});
          }
          const pos=item.col==='books'||isVolume(item.kind)?page.indexOf(null):preferred(item.kind).find(i=>!page[i]);
          page[pos]=item;
        }
      }
      return pages.map((page,i)=>{
        const visual=kind==='auto'?section(page.items.find(Boolean)?.kind):style;
        const {shapes}=wings[visual];
        return {wing,roomId:id,style:visual,...page,part:i+1,parts:pages.length,shape:(!i&&themes.find(t=>t[0]===id)?.[4])||shapes[i%shapes.length]};
      });
    });
  }
  window.VKRooms={defaults,seed,rooms,bookRoom,inheritedRoom,isSacred:id=>sacred.has(id)};
  window.VKFloorPlan={wings,build,isVolume};
})();
;
/* === assets/js/ndarja.js === */
/* Ndarja bëhet para krijimit të commit-it publik. Kopja e fshehur ruhet veçmas. */
(() => {
  'use strict';
  const clone = o => JSON.parse(JSON.stringify(o));
  const listed = v => Array.isArray(v) ? v : [];
  const teaser = new Set(['daily','music','articles','books','forum','news','media']);
  const hidden = o => o?.visibility === 'Fshehur' || o?.visibility === 'Së shpejti';
  const local = o => o?.private || o?.draft;
  const soon = o => o?.visibility === 'Së shpejti' && (!o.publishAt || Date.parse(o.publishAt) <= Date.now());
  const blocked = key => ['__proto__','prototype','constructor'].includes(key);
  // Anëtarët e familjes, shënimet dhe çelësat e pajisjes nuk hyjnë në kopjen e serverit.
  function archive(row) {
    return JSON.parse(JSON.stringify(row,(k,v)=>{
      if (blocked(k) || /^(?:adminHash|recoveryHash|password|token|accessToken|apiKey|privateKey)$/i.test(k)) return;
      if (v && typeof v==='object' && local(v) && !hidden(v)) return;
      return Array.isArray(v) ? v.filter(o=>!local(o)||hidden(o)) : v;
    }));
  }
  const protectedPaths = /^(?:assets\/uploads|media|materiale)\/(?:[\p{L}\p{N}_@-]+\/)*[\p{L}\p{N}_@-][\p{L}\p{N}_. @()-]*\.(?:pdf|webp|png|jpe?g|gif|avif|mp4|mov|webm|mp3|m4a|wav|ogg|oga|aac|flac)$/iu;
  function files(tree, set = new Set()) {
    if (typeof tree === 'string') {
      const path = tree.split(/[?#]/,1)[0].replace(/^\.\//,'');
      if (protectedPaths.test(path) && !path.includes('..')) set.add(path);
    } else if (tree && typeof tree === 'object') {
      for (const value of Object.values(tree)) files(value,set);
    }
    return set;
  }
  // Edicionet e para ishin të publikuara në pjesë. Fshih edhe ato kopje.
  function oldScans(ids, set) {
    if (ids.includes('b-dine1908-1')) {
      for (let n=1;n<=886;n+=100) {
        set.add('assets/uploads/valet-e-detit-1908-'+String(n).padStart(3,'0')+'-'+Math.min(886,n+99)+'.pdf');
      }
      set.add('assets/uploads/valet-e-detit-1908.jpg');
    }
    if (ids.includes('b-grameno1909')) {
      for (const ext of ['pdf','webp']) set.add('assets/uploads/varri-i-pagezimit-1909.'+ext);
    }
  }
  function split(source, db, aux) {
    const withheld = {}, secret = {rows:{},aux:{postime:[],materiale:[]},ig:{custom:[],ov:{}}};
    const clean = {postime:[],materiale:[],evetari:aux.evetari || {}};
    const sections = {news:'lajme',media:'lajme',books:'artikuj',articles:'artikuj',churches:'kishat',
      materials:'materiale',figures:'figurat',daily:'sot',music:'muzika',words:'fjalori',diaspora:'diaspora',
      investments:'investime',ledger:'investime',promos:'promovim'};
    const restricted = id => ['Fshehur','Së shpejti'].includes(source.settings?.['section_'+id]);
    const closed = col => col==='forum' ? source.settings?.forumStatus!=='Publikuar' :
      (col==='museum' || col==='museumRooms') ? (source.settings?.museumStatus || 'Publikuar')!=='Publikuar' :
      Object.hasOwn(sections,col) && restricted(sections[col]);
    for (const [col,rows] of Object.entries(source)) {
      if (!Array.isArray(rows) || (!Array.isArray(db[col]) && !closed(col)) || blocked(col)) continue;
      if (closed(col) && Object.hasOwn(sections,col) && rows.some(o=>!o?.id || local(o)))
        throw Error('Kontrollo skedat lokale ose pa identifikues përpara fshehjes së seksionit '+col);
      const remove = rows.filter(o=>o?.id && (hidden(o)||closed(col)));
      if (!remove.length) continue;
      const ids = new Set(remove.map(o=>o.id));
      const saved = remove.filter(o=>!local(o)||hidden(o));
      db[col] = closed(col) ? [] : db[col].filter(o=>!ids.has(o?.id));
      if (!saved.length) continue;
      secret.rows[col] = archive(saved);
      withheld[col] = [...new Set(saved.map(o=>o.id))];
      if (teaser.has(col) && !closed(col)) {
        for (const o of saved) if (!local(o) && soon(o)) {
          db[col].push({id:o.id,title:o.title || '',visibility:'Së shpejti'});
        }
      }
    }
    const hiddenMaterials = new Set(withheld.materials || []);
    const localMaterials = new Set(listed(source.materials).filter(o=>local(o)&&!hidden(o)).map(o=>o.id));
    for (const o of listed(aux.materiale)) {
      if ((local(o) && !hidden(o)) || localMaterials.has(o.id)) continue;
      if (hiddenMaterials.has(o.id)) secret.aux.materiale.push(archive(o));
      else if (!hidden(o)) clean.materiale.push(o);
    }
    if (withheld.books?.includes('b1') || listed(source.books).some(o=>o.id==='b1'&&local(o))) {
      if (withheld.books?.includes('b1') && aux.evetari && !local(aux.evetari)) secret.aux.evetari = archive(aux.evetari);
      clean.evetari = {};
    }
    const ig = source.ig || {}, removed = new Set(listed(ig.del));
    const gone = new Set(listed(db.ig?.del)), redacted = new Set();
    const raw = new Map([...listed(aux.postime),...listed(ig.custom)].map(o=>[o.id,o]));
    for (const id of new Set([...raw.keys(), ...Object.keys(ig.ov || {})])) {
      if (!id || blocked(id) || removed.has(id)) continue;
      const p = raw.get(id), o = ig.ov?.[id], current = o?.visibility ? o : p;
      if ((!hidden(current) && !restricted('lajme')) || (local(p)&&!hidden(p))) continue;
      redacted.add(id);
      gone.add(id);
      if (o && (!local(o)||hidden(o))) secret.ig.ov[id] = archive(o);
    }
    for (const p of listed(aux.postime)) {
      if (redacted.has(p.id) && (!local(p)||hidden(p))) secret.aux.postime.push(archive(p));
      else if (!removed.has(p.id) && !gone.has(p.id) && !local(p) && p.imja!==false &&
        (!p.prit || ig.ok?.includes(p.id))) clean.postime.push(p);
    }
    if (redacted.size) {
      withheld.posts = [...redacted];
      secret.ig.custom = archive(listed(ig.custom).filter(o=>redacted.has(o.id)));
      const out = db.ig ||= {};
      out.custom = listed(out.custom).filter(o=>!redacted.has(o.id));
      for (const id of redacted) {
        if (out.ov) delete out.ov[id];
        const p = raw.get(id), o = ig.ov?.[id];
        if (!restricted('lajme') && p && !local(p) && !local(o) && !p.prit && soon(o?.visibility ? o : p)) {
          gone.delete(id);
          out.custom.push({id,imja:true,customTitle:o?.customTitle || p.customTitle || 'Kronikë',visibility:'Së shpejti'});
        }
      }
      out.del = [...gone].sort();
    }
    db._withheld = withheld;
    // Faqja e shtatë e Ëvetarit përdorej edhe si kopertinë e artikullit.
    // Kur fshihet libri, mos e lër të shkarkueshme përmes kopertinës.
    if (withheld.books?.includes('b1')) {
      const article=db.articles?.find(o=>o.id==='a1');
      if(article?.cover==='materiale/evetari/f-07.webp'){
        secret.articleCover=article.cover;article.cover='';
      }
    }
    const privateFiles=files(secret);
    for(const id of redacted)if(/^[A-Za-z0-9_-]{11}$/.test(id)){
      privateFiles.add('media/mini/'+id+'.webp');
      if(['C_kLTjxsdn8','DCBWN0TueSj','DOAd95yCAvl'].includes(id))privateFiles.add('assets/atlas/kuader-'+id+'.webp');
    }
    // The same photograph can illustrate a biography and a neighbourhood.
    // Keep just the removed references and their original order in the vault.
    const detach=(row,kind,id)=>{
      if(!Array.isArray(row?.photos))return;
      row.photos=row.photos.filter((photo,index)=>{
        if(!privateFiles.has(photo?.src))return true;
        (secret.references ||= []).push({kind,id,index,photo:archive(photo)});
        return false;
      });
    };
    for(const person of listed(db.figures))detach(person,'figure',person.id);
    for(const [id,q] of Object.entries(db.quarters||{}))detach(q,'quarter',id);
    const publicFiles=files([db,clean]);
    oldScans(withheld.books || [], privateFiles);
    const paths = [], shared = [];
    for (const path of privateFiles) (publicFiles.has(path) ? shared : paths).push(path);
    return {withheld,aux:clean,secret,paths:paths.sort(),shared:shared.sort()};
  }
  function merge(list, saved) {
    const rows = new Map(listed(list).map(o=>[o.id,o]));
    for (const o of listed(saved)) rows.set(o.id,clone(o));
    return [...rows.values()];
  }
  function restore(source,aux,secret) {
    if (!secret) return;
    for(const ref of listed(secret.references)){
      if(blocked(ref.id))continue;
      const row=ref.kind==='figure'?listed(source.figures).find(o=>o.id===ref.id):source.quarters?.[ref.id];
      if(row&&Array.isArray(row.photos)&&!row.photos.some(p=>p.src===ref.photo.src))
        row.photos.splice(ref.index,0,clone(ref.photo));
    }
    if(secret.articleCover){
      const article=source.articles?.find(o=>o.id==='a1');
      if(article&&!article.cover)article.cover=secret.articleCover;
    }
    for (const [col,rows] of Object.entries(secret.rows || {})) {
      if (!blocked(col) && Array.isArray(rows)) source[col] = merge(source[col],rows);
    }
    for (const key of ['postime','materiale']) aux[key] = merge(aux[key],secret.aux?.[key]);
    if (secret.aux?.evetari) aux.evetari = clone(secret.aux.evetari);
    const ids = new Set([...Object.keys(secret.ig?.ov || {}), ...listed(secret.aux?.postime).map(o=>o.id),
      ...listed(secret.ig?.custom).map(o=>o.id)]);
    if (ids.size) {
      const ig = source.ig ||= {};
      ig.del = listed(ig.del).filter(id=>!ids.has(id));
      ig.ov = {...ig.ov,...clone(secret.ig?.ov || {})};
      ig.custom = merge(listed(ig.custom).filter(o=>!ids.has(o.id)),secret.ig?.custom);
    }
  }
  window.VKSplit = {split,restore};
})();
