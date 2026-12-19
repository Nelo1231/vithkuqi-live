/* === assets/js/emertimet.js === */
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
    "Forumi",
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
    "Kërko lajme, artikuj, libra, tema…"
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
    "Biblioteka",
    "Pemët familjare",
    "Figurat e shquara",
    "Forum · Pyetje · Debate",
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
    "Pamja e mëparshme",
    "Pamja tjetër",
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
    "05 — Biblioteka",
    "Libra për",
    "Vithkuqin",
    "Libra dhe studime",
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
    "Studim për tekstet në gjuhën arumune të ruajtura në kodik.",
    "Pemët familjare të Vithkuqit",
    "Eksploro fiset dhe brezat →"
  ],
  "alfabeti": [
    "arë", "burim", "Bredhi", "cicërimë", "çati", "dimër", "dhomë", "erë", "ëndërr", "fshat", "gur", "hënë", "Veqilharxhi", "ikonë", "gjuhë", "jug", "krua", "lis", "llambë", "mal", "natë", "një", "oborr", "pyll", "qafë", "re", "sy", "shteg", "tokë", "thesar", "ujë", "Vithkuq", "xixë", "yll", "zog", "gjethe", "zhurmë", "rrugë", "xham",
    "06 — Trashëgimia",
    "Alfabeti i",
    "Vithkuqit",
    "Në vitin 1844 Naum Veqilharxhi, bir i Vithkuqit, botoi",
    "— abetaren e parë të shqipes me një alfabet të krijuar posaçërisht për të. Sot ky shkrim është pjesë e standardit Unicode. Prek shkronjat.",
    "Evetarin",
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
    "Forum, pyetje &",
    "debate",
    "Forum",
    "Pyetje",
    "Debate",
    "Hap një temë të re",
    "Emri yt",
    "Titulli",
    "Publiko",
    "Postimet ruhen në këtë pajisje derisa të lidhet serveri i komunitetit."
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
    "Terreni në 3D. Tërhiq ose përdor shigjetat për lëvizje. Aktivizo Rrotullo për të ndryshuar këndin.",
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
    "Urat aktuale",
    "Urat e vjetra",
    "Të gjitha",
    "Rrjedha e ujit",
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
    "Kërko sipas emrit",
    "Emri ose mbiemri…",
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
    "Artikuj · Vithkuqi___",
    "Kishat 3D · Vithkuqi___",
    "Postera & broshura · Vithkuqi___",
    "Biblioteka · Vithkuqi___",
    "Alfabeti i Vithkuqit · Vithkuqi___",
    "Figurat e shquara · Vithkuqi___",
    "Forumi · Vithkuqi___",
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
    "Për lexim",
    "Referenca",
    "Pastro filtrat",
    "Asnjë rezultat. Provo të ndryshosh filtrat."
  ],
  "controls": [
    "Shiko më shumë",
    "Shpërndaje",
    "Lexo & shiko →",
    "Mbyll",
    "Hape linkun",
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
 const path=location.pathname.split('/').pop();
 const page=path==='harta.html'?'harta':path==='fiset.html'?'fiset':'index';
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
;
/* === assets/js/gjuha.js === */
(() => {
'use strict';
const languages = [['sq','Shqip'],['en','English'],['el','Ελληνικά'],['ru','Русский'],['ro','Română'],['bg','Български'],['sr','Српски'],['it','Italiano'],['de','Deutsch'],['fr','Français']];
const valid = code => languages.some(([c])=>c===code);
let lang='sq';
try { const saved=localStorage.getItem('vk_lang'); if(valid(saved)) lang=saved; } catch {}
const terms = `Fshati që i dha shqipes një alfabet. Zbulo lagjet, kishat dhe krojet e tij në hartën interaktive.|The village that gave Albanian an alphabet. Explore its neighbourhoods, churches and springs on the interactive map.|Το χωριό που έδωσε στην αλβανική γλώσσα ένα αλφάβητο. Ανακαλύψτε τις γειτονιές, τις εκκλησίες και τις πηγές του στον διαδραστικό χάρτη.|Село, подарившее албанскому языку алфавит. Откройте для себя его кварталы, церкви и родники на интерактивной карте.|Satul care a dat limbii albaneze un alfabet. Descoperă cartierele, bisericile și izvoarele sale pe harta interactivă.|Селото, което даде азбука на албанския език. Разгледайте неговите квартали, църкви и извори на интерактивната карта.|Село које је албанском језику дало писмо. Откријте његове махале, цркве и изворе на интерактивној карти.|Il villaggio che ha dato un alfabeto alla lingua albanese. Scopri i suoi quartieri, le chiese e le sorgenti sulla mappa interattiva.|Das Dorf, das der albanischen Sprache ein Alphabet gab. Entdecke seine Viertel, Kirchen und Quellen auf der interaktiven Karte.|Le village qui a donné un alphabet à la langue albanaise. Découvrez ses quartiers, ses églises et ses sources sur la carte interactive.
Krojet|Springs|Πηγές|Родники|Izvoare|Извори|Извори|Sorgenti|Quellen|Sources
Lagjet|Neighbourhoods|Συνοικίες|Кварталы|Cartiere|Квартали|Махале|Quartieri|Viertel|Quartiers
Urat|Bridges|Γέφυρες|Мосты|Poduri|Мостове|Мостови|Ponti|Brücken|Ponts
Kishat|Churches|Εκκλησίες|Церкви|Biserici|Църкви|Цркве|Chiese|Kirchen|Églises
Manastiret|Monasteries|Μοναστήρια|Монастыри|Mănăstiri|Манастири|Манастири|Monasteri|Klöster|Monastères
Toponimet|Place names|Τοπωνύμια|Топонимы|Toponime|Топоними|Топоними|Toponimi|Ortsnamen|Toponymes
Harta|Map|Χάρτης|Карта|Hartă|Карта|Карта|Mappa|Karte|Carte
Kreu|Home|Αρχική|Главная|Acasă|Начало|Почетна|Home|Start|Accueil
Figurat|People|Πρόσωπα|Персоналии|Personalități|Личности|Личности|Personaggi|Personen|Personnalités
Zbulo Vithkuqin|Explore Vithkuq|Ανακαλύψτε το Βιθκούκι|Откройте для себя Виткук|Descoperă Vithkuq|Открийте Виткук|Откријте Виткућ|Scopri Vithkuq|Vithkuq entdecken|Découvrir Vithkuq
Shiko në hartë|View on map|Δείτε στον χάρτη|На карте|Vezi pe hartă|Виж на картата|На карти|Vedi sulla mappa|Auf der Karte|Voir sur la carte
Atlasi i Vithkuqit|Atlas of Vithkuq|Άτλας του Βιθκουκίου|Атлас Виткука|Atlasul satului Vithkuq|Атлас на Виткук|Атлас Виткућа|Atlante di Vithkuq|Atlas von Vithkuq|Atlas de Vithkuq
Hap hartën|Open map|Άνοιγμα χάρτη|Открыть карту|Deschide harta|Отвори картата|Отвори карту|Apri la mappa|Karte öffnen|Ouvrir la carte
Shiko videon|Watch video|Δείτε το βίντεο|Смотреть видео|Vezi videoclipul|Гледай видеото|Погледај видео|Guarda il video|Video ansehen|Voir la vidéo
Harta interaktive|Interactive map|Διαδραστικός χάρτης|Интерактивная карта|Hartă interactivă|Интерактивна карта|Интерактивна карта|Mappa interattiva|Interaktive Karte|Carte interactive
Kronika|Stories|Χρονικά|Хроника|Cronici|Хроники|Хронике|Cronache|Chronik|Chroniques
Artikuj|Articles|Άρθρα|Статьи|Articole|Статии|Чланци|Articoli|Artikel|Articles
Trashëgimia|Heritage|Κληρονομιά|Наследие|Patrimoniu|Наследство|Наслеђе|Patrimonio|Kulturerbe|Patrimoine
Libra|Books|Βιβλία|Книги|Cărți|Книги|Књиге|Libri|Bücher|Livres
Gjuha|Language|Γλώσσα|Язык|Limba|Език|Језик|Lingua|Sprache|Langue
Moti|Weather|Καιρός|Погода|Vremea|Времето|Време|Meteo|Wetter|Météo
Kërko|Search|Αναζήτηση|Поиск|Caută|Търси|Претрага|Cerca|Suchen|Rechercher
Posteri|Poster|Αφίσα|Плакат|Afiș|Плакат|Постер|Poster|Plakat|Affiche
Broshura|Brochure|Φυλλάδιο|Брошюра|Broșură|Брошура|Брошура|Opuscolo|Broschüre|Brochure
Shiko më shumë ↓|Show more ↓|Περισσότερα ↓|Показать ещё ↓|Mai mult ↓|Още ↓|Прикажи више ↓|Mostra altro ↓|Mehr anzeigen ↓|Afficher plus ↓
Shfaq më pak ↑|Show less ↑|Λιγότερα ↑|Свернуть ↑|Mai puțin ↑|По-малко ↑|Прикажи мање ↑|Mostra meno ↑|Weniger anzeigen ↑|Afficher moins ↑
Të gjitha|All|Όλα|Все|Toate|Всички|Све|Tutti|Alle|Tout
Po përkthehet…|Translating…|Μετάφραση…|Перевод…|Se traduce…|Превод…|Превођење…|Traduzione…|Übersetzung…|Traduction…
Përkthim i pjesshëm · Provo përsëri|Partial translation · Retry|Μερική μετάφραση · Επανάληψη|Неполный перевод · Повторить|Traducere parțială · Reîncearcă|Частичен превод · Опитай пак|Делимичан превод · Покушај поново|Traduzione parziale · Riprova|Teilübersetzung · Erneut versuchen|Traduction partielle · Réessayer`;
const words=new Map(terms.split('\n').map(line=>{const row=line.split('|');return [row[0],row]}));
const local=s=>{
 const index=languages.findIndex(([c])=>c===lang);
 if(s.startsWith('🖼 '))return words.has(s.slice(3))?'🖼 '+words.get(s.slice(3))[index]:null;
 return words.get(s)?.[index];
};
for(const [key,base] of Object.entries({Kroje:'Krojet',Lagje:'Lagjet',Kisha:'Kishat',Manastire:'Manastiret',Ura:'Urat',Toponime:'Toponimet',Poster:'Posteri','Broshurë':'Broshura'}))words.set(key,words.get(base));
const cache=new Map(), original=new WeakMap(), pending=new Map(), failed=new Set();
const exclude='script,style,svg,code,pre,textarea,#pinForm,#forumList [data-private],#searchResults,.source-link,.vkig-full__foot,[data-bind=author],.figd__photos [translate=no],[contenteditable],#admin,.notranslate,[translate="no"],#langRow,.vkig-edit,.leaflet-marker-icon,.leaflet-control-attribution,#atlasAdmin,#mapAdmin,.admin-x,.is-sample,.vk-admin-tools,.vkig-queue,[data-private]';
let timer, generation=0, active=0, status;
function options(code){
 return languages.map(([key,title])=>`<option value="${key}" ${code===key?'selected':''}>${title}</option>`).join('');
}
function updateControls(){
 document.documentElement.lang=lang;
 document.querySelectorAll('[data-lang]').forEach(b=>{
   b.classList.toggle('on',b.dataset.lang===lang);
   b.setAttribute('aria-pressed',String(b.dataset.lang===lang));
 });
 document.querySelectorAll('[data-language]').forEach(select=>{
  select.value=lang;
  if(select.classList.contains('vk-code'))for(const [i,o] of Array.from(select.options).entries())o.textContent=o.selected?lang.toUpperCase():languages[i][1];
 });
}
function change(code){
 if(!valid(code)||lang===code)return;
 lang=code; generation++; pending.clear();failed.clear();
 try{localStorage.setItem('vk_lang',lang);}catch{}
 updateControls();
 document.dispatchEvent(new CustomEvent('vk-language',{detail:lang}));
 scan(document.body);scan(document.querySelector('title'));
 progress();
}
function progress(){
 if(!status)return;
 status.hidden=lang==='sq'||(!pending.size&&!active&&!failed.size);
 status.disabled=!failed.size;
 status.textContent=local(failed.size?'Përkthim i pjesshëm · Provo përsëri':'Po përkthehet…');
}
let flush;
function remember(text,translated){
 cache.set(lang+'|'+text,translated);
 clearTimeout(flush);flush=setTimeout(()=>{try{
   const data=JSON.stringify(Object.fromEntries(cache));
   if(data.length<900000)sessionStorage.setItem('vk_translations',data);
 }catch{}},350);
}
function translateNode(node,attr=''){
 const el=attr?node:node.parentElement;
 if(!el||el.closest(exclude))return;
 if(!attr&&el.matches('[data-name] > span'))return;
 const get=()=>attr?node.getAttribute(attr):node.nodeValue;
 window.VKCopy?.beforeTranslation(node,attr);
 const value=get();
 if(!value||(!original.get(node)?.[attr]&&!/[a-zëç]/i.test(value)))return;
 const state=original.get(node)||{};
 let record=state[attr];
 if(!record || record.last!==value){
   record=state[attr]={source:value,last:value};
   original.set(node,state);
 }
 const key=record.source.trim();
 const put=res=>{
   if(!node.isConnected||el.closest(exclude)||get()!==record.last||state[attr]!==record)return;
   const next=record.source.replace(key,()=>res);
   if(next===record.last)return;
   record.last=next;
   if(attr)node.setAttribute(attr,next);else node.nodeValue=next;
 };
 if(lang==='sq'||el.closest('[hidden]')){put(key);return;}
 if(!key||/^(@|https?:|www\.|#\w|[\w.-]+@)|^(Vithkuqi?(_+)?|Instagram|Facebook|TikTok|YouTube|Google|Open-Meteo|OSM|ASIG)( ↗)?$/i.test(key))return;
 const known=local(key)||cache.get(lang+'|'+key);
 if(known){put(known);return;}
 put(key);
 if(failed.has(key))return;
 const tasks=pending.get(key)||[];
 if(el.closest("#modal.open,#cinema.open,.menu.open"))tasks.urgent=true;
 tasks.push(put);pending.set(key,tasks);
 clearTimeout(timer);timer=setTimeout(pump,45);
}
function scan(el){
 if(!el)return;
 if(el.nodeType===3)return translateNode(el);
 if(el.nodeType!==1||el.closest(exclude))return;
 const walk=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);
 while(walk.nextNode())translateNode(walk.currentNode);
 const attrs=['placeholder','aria-label','alt','title'];
 for(const n of [el,...el.querySelectorAll('[placeholder],[aria-label],[alt],[title]')]){
   for(const attr of attrs)if(n.hasAttribute(attr))translateNode(n,attr);
 }
}
async function request(items,code){
 const lines=items.map(s=>s.replace(/\s+/g,' '));
 const query=new URLSearchParams({client:'gtx',sl:'sq',tl:code,dt:'t',q:lines.join('\n')});
 const response=await fetch('https://translate.googleapis.com/translate_a/single?'+query,{
   credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(12000)
 });
 if(!response.ok)throw Error('translation unavailable');
 const data=await response.json();
 const text=data[0].map(row=>row[0]||'').join('').trim();
 if(!text)throw Error('empty');
 if(items.length===1)return [text];
 const results=text.split(/\n+/).map(s=>s.trim());
 if(results.length===items.length&&results.every(Boolean))return results;
 const n=Math.ceil(items.length/2);
 return [...await request(items.slice(0,n),code),...await request(items.slice(n),code)];
}
async function batch(keys,code,version){
 active++;progress();
 try{
   let results;
   if(keys.length===1 && (keys[0].length>1100 || keys[0].includes('\n'))){
     const pieces=keys[0].split(/(\n+)/);
     for(let i=0;i<pieces.length;i+=2){
       const parts=pieces[i].match(/.{1,1050}(?:\s+|$)|.{1,1050}/g)||[];
       const strings=[];
       for(const part of parts){
         if(version!==generation)return;
         if(part.trim())strings.push((await request([part],code))[0]);
       }
       pieces[i]=strings.join(' ');
     }
     results=[pieces.join('')];
   }else results=await request(keys,code);
   if(version!==generation)return;
   keys.forEach((key,i)=>{
     remember(key,results[i]);
     const updates=pending.get(key)||[];
     pending.delete(key);
     updates.forEach(fn=>fn(results[i]));
   });
 }catch{
   if(version===generation)for(const key of keys){failed.add(key);pending.delete(key);}
 }finally{
   active--;progress();pump();
 }
}
function pump(){
 while(active<3){
   const keys=[];let size=0;
   const entries=Array.from(pending).filter(([,tasks])=>!tasks.busy).sort((a,b)=>Number(!!b[1].urgent)-Number(!!a[1].urgent));
   for(const [key,tasks] of entries){
     if(keys.length&&(size+key.length>1100||key.includes('\n')||keys.length===32))break;
     tasks.busy=true;keys.push(key);size+=key.length;
     if(key.includes('\n'))break;
   }
   if(!keys.length)break;
   batch(keys,lang,generation);
 }
}
function init(){
 try{Object.entries(JSON.parse(sessionStorage.getItem('vk_translations')||'{}')).forEach(([k,v])=>cache.set(k,v));}catch{}
 const row=document.querySelector('#langRow');
 if(row)row.innerHTML=languages.map(([key,title])=>`<button type="button" data-lang="${key}"><b>${key.toUpperCase()}</b>${title}</button>`).join('');
 for(const select of document.querySelectorAll('[data-language]'))select.innerHTML=options(lang);
 status=document.createElement('button');status.type='button';status.id='translationState';
 status.hidden=true;status.translate=false;status.setAttribute('aria-live','polite');document.body.append(status);
 status.onclick=()=>{failed.clear();scan(document.body);progress();};
 addEventListener('online',()=>{if(failed.size)status.click();});
 document.addEventListener('click',e=>{const b=e.target.closest('[data-lang]');if(b)change(b.dataset.lang);});
 document.addEventListener('change',e=>{if(e.target.matches('[data-language]'))change(e.target.value);});
 updateControls();
 new MutationObserver(events=>{
  if(lang==='sq')return;
  for(const e of events){
   if(e.type==='attributes'){
     if(e.attributeName==='hidden'){if(!e.target.hidden)scan(e.target);}
     else translateNode(e.target,e.attributeName);
   }else if(e.type==='characterData')translateNode(e.target);
   else for(const n of e.addedNodes)if(n.isConnected)scan(n);
  }
 }).observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['hidden','placeholder','title','alt','aria-label']});
 if(lang!=='sq'){scan(document.body);scan(document.querySelector('title'));}
}
window.VKLanguage={languages,options,change,current:()=>lang};
document.addEventListener('DOMContentLoaded',init,{once:true});
})();
