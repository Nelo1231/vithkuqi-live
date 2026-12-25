// Emërtimet e ndërfaqes ruhen veç nga të dhënat e arkivit.
(()=>{
 'use strict';
 const groups={
  "site": [
    "Vithkuqi___",
    "VITHKUQI",
    "Vithkuqi",
    "Arkivi",
    "Artikuj",
    "Materiale",
    "Libra",
    "Figurat",
    "Kishat",
    "Investime",
    "Promovim",
    "Vithkuqi___",
    "Instalo aplikacionin","Tingujt e natyrës", "Shi i rënë sot",
    "Mjete të shpejta",
    "Në krye të faqes",
    "Kërko",
    "Mbyll",
    "ℹ Historia",
    "⤢ Ekran i plotë",
    "1844 · Origjinali",
    "Ëvetari — Abetarja e parë e shqipes",
    "📖 Libër 3D",
    "↕ Rrjedhë",
    "📜 Parathënia",
    "Zmadho faqen në rezolucion të plotë",
    "🔍 Zmadho",
    "PDF",
    "Faqja e mëparshme",
    "Faqja tjetër",
    "Shfleto faqet",
    "‹ Para",
    "Tjetra ›",
    "Mbyll zmadhimin",
    "📖 Teksti",
    "Zmadho foton",
    "Ekran i plotë",
    "⛶ Ekran i plotë",
    "E mëparshmja",
    "Tjetra",
    "Mbyll tekstin",
    "Kërko emra, vende, libra…"
  ],
  "top": [
    "Vithkuqi",
    "Navigimi kryesor",
    "Kreu",
    "Harta",
    "Arkivi",
    "Artikuj",
    "Trashëgimia",
    "Libra",
    "Fik efektet",
    "Gjuha",
    "Menyja",
    "Borë e rënë sot",
    "Shtresa në tokë",
    "Ndiz efektet"
  ],
  "menu": [
    "Alfabeti i Vithkuqit",
    "Harta interaktive",
    "Arkivi",
    "Foto",
    "Video dhe Reels",
    "Artikuj",
    "Kishat 3D",
    "Postera & broshura",
    "Pemët familjare",
    "Figurat e shquara",
    "Investime",
    "Promovim",
    "Cilësimet",
    "Pamja",
    "☀ E çelët",
    "☾ E errët",
    "◐ Auto",
    "Efektet e motit",
    "Aktiv",
    "Gjuha",
    "Joaktiv"
  ],
  "hero": [
    "Vithkuqi",
    "Hap hartën",
    "Shiko videon"
  ],
  "zbulo": [
    "Kategoritë e hartës",
    "Zbulo Vithkuqin",
    "Shiko në hartë",
    "Lagjet",
    "Kishat",
    "Manastiret",
    "Krojet",
    "Urat",
    "Toponimet"
  ],
  "lajme": [
    "01 — Kronika, foto dhe video",
    "Arkivi i",
    "Vithkuqit",
    "Shiko videon",
    "Kërko në arkiv",
    "Kërko në arkiv…",
    "Tema",
    "Të gjitha temat",
    "Shfaq më pak ↑"
  ],
  "artikuj": [
    "02 — Histori dhe kulturë",
    "Artikuj"
  ],
  "kishat": [
    "03 — Kishat & monumentet",
    "Hyr brenda",
    "të Vithkuqit",
    "kishave",
    "Prezantime interaktive 3D: arkitekturë, afreske, histori. Kliko dhe eksploro."
  ],
  "materiale": [
    "04 — Materiale",
    "Postera &",
    "broshura"
  ],
  "biblioteka": [
    "Vithkuqin",
    "Gjikë Kurtiqi · 2008",
    "Vithkuqi i 100 krojeve dhe 24 kishave",
    "Vëllimi i parë për fshatin, botuar në Tiranë nga shoqata «Naum Veqilharxhi». Teksti i plotë mungon në arkiv.",
    "Intervistë me autorin ↗",
    "Gjikë Kurtiqi · Vëllimi II",
    "Vithkuqi, larg dhe afër",
    "Në intervistën e vitit 2009, Kurtiqi tregon si i mblodhi dëshmitë për vendlindjen. Teksti i plotë mungon në arkiv.",
    "Lexo për vëllimin e dytë ↗",
    "Studime filologjike · Dokument",
    "Kodiku i Kostë Cepit – Vithkuqarit",
    "Dokumente të viteve 1820–1822, me një shtojcë të përgatitur nga Bardhyl Demiraj.",
    "Lexo në Albanica ↗",
    "Studime filologjike · Gjuhësi",
    "Arumanisht në kodikun e Kostë Cepi-Vithkuqarit",
    "Studim për tekstet në gjuhën arumune të ruajtura në kodik."
  ],
  "alfabeti": [
    "arë", "burim", "Bredhi", "cicërimë", "çati", "dimër", "dhomë", "erë", "ëndërr", "fshat", "gur", "hënë", "Veqilharxhi", "ikonë", "gjuhë", "jug", "krua", "lis", "llambë", "mal", "natë", "një", "oborr", "pyll", "qafë", "re", "sy", "shteg", "tokë", "thesar", "ujë", "Vithkuq", "xixë", "yll", "zog", "gjethe", "zhurmë", "rrugë", "xham",
    "06 — Trashëgimia",
    "Alfabeti i",
    "Vithkuqit",
    "Në vitin 1844 Naum Veqilharxhi, me prejardhje nga Vithkuqi, botoi",
    "— abetaren e parë të shqipes me një alfabet të krijuar posaçërisht për të. Sot ky shkrim është pjesë e standardit Unicode. Prek shkronjat.",
    "Ëvetarin",
    "📖 Shfleto Ëvetarin (1844)",
    "📜 Parathënia e Naumit",
    "Shkronja",
    "Shembull",
    "E mëparshmja",
    "Pasuesja", "Zgjidh një shkronjë", "Shkronja plotësuese", "Shkronjë plotësuese", "Variant i B-së", "Variant i H-së", "Pas G-së formonte Gj", "Alfabeti i Vithkuqit"
  ],
  "figurat": [
    "07 — Panteoni",
    "Figurat e shquara të",
    "Vithkuqit",
    "Njerëz të lindur në Vithkuq, familje me rrënjë këtu dhe figura që i shërbyen fshatit.",
    "Kërko një figurë",
    "Kërko emrin ose mbiemrin"
  ],
  "forumi": [
    "08 — Komuniteti",
    "Forum",
    "Pyetje",
    "Debate",
    "Hap një temë të re",
    "Emri yt",
    "Titulli",
    "Publiko"
  ],
  "investime": [
    "09 — Investime",
    "Ndërtojmë",
    "të nesërmen",
    "bashkë",
    "Thirrje të hapura për investim dhe pasqyrim transparent i çdo leku të mbledhur.",
    "Pasqyra e investimeve"
  ],
  "promovim": [
    "10 — Promovim",
    "Prodhuar & ofruar në",
    "Vithkuq",
    "Ke një biznes, produkt apo shtëpi pritjeje?",
    "Promovoje falas te komuniteti i Vithkuqit.",
    "Na shkruaj në Instagram"
  ],
  "harta": [
    "Atlasi i Vithkuqit · Harta interaktive",
    "Kthehu në faqen kryesore",
    "Atlasi i Vithkuqit",
    "Njësia administrative",
    "Fshati Vithkuq",
    "Gjuha",
    "Kërko në hartë",
    "Kërko emrin e një vendi",
    "Shkarko pikat · GeoJSON ↓",
    "Harta interaktive",
    "Terreni në 3D. Tërhiq ose përdor shigjetat për lëvizje. Me Shift ose butonin e mesit ndrysho këndin. Me dy gishta zmadho, rrotullo ose rrëshqit lart e poshtë. N për veriun, U për pamjen nga lart, R për të dyja.",
    "Veriu lart",
    "N ↑",
    "⟳ Rrotullo",
    "Reliev",
    "Satelit",
    "3D",
    "Rikthe pamjen",
    "Zmadho",
    "Zvogëlo",
    "Ekran i plotë",
    "Hyr në fshat",
    "Vendet",
    "Kroje",
    "Lagjet aktuale",
    "Lagjet e vjetra",
    "Toponime",
    "Të gjitha",
    "Satelit 3D", "Këndi", "Këndi i kamerës", "Reliev 3D"
  ],
  "fiset": [
    "Fiset e Vithkuqit · Pemët familjare",
    "← Vithkuqi",
    "Arkiv privat",
    "VITHKUQ / GJENEALOGJI",
    "Pemët familjare",
    "＋ Shto person",
    "Të dhënat mbeten në këtë shfletues. Për t’i ruajtur edhe jashtë tij, shkarko një kopje private.",
    "Fisi ose grupi",
    "Periudha",
    "Kërko në regjistër",
    "Emër ose mbiemër…",
    "Pastro filtrat",
    "Prindërit sipër · Fëmijët poshtë",
    "Pema familjare",
    "↓ Shkarko kopjen JSON",
    "↑ Ngarko kopjen JSON",
    "Shto person",
    "Mbyll",
    "Emri dhe mbiemri",
    "Periudha historike",
    "p.sh. Rilindja Kombëtare",
    "Viti i lindjes",
    "Viti i vdekjes",
    "Prindi i parë",
    "Prindi i dytë",
    "Libri ose dokumenti",
    "Faqja ose faqet",
    "Shënime dhe dëshmi të tjera",
    "Hiqe",
    "Ruaj personin"
  ],
  "faqet": [
    "Libra dhe artikuj",
    "Vithkuqi në kohë",
    "Agoraja e Vithkuqit",
    "Arkivi i Vithkuqit · Vithkuqi___",
    "Foto nga Vithkuqi · Vithkuqi___",
    "Video dhe Reels nga Vithkuqi · Vithkuqi___",
    "Libra dhe artikuj për Vithkuqin · Vithkuqi___",
    "Kishat e Vithkuqit në 3D · Vithkuqi___",
    "Postera dhe broshura për Vithkuqin · Vithkuqi___",
    "Figurat e shquara të Vithkuqit · Vithkuqi___",
    "Muzeu digjital i Vithkuqit · Vithkuqi___",
    "Fjalori i Vithkuqit · Vithkuqi___",
    "Vithkuqarët në botë · Vithkuqi___",
    "Agoraja e Vithkuqit · Vithkuqi___",
    "Investime në Vithkuq · Vithkuqi___",
    "Prodhuar dhe ofruar në Vithkuq · Vithkuqi___",
    "Vithkuqi në kohë · Vithkuqi___",
    "Muzeu digjital","Fjalori","Diaspora","Fjalori i Vithkuqit","Vithkuqarët në botë","Muzeu digjital · Vithkuqi___","Fjalori · Vithkuqi___","Diaspora · Vithkuqi___",
    "Arkivi",
    "Foto",
    "Video dhe Reels",
    "Artikuj",
    "Kishat 3D",
    "Postera & broshura",
    "Biblioteka",
    "Alfabeti i Vithkuqit",
    "Figurat e shquara",
    "Forumi",
    "Investime",
    "Promovim",
    "← Kreu",
    "Arkivi · Vithkuqi___",
    "Foto · Vithkuqi___",
    "Video dhe Reels · Vithkuqi___",
    "Kishat 3D · Vithkuqi___",
    "Postera & broshura · Vithkuqi___",
    "Alfabeti i Vithkuqit · Vithkuqi___",
    "Figurat e shquara · Vithkuqi___",
    "Investime · Vithkuqi___",
    "Promovim · Vithkuqi___"
  ],
  "filters": [
    "Kërko",
    "Kërko këtu…",
    "Viti",
    "Nga",
    "Deri",
    "Renditja",
    "Renditja fillestare",
    "Më të rejat",
    "Më të vjetrat",
    "Lloji",
    "Të gjitha",
    "Referenca",
    "Pastro filtrat",
    "Asnjë rezultat. Provo të ndryshosh filtrat."
  ],
  "controls": [
    "Shiko më shumë",
    "Shpërndaje",
    "Lexo & shiko →",
    "Mbyll",
    "Hap lidhjen",
    "E FUNDIT",
    "Lexo artikullin",
    "Hap prezantimin 3D",
    "Shkarko broshurën",
    "Shkarko PDF",
    "Shkarko broshurën (PDF)",
    "Asnjë rezultat.",
    "Burime",
    "Nuk ka përputhje. Provo një emër ose kategori tjetër."
  ]
};
 const page=window.VKAdresa.file;
 const groupsById=['top','menu','hero','zbulo','lajme','artikuj','kishat','materiale','biblioteka','alfabeti','figurat','forumi','investime','promovim' ];
 const selector=groupsById.map(x=>'#'+x).join(',');
 const attributes=['placeholder','aria-label','title','alt'];
 const ignore='script,style,svg,code,pre,textarea,[contenteditable],#admin,#pinForm,#searchResults,#translationState,.vk-admin-tools,[data-private],[data-language],#langRow,#tree,#children,#families,#eras,#period,#clan,#places,#quarter,#notice,#editor select,#forumList,#heroGlyphs,#degrees,#motiSot,#sceneLabel,#heroSub,#footTag,#heroEyebrow,#map,#archiveTopic option:not([value=""]),#adminMap';
 const data='#newsGrid,#articlesGrid,#churchGrid,#shelf,#figTimeline,#matGrid,#investGrid,#promoGrid,#modal,#viewer';
 const entries=new Map(), lookup=new Map(), originals=new WeakMap();
 const normalize=s=>s.trim().replace(/\s+/g,' ');
 const register=(group,text)=>{
   const key=group+'|'+text;
   if(!entries.has(key))entries.set(key,{key,group,text});
   if(!lookup.has(text))lookup.set(text,[]);
   if(!lookup.get(text).includes(group))lookup.get(text).push(group);
 };
 for(const [group,labels] of Object.entries(groups))for(const label of labels)register(group,label);
 const known=Object.keys(groups);
 const storageKey='vk-public-copy';
 let active={};
 function saved(){
   if(window.VK?.DB)return window.VK.DB.copyEdits||{};
   const published=window.VK_DATA?.copyEdits||window.VK_PUBLIC_COPY||{};
   if(location.protocol==='file:'){
     try{const item=JSON.parse(localStorage.getItem(storageKey));if(item&&item.version>=Number(window.VK_DATA?._published||0))return item.edits||{};}catch{}
   }
   return published;
 }
 function apply(node,attr=''){
   if(!node?.isConnected)return;
   const el=attr?node:node.parentElement;
   const raw=attr?node.getAttribute(attr):node.nodeValue;
   if(!el||!raw||raw.length>2400)return;
   const record=originals.get(node)?.[attr];
   if(record?.last===raw&&record.edits===active)return;
   const source=record?.last===raw?record.source:raw;
   const label=normalize(source);
   if(!lookup.has(label)||el.closest(ignore))return;
   if(el.closest('.alpha-keys,.ink-legend,.ink-pair'))return;
   const candidates=lookup.get(label);
   let group=page==='index'?(el.closest(selector)?.id||'site'):page;
   if(page==='index'&&el.closest(data)&&!el.matches('button,a,.btn,.empty,button span,a span'))return;
   if(!candidates.includes(group)){
     if(page!=='index')return;
     group=['faqet','filters','controls'].find(g=>candidates.includes(g));
     if(!group)return;
   }
   const key=group+'|'+label;
   const value=active[key];
   if(!record&&!value)return;
   const text=value?source.replace(source.trim(),()=>value):source;
   const state=originals.get(node)||{};
   state[attr]={source,last:text,edits:active};
   originals.set(node,state);
   if(text!==raw){
     if(attr)node.setAttribute(attr,text);
     else node.nodeValue=text;
   }
 }
 function scan(root){
   if(root.nodeType===Node.TEXT_NODE){apply(root);return;}
   if(root.nodeType!==Node.ELEMENT_NODE||root.closest(ignore))return;
   const walk=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
   while(walk.nextNode())apply(walk.currentNode);
   const list=attributes.map(k=>'['+k+']').join(',');
   for(const el of [root,...root.querySelectorAll(list)]){
     for(const attr of attributes)if(el.hasAttribute(attr))apply(el,attr);
   }
 }
 const lang=()=>window.VKLanguage?.current()||'sq';
 function refresh(edits=saved()){
   const next=Object.fromEntries(Object.entries(edits||{}).filter(([k,v])=>entries.has(k)&&typeof v==='string'&&v.trim()&&v.length<=1800));
   if(JSON.stringify(next)===JSON.stringify(active))return;
   const prior=lang();
   if(prior!=='sq'&&document.readyState!=='loading')window.VKLanguage.change('sq');
   active=next;
   scan(document.body);scan(document.querySelector('title'));
   if(prior!==lang())window.VKLanguage.change(prior);
 }
 function sync(){
   const edits=window.VK?.DB?.copyEdits||{};
   if(location.protocol==='file:')try{localStorage.setItem(storageKey,JSON.stringify({edits,version:Date.now()}));}catch{}
   refresh(edits);
 }
 function watch(){
   refresh();
   const observer=new MutationObserver(events=>{
     if(lang()!=='sq'||!Object.keys(active).length)return;
     for(const e of events){
       if(e.type==='attributes')apply(e.target,e.attributeName);
       else if(e.type==='characterData')apply(e.target);
       else for(const node of e.addedNodes)if(node.isConnected)scan(node);
     }
   });
   observer.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:attributes});
   observer.observe(document.querySelector('title'),{childList:true,characterData:true,subtree:true});
 }
 window.VKCopy={entries,known,refresh,sync,beforeTranslation:apply};
 if(document.body){watch();document.addEventListener('DOMContentLoaded',()=>refresh(),{once:true});}else document.addEventListener('DOMContentLoaded',watch,{once:true});
 if(page!=='index')addEventListener('storage',e=>{if(e.key===storageKey)refresh();});
})();