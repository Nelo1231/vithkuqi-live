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
Përkthim i pjesshëm · Provo sërish|Partial translation · Retry|Μερική μετάφραση · Επανάληψη|Неполный перевод · Повторить|Traducere parțială · Reîncearcă|Частичен превод · Опитай пак|Делимичан превод · Покушај поново|Traduzione parziale · Riprova|Teilübersetzung · Erneut versuchen|Traduction partielle · Réessayer`;
const words=new Map(terms.split('\n').map(line=>{const row=line.split('|');return [row[0],row]}));
const local=s=>{
 const index=languages.findIndex(([c])=>c===lang);
 if(s.startsWith('🖼 '))return words.has(s.slice(3))?'🖼 '+words.get(s.slice(3))[index]:null;
 return words.get(s)?.[index]??(lang==='en'?inEnglish(s):undefined);
};
// Anglishtja e plotë e ndërfaqes (gjuha-en.js) ngarkohet kur zgjidhet; deri atëherë asgjë nuk i dërgohet përkthyesit.
let english=null,loading=null;
const inEnglish=s=>{
 if(!english)return;
 if(english.words.has(s))return english.words.get(s);
 // "03 — Materiale": numrin e vendos app.js, ndonjëherë pasi teksti është përkthyer.
 const [,number,name]=/^(\d\d — )(.+)$/.exec(s)||[];
 if(name)return number+(english.words.get(name)||name);
 for(const [rule,text] of english.rules)if(rule.test(s))return s.replace(rule,text);
};
function loadEnglish(){
 const src=document.querySelector('[data-language][data-skedare]')?.dataset.skedare;
 if(lang!=='en'||english||loading||!src)return;
 const el=document.createElement('script');loading=el;el.src=src;
 el.onload=el.onerror=()=>{
  english=window.VKEnglish||null;loading=null;if(!english)el.remove();
  for(const [key,tasks] of [...pending]){const text=lang==='en'&&local(key);if(text){pending.delete(key);tasks.forEach(put=>put(text));}}
  pump();progress();
 };
 document.head.append(el);
}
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
 updateControls();loadEnglish();
 document.dispatchEvent(new CustomEvent('vk-language',{detail:lang}));
 scan(document.body);scan(document.querySelector('title'));
 progress();
}
function progress(){
 if(!status)return;
 status.hidden=lang==='sq'||(!pending.size&&!active&&!failed.size);
 status.disabled=!failed.size;
 status.textContent=local(failed.size?'Përkthim i pjesshëm · Provo sërish':'Po përkthehet…');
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
 if(loading&&lang==='en')return;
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
 updateControls();loadEnglish();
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
