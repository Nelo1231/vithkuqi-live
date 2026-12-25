/* =========================================================
   VITHKUQI___ — Paneli i fshehur i adminit
   Hyrja: prek 5 herë "©" në fund të faqes, ose Ctrl+Shift+A, ose shto #admin te linku.
   ========================================================= */
(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const V = window.VK; const esc = V.esc;
const root = $('#admin');
let noteBox = null, closedVault = '';
const ADMIN_NAME='Minuel Çollaku';

/* ---------- Skemat ---------- */
const SCHED_FIELD = ['publishAt', '🗓️ Skedulo publikimin për më vonë (opsionale — lëre bosh për publikim të menjëhershëm)', 'datetime-local'];
const VISIBLE = ['Publikuar', 'Fshehur', 'Së shpejti'];
const VISIBILITY_FIELD = ['visibility', 'Dukshmëria', 'select', 0, VISIBLE];
const VISIBILITY_NOTE = '<p class="fine">Pas “Ruaj & Publiko”, përmbajtja e fshehur kalon në depon private, kur tokeni e hap edhe atë. “Së shpejti” tregon vetëm titullin. Kopjet e shkarkuara, lidhjet e jashtme dhe historiku i mëparshëm i GitHub mbeten jashtë kontrollit të faqes.</p>';
const SCHEMA = {
  daily:{label:'Postimet e ditës',icon:'◉',title:'title',fields:[
    ['title','Titulli','text',1],['kind','Lloji','select',0,['Lajm','Thirrje','Njoftim']],['date','Data','date',1],
    ['body','Përmbajtja','longtext'],['format','Në arkiv · Auto zgjedh sipas skedarit','select',0,['Auto','Foto','Video','Reel']],
    ['image','Foto ose kopertinë e videos','image'],['photos','Foto të tjera të këtij postimi','list'],['video','Video ose Reel · MP4 deri në 25 MB','video'],
    ['attachment','Dokument publik · PDF deri në 8 MB','attachment'],
    ['instagramUrl','Postimi në Instagram (opsional) · instagram.com/p/… ose /reel/…','url'],
    ['pinned','Mbaje në krye','check'],VISIBILITY_FIELD,SCHED_FIELD]},
  music:{label:'Muzika',icon:'♫',title:'title',fields:[
    ['title','Titulli','text',1],['artist','Interpretuesi','text'],['year','Viti','text'],['description','Përshkrimi','textarea'],
    ['audio','Audio · MP3, M4A, WAV ose OGG','audio'],['video','Video · MP4','video'],['cover','Kopertina','image'],VISIBILITY_FIELD]},
  covers:{label:'Kopertina e ballinës',icon:'▧',title:'title',fields:[
    ['title','Përshkrimi i fotografisë','text'],['image','Foto e kopertinës · JPG, PNG ose WebP','image',1],
    ['iconFit','Shfaq ikonën të plotë, pa prerje','check'],
    ['focus','Pozicioni i subjektit','select',0,['Automatike','Qendër','Majtas','Djathtas','Lart','Poshtë','Personalizuar']],
    ['theme','Festa','select',0,['Automatike','Pa festë','Krishtlindje','Viti i Ri','Theofania','Festë e fshatit']]
  ]},
  museumRooms:{label:'Dhomat e muzeut',icon:'⌂',title:'name',fields:[
    ['name','Emri i dhomës','text',1],['kind','Koleksioni i dhomës','select',0,['auto','Ikona e afreske','Libra','Kostume','Dokumente historike','Fotografi','Objekte']],
    ['description','Përshkrimi','textarea']]},
  museum:{label:'Muzeu dhe dëshmitë',icon:'◇',title:'title',fields:[VISIBILITY_FIELD,
    ['title','Titulli','text',1],['category','Koleksioni','select',1,['Objekte','Kostume','Ikonostase','Ikona e afreske','Libra','Monedha','Dorëshkrime','Dokumente historike','Foto historike','Histori gojore']],
    ['inventoryNo','Numri i inventarit (opsional)','text'],['exhibition','Emri i ekspozitës ose i sallës (opsional)','exhibition'],
    ['year','Viti i objektit ose i ngjarjes','text'],['place','Vendi ose lagjja','place'],['source','Dëshmia ose autori','text'],
    ['body','Historiku i shkurtër ose transkriptimi','longtext'],['image','Foto ose skanim','image'],
    ['imageBack','Pamja nga pas · opsionale për muzeun 3D','image'],
    ['roomId','Dhoma e muzeut','room'],
    ['gallerySlot','Vendosja në muzeun 3D','gallerySlot'],['audio','Zëri i dëshmitarit · me pëlqimin e tij','audio'],SCHED_FIELD]},
  words:{label:'Fjalori',icon:'Aa',title:'title',fields:[VISIBILITY_FIELD,
    ['title','Fjalë ose shprehje','text',1],['body','Kuptimi','textarea',1],['example','Shembulli në përdorim','text'],['origin','Prejardhja e dokumentuar','text'],['place','Vendi ose lagjja','place'],['source','Dëshmia','text'],['audio','Shqiptimi · me leje','audio']]},
  diaspora:{label:'Diaspora',icon:'◎',title:'title',fields:[VISIBILITY_FIELD,
    ['title','Personi ose shoqata','text',1],['city','Qyteti','text',1],['country','Shteti','text',1],['lat','Gjerësia gjeografike e qytetit','coordinate',1],['lon','Gjatësia gjeografike e qytetit','coordinate',1],
    ['year','Viti ose periudha','text'],['body','Historia dhe kontributi','longtext'],['place','Lidhja me Vithkuqin','place'],['figure','Figura e lidhur','person'],['source','Burimi','text']]},
  events:{label:'Vithkuqi në kohë',icon:'◷',title:'title',fields:[VISIBILITY_FIELD,
    ['title','Ngjarja','text',1],['year','Viti · me minus për vitet para erës sonë','number',1],['endYear','Viti i fundit, kur është periudhë','number'],['period','Data siç shfaqet, p.sh. 13 korrik 1828','text',1],
    ['kind','Lloji','select',0,['Kisha dhe manastire','Figura','Shkrimi dhe librat','Fshati']],['quote','Citimi, fjalë për fjalë nga burimi','textarea',1],['source','Burimi','record',1],['more','Burim i dytë, kur datimet ndryshojnë','record'],['note','Shënim i shkurtër','text'],
    ['place','Vendi në hartë · vetëm kur e thotë burimi','place'],['figure','Figura e lidhur','person'],['book','Libri i lidhur','bookref'],['image','Foto','image'],['imageNote','Përshkrimi i fotos','text'],SCHED_FIELD]},
  links:{label:'Lidhjet e arkivit',icon:'↗',title:'title',fields:[VISIBILITY_FIELD,
    ['title','Përshkrimi i lidhjes','text',1],['place','Vendi ose lagjja','place',1],['subject','Materiali','subject',1],['year','Viti historik, nëse dihet','text'],['source','Burimi','text']]},

  news: { label: 'Lajme', icon: '📰', title: 'title', fields: [
    VISIBILITY_FIELD,
    ['title', 'Titulli', 'text', 1], ['category', 'Kategoria', 'text'], ['date', 'Data', 'date'], SCHED_FIELD,
    ['summary', 'Përmbledhja', 'textarea'], ['body', 'Teksti i plotë', 'longtext'], ['image', 'Foto', 'image'],
    ['featured', 'Lajm kryesor (del i madh)', 'check'], ['breaking', 'Etiketa “E fundit”', 'check']] },
  media: { label: 'Foto & Video', icon: '🎞️', title: 'title', fields: [VISIBILITY_FIELD,
    ['type', 'Lloji', 'select', 0, ['photo', 'video']], ['title', 'Titulli', 'text', 1], ['date', 'Data', 'date'], SCHED_FIELD,
    ['src', 'Foto / Video (ngarko, ose ngjit link YouTube / MP4)', 'media'], ['thumb', 'Kopertina e videos (opsionale)', 'image'],
    ['caption', 'Përshkrimi', 'textarea']] },
  articles: { label: 'Artikuj', icon: '✍️', title: 'title', fields: [VISIBILITY_FIELD,
    ['title', 'Titulli', 'text', 1], ['author', 'Autori', 'text'], ['date', 'Data', 'date'], SCHED_FIELD, ['cover', 'Kopertina', 'image'],
    ['excerpt', 'Hyrja e shkurtër', 'textarea'], ['body', 'Teksti', 'longtext'], ['attachments','Foto dhe video · MP4, WebM ose YouTube','list'], ['tags', 'Etiketa (me presje)', 'text']] },
  churches: { label: 'Kishat 3D', icon: '⛪', title: 'name', fields: [VISIBILITY_FIELD,
    ['name', 'Emri i kishës / monumentit', 'text', 1], ['year', 'Viti / shekulli', 'text'], SCHED_FIELD, ['cover', 'Foto kopertine', 'image'],
    ['short', 'Përshkrim i shkurtër (në kartë)', 'textarea'], ['description', 'Historia', 'longtext'],
    ['html', 'Prezantimi 3D (skedari .html)', 'html'], ['link', 'ose link i prezantimit (nëse është i hostuar diku tjetër)', 'url']] },
  materials: { label: 'Postera & Fletëpalosje', icon: '📄', title: 'title', fields: [VISIBILITY_FIELD,
    ['title', 'Titulli', 'text', 1], ['kind', 'Lloji', 'select', 0, ['Fletëpalosje', 'Poster', 'Tjetër']],
    ['topic', 'Tema e përbashkët (p.sh. apostujt-pjeter-pavel; e njëjtë për posterin dhe broshurën)', 'text'],
    ['about', 'Për kë / çfarë (p.sh. Kisha e Shën Pjetrit, Shën Nikodhimi)', 'text'], ['date', 'Data', 'date'], SCHED_FIELD,
    ['pdf', 'Skedari PDF', 'pdf'], ['cover', 'Kopertina (krijohet vetë nga faqja e parë e PDF-së)', 'image'],
    ['description', 'Përshkrim i shkurtër', 'textarea']] },
  figures: { label: 'Figurat e shquara', icon: '🕯️', title: 'name', fields: [VISIBILITY_FIELD,
    ['name', 'Emri', 'text', 1], ['category', 'Kategoria', 'select', 0, ['Shenjtor', 'Rilindas', 'Klerik', 'Mësues', 'Artist', 'Art & Kulturë', 'Filantrop', 'Studiues', 'Diaspora', 'Arkitekt', 'Atdhetar', 'Dijetar', 'Tjetër']],
    ['born', 'Lindur (viti)', 'text'], ['died', 'Vdekur (viti)', 'text'], ['role', 'Roli / titulli', 'text'], SCHED_FIELD, ['portrait', 'Portreti', 'image'],
    ['short', 'Përshkrim i shkurtër', 'textarea'], ['bio', 'Biografia', 'longtext'], ['quote', 'Citim (opsional)', 'textarea'], ['legacy', 'Trashëgimia', 'textarea']] },
  books: { label: 'Libra', icon: '📚', title: 'title', fields: [
    VISIBILITY_FIELD, ['roomId','Dhoma e muzeut','room'],
    ['title', 'Titulli', 'text', 1], ['author', 'Autori', 'text'], ['year', 'Viti', 'text'], SCHED_FIELD, ['pdf','Libri i skanuar (PDF)','pdf'], ['cover', 'Kopertina', 'image'],
    ['description', 'Përshkrimi', 'longtext'], ['link', 'Link për lexim / shkarkim (PDF, Drive…)', 'url']] },
  forum: { label: 'Forum & Debate', icon: '💬', title: 'title', fields: [
    VISIBILITY_FIELD, ['type', 'Lloji', 'select', 0, ['forum', 'pyetje', 'debat', 'thirrje']], ['title', 'Titulli', 'text', 1], ['author', 'Autori', 'text'],
    ['date', 'Data', 'date'], SCHED_FIELD, ['body', 'Teksti', 'longtext'], ['pinned', 'Ngjite lart (📌)', 'check'],
    ['yes', 'Vota PRO (debat)', 'number'], ['no', 'Vota KUNDËR (debat)', 'number']] },
  investments: { label: 'Investime', icon: '📈', title: 'title', fields: [VISIBILITY_FIELD,
    ['title', 'Titulli i projektit', 'text', 1], ['category', 'Kategoria', 'text'], ['status', 'Statusi', 'select', 0, ['Aktive', 'Në pritje', 'Përfunduar']],
    SCHED_FIELD, ['description', 'Përshkrimi / thirrja', 'longtext'], ['goal', 'Objektivi (shuma)', 'number'], ['raised', 'Mbledhur deri tani', 'number'],
    ['image', 'Foto', 'image'], ['contact', 'Kontakti për kontribut (link ose email)', 'text']] },
  ledger: { label: 'Pasqyra financiare', icon: '🧾', title: 'description', fields: [VISIBILITY_FIELD,
    ['date', 'Data', 'date'], ['project', 'Projekti', 'text', 1], ['description', 'Përshkrimi', 'text'],
    ['amount', 'Shuma (+ hyrje, − shpenzim)', 'number']] },
  promos: { label: 'Promovime', icon: '⭐', title: 'name', fields: [VISIBILITY_FIELD,
    ['name', 'Emri', 'text', 1], ['category', 'Kategoria', 'text'], SCHED_FIELD, ['description', 'Përshkrimi', 'textarea'],
    ['image', 'Foto', 'image'], ['link', 'Link (Instagram, faqe…)', 'url'], ['phone', 'Telefoni', 'text']] }
};
const SECTION_SETTINGS = [
  ['koha','Koha dhe kujtesa'],['krahaso','Krahasimi i fotografive'],
  ['lajme','Arkivi · Lajme, foto dhe video'],['artikuj','Libra dhe artikuj'],
  ['kishat','Kishat 3D'],['materiale','Postera dhe broshura'],['alfabeti','Alfabeti'],
  ['figurat','Figurat e shquara'],['sot','Postimet e ditës'],['muzika','Muzika'],
  ['fjalori','Fjalori'],['diaspora','Diaspora'],['investime','Investimet'],['promovim','Promovimet']
];
const SETTINGS = [
  ...SECTION_SETTINGS.map(([id,label])=>['section_'+id,label,'select',0,['Automatik','Publikuar','Fshehur','Së shpejti']]),
  ['museumStatus','Muzeu digjital','select',0,VISIBLE], ['forumStatus','Forumi','select',0,['Fshehur','Publikuar','Së shpejti']],
  ['logo', 'Foto e profilit / logo (del lart majtas dhe në skedë)', 'image'],
  ['siteName', 'Emri i faqes', 'text'], ['heroSub', 'Teksti nën titullin kryesor', 'textarea'],
  ['hideHolidayIcons', 'Fshih simbolet automatike të festave në ballinë', 'check'],
  ['footer', 'Teksti në fund', 'textarea'], ['instagram', 'Linku i Instagramit', 'url'],
  ['tiktok','Linku i TikTok','url'], ['youtube','Linku i YouTube','url'],
  ['publicSite','Adresa publike kanonike (https://vithkuqi.com/)','url'],
  ['email', 'Email kontakti', 'text'], ['phone', 'Telefon kontakti', 'text'], ['followers', 'Numri i ndjekësve', 'number'], ['currency', 'Monedha', 'text'],
  ['visitorPosts', 'Lejo vizitorët të shkruajnë tema/komente në forum (si parazgjedhje: JO, vetëm admini)', 'check']
];

/* ---------- Fjalëkalimi & sesioni ---------- */
async function sha(s) {
  try { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('vk::' + s)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); }
  catch { let h = 5381; for (const c of 'vk::' + s) h = (h * 33 ^ c.charCodeAt(0)) >>> 0; return 'f' + h.toString(16); }
}
let liveVerified=false,activeSessionId='',resumeTask=null,resumeProblem='';
const isIn = () => { if(PUBLIC)return liveVerified;try { return sessionStorage.getItem('vk_admin') === '1'; } catch { return false; } };
const setIn = v => { if(PUBLIC)liveVerified=!!v;try { v ? sessionStorage.setItem('vk_admin', '1') : sessionStorage.removeItem('vk_admin'); } catch {} document.body.classList.toggle('is-admin', v); V.renderAll(); };
const lsGet = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
/* Faqja live (GitHub Pages): hyrja bëhet me tokenin e GitHub-it për depon live, jo me fjalëkalimin lokal. */
const PUBLIC = !!document.querySelector('meta[name="vk-public"][content="yes"]');
const LIVE = { owner: 'Nelo1231', repo: 'vithkuqi-live', branch: 'main' };
const TOK_KEY = 'vk_live_token';
let liveSha = '',liveStamp='', depot = null;

/* ---------- Stilet ---------- */
const css = document.createElement('style');
css.textContent = `
.admin{position:fixed;inset:0;z-index:400;background:var(--bg);display:none;font-size:15px}
.admin.open{display:flex;animation:admIn .5s var(--ease)}
body:not(.is-admin) #adminEntry{display:none!important}
#vkCoverArrows[hidden],body:not(.is-admin) #vkCoverArrows,body:not(.front) #vkCoverArrows{display:none!important}
#vkCoverArrows{position:absolute;z-index:90;right:clamp(12px,3vw,34px);top:clamp(94px,18vh,175px);padding:9px;border:1px solid var(--line2,var(--vk-remap-9bbbd0,#9bbbd0));border-radius:18px;background:var(--vk-remap-0b2238-d9,rgba(11,34,56,.85));box-shadow:0 8px 26px #0005;backdrop-filter:blur(12px);color:var(--vk-remap-f2f8ff,#f2f8ff);display:grid;gap:6px;pointer-events:auto}
.vk-cover-cross{display:grid;grid-template:repeat(3,32px)/repeat(3,32px);gap:4px}
#vkCoverArrows button{margin:0;padding:0;min-width:0;min-height:0;background:var(--vk-remap-d5ecff-29,rgba(213,236,255,.16));border:1px solid var(--vk-remap-a7c6df-88,#a7c6df88);color:var(--vk-remap-f2f8ff,#f2f8ff);border-radius:9px;font:700 22px/1 system-ui;cursor:pointer;touch-action:manipulation}
#vkCoverArrows button:active{background:var(--vk-remap-bddfff,#bddfff);color:var(--vk-remap-122d49,#122d49)}
#vkCoverArrows [data-cover-act="up"]{grid-area:1/2}#vkCoverArrows [data-cover-act="left"]{grid-area:2/1}#vkCoverArrows [data-cover-act="reset"]{grid-area:2/2}#vkCoverArrows [data-cover-act="right"]{grid-area:2/3}#vkCoverArrows [data-cover-act="down"]{grid-area:3/2}
.vk-cover-zoom{display:flex;align-items:center;justify-content:space-between;gap:4px}
.vk-cover-zoom button{width:32px;height:28px}.vk-cover-zoom output{font:600 11px system-ui}#vkCoverArrows small{font:600 9px system-ui;text-align:center}
#vkAdminBar[hidden]{display:none!important}
#vkAdminBar{position:fixed;z-index:370;left:50%;bottom:max(14px,env(safe-area-inset-bottom));transform:translateX(-50%);width:max-content;max-width:calc(100% - 22px);display:flex;flex-wrap:wrap;gap:7px;align-items:center;padding:8px;border:1px solid var(--vk-remap-a3b990-66,#a3b99066);border-radius:22px;background:var(--vk-remap-112320-ed,#112320ed);box-shadow:0 12px 40px #0006;backdrop-filter:blur(16px);color:var(--vk-remap-f5f8ed,#f5f8ed)}
#vkAdminBar strong{padding:0 7px;font-size:12px;color:var(--vk-remap-d7f5b1,#d7f5b1)}
#vkAdminBar button{font:600 12px/1.25 var(--sans);border:1px solid #ffffff28;border-radius:14px;padding:9px 10px;background:#ffffff10;color:inherit;white-space:nowrap}
#vkAdminBar button[data-act="pub"]{background:var(--vk-remap-c8ed85,#c8ed85);color:var(--vk-remap-133020,#133020);border-color:transparent}
@media(max-width:570px){#vkAdminBar{justify-content:center;bottom:max(9px,env(safe-area-inset-bottom))}#vkAdminBar strong{flex-basis:100%;text-align:center}#vkAdminBar button{padding:7px 9px}}
@keyframes admIn{from{opacity:0;transform:scale(.98)}}
.adm-login{margin:auto;width:min(400px,calc(100% - 32px));display:grid;gap:14px;text-align:center}
.adm-login h2{font-family:var(--serif);font-size:40px;font-weight:600;line-height:1}
.adm-login p{color:var(--mute)}
.adm-side{width:250px;flex:none;border-right:1px solid var(--line);padding:18px 12px;display:flex;flex-direction:column;gap:4px;overflow:auto;background:var(--bg2)}
.adm-side h3{font-family:var(--serif);font-size:24px;padding:4px 10px 14px}
.adm-side button{display:flex;align-items:center;gap:10px;padding:11px 12px;border-radius:12px;font-weight:600;text-align:left;color:var(--mute);transition:all .3s}
.adm-side button:hover{background:var(--bg3);color:var(--text)}
.adm-side button.on{background:var(--text);color:var(--bg)}
.adm-side .sp{flex:1}
.adm-side small{margin-left:auto;font-size:12px;opacity:.7}
.adm-side .adm-pub{background:var(--ember);color:#fff;justify-content:center;margin:6px 0;font-weight:800}
.adm-side .adm-pub:hover{background:var(--ember);color:#fff;filter:brightness(1.1)}
.adm-side .adm-pub.busy{animation:pubPulse 1s infinite}
@keyframes pubPulse{50%{opacity:.6}}
.adm-main{flex:1;overflow:auto;padding:24px clamp(16px,3vw,40px) 80px;min-width:0}
.adm-bar{display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between;margin-bottom:20px}
.adm-bar h2{font-family:var(--serif);font-size:clamp(28px,4vw,42px);font-weight:600}
.adm-list{display:grid;gap:8px;grid-template-columns:minmax(0,1fr)}
.adm-museum-find{display:flex;gap:12px;flex-wrap:wrap;align-items:center;margin:0 0 16px}
.adm-museum-find input{flex:1 1 275px;min-width:0;max-width:100%;padding:12px 16px;border:1px solid var(--line2);border-radius:16px;background:var(--bg3);color:var(--text)}
.adm-museum-find+.adm-list{grid-template-columns:minmax(0,1fr)}
.adm-museum-find+.adm-list span{overflow-wrap:anywhere}
.adm-museum-find+.adm-list .adm-row[hidden]{display:none}
.adm-row{display:flex;align-items:center;gap:14px;padding:10px 12px;border-radius:14px;border:1px solid var(--line);background:var(--card);transition:transform .3s var(--spring)}
.adm-row:hover{transform:translateX(4px);border-color:var(--line2)}
.adm-row img{width:56px;height:56px;border-radius:10px;object-fit:cover;flex:none;background:var(--bg3)}
.adm-row div{flex:1;min-width:0}
.adm-row b{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.adm-row span{font-size:12.5px;color:var(--mute)}
.adm-row button{width:38px;height:38px;border-radius:50%;border:1px solid var(--line2);flex:none}
.adm-list:has(.adm-cover){grid-template-columns:minmax(0,1fr)}
.adm-cover{display:grid;grid-template-columns:82px minmax(0,1fr) auto;gap:10px}
.adm-cover img{width:82px;height:56px}
.adm-cover span{overflow-wrap:anywhere}
.adm-cover .cover-acts{display:flex;gap:6px;justify-content:flex-end;flex-wrap:wrap}
.adm-cover button:disabled{opacity:.35;cursor:default}
.adm-form[data-covers] .adm-cover-stage{position:relative;flex:0 0 auto;width:100%;aspect-ratio:16/10;overflow:hidden;border-radius:17px;background:var(--bg3);border:1px solid var(--line2);cursor:grab;touch-action:none;user-select:none;margin-inline:auto}
.adm-form[data-covers] .adm-cover-stage[data-view=phone]{width:min(100%,235px);aspect-ratio:10/19}
.adm-form[data-covers] .adm-cover-stage[data-drag=true]{cursor:grabbing}
.adm-form[data-covers] .adm-cover-stage[data-full=true]{cursor:default;touch-action:pan-y}
.adm-form[data-covers] .adm-cover-stage img{display:block;position:absolute;max-width:none;max-height:none;width:100%;height:100%;border-radius:0;pointer-events:none;object-fit:cover}
.adm-form[data-covers] .adm-cover-stage img[hidden]{display:none!important}
.adm-cover-stage[data-empty=true]::after{content:'Ngarko një fotografi';position:absolute;inset:0;display:grid;place-items:center;color:var(--mute)}
.adm-cover-adjust{display:grid;gap:12px;padding:16px;border:1px solid var(--line2);border-radius:18px;background:var(--card);min-width:0}
.adm-cover-toolbar{display:flex;gap:10px;align-items:center;justify-content:space-between;flex-wrap:wrap}
.adm-cover-views,.adm-cover-buttons{display:flex;gap:8px;flex-wrap:wrap}
.adm-cover-views button{padding:9px 12px;border:1px solid var(--line2);border-radius:14px;font-weight:700;min-height:42px}
.adm-cover-views button[aria-pressed=true]{background:color-mix(in srgb,var(--ember) 16%,var(--bg3));border-color:var(--ember);color:var(--text)}
.adm-cover-ranges{display:grid;gap:10px}
.adm-form[data-covers] .adm-cover-ranges label{display:grid;grid-template-columns:1fr auto;gap:4px 12px;align-items:center}
.adm-cover-ranges output{font-variant-numeric:tabular-nums;color:var(--ember)}
.adm-form[data-covers] .adm-cover-ranges input{grid-column:1/-1;width:100%;min-width:0;min-height:32px;padding:0;accent-color:var(--ember);cursor:ew-resize}
.adm-cover-adjust [data-cover-status]{font-weight:700;color:var(--text)}
.adm-cover-adjust button:disabled,.adm-cover-adjust input:disabled{opacity:.55;cursor:default}
.adm-form[data-covers] label,.adm-form[data-covers] select{min-width:0;max-width:100%}
@media(max-width:660px){
  .adm-cover{grid-template-columns:82px minmax(0,1fr)}
  .adm-cover .cover-acts{grid-column:1/-1}
}
.adm-row button:hover{background:var(--ember);color:#fff}
.adm-edit{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.1fr);gap:28px;align-items:start}
.adm-edit.nopv{grid-template-columns:minmax(0,820px)}
.adm-form{display:grid;gap:16px;min-width:0}
.adm-form label{display:grid;gap:6px;font-weight:700;font-size:13.5px}
.adm-form label.chk{display:flex;align-items:center;gap:10px}
.adm-form label.chk input{width:22px;height:22px;accent-color:var(--ember)}
.adm-form textarea.long{min-height:200px}
.adm-img{display:flex;gap:12px;align-items:center;flex-wrap:wrap}
.adm-img audio{max-width:100%}
.adm-img[data-imgfield="video"] video{width:min(100%,320px);height:auto;object-fit:contain}
.adm-img img,.adm-img video{width:120px;height:90px;object-fit:cover;border-radius:12px;background:var(--bg3)}
.adm-img .btn{cursor:pointer}
.adm-img input[type=file]{display:none}
.adm-img input[type=text]{flex:1;min-width:180px}
.adm-actions{display:flex;gap:10px;flex-wrap:wrap;position:sticky;bottom:-80px;padding:14px 0 max(14px,env(safe-area-inset-bottom));background:linear-gradient(transparent,var(--bg) 30%);z-index:2}
.adm-pv{position:sticky;top:0;max-height:calc(100svh - 48px);overflow:auto;border-radius:22px;border:1px solid var(--line2);background:var(--bg);box-shadow:0 30px 60px -30px rgba(0,0,0,.4)}
.adm-pv__bar{position:sticky;top:0;z-index:3;display:flex;justify-content:space-between;align-items:center;gap:8px;padding:10px 16px;background:var(--glass);backdrop-filter:blur(10px);border-bottom:1px solid var(--line);font-size:12.5px;font-weight:700;color:var(--mute)}
.adm-pv__bar i{font-style:normal;color:var(--moss)}
.adm-pv__body{padding:0 clamp(14px,2.5vw,30px) 30px}
.adm-pv__body.cards{padding:24px;display:grid;justify-content:center}
.adm-pv__body.cards>*{width:min(380px,100%);opacity:1!important;transform:none!important}
.adm-pv__body .paper{margin:20px 0;opacity:1!important;transform:none!important}
.adm-pv__body .modal__hero{margin:0 calc(-1 * clamp(14px,2.5vw,30px)) 20px}
.adm-pv__body .modal__hero iframe{pointer-events:none}
.adm-pv [data-bind]{outline:1.5px dashed transparent;outline-offset:4px;border-radius:4px;transition:outline-color .2s;cursor:text}
.adm-pv [data-bind]:hover{outline-color:color-mix(in srgb,var(--ember) 60%,transparent)}
.adm-pv [data-bind]:focus{outline:2px solid var(--ember)}
.adm-pv .admin-x,.adm-pv [data-share],.adm-pv [data-print]{display:none!important}
.adm-tabs{display:none}
.adm-tabs .seg button.on{background:var(--text);color:var(--bg)}
.adm-li{display:grid;gap:8px;padding:14px;border-radius:16px;border:1px solid var(--line2);background:var(--bg2)}
.adm-li__head{display:flex;align-items:center;gap:6px}
.adm-li__head b{flex:1;font-size:13px;color:var(--mute)}
.adm-li__head button{width:32px;height:32px;border-radius:50%;border:1px solid var(--line2)}
.adm-li__head button:hover{background:var(--ember);color:#fff}
.adm-lst{display:grid;gap:10px}
.adm-card{padding:22px;border-radius:18px;border:1px solid var(--line);background:var(--card);display:grid;grid-template-columns:minmax(0,1fr);gap:12px;margin-bottom:16px;max-width:820px}
.adm-card h3{font-family:var(--serif);font-size:22px}
.adm-card p,.adm-card li{color:var(--mute);font-size:14.5px}
.adm-card ol{padding-left:20px;display:grid;gap:6px}
.adm-card code{background:var(--bg3);padding:2px 6px;border-radius:6px;color:var(--text)}
.adm-grid2{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.adm-thumbs{display:flex;gap:8px;flex-wrap:wrap}
.adm-thumbs img{width:84px;height:84px;object-fit:cover;border-radius:10px}
.admin,.adm-note{--gabim:#ffa38f}[data-theme="light"] :is(.admin,.adm-note){--gabim:#b3261e}
.adm-err{color:var(--gabim);font-weight:700;font-size:13.5px;line-height:1.45;margin:-8px 0 0;overflow-wrap:anywhere}
.adm-form [aria-invalid=true]:not([type=hidden]){border-color:var(--gabim)!important;outline-color:var(--gabim)}
.adm-kept{padding:12px 14px;border:1px solid var(--line2);border-radius:14px;background:var(--bg3);font-size:14px;line-height:1.5;color:var(--text)}
.adm-kept button{font-weight:700;text-decoration:underline;padding:4px}
.adm-open{font-style:normal;font-weight:700;color:var(--ember)}
#vkAdminNotes{position:fixed;z-index:590;left:50%;top:max(10px,env(safe-area-inset-top));transform:translateX(-50%);width:min(560px,calc(100% - 20px));display:grid;gap:8px}
.adm-col{flex:1;min-width:0;min-height:0;display:flex;flex-direction:column}
.adm-col #vkAdminNotes{position:static;transform:none;width:auto;flex:none;max-height:45%;overflow:auto;padding:12px clamp(12px,3vw,40px) 0}
.adm-col .adm-note{max-height:none;box-shadow:none}
.adm-note{display:grid;gap:10px;max-height:60dvh;overflow:auto;padding:14px 16px;border:1px solid var(--line2);border-radius:18px;background:var(--bg2);color:var(--text);box-shadow:0 20px 50px -14px rgba(0,0,0,.55);font-size:14.5px;line-height:1.5}
.adm-note p{margin:0;overflow-wrap:anywhere}
.adm-note div{display:flex;flex-wrap:wrap;gap:8px}
.adm-note button{min-height:44px;padding:9px 14px;border:1px solid var(--line2);border-radius:14px;font-weight:700}
.adm-note button:first-child:not(:only-child){background:var(--text);color:var(--bg);border-color:transparent}
@media(pointer:coarse){
  #vkAdminBar button,.adm-side button,.adm-login button,.adm-main :is(button,select,.btn,input:not([type=checkbox],[type=radio],[type=range],[type=color])):not(.adm-pv *),.adm-form label.chk{min-height:44px}
  .adm-main summary{padding-block:11px}
  .adm-row button,.adm-li__head button{width:44px;height:44px}
}
.adm-status{font-size:13px;font-weight:700}
.adm-status.ok{color:var(--moss)} .adm-status.err{color:var(--gabim)}
@media (max-width:1100px){
  .adm-edit{grid-template-columns:minmax(0,1fr)}
  .adm-tabs{display:flex;position:sticky;top:-24px;z-index:4;margin:-8px 0 14px;padding:8px 0;background:var(--bg)}
  .adm-edit[data-view="form"] .adm-pv{display:none}
  .adm-edit[data-view="pv"] .adm-form{display:none}
  .adm-pv{position:relative;max-height:none}
}
@media (max-width:820px){
  .admin.open{flex-direction:column}
  .adm-side{width:auto;flex-direction:row;overflow-x:auto;border-right:0;border-bottom:1px solid var(--line);padding:10px;gap:6px;scrollbar-width:none;flex:none}
  .adm-side h3,.adm-side .sp{display:none}
  .adm-side button{flex:none;white-space:nowrap;padding:9px 12px}
  .adm-side{scroll-padding-left:176px}
  .adm-side .adm-pub{margin:0;position:sticky;left:0;z-index:1}
  .adm-main{scroll-padding-bottom:130px}
  .adm-actions{gap:8px}
  .adm-actions .btn{padding:10px 16px;font-size:14px}
  .admin.tastiera :is(.adm-side,#vkAdminNotes){display:none}
  .admin.tastiera .adm-actions{flex-wrap:nowrap;overflow-x:auto}
  .admin.tastiera .adm-actions .btn{flex:none}
  .adm-side small{display:none}
  .adm-grid2{grid-template-columns:1fr}
}`;
document.head.append(css);

/* ---------- Hyrja e fshehur ---------- */
$('#secretMark').addEventListener('click', () => {entry='care';open();});
addEventListener('keydown', e => { if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'a') { e.preventDefault(); open(); } });
let entry='care';
$('#adminEntry')?.addEventListener('click',()=>{
  if($('#menu')?.classList.contains('open'))$('#burger').click();
  entry='care';open();
});
const checkHash = () => { if (['#admin','#admin-harta','#admin-muzeu','#admin-kopertina'].includes(location.hash)) { entry=location.hash==='#admin-kopertina'?'covers':location.hash==='#admin-harta'?'atlas':location.hash==='#admin-muzeu'?'museum':'care'; history.replaceState(null, '', location.pathname + location.search); open(); } };
addEventListener('hashchange', checkHash); setTimeout(checkHash, 300);
if (PUBLIC) {
  // Markimi i vjetër nuk jep qasje: qasja kthehet vetëm pas hapjes së sesionit të enkriptuar dhe verifikimit në GitHub.
  try { sessionStorage.removeItem('vk_admin'); localStorage.removeItem(TOK_KEY); } catch {}
} else if (isIn()) document.body.classList.add('is-admin');

function show() { root.classList.add('open'); root.setAttribute('aria-hidden', 'false'); document.body.classList.add('lock'); syncAdminBar(); seatNotes(); }
// Tastiera e telefonit nuk e mbulon butonin "Ruaj": paneli zë vetëm pjesën e dukshme të ekranit.
{
  const seen = window.visualViewport, fit = () => {
    const gap = innerHeight - seen.height - seen.offsetTop, on = seen.scale < 1.05 && gap > 120 && root.classList.contains('open');
    root.style.bottom = on ? gap + 'px' : ''; root.classList.toggle('tastiera', on);
    if (on && root.contains(document.activeElement)) document.activeElement.scrollIntoView({block:'nearest'});
  };
  seen?.addEventListener('resize', fit); seen?.addEventListener('scroll', fit);
}
function hide() { root.classList.remove('open'); root.setAttribute('aria-hidden', 'true'); document.body.classList.remove('lock'); root.innerHTML = ''; syncAdminBar(); seatNotes(); }
async function open() {
  if(PUBLIC&&!isIn()) await restoreLiveSession();
  if(isIn()){
    if(!document.body.classList.contains('is-admin')){document.body.classList.add('is-admin');V.renderAll();}
    panel(entry);
  }else if(PUBLIC&&resumeProblem){
    root.innerHTML='<div class="adm-login"><h2>Administrimi</h2><p>Sesioni yt është ruajtur, por verifikimi nuk u krye.</p><p role="alert"></p><button type="button" data-retry>Provo sërish</button><button type="button" data-new>Rilidh GitHub</button><button type="button" data-out>Dil nga admini</button><button type="button" data-x>Anulo</button></div>';
    root.querySelector('[role=alert]').textContent=resumeProblem;
    root.querySelector('[data-retry]').onclick=()=>open();
    root.querySelector('[data-new]').onclick=()=>liveLogin(true);
    root.querySelector('[data-out]').onclick=()=>logout();
    root.querySelector('[data-x]').onclick=hide;show();
  }else login();
}
function resetLiveState(){
  clearTimeout(autoT);autoPending=false;liveVerified=false;activeSessionId='';activeToken='';liveSha='';liveStamp='';depot=null;
  clearTimeout(unsavedT);unsavedT=0;unsaved.clear();attempt=null;offlineStop=false;notice();
  try{sessionStorage.removeItem('vk_admin');sessionStorage.removeItem('vk_posto')}catch{}
  document.body.classList.remove('is-admin');syncAdminBar();
}
async function logout(){
  await flushInlineCover().catch(()=>{});
  if(pubBusy){V.toast('Prit derisa të mbarojë publikimi.');return;}
  if(PUBLIC){
    if(unsavedT)await flushForms();
    try{await window.VKAdminVault?.endSession();}catch(e){V.toast('Sesioni nuk u mbyll. Provo sërish.');return;}
    resetLiveState();hide();location.reload();return;
  }
  clearTimeout(autoT);activeToken='';liveSha='';depot=null;
  setIn(false);hide();V.toast('Dole nga paneli');
}
let coverTimer=0,coverSaving=Promise.resolve();
function flushInlineCover(){if(coverTimer){clearTimeout(coverTimer);coverTimer=0;coverSaving=coverSaving.catch(()=>{}).then(()=>V.saveDB());}return coverSaving;}
function syncCoverControls(){
  const hero=$('#hero'),state=window.VKHomeCover?.state(),eligible=!!(hero&&state&&!state.full&&isIn()&&document.body.classList.contains('is-admin')&&document.body.classList.contains('front')&&!root.classList.contains('open'));
  let controls=$('#vkCoverArrows');
  if(!eligible){if(controls)controls.hidden=true;return;}
  if(!controls){
    controls=document.createElement('div');controls.id='vkCoverArrows';controls.setAttribute('role','group');controls.setAttribute('aria-label','Pozicioni i fotografisë');
    controls.innerHTML='<div class="vk-cover-cross"><button type="button" data-cover-act="up" aria-label="Lart">↑</button><button type="button" data-cover-act="left" aria-label="Majtas">←</button><button type="button" data-cover-act="reset" aria-label="Rikthe automatik" title="Rikthe automatik">⟳</button><button type="button" data-cover-act="right" aria-label="Djathtas">→</button><button type="button" data-cover-act="down" aria-label="Poshtë">↓</button></div><div class="vk-cover-zoom"><button type="button" data-cover-act="minus" aria-label="Zvogëlo">−</button><output aria-live="polite"></output><button type="button" data-cover-act="plus" aria-label="Zmadho">+</button></div><small>Ruaj &amp; Publiko</small>';
    controls.onclick=e=>{const act=e.target.closest('[data-cover-act]')?.dataset.coverAct;if(act&&isIn()&&document.body.classList.contains('is-admin')&&!pubBusy)adjustInlineCover(act);};hero.append(controls);
  }
  controls.hidden=false;controls.querySelector('output').value=Math.round(state.zoom)+'%';
}
function adjustInlineCover(act){
  const p=window.VKHomeCover?.state();if(!p||p.full||!p.source)return;
  const C=window.VKCoverPosition;
  let list=V.DB.covers||(V.DB.covers=[]),item=list.find(c=>!c.private&&!c.draft&&((p.itemId&&c.id===p.itemId)||c.image===p.source));
  if(!item){item={id:'cover-'+Date.now(),title:'Kopertina e ballinës',image:p.source};list.unshift(item);}
  let crop={focus:'Personalizuar',focusX:p.x,focusY:p.y,focusZoom:p.zoom};
  const b=C.geometry(p.w,p.h,p.nw,p.nh,p.zoom,p.x,p.y);
  if((['up','down'].includes(act)&&b?.overflowY<1)||(['left','right'].includes(act)&&b?.overflowX<1))crop.focusZoom=Math.min(200,p.zoom+10);
  if(act==='left')crop.focusX=Math.min(100,p.x+5);
  if(act==='right')crop.focusX=Math.max(0,p.x-5);
  if(act==='up')crop.focusY=Math.min(100,p.y+5);
  if(act==='down')crop.focusY=Math.max(0,p.y-5);
  if(act==='plus')crop.focusZoom=Math.min(200,p.zoom+10);
  if(act==='minus')crop.focusZoom=Math.max(100,p.zoom-10);
  if(act==='reset')crop={focus:''};
  for(const key of ['focus','focusX','focusY','focusZoom'])delete item[key];
  Object.assign(item,C.serialize(crop));V.DB._v=Date.now();window.VKHomeCover.apply(item);
  clearTimeout(coverTimer);coverTimer=setTimeout(()=>{flushInlineCover().catch(()=>V.toast('Nuk u ruajt pozicioni. Provo përsëri.'));},200);
}
addEventListener('vk-cover-ready',syncCoverControls);
window.VKPhotoPosition?.configure(()=>isIn()&&document.body.classList.contains('is-admin')&&!root.classList.contains('open')&&!pubBusy,()=>{
  clearTimeout(coverTimer);coverTimer=setTimeout(()=>{flushInlineCover().catch(()=>V.toast('Nuk u ruajt pozicioni. Provo përsëri.'));},200);
});
function syncAdminBar(){
  syncCoverControls();
  let bar=$('#vkAdminBar');
  if(!PUBLIC||!isIn()){if(bar)bar.hidden=true;return;}
  if(!bar){
    bar=document.createElement('nav');bar.id='vkAdminBar';bar.setAttribute('aria-label','Mjetet e administratorit');
    bar.innerHTML='<strong>'+ADMIN_NAME+'</strong><button data-act="panel">Paneli</button><button data-act="preview">Preview</button><button data-act="pub">Ruaj &amp; Publiko</button><button data-act="logout">Dil nga admini</button>';
    document.body.append(bar);
    bar.onclick=e=>{
      const action=e.target.closest('button')?.dataset.act;
      if(!action||!isIn())return;
      if(action==='preview'){document.body.classList.toggle('is-admin');V.renderAll();syncAdminBar();}
      if(action==='panel'){if(!document.body.classList.contains('is-admin')){document.body.classList.add('is-admin');V.renderAll();}panel('care');}
      if(action==='pub')quickPublish();
      if(action==='logout')logout();
    };
  }
  bar.hidden=root.classList.contains('open');
  const preview=$('[data-act="preview"]',bar);
  preview.textContent=document.body.classList.contains('is-admin')?'Preview':'Redakto';
  preview.setAttribute('aria-pressed',String(!document.body.classList.contains('is-admin')));
}
function finishLiveLogin(){
  fails=0;setIn(true);V.toast('Mirë se erdhe, '+ADMIN_NAME+'!');
  if(entry!=='care')panel(entry);else hide();
}

/* Kodi rezervë: krijon fjalëkalimin herën e parë dhe e rivendos nëse harrohet */
const recHash = async code => { try { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('vk::rec::' + code)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); } catch { return ''; } };
let fails = 0, lockUntil = 0;
const shake = el => el.animate([{ transform: 'translateX(-10px)' }, { transform: 'translateX(10px)' }, { transform: 'none' }], { duration: 300 });

function login(mode) {
  if (PUBLIC) return liveLogin();
  const S = V.DB.settings;
  const reset = mode === 'reset' || !S.adminHash; // pa fjalëkalim → krijohet vetëm me kodin rezervë
  root.innerHTML = `<form class="adm-login" id="admLogin">
    <div style="font-family:var(--vith);font-size:64px;color:var(--ember)">𐕰</div>
    <h2>${reset ? (S.adminHash ? 'Rivendos fjalëkalimin' : 'Krijo fjalëkalimin') : 'Hyrje admini'}</h2>
    <p>${reset ? 'Shkruaj kodin rezervë dhe zgjidh një fjalëkalim të ri.' : 'Vendos fjalëkalimin për të menaxhuar faqen.'}</p>
    ${reset ? `<input type="password" name="code" inputmode="numeric" placeholder="Kodi rezervë" required autocomplete="one-time-code">
      <input type="password" name="p" placeholder="Fjalëkalimi i ri (min. 6)" required minlength="6" autocomplete="new-password">
      <input type="password" name="p2" placeholder="Përsërite fjalëkalimin" required minlength="6" autocomplete="new-password">`
      : '<input type="password" name="p" placeholder="Fjalëkalimi" required autocomplete="current-password">'}
    <button class="btn btn--primary" style="justify-self:center"><span>${reset ? 'Ruaj dhe hyr' : 'Hyr'}</span><i>→</i></button>
    ${!reset ? '<button type="button" class="fine" data-forgot style="justify-self:center;text-decoration:underline">Harrova fjalëkalimin</button>' : (S.adminHash ? '<button type="button" class="fine" data-back style="justify-self:center">← Kthehu te hyrja</button>' : '')}
    <button type="button" class="fine" data-x style="justify-self:center">Anulo</button>
  </form>`;
  show();
  const f = $('#admLogin'); (f.code || f.p).focus();
  $('[data-x]', f).onclick = hide;
  const fg = $('[data-forgot]', f); if (fg) fg.onclick = () => login('reset');
  const bk = $('[data-back]', f); if (bk) bk.onclick = () => login();
  f.onsubmit = async e => {
    e.preventDefault();
    if (Date.now() < lockUntil) return V.toast(`Shumë tentativa. Provo pas ${Math.ceil((lockUntil - Date.now()) / 1000)} sekondash.`);
    if (reset) {
      if (!S.recoveryHash || await recHash(f.code.value.trim()) !== S.recoveryHash) {
        if (++fails >= 5) { lockUntil = Date.now() + 60000; fails = 0; }
        shake(f); return V.toast('Kodi rezervë është i gabuar');
      }
      if (f.p.value !== f.p2.value) return V.toast('Fjalëkalimet nuk përputhen');
      S.adminHash = await sha(f.p.value); await commit();
      V.toast('Fjalëkalimi u ruajt në këtë shfletues.');
    } else if (await sha(f.p.value) !== S.adminHash) {
      if (++fails >= 5) { lockUntil = Date.now() + 60000; fails = 0; }
      shake(f); return V.toast('Fjalëkalim i gabuar');
    }
    fails = 0; setIn(true); V.toast('Mirë se erdhe, admin!'); panel(entry);
  };
}

/* Ruajtje lokale + publikim automatik (nëse është aktivizuar) */
let autoT,autoPending=false;
function queueAutoPublish(){
  const g=gh();
  if(!isIn()||!g.auto||!g.token){autoPending=false;clearTimeout(autoT);return;}
  autoPending=true;clearTimeout(autoT);
  autoT=setTimeout(()=>{
    if(pubBusy)return; // publikimi në proces do të nisë radhën pas përfundimit
    if(!autoPending)return;
    autoPending=false;
    publishGH();
  },1500);
}
V.queueAutoPublish=queueAutoPublish;
async function commit() {
  V.DB._v = Date.now(); await V.saveDB(); V.renderAll();
  if(!PUBLIC)queueAutoPublish();
}

V.commit = commit;
window.vkSaveTitles = commit;

/* ---------- Paneli ---------- */
let curTab = 'care';
function countScheduled() {
  const ch = window.vkChroniclesAPI?.scheduled?.().length || 0;
  const dbS = Object.keys(SCHEMA).reduce((n, k) => n + (V.DB[k] || []).filter(x => V.isScheduledFuture?.(x)).length, 0);
  return ch + dbS;
}
function mapPanel(){
  const main=$('#admMain');
  const frame=document.createElement('iframe');
  frame.title='Redaktimi i hartës';
  frame.style.cssText='display:block;width:100%;height:100%;border:0;min-height:420px';
  main.style.padding='0';
  main.replaceChildren(frame);
  frame.onload=()=>{
    if(!frame.isConnected || !isIn())return;
    const {port1,port2}=new MessageChannel();
    port1.onmessage=async({data:p})=>{
      if(!frame.isConnected || !isIn() || curTab!=='atlas')return;
      if(p?.type==='water-split'){
        const before=V.DB.waterEdits||[],previous=V.DB._v;
        try{
          const {id,kind,points,regional}=p.row||{},at=p.at;
          const old=before.find(x=>x.id===id);
          if(typeof id!=='string'||!/^(?:new-[a-z0-9-]{1,80}|(?:stream|river)-\d+)$/i.test(id)||
             !['stream','river'].includes(kind)||!Array.isArray(points)||points.length<3||points.length>10000||
             !points.every(pt=>Array.isArray(pt)&&pt.length===2&&pt.every(Number.isFinite)&&pt[0]>40.25&&pt[0]<40.8&&pt[1]>20.1&&pt[1]<20.95)||
             !Number.isInteger(at)||at<=0||at>=points.length-1||
             old&&(old.deleted||old.kind!==kind||JSON.stringify(old.points)!==JSON.stringify(points))||
             id.startsWith('new-')&&!old||
             ![p.first,p.second].every(name=>typeof name==='string'&&name.trim()&&name.trim().length<=120))throw Error();
          const a=points.slice(0,at+1),b=points.slice(at);
          if(new Set(a.map(pt=>pt.join())).size<2||new Set(b.map(pt=>pt.join())).size<2)throw Error();
          const next=before.filter(x=>x.id!==id);
          next.push({id,kind,name:p.first.trim(),points:a,regional:!!regional},
                    {id:'new-'+crypto.randomUUID(),kind,name:p.second.trim(),points:b,regional:!!regional});
          V.DB.waterEdits=next;
          await commit();
          const stored=await V.Store.get('vk_data');
          if(JSON.stringify(stored?.waterEdits)!==JSON.stringify(next))throw Error();
          port1.postMessage({type:'water',waterEdits:next});
        }catch{
          V.DB.waterEdits=before;V.DB._v=previous;
          port1.postMessage({type:'water',error:'Ndarja nuk u ruajt. Kontrollo pikën e ndarjes ose rihap rrjedhën.'});
        }
        return;
      }
      if(p?.type==='water'){
        const before=V.DB.waterEdits||[];
        try{
          const {id,kind,name,points,deleted}=p.row;
          const added=/^new-[a-z0-9-]{1,80}$/i.test(id);
          if(typeof id!=='string'||(!added&&!/^(stream|river)-\d+$/.test(id)))throw Error();
          const next=before.filter(x=>x.id!==id);
          if(deleted===true){
            if(!added)next.push({id,deleted:true});
          }else{
            const area=['lake','reservoir'].includes(kind);
            if((!area&&!['stream','river'].includes(kind))||
               typeof name!=='string'||!name.trim()||name.length>120||
               !Array.isArray(points)||points.length>(added?Math.max(500,before.find(x=>x.id===id)?.points?.length||0):10000)||
               !points.every(pt=>Array.isArray(pt)&&pt.length===2&&pt.every(Number.isFinite)&&pt[0]>40.25&&pt[0]<40.8&&pt[1]>20.1&&pt[1]<20.95)||
               new Set(points.map(pt=>pt.join())).size<(area?3:2))throw Error();
            next.push({id,kind,name:name.trim(),points,regional:!!(p.row.regional??before.find(x=>x.id===id)?.regional)});
          }
          V.DB.waterEdits=next;
          await commit();
          const stored=await V.Store.get('vk_data');
          if(JSON.stringify(stored?.waterEdits)!==JSON.stringify(next))throw Error();
          port1.postMessage({type:'water',waterEdits:next});
        }catch{
          V.DB.waterEdits=before;
          port1.postMessage({type:'water',error:'Nuk u ruajt. Kontrollo emrin, pikat e ndryshme dhe hapësirën e shfletuesit.'});
        }
        return;
      }
      if(p?.type==='delete-toponym'){
        const before=V.DB.atlasEdits||[],previous=V.DB._v;
        try{
          const {id,name,alias,listOnly}=p.row||{};
          const old=before.find(x=>x.id===id);
          const original=window.VITHKUQ?.points?.find(x=>(x.id||'p-'+x.u+'-'+x.v)===id);
          const named=value=>typeof value==='string'&&value.length<=120;
          if(!named(name)||!name.trim()||!named(alias)||typeof id!=='string'||id.length>1000)throw Error();
          if(listOnly){
            if(id!=='toponim-liste-'+encodeURIComponent(name)||original||old&&!old.deleted)throw Error();
          }else if((old&&!old.deleted?old.cat:original?.cat)!=='Toponime')throw Error();
          const next=before.filter(x=>x.id!==id);
          next.push({...old,id,cat:'Toponime',name:name.trim(),alias:alias.trim()||original?.name||'',deleted:true});
          V.DB.atlasEdits=next;
          await commit();
          const stored=await V.Store.get('vk_data');
          if(JSON.stringify(stored?.atlasEdits)!==JSON.stringify(next))throw Error();
          port1.postMessage({type:'toponym',edits:next});
        }catch{
          V.DB.atlasEdits=before;V.DB._v=previous;
          port1.postMessage({type:'toponym',error:'Toponimi nuk u fshi. Rifresko hartën dhe provo sërish.'});
        }
        return;
      }
      if(p?.type==='route'){
        const before=V.DB.routeEdits||[],previous=V.DB._v;
        try{
          const {id,name,kind,points,notes='',deleted}=p.row||{};
          if(typeof id!=='string')throw Error();
          if(deleted!==true&&(!['road','alley','trail'].includes(kind)||typeof name!=='string'||!name.trim()||name.trim().length>120||typeof notes!=='string'||notes.length>1600))throw Error();
          const base=/^road-\d+-[a-f0-9]{1,8}$/.test(id);
          if(deleted===true?!before.some(x=>x.id===id):!base&&(!/^route-new-[a-f0-9-]{36}$/i.test(id)||!Array.isArray(points)||points.length<2||points.length>2000||
             !points.every(pt=>Array.isArray(pt)&&pt.length===2&&pt.every(Number.isFinite)&&pt[0]>40.25&&pt[0]<40.8&&pt[1]>20.1&&pt[1]<20.95)||
             new Set(points.map(pt=>pt.join())).size<2))throw Error();
          const next=before.filter(x=>x.id!==id);
          if(deleted!==true)next.push({id,name:name.trim(),kind,...(notes.trim()?{notes:notes.trim()}:{}),...(base?{}:{points})});
          V.DB.routeEdits=next;
          await commit();
          const stored=await V.Store.get('vk_data');
          if(JSON.stringify(stored?.routeEdits)!==JSON.stringify(next))throw Error();
          port1.postMessage({type:'route',routeEdits:next,deleted:deleted===true});
        }catch{
          V.DB.routeEdits=before;V.DB._v=previous;
          port1.postMessage({type:'route',error:'Rruga nuk u ruajt. Kontrollo emrin dhe pikat.'});
        }
        return;
      }
      if(p?.type==='outline'){
        const previous=V.DB.villageOutline;
        const type='outline';
        try{
          const g=p.geometry;
          if(g!==null){
            const polygons=g.type==='Polygon'?[g.coordinates]:g.coordinates;
            let count=0;
            if(!['Polygon','MultiPolygon'].includes(g.type)||!Array.isArray(polygons)||!polygons.length||
              !polygons.every(poly=>Array.isArray(poly)&&poly.length&&poly.every(ring=>Array.isArray(ring)&&ring.length>=4&&ring.every(pt=>
                ++count<=80000&&Array.isArray(pt)&&pt.length===2&&pt.every(Number.isFinite)&&pt[0]>20.35&&pt[0]<20.8&&pt[1]>40.32&&pt[1]<40.7)&&ring[0].join()===ring.at(-1).join())))throw Error();
            const inside=ring=>ring.reduce((hit,[x,y],i)=>{
              const [a,b]=ring[(i+1)%ring.length];
              return (y>40.5246)!==(b>40.5246)&&20.5828<(a-x)*(40.5246-y)/(b-y)+x?!hit:hit;
            },false);
            if(!polygons.some(poly=>inside(poly[0])&&!poly.slice(1).some(inside)))throw Error();
            const extent=polygons.flat(2);
            if(extent.some(([x,y])=>Math.abs(x-20.5828)>.125||Math.abs(y-40.5246)>.095))throw Error();
            V.DB.villageOutline={type:g.type,coordinates:g.coordinates};
          }else delete V.DB.villageOutline;
          await commit();
          const stored=await V.Store.get('vk_data');
          if(JSON.stringify(stored?.villageOutline)!==JSON.stringify(V.DB.villageOutline))throw Error();
          port1.postMessage({type,geometry:V.DB.villageOutline||null});
        }catch{
          V.DB.villageOutline=previous;
          port1.postMessage({type,error:'Kufiri nuk u ruajt. Kontrollo poligonin dhe koordinatat e Vithkuqit.'});
        }
        return;
      }
      if(!p || (!/^new-[a-f0-9-]+$/.test(p.id)&&!window.VITHKUQ?.points?.some(x=>(x.id||'p-'+x.u+'-'+x.v)===p.id)&&!V.DB.atlasEdits?.some(x=>x.id===p.id&&!x.deleted)) ||
        !['Lagje','Kisha','Manastire','Kroje','Ura','Toponime','Objekte','HEC','Fshat'].includes(p.cat) ||
        !['unknown','current','old','both'].includes(p.period) ||
        !Array.isArray(p.xy) || p.xy.length!==2 || !p.xy.every(Number.isFinite) ||
        typeof p.name!=='string' || !p.name.trim() || p.name.length>120 || typeof p.notes!=='string' || p.notes.length>1600){
        port1.postMessage({error:'Kontrollo emrin dhe të dhënat e pikës.'});return;
      }
      const extra={};
      if(p.cat==='Lagje'){
        if(typeof p.history!=='string'||p.history.length>6000||!Array.isArray(p.photos)||p.photos.length>24||
            p.photos.some(ph=>!ph||typeof ph.caption!=='string'||ph.caption.length>200||typeof ph.src!=='string'||ph.src.length>9000000||
            !/^(?:data:image\/jpeg;base64,[a-zA-Z0-9+/=]+|(?:media\/foto|assets\/uploads)\/[\w-]+\.(?:jpe?g|png|webp))$/.test(ph.src))){
          port1.postMessage({error:'Kontrollo fotot dhe historikun.'});return;
        }
        extra.history=p.history;extra.photos=p.photos.map(({src,caption})=>({src,caption}));
      }
      const before=V.DB.atlasEdits||[];
      const {id,cat,period,name,notes,xy}=p;
      V.DB.atlasEdits=[...before.filter(x=>x.id!==id),{id,cat,period,name,notes,xy,...extra}];
      try{
        await commit();
        const saved=await V.Store.get('vk_data');
        if(JSON.stringify(saved?.atlasEdits)!==JSON.stringify(V.DB.atlasEdits))throw Error();
        port1.postMessage({edits:V.DB.atlasEdits,id});
      }catch{
        V.DB.atlasEdits=before;
        port1.postMessage({error:'Ruajtja nuk u krye. Kontrollo hapësirën e shfletuesit.'});
      }
    };
    frame.contentWindow.postMessage({type:'vk-atlas',routeEdits:V.DB.routeEdits||[],waterEdits:V.DB.waterEdits||[],quarters:V.DB.quarters,textChoices:V.DB.textChoices,textVersions:V.DB.textVersions,outline:V.DB.villageOutline,edits:V.DB.atlasEdits||[]},location.protocol==='file:'?'*':location.origin,[port2]);
  };
  frame.src='harta.html?niveli=fshat&panel=1';
}

function editorialPanel(){
  const root=$('#admMain');
  root.innerHTML='<div class="adm-bar"><h2>Tekstet e redaksisë</h2></div>';
  const rows=window.VKEditorial.merge(V.DB);
  const summary=document.createElement('p');
  summary.setAttribute('role','status');
  function updateSummary(){
    const count=rows.filter(r=>r.conflict).length;
    summary.textContent=count?'Tekste me dy versione · '+count+'. Zgjidh cilin të ruash ose bashkoji në fushën e redaktimit.'
      :'Nuk ka përplasje mes teksteve. Ndryshimet e pavarura shfaqen automatikisht.';
  }
  updateSummary();
  root.append(summary);
  let saving=false;
  for(const row of rows.sort((a,b)=>Number(b.conflict)-Number(a.conflict))){
    const {obj,item,key,k,stamp}=row;
    const el=document.createElement('details');el.className='adm-card';el.open=row.conflict;
    const title=document.createElement('summary');title.style.cursor='pointer';
    const name=item.name+' · '+({history:'Historiku',bio:'Biografia',short:'Përmbledhja'}[k]);
    title.textContent=name+(row.conflict?' · Dy versione':' · Në rregull');
    el.append(title);
    const form=document.createElement('div');form.className='adm-form';
    const textBox=(name,value,locked)=>{
      const label=document.createElement('label');label.textContent=name;
      const box=document.createElement('textarea');box.readOnly=locked;box.rows=6;box.value=value;
      label.append(box);form.append(label);return box;
    };
    let old=obj[k]||'';
    const local=textBox('Teksti i faqes',old,true);
    textBox('Teksti nga redaksia',item[k],true);
    const result=textBox('Versioni që do të ruhet',old,false);
    const actions=document.createElement('div');actions.className='adm-actions';form.append(actions);
    function button(name,handler){
      const btn=document.createElement('button');btn.type='button';btn.className='btn btn--ghost btn--sm';
      btn.textContent=name;btn.onclick=handler;actions.append(btn);
    }
    button('Përdor tekstin e faqes',()=>result.value=old);
    button('Përdor tekstin e redaksisë',()=>result.value=item[k]);
    button('Ruaj zgjedhjen',async()=>{
      if(saving || !isIn() || !root.isConnected)return;
      if(!result.value.trim() || obj[k]!==old)return V.toast('Rihap tekstin dhe kontrollo versionin aktual.');
      if(k==='history' && result.value.length>6000)return V.toast('Historiku mund të ketë deri në 6000 shenja.');
      saving=true;
      const db=V.DB, previous=db._v;
      const choices=db.textChoices,versions=db.textVersions;
      try{
        const saved=await V.Store.get('vk_data');
        if((saved?._v||0)>Math.max(previous||0,db._published||0))return V.toast('Ka ndryshime më të reja në një dritare tjetër. Rifresko faqen para ruajtjes.');
        if(!root.isConnected || db!==V.DB || previous!==db._v || obj[k]!==old || !isIn())return;
        obj[k]=result.value.trim();
        db.textChoices={...choices,[key]:stamp};
        db.textVersions={...versions,[key]:stamp};
        await commit();
        const stored=await V.Store.get('vk_data');
        if(stored?._v!==db._v || stored?.textChoices?.[key]!==stamp)throw Error();
        old=local.value=result.value=obj[k];
        row.conflict=false;el.open=false;title.textContent=name+' · U ruajt';
        updateSummary();V.toast('Teksti u ruajt');
      }catch{
        obj[k]=old;db.textChoices=choices;db.textVersions=versions;db._v=previous;V.renderAll();
        V.toast('Ruajtja nuk u konfirmua. Kontrollo versionin në shfletues.');
      }finally{saving=false;}
    });
    el.append(form);root.append(el);
  }
}

function prepareCollections(D) {
  D.settings.publicSite='https://vithkuqi.com/';
  D.daily ??= [];
  D.routeEdits ??= [];
  D.music ??= [];
  D.forum ??= [];
  D.settings.forumStatus ??= 'Fshehur';
  D.settings.museumStatus ??= 'Publikuar';
  window.VKRooms?.seed(D);
  window.VKKohaSeed?.(D);
}
function panel(tab = curTab) {
  curTab = tab;
  const D = V.DB;
  prepareCollections(D);
  const schN = countScheduled();
  const tabs = Object.entries(SCHEMA).map(([k, s]) => `<button data-tab="${k}" class="${k === tab ? 'on' : ''}">${s.icon} ${s.label}<small>${(D[k] || []).length}</small></button>`).join('');
  root.innerHTML = `<aside class="adm-side"><h3>Vithkuqi</h3><small class="adm-label">REDAKSIA</small>
    <button class="adm-pub ${pubBusy ? 'busy' : ''}" data-act="pub">☁️ ${pubBusy ? 'Duke publikuar…' : 'Ruaj & Publiko'}</button>
    <button data-tab="care" class="${tab==='care'?'on':''}">Përmbledhja</button>
    <button data-tab="agjent" class="${tab==='agjent'?'on':''}">Agjenti &amp; Instagram</button>
    <button data-tab="auto"  class="${tab === 'auto' ? 'on' : ''}">⚡ Kronikat &amp; Skedulimi${schN ? `<small>🕒 ${schN}</small>` : ''}</button>
    <button data-tab="titles" class="${tab==='titles'?'on':''}">Aa · Emrat dhe tekstet</button>
    <button data-tab="editorial" class="${tab==='editorial'?'on':''}">✎ Tekstet e redaksisë</button>
    <button data-tab="atlas" class="${tab==='atlas'?'on':''}">⌖ Harta · Vendndodhjet</button>
    ${tabs}
    <button data-tab="moderim" class="${tab === 'moderim' ? 'on' : ''}">🛡️ Moderim<small>${V.USER.forum.length}</small></button>
    <button data-tab="settings" class="${tab === 'settings' ? 'on' : ''}">⚙️ Cilësimet & Profili</button>
    <button data-tab="publish" class="${tab === 'publish' ? 'on' : ''}">🚀 Publikimi</button>
    <span class="sp"></span>
    <button data-act="site">👁️ Shiko faqen</button>
    <button data-act="logout">⏻ Dil</button></aside>
    <div class="adm-col"><section class="adm-main" id="admMain"></section></div>`;
  show();
  $('.adm-side', root).onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.tab) return panel(b.dataset.tab);
    if (b.dataset.act === 'pub') return quickPublish();
    if (b.dataset.act === 'site') return hide();
    if (b.dataset.act === 'logout') logout();
  };
  $('.adm-side .on',root)?.scrollIntoView({block:'nearest',inline:'start'});
  if (tab === 'care') window.VKCare($('#admMain')); else if(tab==='agjent') window.VKAgentPanel($('#admMain'),V,isIn); else if (tab === 'atlas') mapPanel(); else if (tab === 'titles') window.VKTextAdmin($('#admMain')); else if (tab === 'editorial') editorialPanel(); else if (tab === 'auto') autoHub(); else if (SCHEMA[tab]) list(tab); else if (tab === 'settings') settings(); else if (tab === 'publish') publish(); else moderim();
}

function thumbOf(it) { const s = it.image || it.cover || it.portrait || it.thumb || (it.type === 'photo' ? it.src : ''); return s && !/^data:video/.test(s) ? s : ''; }

const galleryRooms = window.VKFloorPlan.wings;
const galleryModes = new Map([
  ['auto','Automatikisht sipas koleksionit'],
  ...galleryRooms.map(({title},i) => ['auto-'+(i+1),title])
]);
// Vetëm vendet e rezervuara në sallat e para kanë nga një pronar.
const gallerySlots = new Map(['Ikonostasi','Dorëshkrimi','Veshja qendrore'].flatMap((center, room) =>
  [center,'Korniza 1','Korniza 2','Korniza 3','Korniza 4','Vitrina 1','Vitrina 2']
    .map((name,i) => [(room+1)+'-'+(i+1), galleryRooms[room].title+' · '+name])
));
const museumKey=value=>String(value??'').trim().normalize('NFC').toLowerCase();
const inventoryOwner=(item,rows=V.DB.museum)=>{
  const code=museumKey(item.inventoryNo);
  return code && (rows||[]).find(row=>row.id!==item.id && museumKey(row.inventoryNo)===code);
};
function assignedRoom(row) {
  return row.roomId || window.VKRooms?.inheritedRoom(row);
}
function galleryLabel(item) {
  const mode=item.gallerySlot==='auto'?'3D':galleryModes.has(item.gallerySlot)?'3D · '+galleryModes.get(item.gallerySlot):gallerySlots.get(item.gallerySlot)||'Vetëm në arkiv';
  const number=String(item.inventoryNo??'').trim();
  const room = V.DB.museumRooms?.find(r=>r.id===assignedRoom(item));
  return [number && 'Nr. '+number,item.category,item.exhibition,item.year,room?.name,mode].filter(Boolean).join(' · ');
}
function filterMuseum(main) {
  const input=$('[data-museum-find]',main), count=$('output',main);
  const key=value=>museumKey(value).normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  const records=[...$$('.adm-list .adm-row',main)].map(row=>[row,key($('div',row).textContent)]);
  input.oninput=()=>{
    const words=key(input.value).split(/\s+/);
    let shown=0;
    for(const [row,text] of records){
      row.hidden=!words.every(word=>text.includes(word));
      if(!row.hidden)shown++;
    }
    count.textContent=shown||!records.length?shown+' / '+records.length:'Nuk u gjet asnjë objekt.';
  };
  input.oninput();
}
const galleryOwner = (slot, id, rows = V.DB.museum) => (rows || []).find(o => o.gallerySlot === slot && o.id !== id);
function galleryError(item, rows) {
  if (!item.gallerySlot) return '';
  const fixed = gallerySlots.has(item.gallerySlot);
  if (!fixed && !galleryModes.has(item.gallerySlot)) return 'Zgjidh një vend të vlefshëm në muze.';
  if (!/^(?:data:image\/(?:jpeg|webp|gif|png);base64,[a-z0-9+/]+=*|(?:assets|media|materiale)\/(?!.*\.\.).+\.(?:jpe?g|webp|gif|png))$/i.test(item.image || ''))
    return 'Ngarko një foto për muzeun 3D ose zgjidh “Vetëm në arkiv”.';
  if (fixed && galleryOwner(item.gallerySlot, item.id, rows)) return 'Ky vend është zënë. Zgjidh një vend tjetër.';
  return '';
}

const coverGuide = '<p class="fine">Ballina ka një fotografi të vetme. Mund ta lëvizësh dhe zmadhosh te parapamja, pa ndryshuar origjinalin; për ikonat fetare zgjidh pamjen e plotë.</p>';
function list(col) {
  const s = SCHEMA[col], items = V.DB[col] || [];
  if(col==='covers'){
    const current=items.find(c=>!c.private&&!c.draft&&c.image);
    const legacy=V.DB.settings.heroImage;
    return edit(col,current?.id,current?null:{image:legacy&&legacy!=='assets/img/ballina.webp'?legacy:window.VKCoverPosition.FALLBACK,focus:'Automatike'});
  }
  const main = $('#admMain');
  main.innerHTML = `<div class="adm-bar"><h2>${s.icon} ${s.label}</h2><div style="display:flex;gap:8px;flex-wrap:wrap">
    ${col === 'materials' ? '<button class="btn btn--primary" data-mat-new="Poster">+ Shto poster</button><button class="btn btn--primary" data-mat-new="Fletëpalosje">+ Shto broshurë</button><label class="btn btn--ghost" style="cursor:pointer"><span>📚 Ngarko disa PDF njëherësh</span><input type="file" accept="application/pdf,.pdf" multiple hidden data-bulk></label><button class="btn btn--ghost" data-mat-pub>Ruaj &amp; Publiko</button>' : '<button class="btn btn--primary" data-new><span>Shto të re</span><i>+</i></button>'}</div></div>
    ${col==='materials'?'<p class="fine">Shto, ndrysho ose zëvendëso PDF-në deri në 95 MB (16 faqe). Kontrollo parapamjen; “Ruaj &amp; Publiko” përditëson faqen. Origjinalet mbeten në arkivin privat.</p>':''}
    ${col === 'museum' ? '<div class="adm-museum-find"><input type="search" data-museum-find aria-label="Kërko në regjistrin e muzeut" placeholder="Kërko titull, nr. inventari ose ekspozitë…"><output class="fine"></output><a class="btn btn--ghost btn--sm" href="index.html?faqja=muzeu&amp;tur=3d" target="_blank" rel="noopener">Hap turin 3D ↗</a></div>' : ''}
    ${col==='museumRooms'?'<p class="fine">Shto dhomën, pastaj zgjidhe te “Libra” ose “Muzeu dhe dëshmitë”. Ndrysho dukshmërinë e muzeut te Cilësimet.</p>':''}
    ${col==='forum'?'<p class="fine">'+(depot&&!depot.single?'Serveri privat u lidh. ':'Temat ruhen te arkivi privat, që ky token nuk e hap. ')+'Forumi · '+esc(V.DB.settings.forumStatus)+'. Ndrysho dukshmërinë e forumit te Cilësimet.</p>':''}
    ${s.fields.includes(VISIBILITY_FIELD)?VISIBILITY_NOTE:''}
    <div class="adm-list">${items.length ? [...items].reverse().map(it => {
      const samp = V.isSampleItem?.(it, col), sch = V.isScheduledFuture?.(it);
      return `<div class="adm-row"${samp || sch ? ' style="border-style:dashed;opacity:.88"' : ''}>
      ${thumbOf(it)?`<img ${col==='museum'?'loading="lazy" decoding="async"':''} src="${esc(thumbOf(it))}" alt="">`:'<span></span>'}<div><b>${it.pinned?'📌 ':''}${esc(it[s.title] || '(pa titull)')}</b><span>${sch ? `<em style="color:var(--vk-remap-90b8ff,#90b8ff);font-style:normal;font-weight:700">🕒 Skeduluar: ${esc(V.fmtSched(it.publishAt))}</em> · ` : ''}${samp ? '<em style="color:var(--ember);font-style:normal;font-weight:700">👁 Shembull (i fshehur për vizitorët)</em> · ' : ''}${unsaved.has(col+':'+it.id)?'<em class="adm-open">Formular i paruajtur</em> · ':''}${esc(itemInfo(col,it))}</span></div>
      <button data-edit="${esc(it.id)}" title="Ndrysho">${col==='materials'?'Ndrysho / zëvendëso':'✎'}</button><button data-del="${esc(it.id)}" title="Fshi">${col==='materials'?'Fshi':'🗑'}</button></div>`;
    }).join('') : '<div class="empty">Bosh. Shto të parin!</div>'}</div>`;
  if(col==='museum')filterMuseum(main);
  main.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;

    if (b.dataset.matNew) edit(col,null,{kind:b.dataset.matNew,date:new Date().toISOString().slice(0,10),download:b.dataset.matNew==='Fletëpalosje'});
    else if (b.hasAttribute('data-mat-pub')) quickPublish();
    else if (b.hasAttribute('data-new')) edit(col);
    else if (b.dataset.edit) edit(col, b.dataset.edit);
    else if (b.dataset.del) remove(col, b.dataset.del);
  };
  const bulk = $('[data-bulk]', main);
  if (bulk) bulk.onchange = async e => {
    const files = [...e.target.files]; if (!files.length) return;
    bulk.disabled=true;
    const added=[], errors=[];
    try {
      for (const fl of files) {
        V.toast(`Duke përpunuar ${fl.name}…`);
        try{
          const prepared=await V.prepareMaterialPDF(fl);
          const pdf=await storeBig(fl.type?fl:new File([fl],fl.name,{type:'application/pdf'}));
          const kind=kindFromFile(fl.name);
          added.push({id:V.uid(),title:titleFromFile(fl.name),kind,about:'',date:new Date().toISOString().slice(0,10),pdf,...prepared,description:'',download:kind==='Fletëpalosje'});
        }catch(err){errors.push(fl.name+': '+err.message);}
      }
      const previous=V.DB.materials||[];
      if(added.length){
        V.DB.materials=[...previous,...added];
        try{await commit();}catch(err){V.DB.materials=previous;throw err;}
      }
      V.toast(`U shtuan ${added.length} PDF. ${errors.length?errors.join(' · '):'Kontrollo titujt dhe publiko.'}`);
    }catch(err){V.toast('Nuk u ruajtën: '+err.message);}
    finally{bulk.disabled=false;if(curTab==='materials')panel('materials');}
  };
}

function itemInfo(col,it) {
  if(col==='museum') return galleryLabel(it);
  if(col==='museumRooms') {
    const count = key => (V.DB[key]||[]).filter(row=>assignedRoom(row)===it.id).length;
    return 'Libra · '+count('books')+'   /   Objekte · '+count('museum');
  }
  const room = col==='books' && V.DB.museumRooms?.find(r=>r.id===it.roomId)?.name;
  return [SCHEMA[col].fields.includes(VISIBILITY_FIELD) && (it.visibility || 'Publikuar'), room, it.kind || it.artist, it.date || it.category || it.type || it.year].filter(Boolean).join(' · ');
}
async function remove(col, id) {
  const it = (V.DB[col] || []).find(x => x.id === id); if (!it) return;
  const warning = col==='materials' ? 'Hiqet nga lista; publiko ndryshimin që të mos shfaqet më për vizitorët.' : col==='museumRooms' ? 'Librat dhe objektet e saj mbeten në arkiv, jashtë turit 3D.' : 'Ky veprim nuk kthehet pas.';
  if (!confirm(`Ta fshij "${it[SCHEMA[col].title] || 'këtë'}"? ${warning}`)) return;
  const previous = {[col]:V.DB[col]};
  if(col==='museumRooms') for(const key of ['books','museum']) {
    if(!V.DB[key]) continue;
    previous[key] = V.DB[key];
    V.DB[key] = previous[key].map(row=>assignedRoom(row)!==id ? row :
      {...row,roomId:'',...(key==='museum'?{gallerySlot:''}:{})});
  }
  V.DB[col] = V.DB[col].filter(x => x.id !== id);
  try { await commit(); if (unsaved.has(col + ':' + id)) keepForm(col + ':' + id, null); V.toast(col==='materials'?'U fshi nga lista. Ruaj & Publiko.':'U fshi'); }
  catch { Object.assign(V.DB,previous); V.toast('Nuk u ruajt ndryshimi.'); return; }
  if (root.classList.contains('open')) panel(col);
}

/* ---------- Fushat e formularit ---------- */
const blobs = {};   // skedarë të ngarkuar (dataURL) sipas çelësit të fushës
const htmls = {};   // prezantime HTML të ngarkuara (tekst); '' = hequr
let rowSeq = 0;

function imgBox(key, label, v, accept = 'image/*', name = '') {
  const isVid = /^data:video|\.(mp4|webm|mov)(\?|$)/i.test(v || '');
  const prev = key==='audio'?'<audio controls preload="none" '+(v&&/^(data:audio\/|assets\/|media\/|materiale\/|https:\/\/)/.test(v)?'src="'+esc(v)+'"':'hidden')+'></audio>':v && !/^https?:\/\/(www\.)?(youtu|instagram)/.test(v) ? (isVid ? `<video src="${esc(v)}" ${key==='video'?'controls playsinline preload="metadata"':'muted'}></video>` : `<img src="${esc(v)}" alt="">`) :  '<img hidden alt="">' ;
  if (String(v || '').startsWith('data:')) blobs[key] = v;
  return `${label ? `<label>${label}</label>` : ''}<div class="adm-img" data-imgfield="${key}">${prev}
    <label class="btn btn--ghost btn--sm"><span>${key==='audio'?'♫':key==='video'?'▷':'📷'} Ngarko</span><input type="file" accept="${accept}"></label>
    <input type="text" ${name ? `name="${name}"` : 'data-f="image"'} value="${esc(String(v || '').startsWith('data:') ? '' : v || '')}" placeholder="ose ngjit një link…">
    <button type="button" class="btn btn--ghost btn--sm" data-clear><span>Hiq</span></button></div>`;
}

function rowHTML(k, r = {}) {
  const key = 'r' + (++rowSeq);
  return `<div class="adm-li" data-key="${key}"><div class="adm-li__head"><b>${k==='photos'?'Foto':'Foto ose video'}</b>
    <button type="button" data-up title="Lart">↑</button><button type="button" data-down title="Poshtë">↓</button><button type="button" data-rm title="Hiq">✕</button></div>
    <input data-f="caption" placeholder="Diçitura" value="${esc(r.caption || '')}">
    ${imgBox(`${k}:${key}`, '', r.image || '', k==='photos'?'image/*':'image/*,video/mp4,video/webm')}</div>`;
}

function fieldHTML([k, label, type, req, opts], val, ownerId) {
  const v = val ?? '';
  const r = req ? 'required' : '';
  switch (type) {
    case 'textarea': return `<label>${label}<textarea name="${k}" rows="3" ${r}>${esc(v)}</textarea></label>`;
    case 'longtext': return `<label>${label}<textarea class="long" name="${k}" rows="10" ${r}>${esc(v)}</textarea></label>`;
    case 'check': return `<label class="chk"><input type="checkbox" name="${k}" ${v ? 'checked' : ''}>${label}</label>`;
    case 'select': return `<label>${label}<select name="${k}">${opts.map(o => `<option value="${esc(o)}" ${o === v ? 'selected' : ''}>${o==='auto'?'Sipas objekteve':esc(o)}</option>`).join('')}</select></label>`;
    case 'room': return `<label>${label}<select name="${k}"><option value="">Pa dhomë të caktuar</option>${(V.DB.museumRooms||[]).map(room=>`<option value="${esc(room.id)}" ${room.id===v?'selected':''}>${esc(room.name)}</option>`).join('')}</select></label>`;
    case 'exhibition': {
      const names=new Map();
      for(const row of V.DB.museum||[]){
        const title=String(row.exhibition??'').trim();
        if(title)names.set(museumKey(title),title);
      }
      const suggestions=[...names.values()].sort((a,b)=>a.localeCompare(b,'sq'));
      return `<label>${label}<input type="text" name="${k}" value="${esc(v)}" list="admExhibitions" placeholder="Zgjidh ose shkruaj një emër të ri">
        <datalist id="admExhibitions">${suggestions.map(name=>`<option value="${esc(name)}"></option>`).join('')}</datalist>
        <small class="fine">Me vendosje automatike, muzeu i ndan objektet fillimisht sipas koleksionit dhe pastaj sipas emrit të ekspozitës. Koleksionet e ndryshme kanë salla të veçanta edhe kur ekspozita ka të njëjtin emër. Objektet me vend fiks qëndrojnë aty ku i ke caktuar.</small></label>`;
    }
    case 'gallerySlot': {
      const placement = ownerId == null && val == null ? 'auto' : v;
      const legacyRoom = gallerySlot => V.DB.museumRooms?.find(room=>room.id===assignedRoom({gallerySlot}));
      const modes = [...galleryModes].map(([key,title]) => {
        const room = legacyRoom(key);
        if(key!=='auto' && !room) return '';
        return `<option value="${key}" ${placement === key ? 'selected' : ''}>${esc(key==='auto'?title:room.name)}</option>`;
      });
      const options = galleryRooms.slice(0,3).map(({title},i) => {
        const entries = [...gallerySlots].filter(([slot]) => slot.startsWith((i+1)+'-')).map(([slot,name]) => {
          const used = galleryOwner(slot, ownerId);
          return `<option value="${slot}" ${slot === v ? 'selected' : ''} ${used ? 'disabled' : ''}>${esc(name)}${used ? ' · zënë' : ''}</option>`;
        });
        const room=legacyRoom('auto-'+(i+1));
        return room ? `<optgroup label="Vend fiks · ${esc(room.name)}">${entries.join('')}</optgroup>` : '';
      });
      return `<label>${label}<select name="${k}"><option value="">Vetëm në arkiv</option>
        <optgroup label="Vendosje automatike">${modes.join('')}</optgroup>${options.join('')}</select>
        <small class="fine">Muzeu hap salla të reja kur mbushen ato ekzistuese. Me vendosje automatike sipas koleksionit, materialet pa foto mbeten në arkiv. Për veshjet mund të ngarkosh PNG me sfond transparent.</small></label>`;
    }
    case 'coordinate': {const n=k==='lat'?90:180;return `<label>${label}<input type="number" step="any" min="-${n}" max="${n}" name="${k}" value="${esc(v)}" ${r}></label>`;}
    case 'record': {
      const groups=[['materials','Postera dhe fletëpalosje','title'],['figures','Biografi','name'],['articles','Artikuj','title'],['books','Libra','title']].map(([col,name,key])=>[name,(V.DB[col]||[]).filter(x=>x.id).map(x=>[col+'/'+x.id,(x.kind?x.kind+' · ':'')+x[key]])]);
      groups.push(['Historikët e vendeve',window.VKDiscover.places().map(p=>['places/'+p,p])]);
      if(v&&!groups.some(([,rows])=>rows.some(([id])=>id===v)))groups.unshift(['Burimi i tanishëm',[[v,v]]]);
      return `<label>${label}<select name="${k}" ${r}><option value="">Zgjidh…</option>${groups.map(([name,rows])=>`<optgroup label="${esc(name)}">${rows.map(([id,text])=>`<option value="${esc(id)}" ${id===v?'selected':''}>${esc(text)}</option>`).join('')}</optgroup>`).join('')}</select></label>`;
    }
    case 'bookref':
    case 'place':
    case 'person':
    case 'subject': {
      const entries=type==='place'?window.VKDiscover.places().map(p=>[p,p]):type==='person'?V.DB.figures.map(p=>[p.id,p.name]):type==='bookref'?V.DB.books.map(p=>[p.id,p.title]):window.VKDiscover.items().map(p=>[p.id,p.kind+' · '+p.title.slice(0,85)]);
      if(v&&!entries.some(([id])=>id===v))entries.unshift([v,v]);
      return `<label>${label}<select name="${k}" ${r}><option value="">Zgjidh…</option>${entries.map(([id,name])=>`<option value="${esc(id)}" ${id===v?'selected':''}>${esc(name)}</option>`).join('')}</select></label>`;
    }
    case 'audio': return imgBox(k,label,v,'audio/mpeg,audio/ogg,audio/wav,audio/mp4,audio/webm,.m4a,.wav,.mp3,.ogg',k);
    case 'video': return imgBox(k,label,v,'video/mp4,.mp4',k);
    case 'image': return imgBox(k, label, v, 'image/*', k);
    case 'media': return imgBox(k, label, v, 'image/*,video/*', k);
    case 'list': {
      const rows = Array.isArray(v) ? v : [];
      return `<div><label>${label}</label><div class="adm-lst" data-list="${k}">${rows.map(x => rowHTML(k, x)).join('')}</div>
        <button type="button" class="btn btn--ghost btn--sm" data-add="${k}" style="margin-top:10px"><span>+ Shto foto${k==='photos'?'':' ose video'}</span></button></div>`;
    }
    case 'attachment':
    case 'pdf': {
      const local = /^(data|idb):/.test(String(v));
      if (local) blobs[k] = v;
      if (type==='attachment') return `<label>${label}</label><div class="adm-img" data-attachment>
        <span class="fine" data-info role="status">${v?'✓ PDF i bashkëngjitur':'Asnjë skedar'}</span>
        <label class="btn btn--ghost btn--sm"><span>Skedarët e mi</span><input type="file" accept="application/pdf,.pdf"></label>
        <input type="hidden" name="attachment" value="${esc(local?'':v)}">
        <button type="button" class="btn btn--ghost btn--sm" data-clear><span>Hiq</span></button></div>`;
      return `<label>${label}</label><div class="adm-img" data-pdffield="${k}">
      <span class="fine" data-info>${v ? (local ? '✓ PDF i ruajtur në këtë pajisje (publikohet me “Ruaj & Publiko”)' : '✓ PDF i publikuar') : 'Asnjë skedar'}</span>
      <label class="btn btn--ghost btn--sm"><span>📄 Ngarko PDF</span><input type="file" accept="application/pdf,.pdf"></label>
      <input type="text" name="${k}" value="${esc(local ? '' : v)}" placeholder="ose ngjit linkun e PDF-së…">
      <button type="button" class="btn btn--ghost btn--sm" data-clear><span>Hiq</span></button></div>`;
    }
    case 'html': return `<label>${label}</label><div class="adm-img" data-htmlfield="${k}">
      <span class="fine" data-info></span>
      <label class="btn btn--ghost btn--sm"><span>📄 Ngarko .html</span><input type="file" accept=".html,.htm,text/html"></label>
      <button type="button" class="btn btn--ghost btn--sm" data-try><span>👁 Provo</span></button>
      <button type="button" class="btn btn--ghost btn--sm" data-clear><span>Hiq</span></button></div>
      <p class="fine">Skedari duhet të jetë një HTML i vetëm (fotot brenda tij ose me link). Nëse prezantimi ka dosje me skedarë të tjerë, hostoje dhe ngjit linkun më poshtë.</p>`;
    default: return `<label>${label}<input type="${type==='url' && k==='link' && /^assets\/uploads\/[\w-]+\.pdf$/i.test(v)?'text':type}" name="${k}" value="${esc(v)}" ${r} ${type === 'number' ? 'step="any"' : ''}></label>`;
  }
}

/* Lexon formularin → objekt (pa e ruajtur) */
function collect(f, fields, base) {
  const out = { ...base };
  fields.forEach(([k, , t]) => {
    const el = f.elements[k];
    if (t === 'check') out[k] = el.checked;
    else if (t === 'number') out[k] = el.value === '' ? 0 : Number(el.value);
    else if (['image','audio','video','media','pdf','attachment'].includes(t)) out[k] = blobs[k] || el.value.trim();
    else if (t === 'list') out[k] = $$(`[data-list="${k}"] .adm-li`, f).map(li => ({
      caption:$('[data-f=caption]',li).value.trim(),
      image: blobs[`${k}:${li.dataset.key}`] || $('[data-f=image]', li).value.trim()
    })).filter(x=>x.image);
    else if (t === 'html') { if (k in htmls) { out[k] = htmls[k]; if (htmls[k] === '' || htmls[k]) out.file = ''; } }
    else if (el) out[k] = el.value.trim();
  });
  if(f.hasAttribute('data-covers')&&f._coverPosition){
    delete out.focusX;delete out.focusY;delete out.focusZoom;
    Object.assign(out,f._coverPosition);
  }
  return out;
}

/* Skedarët e mëdhenj (PDF A0/A1 etj.) ruhen si Blob në IndexedDB, jo si tekst — kështu faqja mban shumë material */
const GH_MAX = 95 * 1048576;
async function storeBig(file) {
  try { navigator.storage?.persist?.(); } catch {}
  if (file.size > GH_MAX) V.toast(`⚠️ ${file.name} është ${(file.size / 1048576).toFixed(0)} MB. GitHub pranon deri në 100 MB për skedar: ruaje PDF-në “për web” ose ngjit një link (Drive/Dropbox).`);
  const key = 'f' + V.uid();
  await V.Store.putFile(key, file);
  return 'idb:' + key;
}
const titleFromFile = n => n.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim().replace(/^./, c => c.toUpperCase());
const kindFromFile = n => /poster|afish/i.test(n) ? 'Poster' : 'Fletëpalosje';
const readURL = f => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(f); });
function photoProblem(file) {
  const mb = (file.size / 1e6).toFixed(0) + ' MB';
  if (!file.size) return 'Skedari është bosh.';
  if (/hei[cf]$/i.test(file.type || file.name)) return 'Formati HEIC nuk hapet në këtë shfletues. Zgjidh JPG, PNG ose WebP.';
  // SVG-ja mund të mbajë skripte: nuk pranohet.
  if (!/^image\/(?:jpeg|png|webp|gif|avif)$/.test(file.type)) return 'Zgjidh një foto JPG, PNG, WebP ose GIF.';
  if (file.size > 40e6) return `Fotoja është ${mb}. Zgjidh një foto deri në 40 MB.`;
  return file.type === 'image/gif' && file.size > 12e6 ? `GIF-i është ${mb}. Lejohen deri në 12 MB.` : '';
}
async function resize(file, max = 1600, keepAlpha = false) {
  const url = await readURL(file);
  if (file.type === 'image/gif') return url;
  const im = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
  const sc = Math.min(1, max / Math.max(im.width, im.height));
  const c = document.createElement('canvas'); c.width = Math.round(im.width * sc); c.height = Math.round(im.height * sc);
  c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
  if (keepAlpha && /^(image\/png|image\/webp)$/.test(file.type)) return c.toDataURL(file.type, .9);
  return c.toDataURL('image/jpeg', max===2200 ? .91 : .84);
}

/* Lidh butonat e fotove, listave dhe HTML-ve brenda një formulari */
function wire(f, onChange, base = {}) {
  const say = (box, text) => showProblems(f, [[$('input:not([hidden])', box) || $('input', box), text]], false);
  // Fotoja kontrollohet para zgjedhësit të përbashkët: arsyeja del pranë fushës, jo vetëm si njoftim që zhduket.
  f.addEventListener('change', e => {
    const file = e.target.type === 'file' && e.target.files[0], box = e.target.closest('[data-imgfield]');
    if (!file || !box || /^(?:audio|video)$/.test(box.dataset.imgfield) || /^(?:audio|video)\//.test(file.type) && /audio|video/.test(e.target.accept)) return;
    const text = photoProblem(file); if (!text) return;
    e.stopImmediatePropagation(); e.target.value = ''; say(box, text);
  }, true);
  const wireImg = box => {
    if (box.dataset.wired) return; box.dataset.wired = 1;
    const k = box.dataset.imgfield, file = $('input[type=file]', box), txt = $('input[type=text]', box);
    const setPrev = src => {
      const old = box.querySelector('img,video,audio'); const isV = /^data:video|\.(mp4|webm|mov)(\?|$)/i.test(src);
      const n = document.createElement(k==='audio'?'audio':isV ? 'video' : 'img');
      if(k==='audio' || k==='video') { n.controls=true; n.preload='metadata'; n.playsInline=true; }
      else if(isV) n.muted=true;
      if(src) n.src = src; else n.hidden=true;
      old.replaceWith(n);
    };
    const cover=f.hasAttribute('data-covers')&&k==='image';
    if(cover){
      txt.hidden=true;
      file.accept='image/jpeg,image/png,image/webp';
      const editor=window.VKCoverPosition.mount(f,box,base,onChange);
      file.onchange=async()=>{
        const upload=file.files[0]; if(!upload)return;
        file.value='';
        if(!['image/jpeg','image/png','image/webp'].includes(upload.type))return say(box,'Zgjidh një foto JPG, PNG ose WebP.');
        if(photoProblem(upload))return say(box,photoProblem(upload));
        const clear=$('[data-clear]',box);
        file.disabled=clear.disabled=true;
        try{
          const src=await resize(upload,2200,true);
          if(!f.isConnected)return;
          if(!/^data:image\/(jpeg|png|webp);base64,/.test(src))throw new Error();
          blobs[k]=src; txt.value='';setPrev(src);editor.refresh();onChange();
        }catch{say(box,'Skedari nuk u lexua. Provo një skedar tjetër.');}
        finally{file.disabled=clear.disabled=false;}
      };
      $('[data-clear]',box).onclick=()=>{delete blobs[k];txt.value='';setPrev('');editor.refresh();onChange();};
      return;
    }
    const museum = !!f.elements.gallerySlot;
    if (museum && k!=='audio') file.accept='image/jpeg,image/png,image/webp,image/gif';
    file.onchange = async () => {
      const fl = file.files[0]; if (!fl) return;
      const track = !!f.elements.video;
      if (museum || track) {
        file.value='';
        if(k==='video' && fl.type!=='video/mp4')return say(box,'Zgjidh një video MP4.');
        if(k!=='audio' && k!=='video' && !/^image\/(jpeg|png|webp|gif)$/.test(fl.type))return say(box,'Zgjidh një foto JPG, PNG, WebP ose GIF.');
        file.disabled=txt.disabled=$('[data-clear]',box).disabled=true;
      }
      try {
        let src;
        if(k==='audio'){
          const mime = audioMime(fl);
          if(!mime || (track && mime==='audio/webm') || fl.size>12e6 || !fl.size)return say(box,'Zgjidh një regjistrim zanor deri në 12 MB.');
          src=await readURL(fl.slice(0,fl.size,mime));
        } else if (fl.type.startsWith('video/')) {
          if (fl.size > 25e6) return say(box,'Video shumë e madhe. Zgjidh një video deri në 25 MB ose vendos një lidhje direkte.');
          if(k==='video' && await fl.slice(4,8).text()!=='ftyp')return say(box,'Skedari nuk duket si video MP4.');
          src=await readURL(fl);
        } else {
          if(photoProblem(fl))return say(box,photoProblem(fl));
          src=await resize(fl,1600,museum);
        }
        if(!box.isConnected)return;
        blobs[k]=src;
        txt.value = ''; setPrev(blobs[k]); V.toast('Skedari u ngarkua'); onChange();
      } catch { say(box,'Skedari nuk u lexua. Provo një skedar tjetër.'); }
      finally { if(museum || track)file.disabled=txt.disabled=$('[data-clear]',box).disabled=false; }
    };
    txt.oninput = () => { delete blobs[k]; setPrev(/youtu|^$/i.test(txt.value)?'':txt.value); onChange(); };
    $('[data-clear]', box).onclick = () => { delete blobs[k]; txt.value = ''; setPrev(''); onChange(); };
  };
  $$('[data-imgfield]', f).forEach(wireImg);

  $$('[data-attachment]',f).forEach(box=>{
    const file=$('input[type=file]',box), clear=$('[data-clear]',box), info=$('[data-info]',box);
    file.onchange=async()=>{
      const fl=file.files[0];
      if(!fl)return;
      file.value='';
      file.disabled=clear.disabled=true;
      try {
        if(!/\.pdf$/i.test(fl.name) || (fl.type && fl.type!=='application/pdf') || fl.size>8e6 ||
           await fl.slice(0,5).text()!=='%PDF-' || !(await fl.slice(-1024).text()).includes('%%EOF'))
          return say(box,'Zgjidh një dokument PDF të vlefshëm deri në 8 MB.');
        const src=await readURL(fl.slice(0,fl.size,'application/pdf'));
        if(!box.isConnected)return;
        blobs.attachment=src;
        f.elements.attachment.value='';
        info.textContent='✓ '+fl.name;
        onChange();
      } catch {say(box,'PDF-ja nuk u lexua.');}
      finally {file.disabled=clear.disabled=false;}
    };
    clear.onclick=()=>{
      delete blobs.attachment;
      f.elements.attachment.value='';
      info.textContent='Asnjë skedar';
      onChange();
    };
  });

  $$('[data-pdffield]', f).forEach(box => {
    const k = box.dataset.pdffield, info = $('[data-info]', box), txt = $('input[type=text]', box);
    if(f.hasAttribute('data-materials')){
      const file=$('input[type=file]',box),clear=$('[data-clear]',box);
      txt.hidden=true;clear.hidden=true;
      info.textContent=base.tekst||base.materialData?.faqet?.length||base.pdf?'✓ Dokumenti ekzistues. Ngarko një PDF për ta zëvendësuar.':'Zgjidh PDF-në.';
      file.onchange=async()=>{
        const fl=file.files[0];if(!fl)return;
        file.value='';file.disabled=true;
        const oldInfo=info.textContent;
        try{
          const prepared=await V.prepareMaterialPDF(fl,(page,total)=>{info.textContent=`Duke përpunuar faqen ${page}/${total}…`;});
          const pdf=await storeBig(fl.type?fl:new File([fl],fl.name,{type:'application/pdf'}));
          if(!f.isConnected)return;
          f._materialPrepared=prepared.materialData;
          const keep=f.elements.keepMaterialText;
          if(keep){keep.checked=false;keep.disabled=false;keep.closest('label').hidden=false;}
          blobs.pdf=pdf;blobs.cover=prepared.cover;txt.value='';
          f.dataset.pages=prepared.pages;
          if(!f.elements.title.value)f.elements.title.value=titleFromFile(fl.name);
          const cover=$('[data-imgfield="cover"]',f);
          if(cover){f.elements.cover.value='';const old=cover.querySelector('img,video');const im=document.createElement('img');im.src=prepared.cover;if(old)old.replaceWith(im);}
          info.textContent=`✓ ${fl.name} · ${prepared.pages} faqe · ${(fl.size/1048576).toFixed(1)} MB. Kontrollo pamjen.`;
          onChange();
        }catch(err){info.textContent=oldInfo;say(box,/^Error$/.test(err?.name)&&err.message||'PDF-ja nuk u përpunua; dokumenti i mëparshëm mbeti i paprekur.');}
        finally{file.disabled=false;}
      };
      return;
    }
    $('input[type=file]', box).onchange = async e => {
      const fl = e.target.files[0]; if (!fl) return;
      const was = info.textContent;
      if (await fl.slice(0, 5).text() !== '%PDF-') { e.target.value = ''; return say(box, 'Skedari nuk është PDF.'); }
      if (fl.size > GH_MAX) { e.target.value = ''; return say(box, `PDF-ja është ${(fl.size / 1048576).toFixed(0)} MB. Lejohen deri në 95 MB; ruaje “për web” ose ngjit një lidhje.`); }
      info.textContent = 'Duke ruajtur PDF-në…';
      try { blobs[k] = await storeBig(fl); } catch { info.textContent = was; return say(box, 'Skedari nuk u ruajt. Hapësira e pajisjes mund të jetë plot.'); }
      txt.value = '';
      const t = f.elements.title; if (t && !t.value) t.value = titleFromFile(fl.name);
      try {
        const th = await V.pdfThumb(fl);
        info.textContent = `✓ ${fl.name} · ${(fl.size / 1048576).toFixed(1)} MB · ${th.pages} faqe`;
        f.dataset.pages = th.pages;
        // kopertina automatike nga faqja e parë
        const cb = $('[data-imgfield="cover"]', f);
        if (cb && !blobs.cover && !f.elements.cover.value) { blobs.cover = th.cover; const im = cb.querySelector('img,video'); const n = document.createElement('img'); n.src = th.cover; im.replaceWith(n); }
      } catch { info.textContent = `✓ ${fl.name} (kopertina nuk u krijua dot — shto një foto)`; }
      onChange();
    };
    txt.oninput = () => { delete blobs[k]; onChange(); };
    $('[data-clear]', box).onclick = () => { delete blobs[k]; txt.value = ''; info.textContent = 'Asnjë skedar'; onChange(); };
  });
  // Fletëpalosjet lejojnë shkarkimin si parazgjedhje, posterat jo
  const kindSel = f.elements.kind, dl = f.elements.download;
  if (kindSel && dl && kindSel.tagName === 'SELECT') kindSel.addEventListener('change', () => { dl.checked = kindSel.value === 'Fletëpalosje'; onChange(); });

  $$('[data-htmlfield]', f).forEach(box => {
    const k = box.dataset.htmlfield, info = $('[data-info]', box);
    const cur = () => (k in htmls ? htmls[k] : base[k]) || '';
    const upd = () => { const h = cur(); info.textContent = h ? `✓ Prezantim i ngarkuar (${Math.round(h.length / 1024)} KB)` : (base.file && !(k in htmls) ? `✓ Publikuar: ${base.file}` : 'Asnjë skedar'); };
    upd();
    $('input[type=file]', box).onchange = async e => {
      const fl = e.target.files[0]; if (!fl) return;
      e.target.value = '';
      if (fl.size > 20e6 || !/\.html?$/i.test(fl.name)) return say(box, 'Zgjidh një skedar .html deri në 20 MB.');
      const text = await fl.text();
      if (!/<(?:!doctype|html|body|script|svg|canvas|div)/i.test(text)) return say(box, 'Skedari nuk duket si prezantim HTML.');
      htmls[k] = text; upd(); V.toast('Prezantimi u ngarkua'); onChange();
    };
    $('[data-try]', box).onclick = () => {
      const h = cur(); const d = collect(f, SCHEMA[curTab]?.fields || [], base);
      if (h || d.file || d.link) V.openViewer({ ...d, html: h }); else V.toast('Ngarko fillimisht një skedar');
    };
    $('[data-clear]', box).onclick = () => { htmls[k] = ''; upd(); onChange(); };
  });

  f.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.add) { const lst = $(`[data-list="${b.dataset.add}"]`, f); lst.insertAdjacentHTML('beforeend', rowHTML(b.dataset.add)); $$('[data-imgfield]', lst).forEach(wireImg); onChange(); }
    const li = b.closest('.adm-li'); if (!li) return;
    if (b.hasAttribute('data-rm')) { li.remove(); onChange(); }
    if (b.hasAttribute('data-up') && li.previousElementSibling) { li.previousElementSibling.before(li); onChange(); }
    if (b.hasAttribute('data-down') && li.nextElementSibling) { li.nextElementSibling.after(li); onChange(); }
  });
  f.addEventListener('input', onChange);
  f.addEventListener('change', onChange);
}

/* ---------- Kontrolli i fushave: mesazhi del pranë fushës, fokusi shkon te gabimi i parë ---------- */
const LIMITS = {text:300, exhibition:300, textarea:4000, longtext:60000, url:2000};
const FILE_TYPES = ['image','media','audio','video','pdf','attachment'];
const OWN_FILE = /^(?:\.\/)?(?:assets|media|materiale|kishat)\/(?!.*\.\.)[^\s"'<>\\]+$/;
const LINK_HELP = 'Lidhja nuk është e plotë. Ngjit adresën që fillon me https://';
// Adresa e shkruar pa https:// plotësohet vetë.
function tidyLink(value) {
  const v = String(value || '').trim();
  return /^(?:[\w-]+\.)+[a-z]{2,}(?:[/?#]\S*)?$/i.test(v) && !OWN_FILE.test(v) && !/\.(?:jpe?g|png|webp|gif|avif|pdf|mp[34]|html?)$/i.test(v.split(/[/?#]/)[0]) ? 'https://' + v : v;
}
const goodLink = (value, secure) => { try { const u = new URL(value); return (u.protocol === 'https:' || !secure && u.protocol === 'http:') && !u.username && !u.password && u.hostname.includes('.'); } catch { return false; } };
function fieldProblem([k, , type, req], el, value, old) {
  const typed = typeof el?.value === 'string' ? el.value.trim() : '', now = new Date().getFullYear();
  if (el?.validity?.badInput) return /date/.test(type) ? 'Data nuk është e plotë. Zgjidh ditën, muajin dhe vitin.' : 'Shkruaj vetëm numra.';
  if (['check','list','html'].includes(type)) return '';
  if (FILE_TYPES.includes(type) ? !value : !typed) return !req ? '' : FILE_TYPES.includes(type) ? 'Ngarko një foto.' : el?.tagName === 'SELECT' ? 'Zgjidh një vlerë nga lista.' : 'Plotëso këtë fushë.';
  if (value === old) return '';
  if (LIMITS[type] && value.length > LIMITS[type]) return `Teksti ka ${value.length} shenja. Lejohen deri në ${LIMITS[type]}.`;
  const year = +typed.split('-')[0];
  if (type === 'date' && !(year >= 1000 && year <= now + 5)) return 'Kontrollo vitin e datës.';
  if (type === 'datetime-local' && !(year >= now - 1 && year <= now + 5)) return 'Kontrollo datën e skedulimit.';
  if (['instagram','tiktok','youtube'].includes(k) && !new RegExp('^https://(?:www\\.)?' + k + '\\.com/[^/\\s]', 'i').test(value)) return `Ngjit lidhjen e profilit, p.sh. https://www.${k}.com/emri`;
  if (type === 'url' && !goodLink(value) && !OWN_FILE.test(value)) return LINK_HELP;
  if (k === 'contact' && !/^[^\s@:]+@[^\s@]+\.[^\s@]+$/.test(value) && !goodLink(value)) return 'Shkruaj një email ose një lidhje që fillon me https://';
  if (k === 'email' && !/^[^\s@:]+@[^\s@]+\.[^\s@]+$/.test(value)) return 'Emaili nuk është i plotë, p.sh. emri@shembull.com';
  if (k === 'phone' && el.form?.id === 'admSet' && !/^\+?[\d\s()/.-]{6,30}$/.test(value)) return 'Shkruaj numrin me shifra, p.sh. +355 69 000 0000';
  if (FILE_TYPES.includes(type) && !/^(?:data:(?:image\/(?!svg)|video\/|audio\/|application\/pdf)|idb:|privatepdf:)/.test(value) && !OWN_FILE.test(value) && !goodLink(value, true)) return 'Ngarko një skedar ose ngjit një lidhje që fillon me https://';
  if (type === 'number' && ['goal','raised','followers','yes','no'].includes(k) && value < 0) return 'Shkruaj zero ose një numër më të madh.';
  if (type === 'number' && ['year','endYear'].includes(k) && !(Number.isInteger(value) && value >= -3000 && value <= now + 1)) return 'Kontrollo vitin.';
  if (type === 'coordinate') { const n = k === 'lat' ? 90 : 180; if (!(Math.abs(Number(typed)) <= n)) return `Shkruaj një numër nga −${n} deri në ${n}.`; }
  return '';
}
// Rregullat që shohin më shumë se një fushë: periudha dhe zëri i shtuar dy herë.
function crossProblems(col, out, it) {
  const key = SCHEMA[col].title, name = window.VKAdresa.slug(out[key]);
  if (col === 'events' && out.endYear && out.endYear < out.year) return [['endYear', 'Viti i fundit duhet të jetë pas vitit të parë.']];
  const same = {figures:[], churches:[], books:['year'], articles:['date'], news:['date'], materials:['kind']}[col];
  if (!same || !name || it && window.VKAdresa.slug(it[key]) === name) return [];
  return (V.DB[col] || []).some(row => row.id !== out.id && window.VKAdresa.slug(row[key]) === name && same.every(k => String(row[k] ?? '') === String(out[k] ?? '')))
    ? [[key, 'Ky zë është shtuar tashmë. Ndrysho emrin ose redakto zërin ekzistues.']] : [];
}
const problemsOf = (f, fields, out, old) => fields.map(x => [x[0], fieldProblem(x, f.elements[x[0]], out[x[0]], old?.[x[0]])]).filter(row => row[1]);
function tidyLinks(f, fields) { for (const [k, , type] of fields) { const el = f.elements[k]; if ((type === 'url' || k === 'contact' && !/@/.test(el?.value)) && el) el.value = tidyLink(el.value); } }
function showProblems(f, rows, focus = true) {
  if (focus) clearProblems(f);
  let first;
  for (const [key, text] of rows) {
    const el = typeof key === 'string' ? f.elements[key] : key; if (!el) continue;
    const box = el.closest('.adm-img'), host = box || el.closest('label') || el, p = document.createElement('p');
    const target = box && [...$$('input', box)].find(x => x.type !== 'hidden' && !x.hidden && !x.disabled) || el;
    if (host.nextElementSibling?.classList.contains('adm-err')) host.nextElementSibling.remove();
    p.className = 'adm-err'; p.id = 'gabim-' + (++rowSeq); p.dataset.f = typeof key === 'string' ? key : ''; p.textContent = text; host.after(p);
    for (const x of new Set([el, target])) { x.setAttribute('aria-invalid', 'true'); x.setAttribute('aria-describedby', p.id); }
    first ||= target;
  }
  if (focus && first) { $('.adm-tabs [data-v="form"]:not(.on)', root)?.click(); first.focus({preventScroll:true}); first.scrollIntoView({block:'center'}); }
  V.toast(rows.length > 1 ? `Kontrollo ${rows.length} fushat e shënuara.` : rows[0][1]);
  return false;
}
function clearProblems(f, still) {
  for (const p of $$('.adm-err', f)) {
    if (still?.has(p.dataset.f)) continue;
    $$(`[aria-describedby="${p.id}"]`, f).forEach(x => { x.removeAttribute('aria-invalid'); x.removeAttribute('aria-describedby'); });
    p.remove();
  }
}

/* Formularët e papërfunduar: mbahen këtu dhe, të enkriptuar, në këtë pajisje derisa zëri të ruhet ose të hidhet. */
const unsaved = new Map();
let unsavedT = 0, current = null;
function flushForms() {
  clearTimeout(unsavedT); unsavedT = 0;
  if (PUBLIC && isIn() && activeSessionId) return window.VKAdminVault.saveForms(activeSessionId, [...unsaved]).catch(() => {});
}
function keepForm(slot, row) {
  // Fotot e mëdha nuk kopjohen dy herë; teksti ruhet gjithmonë.
  if (row && JSON.stringify(row).length > 8e6) row = JSON.parse(JSON.stringify(row, (k, v) => typeof v === 'string' && v.startsWith('data:') ? undefined : v));
  row ? unsaved.set(slot, row) : unsaved.delete(slot);
  clearTimeout(unsavedT); unsavedT = setTimeout(flushForms, 400);
}
document.addEventListener('visibilitychange', () => { if (document.hidden && unsavedT) flushForms(); });
const brief = row => JSON.stringify(row, (k, v) => typeof v === 'string' && v.length > 100000 ? v.length + v.slice(0, 60) + v.slice(-60) : v);

// Zërat pa pamje të vetën në faqe: e gjithë përmbajtja, me radhitje të thjeshtuar.
function plainPreview(s, d, f) {
  return '<p class="fine" style="margin-top:16px">Pamje e thjeshtuar: përmbajtja është kjo, radhitja në faqe ndryshon pak.</p>' + s.fields.map(([k, label, type]) => {
    const v = d[k]; if (!v || k === 'visibility') return '';
    if (type === 'image') return `<img src="${esc(v)}" alt="" style="width:100%;max-height:420px;object-fit:contain;border-radius:14px;margin:12px 0">`;
    if (type === 'video' || type === 'audio') return `<${type} src="${esc(v)}" controls preload="metadata" style="width:100%;margin:12px 0"></${type}>`;
    if (type === 'attachment' || type === 'pdf') return '<p>📄 Dokument PDF</p>';
    if (k === s.title) return `<h2 data-bind="${k}">${esc(v)}</h2>`;
    const el = f.elements[k], long = /^(?:longtext|textarea)$/.test(type), text = type === 'check' ? 'Po' : el?.tagName === 'SELECT' ? el.selectedOptions[0]?.text : type === 'datetime-local' ? V.fmtSched(v) : v;
    return `<p class="meta" style="margin-top:14px">${label}</p>` + (long ? '<div class="prose" data-bind="' + k + '">' + String(text).split(/\n+/).map(x => '<p>' + esc(x) + '</p>').join('') + '</div>' : '<p>' + esc(text) + '</p>');
  }).join('');
}

/* ---------- Editori me pamje live (preview i editueshëm) ---------- */
function audioMime(file) {
  const mime = file.type.toLowerCase();
  if (/^audio\/(mpeg|ogg|wav|mp4|webm)$/.test(mime)) return mime;
  if (mime==='audio/x-wav') return 'audio/wav';
  if (mime==='audio/mp3') return 'audio/mpeg';
  if (/\.m4a$/i.test(file.name) && /^(audio\/(x-)?m4a|video\/mp4|)$/.test(mime)) return 'audio/mp4';
  return '';
}
function validTrack(value, kind) {
  if(!value) return true;
  if(kind==='audio' ? /^data:audio\/(mpeg|mp4|ogg|wav);base64,/i.test(value) : /^data:video\/mp4;base64,/i.test(value)) return true;
  if(!/^(?:https:\/\/|(?:assets|media|materiale)\/)/i.test(value) || value.includes('..')) return false;
  return (kind==='audio' ? /\.(mp3|m4a|ogg|wav)(?:[?#]|$)/i : /\.mp4(?:[?#]|$)/i).test(value);
}
function dailyPDF(value) {
  return typeof value==='string' && (/^assets\/uploads\/[\w-]+\.pdf$/i.test(value) ||
    (value.length<=10666696 && /^data:application\/pdf;base64,JVBERi0[A-Za-z0-9+/]+={0,2}$/.test(value)));
}
function dailyProblem(row) {
  if (row.instagramUrl) {
    const match=/^https:\/\/(?:www\.)?instagram\.com\/(?:vithkuqi___\/)?(p|reel)\/([A-Za-z0-9_-]{1,64})\/?(?:[?#].*)?$/.exec(row.instagramUrl);
    if(!match)return 'Ngjit lidhjen e plotë të një postimi ose Reel nga Instagram.';
    row.instagramUrl='https://www.instagram.com/'+match[1]+'/'+match[2]+'/';
  }
  if(row.attachment && !dailyPDF(row.attachment))return 'Ngarko sërish dokumentin PDF.';
  if(!validTrack(row.video,'video'))return 'Përdor një video MP4 ose lidhjen direkte të saj.';
  if(row.image && !/^(?:data:image\/(?:jpeg|png|webp|gif);base64,|https:\/\/|(?:assets|media|materiale)\/)/i.test(row.image))
    return 'Ngarko një fotografi ose përdor lidhje HTTPS.';
  if((row.photos||[]).some(x=>!/^(?:data:image\/(?:jpeg|png|webp|gif);base64,|https:\/\/|(?:assets|media|materiale)\/)/i.test(x?.image||'') || /\.(?:mp4|webm|mov)(?:[?#]|$)/i.test(x.image)))
    return 'Te “Foto të tjera” vendos vetëm fotografi.';
  if(row.format==='Foto' && (!row.image || row.video))return 'Për formatin Foto duhet një fotografi pa video.';
  if((row.format==='Video'||row.format==='Reel') && !row.video)return 'Për këtë format duhet një video MP4.';
}
function edit(col, id, draft) {
  const s = SCHEMA[col]; const it = id ? V.DB[col].find(x => x.id === id) : null;
  const slot = col + ':' + (it?.id || draft?.kind || ''), kept = unsaved.get(slot);
  let base = draft || it || (['covers','museumRooms','music','daily'].includes(col) ? {} : { date: new Date().toISOString().slice(0, 10), author: col === 'articles' ? 'Redaksia' : 'Admin', status: 'Aktive', ...(col === 'materials' ? { kind: 'Fletëpalosje', download: true } : {}) });
  Object.keys(blobs).forEach(k => delete blobs[k]); Object.keys(htmls).forEach(k => delete htmls[k]);
  if (!draft && !it && col==='daily') base.date = new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Tirane'}).format(new Date());
  if (kept) { if ('html' in kept && kept.html !== base.html) htmls.html = kept.html; base = {...base, ...kept}; }
  const pv = V.detail[col] || (col === 'covers' ? null : d => plainPreview(s, d, f));
  const main = $('#admMain');
  main.innerHTML = `<div class="adm-bar"><h2>${it ? 'Ndrysho' : 'Shto'} · ${s.label}</h2></div>
    <div class="adm-edit ${pv ? '' : 'nopv'}" data-view="form">
      ${pv ? `<div class="adm-tabs"><div class="seg"><button type="button" class="on" data-v="form">✎ Formulari</button><button type="button" data-v="pv">👁 Pamja</button></div></div>` : ''}
      <form class="adm-form" id="admForm" ${col==='covers'?'data-covers':col==='materials'?'data-materials':''}>${col==='covers'?coverGuide:''}${s.fields.map(f => fieldHTML(f, base[f[0]], it?.id)).join('')}
        <div class="adm-actions"><button class="btn btn--primary"><span>Ruaj</span><i>✓</i></button>
        <button type="button" class="btn btn--ghost" data-savepub><span>☁️ Ruaj & Publiko</span></button>
        <button type="button" class="btn btn--ghost" data-back><span>Anulo</span></button>
        ${it && col!=='covers' ? '<button type="button" class="btn btn--ghost" data-delete><span>🗑 Fshi</span></button>' : ''}</div></form>
      ${pv ? `<div class="adm-pv"><div class="adm-pv__bar"><span>👁 Pamja live</span><i>Kliko tekstin për ta ndryshuar direkt</i></div><div class="adm-pv__body ${['investments', 'promos'].includes(col) ? 'cards' : ''}" id="admPv"></div></div>` : ''}
    </div>`;
  main.onclick = null;
  const f = $('#admForm'), wrap = $('.adm-edit', main);
  f.noValidate = true;
  if (s.fields.includes(VISIBILITY_FIELD)) f.elements.visibility.closest('label').insertAdjacentHTML('afterend',VISIBILITY_NOTE);
  if (col==='materials') {
    f.insertAdjacentHTML('afterbegin','<p class="fine">Ngarko PDF-në e re, kontrollo faqet e saj te Pamja dhe publiko. Për posterin e broshurën e së njëjtës kishë përdor të njëjtën temë.</p>');
    if(it&&!base.topic)f.elements.topic.value=String(it.id).replace(/^(poster|broshure)-/,'');
    if(base.tekst||base.previousText){
      // Mos etiketo tekstin e nxjerrë mekanikisht si shqip apo anglisht të redaktuar.
      // Vetëm autori vendos nëse teksti i kontrolluar përputhet me dokumentin e ri.
      $('.adm-actions',f).insertAdjacentHTML('beforebegin','<label class="fine" '+(base.materialData?'':'hidden')+'><input type="checkbox" name="keepMaterialText" '+(base.materialData&&base.tekst?'checked ':'')+(base.materialData?'':'disabled')+'> Ruaj tekstin e mëparshëm të redaktuar (shqip/anglisht), vetëm nëse përputhet me PDF-në e re.</label>');
    }
  }
  if (col==='music') f.insertAdjacentHTML('afterbegin','<p class="fine">Ngarko audio deri në 12 MB ose video deri në 25 MB. Mund të vendosësh edhe të dyja, me skedarë ose lidhje direkte.</p>');
  if (col==='museum') {
    const {roomId, gallerySlot} = f.elements;
    const syncPlacement = event => {
      gallerySlot.disabled = !!roomId.value;
      gallerySlot.closest('label').style.display = roomId.value ? 'none' : '';
      if(roomId.value) gallerySlot.value='auto';
      else if(event) gallerySlot.value='';
    };
    roomId.addEventListener('change',syncPlacement);
    syncPlacement();
  }
  $$('.adm-tabs button', main).forEach(b => b.onclick = () => { wrap.dataset.view = b.dataset.v; $$('.adm-tabs button', main).forEach(x => x.classList.toggle('on', x === b)); renderPv(); });
  let dirty = !!kept;
  const forget = () => { dirty = false; keepForm(slot, null); };
  if (kept) {
    f.insertAdjacentHTML('afterbegin', '<p class="adm-kept" role="status">U rikthyen ndryshimet që nuk i kishe ruajtur. <button type="button" data-forget>Hidhi poshtë</button></p>');
    $('[data-forget]', f).onclick = () => { forget(); edit(col, id, draft); };
  }
  $('[data-back]', f).onclick = () => { if (dirty && !confirm('Të hidhen ndryshimet e paruajtura të këtij formulari?')) return; forget(); panel(col); };
  if (it && col!=='covers') $('[data-delete]', f).onclick = () => remove(col, it.id);

  // Pamja live
  let pvT;
  const renderPv = () => {
    if (!pv) return;
    const box = $('#admPv'); if (!box) return;
    const d = collect(f, s.fields, base); d.id = d.id || 'draft';
    if (col === 'churches' && !d.html && base.html && !('html' in htmls)) d.html = base.html;
    box.innerHTML = pv(d);
    if(col==='materials'){
      const pages=(f._materialPrepared||d.materialData)?.faqet||[];
      if(pages.length)box.insertAdjacentHTML('beforeend',`<section><h3>Parapamje · ${pages.length} faqe</h3>${pages.map((p,i)=>`<figure><img style="width:100%;height:auto" src="${esc(p.s)}" alt="Faqja ${i+1}"><figcaption>Faqja ${i+1}</figcaption></figure>`).join('')}</section>`);
    }
    $$('[data-reveal]', box).forEach(x => x.classList.add('in'));
    $$('.meter i', box).forEach(m => m.style.transform = `scaleX(${m.dataset.pct / 100})`);
    $$('[data-bind]', box).forEach(el => {
      try { el.contentEditable = 'plaintext-only'; } catch { el.contentEditable = 'true'; }
      if (el.contentEditable !== 'plaintext-only') el.contentEditable = 'true';
      el.addEventListener('input', () => setField(f, el.dataset.bind, el.innerText.replace(/\n{3,}/g, '\n\n').replace(/^“|”$/g, '').trim()));
    });
  };
  const start = kept ? '' : brief(collect(f, s.fields, {}));
  const check = () => { const out = collect(f, s.fields, base); return [...problemsOf(f, s.fields, out, it), ...crossProblems(col, out, it)]; };
  const fail = (key, text) => showProblems(f, [[key, text]]);
  wire(f, () => {
    clearTimeout(pvT); pvT = setTimeout(renderPv, 160);
    const now = collect(f, s.fields, {});
    dirty = brief(now) !== start;
    // Faqet e një PDF-je të re janë shumë të mëdha për draftin: skedari zgjidhet sërish.
    if (f._materialPrepared) { delete now.pdf; delete now.cover; }
    keepForm(slot, dirty ? now : null);
    if ($('.adm-err', f)) clearProblems(f, new Set(check().map(row => row[0])));
  }, base);
  renderPv();

  const save = async () => {
    tidyLinks(f, s.fields);
    const problems = check();
    if (problems.length) return showProblems(f, problems);
    const out = collect(f, s.fields, it ? { ...it } : { ...base, id: base.id || V.uid() });
    if (!out.id) out.id = V.uid();
    if(col==='materials'){
      if($('[data-pdffield] input[type=file]',f).disabled){V.toast('Prit të përfundojë përpunimi i PDF-së.');return false;}
      if(f._materialPrepared){out.materialData=f._materialPrepared;}
      else if(it?.pdf&&!out.pdf)out.pdf=it.pdf;
      if(out.materialData&&f.elements.keepMaterialText){
        const reviewed=base.tekst||base.previousText;
        if(reviewed)out.previousText=reviewed;
        if(reviewed&&f.elements.keepMaterialText.checked)out.tekst=reviewed;
        else delete out.tekst;
      }else if(f._materialPrepared)delete out.tekst;
      if(!out.materialData?.faqet?.length&&!out.tekst&&!out.pdf)return fail('pdf','Ngarko një PDF para ruajtjes.');
      if(!out.cover)return fail('cover','Vendos kopertinën.');
    }
    if (col==='museumRooms' && (!out.name || V.DB.museumRooms.some(room=>room.id!==out.id && museumKey(room.name)===museumKey(out.name)))) {
      return fail('name','Vendos një emër të veçantë për dhomën.');
    }
    if (col==='music' && ((!out.audio && !out.video) || !validTrack(out.audio,'audio') || !validTrack(out.video,'video'))) {
      return fail(out.video&&!validTrack(out.video,'video')?'video':'audio','Ngarko audio ose video. Lidhjet duhet të çojnë direkt te skedari MP3, M4A, WAV, OGG ose MP4.');
    }
    if(col==='covers'){
      const photo=$('input[type=file]',f);
      if(photo.disabled){V.toast('Prit të përfundojë ngarkimi i fotos.');return false;}
      if(out.theme==='Automatike')out.theme='';
      if(!out.image)return fail('image','Ngarko foton e kopertinës.');
      delete out.from;delete out.until;delete out.annual;
    }
    if (col === 'museum' && inventoryOwner(out)) {
      return fail('inventoryNo','Ky numër inventari i përket një objekti tjetër.');
    }
    if (['museum','music','daily'].includes(col) && $('input[type=file]:disabled',f)) {
      V.toast('Prit të përfundojë ngarkimi i materialit.');
      return false;
    }
    if(col==='daily'){
      const problem=dailyProblem(out);
      if(problem)return fail(/Instagram/.test(problem)?'instagramUrl':/PDF/.test(problem)?'attachment':/MP4/.test(problem)?'video':/tjera/.test(problem)?'photos':'image',problem);
      if((out.visibility||'Publikuar')==='Publikuar'&&!out.publishAt&&(!it||it.visibility==='Fshehur'||it.visibility==='Së shpejti'))out.publishedAt=new Date().toISOString();
    }
    if (col==='museum' && out.roomId) out.gallerySlot='auto';
    if (col === 'museum' && out.gallerySlot) {
      if (!out.image && out.gallerySlot === 'auto' && !out.roomId) out.gallerySlot = '';
      if(out.gallerySlot && !V.DB.museumRooms.some(room=>room.id===assignedRoom(out))) {
        return fail('roomId','Zgjidh një dhomë ose ruaje vetëm në arkiv.');
      }
      const error = galleryError(out);
      if (error) return fail(out.roomId||/foto/.test(error)?'image':'gallerySlot',error);
    }
    if (col === 'forum' && !out.replies) out.replies = [];
    if (f.dataset.pages) out.pages = +f.dataset.pages;
    if (col === 'news' && out.featured) V.DB.news.forEach(n => { if (n.id !== out.id) n.featured = false; });
    V.DB[col] ||= [];
    if (it) V.DB[col][V.DB[col].indexOf(it)] = out; else V.DB[col].push(out);
    try {
      await commit();
      forget(); clearProblems(f);
      V.toast(col==='forum'&&depot&&!depot.single?'U ruajt në serverin privat.':out.visibility==='Fshehur'?'U ruajt. Zgjidh “Ruaj & Publiko” për ta hequr nga faqja.':'U ruajt ✓');
      return true;
    } catch (err) {
      const index=V.DB[col].indexOf(out);
      if(index>=0){if(it)V.DB[col][index]=it;else V.DB[col].splice(index,1);}
      V.toast((/^Error$/.test(err?.name)&&err.message||'Ruajtja dështoi. Hapësira e pajisjes mund të jetë plot.')+' Teksti mbeti në formular.');return false;
    }
  };
  current = {f, col, save, dirty:() => dirty};
  f.onsubmit = async e => { e.preventDefault(); if (await save()) panel(col); };
  $('[data-savepub]', f).onclick = async () => { if (await save()) { panel(col); quickPublish(); } };
}

// Shkruan në formular vlerën e ndryshuar direkt në pamje
function setField(f, path, val) {
  const p = path.split('.');
  if (p.length === 3) {
    const li = $$(`[data-list="${p[0]}"] .adm-li`, f)[+p[1]];
    const el = li && $(`[data-f="${p[2]}"]`, li); if (el) el.value = val;
    return;
  }
  const el = f.elements[path]; if (el && el.type !== 'file') el.value = val;
}

/* ---------- Cilësimet & Profili ---------- */
function settings() {
  const S = V.DB.settings, main = $('#admMain'), kept = unsaved.get('settings');
  Object.keys(blobs).forEach(k => delete blobs[k]);
  main.innerHTML = `<div class="adm-bar"><h2>⚙️ Cilësimet & Profili</h2></div>${kept?'<p class="adm-kept" role="status">U rikthyen ndryshimet që nuk i kishe ruajtur. <button type="button" data-forget>Hidhi poshtë</button></p>':''}<p class="fine">Dukshmëria e seksioneve kontrollon ballinën dhe menutë. Automatik ruan sjelljen ekzistuese. Ruaj dhe publiko për vizitorët.</p>
    ${VISIBILITY_NOTE}
    <form class="adm-form" id="admSet" style="max-width:820px">${SETTINGS.map(f => fieldHTML(f, kept?.[f[0]] ?? S[f[0]] ?? (f[0].startsWith('section_')?'Automatik':undefined))).join('')}
      <div class="adm-actions"><button class="btn btn--primary"><span>Ruaj</span><i>✓</i></button></div></form>
    ${PUBLIC?'<p class="fine" style="margin-top:22px;max-width:820px">Kodi i hyrjes vlen vetëm për këtë pajisje. Për ta ndryshuar, dil nga admini dhe te hyrja zgjidh «Përdor token tjetër».</p>':`<form class="adm-card" id="admPass" style="margin-top:30px"><h3>Ndrysho fjalëkalimin</h3>
      <input type="password" name="o" placeholder="Fjalëkalimi aktual" required autocomplete="current-password">
      <input type="password" name="n" placeholder="Fjalëkalimi i ri (min. 6)" minlength="6" required autocomplete="new-password">
      <button class="btn btn--ghost btn--sm" style="justify-self:start"><span>Ndrysho</span></button></form>
    <form class="adm-card" id="admRec"><h3>Kodi rezervë</h3>
      <p>Me këtë kod rivendos fjalëkalimin nëse e harron (“Harrova fjalëkalimin” te hyrja). Mbaje diku të sigurt.</p>
      <input type="password" name="o" placeholder="Fjalëkalimi aktual" required autocomplete="current-password">
      <input type="password" name="c" placeholder="Kodi rezervë i ri (min. 6 shifra/shkronja)" minlength="6" required autocomplete="off">
      <button class="btn btn--ghost btn--sm" style="justify-self:start"><span>Ndrysho kodin</span></button></form>`}`;
  main.onclick = null;
  const f = $('#admSet'), start = kept ? '' : brief(collect(f, SETTINGS, {})), check = () => problemsOf(f, SETTINGS, collect(f, SETTINGS, {}), S);
  let dirty = !!kept;
  f.noValidate = true;
  if (kept) $('[data-forget]', main).onclick = () => { keepForm('settings', null); settings(); };
  wire(f, () => {
    const now = collect(f, SETTINGS, {});
    dirty = brief(now) !== start; keepForm('settings', dirty ? now : null);
    if ($('.adm-err', f)) clearProblems(f, new Set(check().map(row => row[0])));
  });
  const save = async () => {
    tidyLinks(f, SETTINGS);
    const problems = check(); if (problems.length) return showProblems(f, problems);
    const before = {...S};
    Object.assign(S, collect(f, SETTINGS, {}));
    try { await commit(); } catch { for (const k of Object.keys(S)) delete S[k]; Object.assign(S, before); V.toast('Cilësimet nuk u ruajtën. Provo sërish.'); return false; }
    dirty = false; keepForm('settings', null); $('.adm-kept', main)?.remove(); V.toast('Cilësimet u ruajtën ✓'); return true;
  };
  current = {f, col:'settings', save, dirty:() => dirty};
  f.onsubmit = e => { e.preventDefault(); save(); };
  if (PUBLIC) return;
  $('#admRec').onsubmit = async e => {
    e.preventDefault(); const p = e.target;
    if (await sha(p.o.value) !== S.adminHash) return V.toast('Fjalëkalimi aktual është gabim');
    S.recoveryHash = await recHash(p.c.value.trim()); await commit(); p.reset(); V.toast('Kodi rezervë u ndryshua ✓');
  };
  $('#admPass').onsubmit = async e => {
    e.preventDefault(); const p = e.target;
    if (await sha(p.o.value) !== S.adminHash) return V.toast('Fjalëkalimi aktual është gabim');
    S.adminHash = await sha(p.n.value); await commit(); p.reset(); V.toast('Fjalëkalimi u ndryshua ✓');
  };
}

/* ---------- Qendra e Kronikave, Skedulimit & Automatizimit ---------- */
function autoHub() {
  const main = $('#admMain');
  const api = window.vkChroniclesAPI;
  const chSched = api?.scheduled?.() || [];
  const chAll = api?.all?.() || [];
  const dbSched = Object.entries(SCHEMA).flatMap(([col, s]) => (V.DB[col] || []).filter(x => V.isScheduledFuture?.(x)).map(x => ({ col, label: s.label, icon: s.icon, id: x.id, title: x[s.title] || '(pa titull)', publishAt: x.publishAt })));

  main.innerHTML = `<div class="adm-bar"><h2>⚡ Kronikat, Skedulimi &amp; Automatizimi</h2>
    <div style="display:flex;gap:8px;flex-wrap:wrap">
      <button type="button" class="btn btn--primary" id="admNewChronicle"><span>+ Krijo / Skedulo Kronikë</span></button>
    </div></div>

    <div class="adm-card">
      <h3>✨ Veprime Automatike me 1 Klik</h3>
      <p>Përdor këto mjete për të rregulluar automatikisht titujt dhe citimet e gjithë arkivit.</p>
      <div style="display:flex;gap:10px;flex-wrap:wrap">
        <button type="button" class="btn btn--ghost btn--sm" id="admAutoClean"><span>✨ Rregullo automatikisht titujt &amp; citimet</span></button>
      </div>
    </div>

    <div class="adm-card">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap">
        <h3>🗓️ Postime të skeduluara për më vonë (${chSched.length + dbSched.length})</h3>
        ${chSched.length > 1 ? `<div style="display:flex;gap:6px;flex-wrap:wrap">
          <button type="button" class="btn btn--ghost btn--sm" data-autospace="12"><span>⏱️ Radhit çdo 12 orë</span></button>
          <button type="button" class="btn btn--ghost btn--sm" data-autospace="24"><span>⏱️ Radhit çdo 24 orë (ora 10:00)</span></button>
        </div>` : ''}
      </div>
      <p>Pas “☁️ Ruaj &amp; Publiko”, postimi i skeduluar ruhet privatisht dhe askush nuk e lexon dot para kohe. Botohet vetë <b>herën e parë që hap panelin</b> pas datës dhe orës së caktuar.</p>
      <div class="adm-list">
        ${chSched.map(p => `<div class="adm-row" style="border-style:dashed">
          <img src="${esc(p.thumb || V.ph(p.id, ''))}" alt="">
          <div><b>${esc(p.title)}</b><span><em style="color:var(--vk-remap-90b8ff,#90b8ff);font-style:normal;font-weight:700">🕒 ${esc(V.fmtSched(p.publishAt))}</em> · Kronikë</span></div>
          <button type="button" data-chpubnow="${esc(p.id)}" title="Publiko menjëherë">🚀</button>
          <button type="button" data-chedit="${esc(p.id)}" title="Ndrysho / Riskedulo">✎</button>
        </div>`).join('')}
        ${dbSched.map(x => `<div class="adm-row" style="border-style:dashed">
          <div><b>${esc(x.icon + ' ' + x.title)}</b><span><em style="color:var(--vk-remap-90b8ff,#90b8ff);font-style:normal;font-weight:700">🕒 ${esc(V.fmtSched(x.publishAt))}</em> · ${esc(x.label)}</span></div>
          <button type="button" data-dbpubnow="${esc(x.col)}|${esc(x.id)}" title="Publiko menjëherë">🚀</button>
          <button type="button" data-dbedit="${esc(x.col)}|${esc(x.id)}" title="Ndrysho">✎</button>
        </div>`).join('')}
        ${(!chSched.length && !dbSched.length) ? '<div class="empty">Asnjë postim i skeduluar aktualisht. Shtyp “+ Krijo / Skedulo Kronikë” ose vendos datën/orën te çdo seksion.</div>' : ''}
      </div>
    </div>

    <div class="adm-card" style="max-width:1000px">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap">
        <h3>📚 Kërko &amp; Redakto çdo Kronikë (${chAll.length})</h3>
        <input id="admChSearch" placeholder="Kërko sipas titullit, datës, autorit…" style="max-width:320px;padding:9px 14px">
      </div>
      <div class="adm-list" id="admChList"></div>
    </div>`;

  const paintCh = (q = '') => {
    const qq = q.trim().toLowerCase();
    const rows = (qq ? chAll.filter(p => (p.title + ' ' + (p.body || '') + ' ' + p.date + ' ' + p.citimi).toLowerCase().includes(qq)) : chAll).slice(0, 40);
    $('#admChList', main).innerHTML = rows.length ? rows.map(p => `<div class="adm-row">
      <img src="${esc(p.thumb || V.ph(p.id, ''))}" alt="">
      <div><b>${p.pinned ? '📌 ' : ''}${esc(p.title)}</b><span>${p.scheduled ? `<em style="color:var(--vk-remap-90b8ff,#90b8ff);font-style:normal;font-weight:700">🕒 ${esc(V.fmtSched(p.publishAt))}</em> · ` : ''}${esc(p.date || '')} · ${esc(p.citimi || '')}</span></div>
      <button type="button" data-chview="${esc(p.id)}" title="Shiko në ekran të plotë">⛶</button>
      <button type="button" data-chedit="${esc(p.id)}" title="Redakto titullin, fotot, citimin ose skedulo">✎</button>
    </div>`).join('') : '<div class="empty">Asnjë kronikë nuk përputhet.</div>';
  };
  paintCh();
  $('#admChSearch', main).oninput = e => paintCh(e.target.value);

  $('#admNewChronicle', main).onclick = () => { hide(); api?.create?.(); };
  $('#admAutoClean', main).onclick = async () => { await api?.autoCleanAll?.(); panel('auto'); };

  main.onclick = async e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.chedit) { hide(); api?.edit?.(b.dataset.chedit); return; }
    if (b.dataset.chview) { hide(); api?.openCinema?.(b.dataset.chview, 0); return; }
    if (b.dataset.chpubnow) {
      const id = b.dataset.chpubnow;
      V.DB.ig = V.DB.ig || {}; V.DB.ig.ov = V.DB.ig.ov || {};
      V.DB.ig.ov[id] = { ...(V.DB.ig.ov[id] || {}), publishAt: '' };
      const c = (V.DB.ig.custom || []).find(x => x.id === id); if (c) c.publishAt = '';
      await commit(); V.toast('🚀 Kronika u publikua menjëherë!'); panel('auto'); return;
    }
    if (b.dataset.dbpubnow) {
      const [col, id] = b.dataset.dbpubnow.split('|');
      const it = (V.DB[col] || []).find(x => x.id === id);
      if (it) { it.publishAt = ''; await commit(); V.toast('🚀 U publikua menjëherë!'); panel('auto'); }
      return;
    }
    if (b.dataset.dbedit) {
      const [col, id] = b.dataset.dbedit.split('|');
      curTab = col; edit(col, id); return;
    }
    if (b.dataset.autospace) {
      const hrs = +b.dataset.autospace;
      let t = new Date();
      if (hrs === 24) { t.setDate(t.getDate() + 1); t.setHours(10, 0, 0, 0); }
      else { t = new Date(Date.now() + 2 * 3600000); t.setMinutes(0, 0, 0); }
      V.DB.ig = V.DB.ig || {}; V.DB.ig.ov = V.DB.ig.ov || {};
      chSched.forEach((p, i) => {
        const dt = new Date(t.getTime() + i * hrs * 3600000);
        const iso = new Date(dt.getTime() - dt.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
        V.DB.ig.ov[p.id] = { ...(V.DB.ig.ov[p.id] || {}), publishAt: iso };
        const c = (V.DB.ig.custom || []).find(x => x.id === p.id); if (c) c.publishAt = iso;
      });
      await commit(); V.toast(`⏱️ U radhitën automatikisht ${chSched.length} postime!`); panel('auto');
    }
  };
}

/* ---------- Moderimi ---------- */
function moderim() {
  const U = V.USER, main = $('#admMain');
  const reps = Object.entries(U.replies).flatMap(([tid, arr]) => (arr || []).map((r, i) => ({ ...r, tid, i })));
  main.innerHTML = `<div class="adm-bar"><h2>🛡️ Moderim</h2></div>
    <div class="adm-card"><p>Këtu shfaqen temat dhe komentet e vizitorëve <b>në këtë pajisje</b>. “Mirato” i kalon në përmbajtjen zyrtare (që del te të gjithë pas publikimit).</p></div>
    <h3 style="font-family:var(--serif);font-size:22px;margin:10px 0">Tema (${U.forum.length})</h3>
    <div class="adm-list">${U.forum.map(t => `<div class="adm-row"><div><b>${esc(t.title)}</b><span>${esc(t.author)} · ${esc(t.type)} · ${esc(t.date)}</span></div>
      <button data-ok="${esc(t.id)}" title="Mirato">✓</button><button data-rm="${esc(t.id)}" title="Fshi">🗑</button></div>`).join('') || '<div class="empty">Asnjë temë nga vizitorët.</div>'}</div>
    <h3 style="font-family:var(--serif);font-size:22px;margin:24px 0 10px">Komente (${reps.length})</h3>
    <div class="adm-list">${reps.map(r => `<div class="adm-row"><div><b>${esc(r.body)}</b><span>${esc(r.author)}</span></div>
      <button data-rok="${esc(r.tid)}|${r.i}" title="Mirato">✓</button><button data-rrm="${esc(r.tid)}|${r.i}" title="Fshi">🗑</button></div>`).join('') || '<div class="empty">Asnjë koment nga vizitorët.</div>'}</div>`;
  main.onclick = async e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.ok || b.dataset.rm) {
      const id = b.dataset.ok || b.dataset.rm, t = U.forum.find(x => x.id === id);
      U.forum = U.forum.filter(x => x.id !== id);
      if (b.dataset.ok && t) { V.DB.forum.push(t); await commit(); }
    } else {
      const [tid, i] = (b.dataset.rok || b.dataset.rrm).split('|'); const r = U.replies[tid].splice(+i, 1)[0];
      if (b.dataset.rok) { const t = V.DB.forum.find(x => x.id === tid) || U.forum.find(x => x.id === tid); if (t) { (t.replies ||= []).push(r); await commit(); } }
    }
    await V.saveUser(); V.renderAll(); panel('moderim');
  };
}

/* =========================================================
   PUBLIKIMI AUTOMATIK — GitHub Pages
   Tokeni ruhet VETËM në këtë shfletues, kurrë në data.js.
   ========================================================= */
let activeToken = '';
async function readyForAdmin(){
  if(document.body.classList.contains('ready'))return;
  await new Promise(resolve=>addEventListener('vk-ready',resolve,{once:true}));
}
async function restoreLiveSession(){
  if(!PUBLIC||isIn())return isIn();
  if(resumeTask)return resumeTask;
  resumeTask=(async()=>{
    resumeProblem='';
    try{
      await readyForAdmin();
      const value=await window.VKAdminVault?.resumeSession();
      if(!value)return false;
      activeToken=value.token;
      {const cfg=lsGet('vk_gh',{});lsSet('vk_gh',{...LIVE,token:'',auto:cfg.autoPref==='v2'?!!cfg.auto:true,autoPref:cfg.autoPref||'v2'});}
      const r=await ghApi('');
      if(!r||!r.permissions?.push)throw Error('Tokeni i ruajtur nuk ka qasje shkrimi te vithkuqi-live.');
      const head=await liveVersion(true);
      await connectPrivate(head);
      if(!await window.VKAdminVault.isCurrent(value.sid)){resetLiveState();return false;}
      activeSessionId=value.sid;
      const restored=await resumeDraft();
      setIn(true);syncAdminBar();if(dueNow()|relinked()|!!restored)queueAutoPublish();return true;
    }catch(err){resetLiveState();resumeProblem=reason(err);return false;}
  })();
  try{return await resumeTask;}finally{resumeTask=null;}
}
if(PUBLIC){
  window.VKAdminVault?.watchSession(async()=>{
    if(activeSessionId&&!(await window.VKAdminVault.isCurrent(activeSessionId).catch(()=>false))){
      resetLiveState();hide();location.reload();return;
    }
    if(!isIn())await restoreLiveSession();
  });
  // Të gjithë hash/faqja=... hyjnë në të njëjtin sesion të pajisjes.
  if(document.body.classList.contains('ready'))setTimeout(()=>restoreLiveSession(),0);
  else addEventListener('vk-ready',()=>restoreLiveSession(),{once:true});
  // Kur kthehet lidhja: sesioni verifikohet dhe publikimi i ndalur niset sërish.
  addEventListener('online',()=>{
    if(isIn()){if(offlineStop){offlineStop=false;queueAutoPublish();}}
    else if(resumeProblem&&!$('#admLogin'))restoreLiveSession();
  });
}
V.syncForum=async()=>{
  if(!isIn()||!depot)return;
  try{await depot.saveForum(V.DB.forum);}
  catch(e){V.toast('Forumi nuk u ruajt në server. '+e.message);throw e;}
};
V.safeDraft=()=>publicCopy(V.DB);
async function connectPrivate(head){
  const next=window.VKDepot.create(activeToken,ghApi,b64Text,fromB64,async()=>!PUBLIC||(isIn()&&(!activeSessionId||await window.VKAdminVault.isCurrent(activeSessionId))));
  const copy=V.clone(V.DB);
  const posts=await next.load(copy,head,!PUBLIC);
  V.DB=copy;depot=next;
  V.privateMaterialPDF=ref=>{if(!isIn()||!depot)throw Error('Hyr në panelin privat.');return depot.original(ref);};
  window.vkChroniclesAPI?.restorePosts(posts);
}

const fromB64 = b64 => new TextDecoder().decode(Uint8Array.from(atob(b64.replace(/\s/g, '')), c => c.charCodeAt(0)));
/* Versioni live i data.js. Nëse dikush tjetër (telefoni, kompjuteri ose një agjent) ka publikuar
   pasi u hap kjo faqe, publikimi ndalet që të mos fshihen ndryshimet e tij. */
async function liveBase(refresh=false,ref=gh().branch||'main') {
  const f = await ghApi(`/contents/assets/js/data.js?ref=${encodeURIComponent(ref)}`);
  if (!f?.sha) throw new Error('data.js nuk u gjet te depoja live.');
  const blob = await ghApi(`/git/blobs/${f.sha}`);
  const txt = fromB64(blob.content), at = txt.indexOf('window.VK_DATA =');
  const remote = JSON.parse(txt.slice(at + 16).trim().replace(/;\s*$/, ''));
  const base = window.VKEditorial?.rawData ?? JSON.stringify(window.VK_DATA);
  if (JSON.stringify(remote) !== base) {
    // Vetëm hyrja fillestare e autorizuar, përpara çdo redaktimi, merr versionin autentik të depos.
    if(!refresh || !PUBLIC || isIn())throw new Error('Faqja live ka ndryshime më të reja se kjo që ke hapur. Rifresko faqen dhe provo sërish.');
    if(!remote || typeof remote.settings!=='object' || !Array.isArray(remote.news) || !Array.isArray(remote.figures) || !Array.isArray(remote.books))throw Error('Të dhënat e depos nuk janë të vlefshme.');
    const fresh=V.clone(remote);
    window.VKEditorial?.merge(fresh);
    prepareCollections(fresh);
    V.DB=fresh;window.VK_DATA=V.clone(fresh);
    if(window.VKEditorial)window.VKEditorial.rawData=JSON.stringify(remote);
  }
  liveSha = f.sha;
}
// Draftet e pajisjes janë të enkriptuara. Nuk zëvendësojnë versionin e ri të serverit.
const DRAFT_PATHS=['assets/js/data.js','data/postime.json','data/materiale.json','data/evetari.json'];
async function versionStamp(head,known){
 const hashes=await Promise.all(DRAFT_PATHS.map((path,i)=>i===0&&known?known:
  ghApi('/contents/'+path+'?ref='+encodeURIComponent(head)).then(f=>f?.sha)));
 if(hashes.some(x=>!/^([a-f0-9]{40})$/.test(x||'')))throw Error('Versioni i koleksioneve nuk u lexua.');
 return hashes.join(':');
}
async function liveVersion(refresh){
 const r=await ghApi('/git/ref/heads/main'),head=r?.object?.sha;
 if(!head)throw Error('Versioni i depos nuk u gjet.');
 await liveBase(refresh,head);liveStamp=await versionStamp(head,liveSha);return head;
}
function sessionDraftData(){
 // Forumi privat ka kontrollin e vet dhe ngarkohet gjithmonë nga serveri.
 const d=V.clone(V.DB);delete d.forum;delete d._marks;delete d._quiet;delete d._single;
 return JSON.parse(JSON.stringify(d,(key,value)=>/^(?:password|token|accessToken|apiKey|privateKey|adminHash|recoveryHash|__proto__|constructor|prototype)$/i.test(key)?undefined:value));
}
V.saveSessionDraft=async quiet=>{
 if(!PUBLIC||!isIn()||!activeSessionId||!liveStamp)return;
 try{await window.VKAdminVault.saveDraft(activeSessionId,liveStamp,{...sessionDraftData(),_marks:baseMarks,_quiet:quiet===true,_single:!!depot?.single});return true;}
 catch{V.toast('Drafti i enkriptuar nuk u ruajt. Mos e mbyll faqen para publikimit.');return false;}
};
let baseMarks={};
// quiet: në draft mbetën vetëm zërat që nuk botohen dot pa arkivin privat. Rifreskimi nuk nis një publikim të ri për ta.
const isDraft=d=>!!d?.settings&&Array.isArray(d.news)&&Array.isArray(d.figures)&&Array.isArray(d.books);
async function resumeDraft(){
 if(!activeSessionId||!liveStamp)return;
 prepareCollections(V.DB); // vlerat që i vendos vetë paneli nuk janë ndryshime
 baseMarks=window.VKMerge.marks(V.DB);
 let restored;
 try{for(const [slot,row] of await window.VKAdminVault.readForms(activeSessionId))unsaved.set(slot,row);}catch{}
 try{
  const draft=await window.VKAdminVault.readDraft(activeSessionId,liveStamp),same=isDraft(draft)&&(draft._vault||'')===(V.DB._vault||'');
  if(same){
   const {_marks,_quiet,_single,...rows}=draft;
   if(_marks)baseMarks=_marks;
   V.DB={...rows,forum:V.DB.forum};
   if(_single&&!depot.single)depot.refill(V.DB);
   restored=!_quiet||!depot.single;
   if(!_quiet)V.toast('Drafti i paruajtur live u rikthye në këtë version.');
  }
  const older=draft&&!same?{stamp:liveStamp,value:draft}:await window.VKAdminVault.olderDraft(activeSessionId,liveStamp);
  if(isDraft(older?.value))offerMerge(older);
 }catch{V.toast('Drafti i enkriptuar nuk u hap. Versioni i serverit mbeti i paprekur.');}
 return restored;
}
// Drafti u nis mbi një version më të vjetër. Asgjë nuk përzihet pa pyetur: tregohen zërat dhe zgjedh administratori.
function offerMerge({stamp,value}){
 const merged=keep=>window.VKMerge.merge(value,V.DB,value._marks||{},keep),{changed,clashes}=merged('mine');
 const drop=()=>window.VKAdminVault.clearDraft(activeSessionId,stamp).catch(()=>{});
 if(!changed.length)return drop();
 const label=({at,name})=>{const [col,key]=at.split('\u0001');return col==='settings'?SETTINGS.find(x=>x[0]===key)?.[1]||'Cilësimet':col==='ig'?'Kronikat':name;};
 const names=rows=>{const all=[...new Set(rows.map(label))];return all.slice(0,5).join(', ')+(all.length>5?` dhe ${all.length-5} të tjera`:'');};
 const apply=keep=>async()=>{
  const before=V.DB;V.DB=merged(keep).db;
  try{await commit();if(!await V.saveSessionDraft())throw Error();}
  catch{V.DB=before;V.renderAll();V.toast('Bashkimi nuk u ruajt. Drafti është ende në pajisje.');return;}
  await drop();notice('draft');V.toast('Ndryshimet u bashkuan me versionin e ri. Shikoji dhe zgjidh “Ruaj & Publiko”.');
  if(root.classList.contains('open')&&!current?.f.isConnected)panel(curTab);
 };
 const forget=['Fshije draftin',async()=>{if(!confirm('Të fshihet drafti me këto ndryshime? Nuk kthehet më.'))return;await drop();notice('draft');}];
 notice('draft',`Ke ndryshime të papublikuara nga një version më i vjetër i faqes: ${names(changed)}.`+
  (clashes.length?` Ndërkohë u ndryshuan edhe në faqe: ${names(clashes)}. Cilat të mbeten?`:''),
  clashes.length?[['Mbaj të miat',apply('mine')],['Mbaj ato të faqes',apply('live')],forget]:[['Bashkoji me versionin e ri',apply('mine')],forget]);
}
async function liveLogin(forceSetup=false) {
  let saved=false;
  try{saved=!forceSetup&&!!await window.VKAdminVault?.exists()}catch{}
  root.innerHTML = `<form class="adm-login" id="admLogin">
    <div style="font-family:var(--vith);font-size:64px;color:var(--ember)">𐕰</div>
    <h2>Administrimi</h2>
    <p>${saved?'Hyr në faqen tënde.':'Lidh GitHub një herë dhe krijo kodin e hyrjes në këtë pajisje.'}</p>
    <label>Emri<input type="text" name="first" placeholder="Emri" required autocomplete="given-name"></label>
    <label>Mbiemri<input type="text" name="last" placeholder="Mbiemri" required autocomplete="family-name"></label>
    <label>${saved?'Kodi':'Kodi i ri'}<input type="password" name="pin" placeholder="6 shifra" required inputmode="numeric" pattern="[0-9]{6}" maxlength="6" autocomplete="${saved?'current-password':'new-password'}"></label>
    ${saved?'':'<label>Përsërit kodin<input type="password" name="repeatPin" placeholder="6 shifra" required inputmode="numeric" pattern="[0-9]{6}" maxlength="6" autocomplete="new-password"></label><label>Token GitHub<input type="password" name="t" placeholder="Token GitHub" required autocomplete="off"></label><p class="fine">Leja Contents: Read and write për vithkuqi-live dhe vithkuqi-privat.</p>'}
    <p role="alert" hidden></p>
    <button class="btn btn--primary" style="justify-self:center"><span>${saved?'Hyr':'Lidh dhe hyr'}</span><i>→</i></button>
    ${saved?'<button type="button" data-setup class="fine">Përdor token tjetër</button>':''}
    <button type="button" class="fine" data-x style="justify-self:center">Anulo</button>
  </form>`;
  show();
  const f=$('#admLogin');f.first.focus();
  $('[data-x]',f).onclick=hide;
  if(saved)$('[data-setup]',f).onclick=()=>liveLogin(true);
  f.onsubmit=async e=>{
    e.preventDefault();
    const lock=Number(localStorage.getItem('vk_admin_rate_until')||0);
    if(Date.now()<Math.max(lockUntil,lock))return V.toast('Prit një minutë para se të provosh përsëri.');
    const btn=$('button.btn',f),msg=$('[role=alert]',f);
    btn.disabled=true;msg.hidden=true;
    const first=f.first.value.trim().normalize('NFC'),last=f.last.value.trim().normalize('NFC'),pin=f.pin.value;
    let localFailure=false,restoredDraft=false;
    try {
      if(first!=='Minuel'||last!=='Çollaku') {localFailure=true;throw Error('Emri, mbiemri ose kodi nuk përputhen.');}
      if(saved){
        localFailure=true;
        const p=await window.VKAdminVault.unlock(first,last,pin);
        localFailure=false;activeToken=p.token;
      }else{
        if(pin!==f.repeatPin.value){localFailure=true;throw Error('Kodet nuk përputhen.');}
        activeToken=f.t.value.trim();
      }
      lsSet('vk_gh',{...LIVE,token:'',auto:true,autoPref:'v2'});
      const r=await ghApi('');
      if(!r)throw Error('Tokeni nuk ka qasje te vithkuqi-live. Kontrollo repository-n e zgjedhur.');
      if(!r.permissions?.push)throw Error('Tokeni nuk ka lejen Contents: Read and write te vithkuqi-live.');
      const head=await liveVersion(true);
      await connectPrivate(head);
      if(!saved)try{
        if(!window.VKAdminVault)throw Error();
        await window.VKAdminVault.save({token:activeToken,first,last,pin,privateArchive:!depot.single});
      }catch{V.toast('Hyrja u hap, por ky shfletues nuk ruajti tokenin e enkriptuar.');}
      try{activeSessionId=await window.VKAdminVault.beginSession({token:activeToken,privateArchive:!depot.single});}
      catch{V.toast('Sesioni i enkriptuar nuk u ruajt; hyrja mbetet vetëm në këtë faqe.');}
      resumeProblem='';restoredDraft=await resumeDraft();
      localStorage.removeItem('vk_admin_rate_until');localStorage.removeItem('vk_admin_rate_fails');
    }catch(err){
      activeToken='';liveSha='';btn.disabled=false;msg.hidden=false;
      const explanation=reason(err)+(err.status===401?' Zgjidh «Përdor token tjetër».':'');
      msg.textContent=explanation;V.toast(explanation);
      if(localFailure){
        const n=Number(localStorage.getItem('vk_admin_rate_fails')||0)+1;
        if(n>=5){lockUntil=Date.now()+60000;localStorage.setItem('vk_admin_rate_until',String(lockUntil));localStorage.removeItem('vk_admin_rate_fails');}
        else localStorage.setItem('vk_admin_rate_fails',String(n));
      }
      shake(f);return;
    }
    finishLiveLogin();if(dueNow()||restoredDraft)queueAutoPublish();
  };
}
const gh = () => {
  const cfg = lsGet('vk_gh', { owner: '', repo: '', branch: 'main', auto: false });
  return { ...cfg, token: activeToken || '' };
};
let pubBusy = false;

const b64Text = str => { const bytes = new TextEncoder().encode(str); let bin = ''; for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000)); return btoa(bin); };
const fnv = s => { let h = 0x811c9dc5; const step = Math.max(1, Math.floor(s.length / 4000)); for (let i = 0; i < s.length; i += step) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36) + s.length.toString(36); };
const extOf = mime => ({ 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif', 'image/svg+xml': 'svg', 'video/mp4': 'mp4', 'video/webm': 'webm', 'video/quicktime': 'mov', 'application/pdf': 'pdf',
  'audio/mpeg':'mp3', 'audio/mp4':'m4a', 'audio/wav':'wav', 'audio/x-wav':'wav', 'audio/ogg':'ogg', 'audio/webm':'webm' }[mime] || 'bin');
const slug = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50);

const failure = (status, text, more) => Object.assign(Error(text), {status, ...more});
const CONFLICT = 'Dikush tjetër publikoi ndërkohë. Rifresko faqen: ndryshimet e tua mbeten dhe bashkohen me versionin e ri.';
// Çdo gabim bëhet një fjali e qartë. Përgjigjja e papërpunuar e GitHub-it nuk i tregohet administratorit.
function reason(err) {
  const s = err?.status;
  if (s === 0) return 'Nuk ka lidhje me GitHub. Kontrollo internetin.';
  if (s === 401) return 'Tokeni GitHub është i pavlefshëm ose ka skaduar.';
  if (err?.limit) return 'GitHub ka vënë një kufi të përkohshëm. Provo sërish pas disa minutash.';
  if (s === 403 || s === 404) return 'Tokeni nuk ka lejen Contents: Read and write te vithkuqi-live, ose ajo u hoq.';
  if (s === 413 || s === 422) return `GitHub e refuzoi ${err.file ? 'skedarin ' + err.file : 'një skedar'}. Zvogëloje ose hiqe, pastaj provo sërish.`;
  if (s >= 500) return 'GitHub nuk po përgjigjet. Provo sërish pas disa minutash.';
  return /^Error$/.test(err?.name) && err.message || 'Ndodhi një gabim i papritur. Provo sërish.';
}
/* Njoftimi që mbetet derisa të mbyllet: çfarë ndodhi dhe hapi tjetër. */
// Brenda panelit njoftimi ka vendin e vet mbi listë, që skedat dhe butonat të mbeten të lirë.
function seatNotes() {
  const main = root.classList.contains('open') && $('#admMain', root);
  if (noteBox) main ? main.before(noteBox) : document.body.append(noteBox);
}
function notice(key, text, actions = []) {
  if (!key) { noteBox?.remove(); noteBox = null; return; }
  if (noteBox) $(`[data-note="${key}"]`, noteBox)?.remove();
  if (!text) { if (noteBox && !noteBox.childElementCount) { noteBox.remove(); noteBox = null; } return; }
  if (!noteBox) { noteBox = document.createElement('div'); noteBox.id = 'vkAdminNotes'; seatNotes(); }
  const note = document.createElement('section'), p = document.createElement('p'), row = document.createElement('div');
  note.className = 'adm-note'; note.dataset.note = key; note.setAttribute('aria-label', 'Njoftim i panelit'); p.textContent = text;
  for (const [label, run] of [...actions, ['Mbyll', () => { if (key === 'vault') closedVault = text; notice(key); }]]) {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = label;
    b.onclick = async () => { b.disabled = true; try { await run(); } finally { b.disabled = false; } };
    row.append(b);
  }
  note.append(p, row); noteBox.append(note);
}
async function ghApi(path, opts = {}) {
  const write = !!opts.method && opts.method !== 'GET';
  if(PUBLIC&&write&&(!isIn()||(activeSessionId&&!await window.VKAdminVault.isCurrent(activeSessionId))))throw failure(-1,'Sesioni i administratorit është mbyllur.');
  const g = gh(), lost = () => { throw failure(0, 'Nuk ka lidhje me GitHub.'); };
  const r = await fetch(`https://api.github.com/repos/${encodeURIComponent(g.owner)}/${encodeURIComponent(g.repo)}${path}`, {
    cache:'no-store', redirect:'error', credentials:'omit', signal:path.startsWith('/git/blobs')?undefined:AbortSignal.timeout?.(45000), ...opts, headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${g.token}`, ...(opts.body ? { 'Content-Type': 'application/json' } : {}) }
  }).catch(lost);
  if (!r.ok && (write || r.status !== 404)) {
    let m = ''; try { m = String((await r.json()).message || ''); } catch {}
    throw failure(r.status, `GitHub ${r.status}: ${m}`, {limit:r.status === 429 || r.status === 403 && (r.headers.get('x-ratelimit-remaining') === '0' || /rate limit|abuse/i.test(m))});
  }
  return r.status === 404 ? null : r.json().catch(lost);
}
// Mbaje këtë përzgjedhje në përputhje me public_data te _burime/ndert_dist.py.
function publicCopy(source) {
  const now = Date.now();
  const hidden = row => row && typeof row === 'object' && (row.private || row.draft || row.visibility==='Fshehur' || row.visibility==='Së shpejti' ||
    (row.publishAt && !(typeof row.publishAt === 'string' && Date.parse(row.publishAt) <= now)));
  const omit = new Set(['textChoices','gazeta','_v','private','drafts','agentInbox']);
  const secret = /^(?:adminHash|recoveryHash|password|token|accessToken|apiKey|privateKey|__proto__|constructor|prototype)$/i;
  const prose = /^(?:title|body|excerpt|description|desc|bio|quote|name|author|text|tekst|short|summary|html)$/i;
  // Një adresë që ekzekuton kod nuk publikohet, edhe kur vjen nga një kopje e importuar.
  const unsafe = v => /^(?:javascript|vbscript|data:text\/html)/i.test(v.slice(0, 80).replace(/[\0- ]/g, ''));
  function copy(value, name = '') {
    if (typeof value === 'string' && (/^data:application\/pdf[;,]/i.test(value) || !prose.test(name) && unsafe(value))) return '';
    if (Array.isArray(value)) return value.filter(row => !hidden(row)).map(row => copy(row, name));
    if (!value || typeof value !== 'object') return value;
    return Object.fromEntries(Object.entries(value)
      .filter(([key,row]) => !(value === source && omit.has(key)) && !secret.test(key) && !hidden(row))
      .map(([key,row]) => {
        // Vetëm bashkëngjitja e një postimi të dukshëm lejohet si PDF publik.
        if(key==='attachment' && Array.isArray(source.daily) && source.daily.includes(value))
          return [key,dailyPDF(row)?row:''];
        return [key,copy(row,key)];
      }));
  }
  const data = copy(source);
  data.settings.publicSite='https://vithkuqi.com/';
  if(data.settings.forumStatus!=='Publikuar')data.forum=[];
  // Kronologjia e paprekur mbetet te data/koha.js, që përditësimet e saj të mos ngrijnë te data.js.
  if(window.VKKohaRows&&JSON.stringify(data.events)===JSON.stringify(window.VKKohaRows))delete data.events;
  if((data.settings.museumStatus||'Publikuar')!=='Publikuar'){data.museum=[];data.museumRooms=[];}
  data.settings.siteName = 'Vithkuqi___';
  if (data.covers) {
    data.covers = data.covers.filter(c => c.image).slice(0,1);
    if (data.covers.length) delete data.settings.heroImage;
  }
  for (const col of ['materials','books']) for (const row of data[col] || []) {
    delete row.download;
    // Ruaj skanimet tashmë publike, jo skedarët privatë të pajisjes.
    if(col==='books' && /^assets\/uploads\/[\w-]+\.pdf$/i.test(row.pdf||'') &&
       (depot?.knownScan(row.id,row.pdf)||window.VK_DATA.books?.some(b=>b.id===row.id && b.pdf===row.pdf && b.link===row.pdf))){
      row.link=row.pdf;
      continue;
    }
    if(col==='materials' && /^assets\/uploads\/[\w-]+\.pdf$/i.test(row.pdf||'') &&
       (depot?.knownScan('material:'+row.id,row.pdf)||window.VK_DATA.materials?.some(m=>m.id===row.id&&m.pdf===row.pdf)))continue;
    delete row.pdf;
    if (/\.pdf(?:[?#]|$)/i.test(row.link || '')) delete row.link;
  }
  if (data.ig) {
    const ig = data.ig, gone = new Set(ig.del || []), ok = new Set(ig.ok || []);
    for (const [id,row] of Object.entries(source.ig.ov || {})) if (hidden(row)) gone.add(id);
    for (const row of source.ig.custom || []) if (hidden(row) && row.id) gone.add(row.id);
    ig.del = [...gone].sort();
    ig.ov = Object.fromEntries(Object.entries(ig.ov || {}).filter(([id]) => !gone.has(id)));
    ig.custom = (ig.custom || []).filter(p => !gone.has(p.id) && p.imja !== false && (!p.prit || ok.has(p.id)));
  }
  if(data.settings.photoPositions&&window.VKPhotoPosition){
    const P=window.VKPhotoPosition,positions=data.settings.photoPositions;
    let old={};try{old=JSON.parse(window.VKEditorial?.rawData||'{}')?.settings?.photoPositions||{}}catch{}
    data.settings.photoPositions=Object.fromEntries(Object.entries(positions).filter(([k,v])=>P.row(data,k)||(k.startsWith('post/thumb/')&&P.validKey(k)&&Object.hasOwn(old,k)&&JSON.stringify(P.safe(old[k]))===JSON.stringify(P.safe(v))&&!data.ig?.del?.includes(k.split('/')[2])&&(!data.settings.section_lajme||data.settings.section_lajme==='Publikuar'))).map(([k,v])=>[k,P.safe(v)]));
  }
  return data;
}
async function publicFile(key) {
  if (!/^[\w.-]{1,160}$/.test(key)) throw new Error('Skedar i pavlefshëm.');
  const file = await V.Store.getFile(key);
  if (!file) throw new Error('Një skedar mungon në këtë pajisje. Ngarkoje sërish.');
  if (!/^(image|video|audio)\//i.test(file.type) || /svg/i.test(file.type)) throw new Error('Ky lloj skedari nuk mund të publikohet.');
  return file;
}
// Publikimi i fundit kur përgjigjja e GitHub-it humbi: herën tjetër shihet nëse u krye.
let attempt = null, offlineStop = false;
async function publishFailed(err) {
  const s = err?.status, kept = PUBLIC && await V.saveSessionDraft();
  const text = err?.unsure ? 'Lidhja u ndërpre në çastin e fundit. Kur të kthehet, provo sërish: paneli e sheh vetë nëse publikimi u krye.' : reason(err) + (err?.conflict ? '' : ' Te faqja nuk ndryshoi asgjë.');
  const retry = ['Provo sërish', () => quickPublish()];
  const relink = ['Rilidh GitHub', () => { notice('pub'); if (kept) resetLiveState(); return liveLogin(true); }];
  offlineStop = s === 0;
  V.toast('Publikimi dështoi. ' + reason(err));
  if (!PUBLIC) return;
  notice('pub', 'Publikimi dështoi. ' + text + (kept ? ' Ndryshimet e tua janë ruajtur në këtë pajisje.' : s === -1 ? '' : ' Mos e mbyll faqen: ndryshimet nuk u ruajtën në pajisje.'),
    err?.conflict ? [['Rifresko faqen', async () => { await flushForms(); location.reload(); }]] : s === -1 ? [['Hyr sërish', () => location.reload()]] : [401, 403, 404].includes(s) && !err.limit ? [relink, retry] : [retry]);
}
/* Publikimi përdor Git Data API: të gjithë skedarët (deri 100 MB secili) shkojnë në NJË commit */
async function publishGH(status) {
  if (!isIn()) return false;
  const g = gh();
  if (!g.token || !g.owner || !g.repo) { V.toast('Lidh fillimisht GitHub te “Publikimi”'); panel('publish'); return false; }
  if (pubBusy) return false;
  autoPending=false;clearTimeout(autoT);
  let publishedOK=false;
  pubBusy = true; refreshPubBtn(); notice('pub');
  const say = t => { if (status) status.textContent = t; };
  try {
    if(g.owner.toLowerCase()!=='nelo1231'||g.repo!=='vithkuqi-live'||g.branch!=='main')
      throw Error('Për të mbrojtur arkivin, zgjidh Nelo1231/vithkuqi-live dhe degën main.');
    const files = [];
    const branch = encodeURIComponent(g.branch);
    const ref = await ghApi(`/git/ref/heads/${branch}`);
    if (!ref) throw new Error(`Branch “${g.branch}” nuk u gjet. Ngarko fillimisht faqen në repository.`);
    const headSha = ref.object.sha, head = await ghApi(`/git/commits/${headSha}`);
    // Publikimi i mëparshëm ishte kryer: humbi vetëm përgjigjja. Nuk dërgohet dy herë.
    if (attempt?.sha === headSha) { const done = attempt; attempt = null; const more = await done.settle(); autoPending = false; if (!more) { V.toast('☁️ Publikimi ishte kryer. Pas ~1 minute e shohin të gjithë.'); return publishedOK = true; } }
    attempt = null;
    if (PUBLIC) {
      if (!liveSha||!liveStamp) await liveVersion(false);
      if(await versionStamp(headSha)!==liveStamp)throw failure(409,CONFLICT,{conflict:true});
    }
    if(!depot)await connectPrivate(headSha);
    const beforeStamp=liveStamp,beforeDraft=PUBLIC?JSON.stringify(sessionDraftData()):'';
    const source=V.clone(V.DB), DB=depot.copy(source,publicCopy), {held=[]}=depot.notes, sourceMarks=PUBLIC?window.VKMerge.marks(source):null, pdfs=new Map((source.materials||[]).map(m=>[m.id,m.pdf]));
    const blob = async (content, encoding, file) => (await ghApi('/git/blobs', { method: 'POST', body: JSON.stringify({ content, encoding }) }).catch(err => { throw Object.assign(err, {file}); })).sha;
    const seen = new Map();
    const add = async (path, content, encoding) => { if(removed.has(path))throw Error('I njëjti skedar është edhe publik edhe privat.'); if (seen.has(path)) return; say(`Duke ngarkuar ${path}…`); const sha = await blob(content, encoding, path); seen.set(path, sha); files.push({ path, mode: '100644', type: 'blob', sha }); };

    const removed=new Set();
    const remove=path=>{
      if(seen.has(path))throw Error('Skedari përdoret ende: '+path);
      removed.add(path);files.push({path,mode:'100644',type:'blob',sha:null});
    };
    say('Po ndajmë arkivin privat nga faqja publike…');
    const finish=await depot.stage(source,DB,head,add,remove,say,async key=>{
      if(!/^[\w.-]{1,160}$/.test(key))throw Error('Emër i pavlefshëm skedari.');
      const file=await V.Store.getFile(key);
      if(!file||!(/^(image|audio|video)\//.test(file.type)||file.type==='application/pdf'))throw Error('Mungon skedari privat i pajisjes.');
      return readURL(file);
    });
    // 1) Prezantimet HTML të kishave → kishat/<emri>.html
    for (const c of DB.churches || []) {
      if (!c.html) continue;
      const path = `kishat/${slug(c.name) || c.id}.html`;
      await add(path, c.html, 'utf-8'); c.file = path; c.html = '';
    }
    // 2) Vetëm media publike → assets/uploads/
    const walk = async o => {
      for (const k of Object.keys(o)) {
        const v = o[k];
        const attachment=k==='attachment' && DB.daily?.includes(o) && dailyPDF(v) && v.startsWith('data:');
        if (attachment || (typeof v === 'string' && /^data:(image\/|video\/|audio\/)/.test(v))) {
          if (/^data:image\/svg/i.test(v)) throw new Error(`Fotoja SVG te “${o.title || o.name || 'një zë'}” nuk publikohet. Ngarkoje si PNG, JPG ose WebP.`);
          const path = `assets/uploads/${fnv(v)}.${extOf(v.slice(5, v.indexOf(';')))}`;
          await add(path, v.slice(v.indexOf(',') + 1), 'base64'); o[k] = path;
        } else if (typeof v === 'string' && v.startsWith('idb:')) {
          const key = v.slice(4), b = await publicFile(key);
          if (b.size > GH_MAX) throw new Error(`“${o.title || o.name || 'skedari'}” është ${(b.size / 1048576).toFixed(0)} MB. Zvogëlo skedarin ose vendos një lidhje.`);
          const name = slug(o.title || o.name || '') || key;
          const path = `assets/uploads/${name}-${key.slice(-5)}.${extOf(b.type)}`;
          say(`Duke ngarkuar ${path} (${(b.size / 1048576).toFixed(1)} MB)…`);
          const url = await readURL(b);
          await add(path, url.slice(url.indexOf(',') + 1), 'base64'); o[k] = path;
        } else if (v && typeof v === 'object') await walk(v);
      }
    };
    await walk(DB);
    // 3) data.js
    const published = Date.now();
    const d = DB; d._published = published;
    await add('assets/js/data.js', `/* Vithkuqi___ — publikuar ${new Date().toLocaleString('sq-AL')} */\nwindow.VK_DATA = ${JSON.stringify(d, null, 1)};\n`, 'utf-8');
    // 4) një commit i vetëm
    say('Duke krijuar publikimin…');
    const tree = await ghApi('/git/trees', { method: 'POST', body: JSON.stringify({ base_tree: head.tree.sha, tree: files }) });
    const commit = await ghApi('/git/commits', { method: 'POST', body: JSON.stringify({ message: `Përditësim i faqes (${files.length} skedarë)`, tree: tree.sha, parents: [headSha] }) });
    // Pas këtij çasti faqja ka versionin e ri; këtu paneli e merr si bazë. Kthen true kur ka ndryshime të reja.
    const settle = async () => {
      const originals = finish() || {};
      lsSet('vk_gh_last', { at: published, uploads: files.length });
      if(!PUBLIC)return false;
      const changed=beforeDraft!==JSON.stringify(sessionDraftData()),oldHashes=beforeStamp.split(':');
      baseMarks=sourceMarks;
      for(const {col,id} of held)for(const at of col==='ig'?['ig\u0001custom\u0001'+id,'ig\u0001ov\u0001'+id]:[col+'\u0001'+id])delete baseMarks[at];
      liveSha=seen.get('assets/js/data.js')||'';
      liveStamp=DRAFT_PATHS.map((path,i)=>seen.get(path)||oldHashes[i]).join(':');
      V.DB._published=published;
      if(DB._vault)V.DB._vault=DB._vault;else delete V.DB._vault;
      // Origjinali që u arkivua nuk ngarkohet sërish herën tjetër.
      for(const row of V.DB.materials||[])if(originals[row.id]&&row.pdf&&row.pdf===pdfs.get(row.id))row.pdf='privatepdf:'+originals[row.id];
      if(activeSessionId&&beforeStamp)try{
        if(changed||held.length){if(await V.saveSessionDraft(!changed))await window.VKAdminVault.clearDraft(activeSessionId,beforeStamp);autoPending=changed;}
        else await window.VKAdminVault.clearDraft(activeSessionId,beforeStamp);
      }catch{V.toast('Publikimi u krye; kontrollo draftin lokal.');}
      return changed;
    };
    try { await ghApi(`/git/refs/heads/${branch}`, { method: 'PATCH', body: JSON.stringify({ sha: commit.sha }) }); }
    catch (err) {
      if (err.status === 409 || err.status === 422) throw failure(409, CONFLICT, {conflict:true});
      if (err.status > 0 && err.status < 500 || err.status === -1) throw err;
      // Përgjigjja humbi: dega tregon nëse publikimi u krye.
      const now = await ghApi(`/git/ref/heads/${branch}`).catch(() => null);
      if (now?.object?.sha !== commit.sha) { attempt = {sha: commit.sha, settle}; throw Object.assign(err, {unsure: !now}); }
    }
    await settle();
    const left = unsaved.size ? (unsaved.size === 1 ? ' Një formular mbeti i paruajtur.' : ` ${unsaved.size} formularë mbetën të paruajtur.`) : '';
    say('✓ U publikua! Faqja përditësohet për rreth 1 minutë.' + left);
    V.toast('☁️ U publikua! Pas ~1 minute e shohin të gjithë.' + left);
    archiveNotice();
    publishedOK=true;return true;
  } catch (err) {
    say('✕ ' + reason(err)); await publishFailed(err); return false;
  } finally { pubBusy = false; refreshPubBtn(); if(autoPending&&publishedOK)queueAutoPublish(); else if(!publishedOK){autoPending=false;clearTimeout(autoT);} }
}
/* Pas publikimit: çfarë mbeti jashtë arkivit privat dhe si lidhet ai. Asgjë nga këto nuk e ndal publikimin. */
const TOKEN_PAGE = 'https://github.com/settings/personal-access-tokens';
const relinkArchive = async () => { await flushForms(); try { sessionStorage.setItem('vk_relink', '1'); } catch {} location.reload(); };
// Zërat e skeduluar që u erdhi ora dhe ende s'janë te faqja: botohen herën e parë që hapet paneli.
function dueNow() {
  const live = window.VK_DATA || {}, due = row => row?.id && row.publishAt && Date.parse(row.publishAt) <= Date.now() && (!row.visibility || row.visibility === 'Publikuar') && !row.private && !row.draft;
  let n = 0;
  for (const col of Object.keys(SCHEMA)) for (const row of V.DB[col] || []) if (due(row) && !(live[col] || []).some(x => x.id === row.id && !V.isScheduledFuture?.(x))) n++;
  for (const [id, row] of Object.entries(V.DB.ig?.ov || {})) if (due({...row, id}) && (live.ig?.del || []).includes(id) && !(V.DB.ig.del || []).includes(id)) n++;
  if (n) V.toast(n === 1 ? 'Një zëri të skeduluar i erdhi ora: po publikohet.' : n + ' zërave të skeduluar u erdhi ora: po publikohen.');
  return n > 0;
}
// Pas rifreskimit: arkivi u lidh, prandaj zërat e fshehur kalojnë aty me publikimin tjetër.
function relinked() {
  let asked; try { asked = sessionStorage.getItem('vk_relink'); sessionStorage.removeItem('vk_relink'); } catch {}
  if (!asked) return false;
  V.toast(depot.single ? 'Tokeni ende nuk e hap arkivin privat. Kontrollo që vithkuqi-privat është zgjedhur te Repository access.' : 'Arkivi privat u lidh ✓');
  return !depot.single;
}
function archiveNotice() {
  if (!PUBLIC || !depot) return;
  const {held = [], flagged = [], pdf = [], shared = []} = depot.notes, names = rows => { const all = [...new Set(rows.map(x => '«' + (x.label || x) + '»'))]; return all.slice(0, 3).join(', ') + (all.length > 3 ? ` dhe ${all.length - 3} të tjera` : ''); };
  if (!depot.single) return shared.length ? notice('vault', `Zëri u fsheh. ${shared.length === 1 ? 'Një skedar i tij mbetet te faqja, sepse e përdor' : shared.length + ' skedarë të tij mbeten te faqja, sepse i përdor'} edhe një zë tjetër publik.`) : notice('vault');
  const text = [held.length && `Vetëm në këtë pajisje, ende të paruajtur në GitHub: ${names(held)}.`, flagged.length && `Të fshehur nga faqja, por të lexueshëm në depon publike: ${names(flagged)}.`, pdf.length && `PDF-ja origjinale nuk u arkivua: ${names(pdf)}.`].filter(Boolean).join(' ');
  if (!text) return notice('vault');
  const full = text + ' Për t’i ruajtur privatisht, jepi tokenit edhe arkivin privat: te GitHub hap tokenin, zgjidh Edit, shto vithkuqi-privat te Repository access dhe ruaje. Tokeni mbetet i njëjti.';
  if (full === closedVault) return notice('vault');
  notice('vault', full, [['Hap tokenin te GitHub', () => window.open(TOKEN_PAGE, '_blank', 'noopener')], ['E shtova, provo sërish', relinkArchive]]);
}
function refreshPubBtn() { for(const b of [$('.adm-pub',root),$('#vkAdminBar [data-act="pub"]')])if(b){b.disabled=pubBusy;b.classList.toggle('busy',pubBusy);b.textContent=pubBusy?'Duke publikuar…':'Ruaj & Publiko';} }
async function quickPublish() {
  await flushInlineCover().catch(()=>V.toast('Nuk u ruajt pozicioni. Provo përsëri.'));
  const g = gh();
  if (!g.token) { V.toast('Lidh GitHub në këtë sesion për të publikuar'); return panel('publish'); }
  // Formulari i hapur ruhet më parë: publikohet ajo që sheh në ekran.
  if (current?.f.isConnected && current.dirty()) { const col = current.col; if (!await current.save()) return; panel(col); }
  return publishGH($('#ghStatus'));
}
/* Kutia "Posto sot" te ballina (sot-admin.js) përdor të njëjtat kontrolle, të njëjtën ruajtje dhe të njëjtin publikim si formulari. */
V.posting = Object.freeze({
  live:PUBLIC, isIn, photoProblem, resize, readURL, isPDF:dailyPDF,
  async save(row) {
    if (!isIn()) throw Error('Hyr sërish si administrator.');
    const problem = dailyProblem(row); if (problem) throw Error(problem);
    V.DB.daily ||= []; V.DB.daily.push(row);
    try { await commit(); }
    catch { V.DB.daily = V.DB.daily.filter(x => x !== row); V.renderAll(); throw Error('Ruajtja dështoi. Hapësira e pajisjes mund të jetë plot.'); }
  },
  // Kthen true vetëm kur postimi doli te faqja. Pret publikimin që mund të jetë duke u kryer.
  async publish() { while (pubBusy) await new Promise(done => setTimeout(done, 300)); return await quickPublish() === true; }
});

function download(name, text, type = 'text/javascript') {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name;
  document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}

function publish() {
  const main = $('#admMain'), g = gh(), last = lsGet('vk_gh_last', null);
  const size = (JSON.stringify(V.DB).length / 1048576).toFixed(2);
  main.innerHTML = `<div class="adm-bar"><h2>🚀 Publikimi</h2></div>
    <form class="adm-card" id="ghForm"><h3>☁️ Publikim me një klik te vithkuqi.com</h3>
      <p>Lidhe panelin me GitHub. Pastaj butoni <b>Ruaj & Publiko</b> i dërgon vetë ndryshimet, fotot dhe prezantimet HTML në internet.</p>
      <div class="adm-grid2">
        <label>Përdoruesi GitHub<input name="owner" value="${esc(g.owner)}" placeholder="p.sh. vithkuqi" autocomplete="off"></label>
        <label>Repository<input name="repo" value="${esc(g.repo)}" placeholder="p.sh. vithkuqi-web" autocomplete="off"></label>
        <label>Branch<input name="branch" value="${esc(g.branch || 'main')}"></label>
        <label>Token (fine-grained, “Contents: Read and write”)<input name="token" type="password" placeholder="${g.token?'I lidhur për këtë seancë':'github_pat_…'}" autocomplete="off"></label>
      </div>
      <label class="chk" style="display:flex;gap:10px;align-items:center;font-weight:700"><input type="checkbox" name="auto" ${g.auto ? 'checked' : ''} style="width:22px;height:22px;accent-color:var(--ember)"> Publiko automatikisht pas çdo ruajtjeje</label>
      <div style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn btn--primary btn--sm"><span>Ruaj lidhjen</span></button>
        <button type="button" class="btn btn--ghost btn--sm" data-test><span>Testo lidhjen</span></button>
        <button type="button" class="btn btn--ghost btn--sm" data-pubnow><span>☁️ Publiko tani</span></button></div>
      <span class="adm-status" id="ghStatus">${last ? `Publikimi i fundit: ${new Date(last.at).toLocaleString('sq-AL')}` : ''}</span>
      <p class="fine">Pas ruajtjes së lidhjes, tokeni qëndron në memorie derisa të mbyllësh ose të ringarkosh faqen. Krijoje te GitHub → Settings → Developer settings → Fine-grained tokens, për vithkuqi-live dhe vithkuqi-privat, me lejen Contents për lexim dhe shkrim.</p>
      ${depot?`<p class="fine">Arkivi privat: ${depot.single?'nuk është i lidhur. Zërat live redaktohen dhe publikohen normalisht; zërat e rinj të fshehur ruhen vetëm në këtë pajisje.':'i lidhur ✓'}</p>`:''}
    </form>
    <div class="adm-card"><h3>Publikim manual (pa GitHub)</h3>
      <p>Të dhënat lokale zënë <b>${size} MB</b>. Shkarko <code>data.js</code> për eksportin publik. Për një kopje të plotë lokale hap “Kopjet dhe historiku”.</p>
      <div style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn btn--ghost btn--sm" data-exp><span>Shkarko data.js</span><i>⬇</i></button>
      <button class="btn btn--ghost btn--sm" data-json><span>Kopjet dhe historiku</span></button>
      <label class="btn btn--ghost btn--sm" style="cursor:pointer"><span>📂 Rikthe nga kopja</span><input type="file" accept=".json,.js" hidden data-imp></label>
      <button class="btn btn--ghost btn--sm" data-reset><span>Rivendos</span></button></div></div>`;
  const f = $('#ghForm'), st = $('#ghStatus');
  const saveCfg = () => { const c = { owner: f.owner.value.trim(), repo: f.repo.value.trim(), branch: f.branch.value.trim() || 'main', token: f.token.value.trim()||activeToken, auto: f.auto.checked, autoPref:'v2' }; if(activeToken!==c.token)depot=null; activeToken = c.token; lsSet('vk_gh', { ...c, token: '' }); return c; };
  f.onsubmit = e => { e.preventDefault(); saveCfg(); V.toast('Lidhja u ruajt ✓'); };
  f.auto.onchange = saveCfg;
  main.onclick = async e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.hasAttribute('data-test')) {
      saveCfg(); st.className = 'adm-status'; st.textContent = 'Duke testuar…';
      try { const r = await ghApi(''); if (!r) throw new Error('Repository nuk u gjet'); st.className = 'adm-status ok'; st.textContent = `✓ U lidh me ${r.full_name}${r.permissions && !r.permissions.push ? ' — por tokeni nuk ka leje shkrimi!' : ''}`; }
      catch (err) { st.className = 'adm-status err'; st.textContent = '✕ ' + reason(err); }
    }
    if (b.hasAttribute('data-pubnow')) { saveCfg(); st.className = 'adm-status'; const ok = await publishGH(st); st.className = 'adm-status ' + (ok ? 'ok' : 'err'); }
    if (!isIn()) return;
    if (b.hasAttribute('data-exp')) try {
      const d = publicCopy(V.DB); d._published = Date.now();
      const inl = async o => {
        for (const [k,v] of Object.entries(o)) {
          if (typeof v === 'string' && v.startsWith('idb:')) o[k] = await readURL(await publicFile(v.slice(4)));
          else if (v && typeof v === 'object') await inl(v);
        }
      };
      await inl(d);
      if (!isIn()) return;
      download('data.js', `/* Vithkuqi___ — të dhënat e publikuara ${new Date().toLocaleString('sq-AL')} */\nwindow.VK_DATA = ${JSON.stringify(d, null, 1)};\n`);
      V.toast('data.js u shkarkua');
    } catch (err) { V.toast(err.message || 'Shkarkimi dështoi.'); }
    if (b.hasAttribute('data-json')) return window.VKCare(main,true);
    if (b.hasAttribute('data-reset')) {
      if (!confirm('Të fshihen të gjitha ndryshimet lokale që nuk i ke publikuar?')) return;
      await V.Store.del('vk_data'); location.reload();
    }
  };
  $('[data-imp]', main).onchange = async e => {
    const fl = e.target.files[0]; if (!fl) return;
    try {
      let t = await fl.text(); t = t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1);
      await window.VKCare.restoreLegacy(JSON.parse(t));
    } catch (err) { V.toast(err instanceof SyntaxError ? 'Skedar i pavlefshëm' : err.message || 'Rikthimi dështoi.'); }
    finally { e.target.value = ''; }
  };
}

/* ---------- Butonat ✎ / ✕ mbi kartat e faqes ---------- */
document.addEventListener('click', async e => {
  const b = e.target.closest('.admin-x button,#sot :is([data-aedit],[data-adel])'); if (!b || !isIn()) return;
  e.preventDefault(); e.stopPropagation();
  const col = b.dataset.aedit || b.dataset.adel, id = b.dataset.id;
  if (col === 'userforum') {
    if (b.dataset.adel && confirm('Ta fshij këtë temë të vizitorit?')) { V.USER.forum = V.USER.forum.filter(x => x.id !== id); await V.saveUser(); V.renderAll(); }
    else if (b.dataset.aedit) panel('moderim');
    return;
  }
  if (b.dataset.adel) return remove(col, id);
  if(b.closest('#modal'))V.closeModal();
  panel(col); edit(col, id);
}, true);
})();
