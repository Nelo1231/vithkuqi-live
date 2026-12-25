(async () => {
'use strict';
const authorized=await window.VKAdminVault?.sessionAuthorized();
if(!authorized)return;
window.VKAdminVault.watchSession(async()=>{if(!await window.VKAdminVault.sessionAuthorized())location.reload()});
const bar=document.createElement('nav');bar.className='row';bar.setAttribute('aria-label','Administrimi');
bar.innerHTML='<a href="index.html#admin">Paneli</a><button type="button">Dil nga admini</button>';
bar.querySelector('button').onclick=async()=>{await window.VKAdminVault.endSession();location.reload()};
document.querySelector('header').append(bar);
document.getElementById('familySoon').hidden=true;
document.getElementById('familyPrivate').hidden=false;
document.getElementById('familyStatus').textContent='Arkiv privat · Në këtë pajisje';
const $=id=>document.getElementById(id), form=document.querySelector('form'), fields=form.elements;
const key='vk_fiset_v1', tree=$('tree'), editor=$('editor');
const clean=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const keys=['full','group','era','born','died','parent1','parent2','book','page','notes'];
const parents=p=>[p.parent1,p.parent2].filter(Boolean);
const date=p=>[p.born,p.died&&'† '+p.died].filter(Boolean).join(' – ');
const byQuarter={'Saraq':'Saraqi','Dukas':'Dukasi','Grekas (Krekas)':'Grekasi','Kallogjerkas':'Koligjergjas (Kallogjerkas)','Cilia':'Prençka (Cilia)'};
const allQuarters=[...new Set((window.VK_HISTORY||[]).flatMap(({name})=>[name,byQuarter[name]||name]))];
const quarters=(window.VK_HISTORY||[]).filter(row=>row.cat==='Lagje').map(({name})=>byQuarter[name]||name).sort((a,b)=>a.localeCompare(b,'sq'));
const incoming=window.VKAdresa.params().get('lagjja')||'';
const selected=quarters.find(q=>clean(q)===clean(byQuarter[incoming]||incoming)||window.VKAdresa.slug(q)===incoming);
const filters=['clan','period','quarter','generation','search','bornFrom','bornTo'];
let db,revision=0,previous=false,sharing=false,chronicle=false,files=[],pending=false,ready=false,importMode='restore';
let people=[],levels=new Map(),editId,active=[],rows=[],ranks=new Map();
const validMedia={'image/jpeg':'/9j/','image/png':'iVBORw0KGgo','image/webp':'UklGR','application/pdf':'JVBERi0'};
const family=new Intl.Collator('sq',{sensitivity:'base'});
const linked=p=>[...parents(p),p.partner].filter(Boolean);
const channel='BroadcastChannel' in window?new BroadcastChannel('fiset-rev'):null;
const warn=message=>{$('notice').textContent=message;};
const outside=()=>{ready=false;$('add').disabled=$('restore').disabled=$('merge').disabled=true;warn('Regjistri ndryshoi në një skedë tjetër. Rifresko faqen para redaktimit.');};
if(channel)channel.onmessage=e=>{if(e.data>revision)outside();};
// Pranon edhe "mashkull/femër" ose "djalë/vajzë" nga një kopje e përgatitur jashtë faqes.
const sexOf=p=>({m:'m',d:'m',f:'f',v:'f'})[String(p.gender??p.gjinia??'').trim()[0]?.toLowerCase()]||'';
function normalize(p){
  const row=Object.fromEntries(['id',...keys].map(k=>[k,p[k]]));
  return {...row,lagjja:p.lagjja??'',surname:p.surname??'',partner:p.partner??'',gender:sexOf(p),
    life:p.life??(p.died?'deceased':'unknown'),public:p.life==='deceased'&&p.public===true,
    files:(p.files||[]).map(({name,kind,mime,data})=>({name,kind,mime,data}))};
}
function checkFiles(file){
  if(typeof file.name!=='string'||file.name.length>255||!['house','docs'].includes(file.kind)||
     !Object.hasOwn(validMedia,file.mime)||(file.kind==='house'&&file.mime==='application/pdf')||
     typeof file.data!=='string'||file.data.length>12000000||!file.data.startsWith(validMedia[file.mime])||
     /[^a-zA-Z0-9+/=]/.test(file.data))throw Error('Skedar i pavlefshëm. Pranohen PDF, JPEG, PNG ose WebP.');
  atob(file.data);
}
function privacy(p){
  if(typeof p.surname!=='string'||p.surname.length>90||typeof p.partner!=='string'||
     (p.lagjja&&!allQuarters.includes(p.lagjja))||!['unknown','living','deceased'].includes(p.life)||!['','m','f'].includes(p.gender)||
     (p.died&&p.life!=='deceased')||p.files.length>12)throw Error('Kontrollo lagjen, gjendjen e personit dhe skedarët.');
  p.files.forEach(checkFiles);
}
function request(req){
  return new Promise((resolve,reject)=>{req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});
}
async function persist(next,keep=false){
  if(!ready)throw Error('Ruajtja nuk është e disponueshme. Rifresko faqen.');
  const tx=db.transaction('records','readwrite'),store=tx.objectStore('records');
  const done=new Promise((resolve,reject)=>{
    tx.oncomplete=resolve;tx.onabort=()=>reject(Error('Regjistri nuk u ruajt. Kontrollo hapësirën në pajisje.'));
  });
  const current=await request(store.get('revision'));
  if((current||0)!==revision){outside();throw Error('Rifresko faqen. Arkivi ndryshoi.');}
  if(keep)store.put(people,'previous');
  store.put(next,'people');
  store.put(revision+1,'revision');
  await done;
  revision++;channel?.postMessage(revision);
  if(keep)previous=true;
}
async function commit(next,write=true,keep=false){
  const degrees=validate(next);
  if(next.reduce((sum,p)=>sum+p.files.reduce((n,f)=>n+f.data.length,0),0)>48000000)throw Error('Arkivi i skedarëve lejon deri në 36 MB.');
  if(write)await persist(next,keep);
  people=next;levels=degrees;
  refresh();
}
function values(list){return [...new Set(list.filter(Boolean))].sort(family.compare);}
function refresh(){
  rows=sharing?redacted():people;
  ranks=sharing?validate(rows):levels;
  const choices={clan:['Të gjitha fiset',values(rows.map(p=>p.group))],period:['Të gjitha periudhat',values(rows.map(p=>p.era))],
    quarter:['Të gjitha lagjet',quarters],generation:['Të gjithë brezat',[...new Set(ranks.values())].sort((a,b)=>a-b).map(String)]};
  for(const [id,[label,list]] of Object.entries(choices)){
    const select=$(id),value=select.value;
    select.replaceChildren(new Option(label,''),...list.map(v=>new Option(id==='generation'?'Brezi '+v:v,v)));
    if(list.includes(value))select.value=value;
  }
  for(const [list,k] of [['families','group'],['eras','era'],['surnames','surname']]){
    $(list).replaceChildren(...values(rows.map(p=>p[k])).map(v=>new Option(v,v)));
  }
  $('save').disabled=!people.length;
  $('restore').disabled=$('merge').disabled=!ready;
  $('undo').hidden=!previous;
  $('add').hidden=$('backup').hidden=sharing;
  $('add').disabled=!ready;
  $('preview').textContent=sharing?'Kthehu te regjistri privat':'Shiko para ndarjes';
  $('preview').setAttribute('aria-pressed',sharing);
  $('share').hidden=!sharing;$('share').disabled=!rows.length;
  $('intro').textContent=sharing?'Pamja për ndarje · Në kopje hyjnë të gjithë të ndjerët e miratuar, pavarësisht filtrave.':'Ndiq lidhjet mes fiseve, shtëpive dhe brezave të Vithkuqit.';
  render();sexes();
}
// Lista e shpejtë për personat pa gjini: vija në qendër varet prej saj.
function sexes(){
  const missing=people.filter(p=>!p.gender),box=$('sexList');
  $('sexes').hidden=sharing||!ready||!missing.length;box.replaceChildren();
  $('sexCount').textContent=missing.length+(missing.length===1?' person':' persona');
  if($('sexes').hidden)return;
  for(const p of missing.slice(0,100)){
    const row=add(box,'fieldset','');row.dataset.id=p.id;
    add(row,'legend',[p.full,date(p)].filter(Boolean).join(' · '));
    for(const [value,text] of [['m','Mashkull'],['f','Femër']]){
      const label=add(row,'label',''),input=add(label,'input','');
      input.type='radio';input.name='sex-'+p.id;input.value=value;label.append(text);
    }
  }
  $('sexMore').textContent=missing.length>100?'Shfaqen 100 të parët. Pas ruajtjes dalin të tjerët.':'';
}
$('sexSave').onclick=async()=>{
  const chosen=new Map([...$('sexList').querySelectorAll('input:checked')].map(i=>[i.closest('fieldset').dataset.id,i.value]));
  if(!chosen.size){warn('Zgjidh gjininë për të paktën një person.');return;}
  try{
    $('sexSave').disabled=true;
    await commit(people.map(p=>chosen.has(p.id)?{...p,gender:chosen.get(p.id)}:p));
    warn('U ruajt gjinia për '+chosen.size+(chosen.size===1?' person.':' persona.'));
  }catch(e){warn(e.message);}
  finally{$('sexSave').disabled=false;}
};
function redacted(){
  const visible=people.filter(p=>p.public&&p.life==='deceased');
  const ids=new Map(visible.map((p,i)=>[p.id,'p'+(i+1)]));
  return visible.map(p=>normalize({id:ids.get(p.id),full:p.full,group:p.group,lagjja:p.lagjja,surname:p.surname,
    born:p.born,died:p.died,era:p.era,book:'',page:'',notes:'',life:'deceased',gender:p.gender,parent1:ids.get(p.parent1)||'',
    parent2:ids.get(p.parent2)||'',partner:ids.get(p.partner)||''}));
}
function validate(rows){
  if(!Array.isArray(rows)||rows.length>5000)throw Error('Kopja duhet të ketë deri në 5 000 persona.');
  const ids=new Map(), ranks=new Map(), path=new Set();
  for(const p of rows){
    if(!p||typeof p.id!=='string'||!/^[-\w]{1,80}$/.test(p.id)||ids.has(p.id)||
        keys.some(k=>typeof p[k]!=='string'||p[k].length>(fields[k].maxLength>0?fields[k].maxLength:80))||
        !p.full.trim()||!p.group.trim())throw Error('Kontrollo emrin, fisin dhe formatin e të dhënave.');
    if([p.born,p.died].some(v=>v&&!/^[1-9]\d{0,3}$/.test(v))||p.born&&p.died&&+p.died<+p.born)throw Error('Kontrollo vitet e lindjes dhe vdekjes.');
    if(p.parent1&&p.parent1===p.parent2)throw Error('I njëjti prind është zgjedhur dy herë.');
    privacy(p);ids.set(p.id,p);
  }
  function rank(id){
    if(path.has(id))throw Error('Lidhja krijon një rreth në pemë. Kontrollo prindërit.');
    if(ranks.has(id))return ranks.get(id);
    const p=ids.get(id);
    if(!p)throw Error('Mungon një prind i regjistruar në pemë.');
    path.add(id);
    const n=1+Math.max(0,...parents(p).map(rank));
    path.delete(id);
    for(const pid of parents(p)){
      const adult=ids.get(pid);
      if(adult.born&&p.born&&+adult.born>=+p.born)throw Error('Viti i lindjes së prindit duhet të jetë para lindjes së fëmijës.');
    }
    ranks.set(id,n);
    return n;
  }
  rows.forEach(p=>rank(p.id));
  function related(p,id,seen=new Set()){
    if(seen.has(p.id))return false;
    seen.add(p.id);
    return parents(p).some(parent=>parent===id||related(ids.get(parent),id,seen));
  }
  for(const p of rows)if(p.partner){
    if(p.partner===p.id||ids.get(p.partner)?.partner!==p.id||related(p,p.partner)||
       parents(p).some(id=>parents(ids.get(p.partner)).includes(id)))throw Error('Kontrollo lidhjen e bashkëshortëve dhe prindërve.');
  }
  return ranks;
}
function add(el,tag,text,cls=''){
  const node=document.createElement(tag);
  node.textContent=text;node.className=cls;el.append(node);return node;
}
function connect(){
  const svg=tree.querySelector('svg');
  if(!svg)return;
  svg.replaceChildren();
  const rect=tree.getBoundingClientRect();
  const boxes=new Map([...tree.querySelectorAll('.person')].map(b=>[b.dataset.id,b.getBoundingClientRect()]));
  for(const p of active){
    const child=boxes.get(p.id);
    const spouse=boxes.get(p.partner);
    if(spouse&&p.id<p.partner&&Math.abs(child.y-spouse.y)<1){
      const a=child.x-rect.x+child.width/2,b=spouse.x-rect.x+spouse.width/2,y=child.y-rect.y;
      const path=document.createElementNS(svg.namespaceURI,'path');
      path.setAttribute('class','marriage');
      path.setAttribute('d',`M${a} ${y} v-6 Q${a} ${y-18} ${a+Math.sign(b-a)*12} ${y-18} H${b-Math.sign(b-a)*12} Q${b} ${y-18} ${b} ${y-6} V${y}`);
      svg.append(path);
    }
    for(const id of parents(p)){
      const parent=boxes.get(id);
      if(!parent)continue;
      const x=parent.x-rect.x+parent.width/2,y=parent.bottom-rect.y;
      const u=child.x-rect.x+child.width/2,v=child.y-rect.y;
      const path=document.createElementNS(svg.namespaceURI,'path');
      path.setAttribute('d',`M${x},${y} C${x},${(y+v)/2} ${u},${(y+v)/2} ${u},${v}`);
      svg.append(path);
    }
  }
}
function linkSection(){
  const name=$('quarter').value,links=$('links');
  links.replaceChildren();
  if(!name)return;
  add(links,'strong',name);
  const encoded=encodeURIComponent(name);
  add(links,'a','Kthehu në hartë ↗').href='harta.html?vendi='+encoded;
  add(links,'a','Muzeu i lagjes ↗').href='index.html?faqja=muzeu&vendi='+encoded;
}
function network(){
  const root=$('connections');root.replaceChildren();
  if(!active.length)return;
  const shown=new Set(active.map(p=>p.id)),index=new Map(rows.map(p=>[p.id,p]));
  const connections=new Map();
  for(const p of rows)for(const id of linked(p)){
    if(!shown.has(id)&&!shown.has(p.id))continue;
    const other=index.get(id);
    if(other&&other.group!==p.group){
      const pair=[p.group,other.group].sort(family.compare);
      connections.set(JSON.stringify(pair),pair);
    }
  }
  if(!connections.size)return;
  add(root,'small','LIDHJE MES FISEVE');
  for(const pair of connections.values()){
    const item=add(root,'span','','couple');
    pair.forEach((group,i)=>{
      if(i)add(item,'span','↔');
      add(item,'button',group).onclick=()=>{reset();$('clan').value=group;render();};
    });
  }
}
function displayFiles(el,items,editable){
  for(const [i,f] of items.entries()){
    const entry=add(el,'div','','media');
    const link=add(entry,'a','');link.href='data:'+f.mime+';base64,'+f.data;
    const ext={'application/pdf':'pdf','image/jpeg':'jpg','image/png':'png','image/webp':'webp'}[f.mime];
    link.download=f.name.replace(/\.[^.]*$/,'').replace(/[^\p{L}\p{N} _-]/gu,'_')+'.'+ext;
    if(f.mime!=='application/pdf'){
      const img=add(link,'img','');img.alt=f.kind==='house'?'Fotografi e shtëpisë':'Dokument';
      img.loading='lazy';img.src=link.href;
    }
    add(link,'span',(f.kind==='house'?'Shtëpia':'Dokument')+' · '+f.name+' ↓');
    if(editable){
      const remove=add(entry,'button','Hiq');remove.type='button';
      remove.onclick=()=>{files.splice(i,1);showFiles();};
    }
  }
}
function render(){
  const query=clean($('search').value).split(/\s+/);
  const start=$('bornFrom').valueAsNumber,end=$('bornTo').valueAsNumber;
  const invalid=!$('bornFrom').validity.valid||!$('bornTo').validity.valid||start>end;
  active=rows.filter(p=>!invalid&&(!(start||end)||(p.born&&+p.born>=(start||1)&&+p.born<=(end||9999)))&&(!$('clan').value||p.group===$('clan').value)&&(!$('period').value||p.era===$('period').value)&&
    (!$('quarter').value||p.lagjja===$('quarter').value)&&(!$('generation').value||String(ranks.get(p.id))===$('generation').value)&&
    query.every(token=>clean([p.full,p.surname,p.group,p.lagjja,p.book,p.notes].join(' ')).includes(token)));
  $('journey').disabled=!active.length&&(sharing||people.length>0);
  $('journey').textContent=active.length?'▷ Udhëtimi i brezave':'▷ Shiko shembullin';
  const groups=new Set(active.map(p=>p.group)).size;
  $('count').textContent=active.length+' nga '+rows.length+(rows.length===1?' person':' persona')+' · '+groups+(groups===1?' fis':' fise');
  linkSection();network();
  tree.replaceChildren();tree.classList.toggle('empty',!active.length);tree.classList.toggle('timeline',chronicle);
  $('chart').setAttribute('aria-pressed',!chronicle);$('history').setAttribute('aria-pressed',chronicle);
  if(!active.length){
    const q=$('quarter').value;
    add(tree,'h3',invalid?'Kontrollo vitet e lindjes':sharing?'Nuk ka persona për ndarje':q?'Lagjja '+q:people.length?'Asnjë përputhje':'Nis me një emër');
    add(tree,'p',sharing?'Kontrollo miratimet dhe filtrat.':people.length?'Ndrysho filtrat ose shto një person në këtë degë.':'Shto prindërit dhe më pas zgjidhi te kartela e fëmijës.');
    if(!sharing&&ready)add(tree,'button',q?'＋ Shto person në lagjen '+q:'＋ Hape kartelën').onclick=()=>edit();
    return;
  }
  const generations=new Map(),profiles=new Map(rows.map(p=>[p.id,p]));
  active.sort((a,b)=>ranks.get(a.id)-ranks.get(b.id)||family.compare(a.group,b.group)||(+a.born||9999)-(+b.born||9999));
  for(const p of active){
    const n=ranks.get(p.id);
    if(!generations.has(n)){
      if(chronicle)add(tree,'h3','Brezi '+n);
      generations.set(n,add(tree,'div','','generation'));
    }
    const box=add(generations.get(n),'article','','person');
    box.dataset.id=p.id;
    const card=add(box,sharing?'div':'button','','profile');
    add(card,'small',p.group+' · Brezi '+n);
    add(card,'b',p.full);
    if(p.surname)add(card,'span','Mbiemri i lindjes · '+p.surname);
    if(p.era||date(p)||p.lagjja)add(card,'span',[date(p),p.era,p.lagjja].filter(Boolean).join(' · '));
    if(p.partner)add(card,'span','♡ '+profiles.get(p.partner).full);
    if(p.book||p.page)add(card,'span',[p.book,p.page&&'f. '+p.page].filter(Boolean).join(' · '));
    if(!sharing){
      if(p.files.length&&!chronicle)add(card,'span',p.files.length+' materiale · Shiko kartelën');
      add(card,'small',p.public?'Miratuar për ndarje':'Private');
      card.onclick=()=>edit(p);
    }
    if(chronicle){
      const parentNames=parents(p).map(id=>profiles.get(id).full);
      if(parentNames.length)add(box,'p','Prindërit · '+parentNames.join(' dhe '));
      if(p.notes)add(box,'p',p.notes);
      displayFiles(box,p.files,false);
    }
  }
  if(!chronicle){tree.prepend(document.createElementNS('http://www.w3.org/2000/svg','svg'));connect();}
}
// Udhëtimi i brezave: koha rrjedh poshtë, vija e zgjedhur rri në qendër dhe degët dalin prej saj.
// Përdor vetëm rreshtat që lejon filtri aktual dhe mënyra e privatësisë.
const story=$('story'), film=$('lineage'), brush=film.getContext('2d'), seek=$('seek'), storyLine=$('storyLine');
const quiet=matchMedia('(prefers-reduced-motion: reduce)');
const GEN=28, PACE=5.5, INTRO=1.7, OUTRO=3, BEND=1.25;
const tints=['#c4bfff','#87e1d0','#ffa790','#ffda96','#9fd0ff','#f0b3dc'], gold='#ffe3af';
let cast=[],scene=null,cursor=0,tick=0,lastTick=0,playing=false,told='';
const smooth=v=>{v=Math.max(0,Math.min(1,v));return v*v*(3-2*v)};
const laneAt=(n,u)=>n.moves.reduce((x,[at,d])=>x+d*smooth((u-at)/BEND),n.x0);
function shortName(p){
  const words=p.full.trim().split(/\s+/),last=clean(words[words.length-1]);
  if(words.length>1&&(last===clean(p.group)||last===clean(p.surname||'')))words.pop();
  const text=words.join(' ').toLocaleUpperCase('sq');
  return text.length>24?text.slice(0,23)+'…':text;
}
function plan(data,rootId){
  const map=new Map(data.map(p=>[p.id,{p,up:[],kids:[],moves:[],x0:0,name:shortName(p),rank:p.rank||ranks.get(p.id)||1}]));
  const all=[...map.values()];
  for(const n of all)for(const id of parents(n.p)){const a=map.get(id);if(a){n.up.push(a);a.kids.push(n)}}
  const depth=n=>n.depth??=1+Math.max(0,...n.up.map(depth));
  all.forEach(depth);
  for(const n of all){
    const near=new Set(n.kids.flatMap(k=>k.up)),partner=map.get(n.p.partner);
    if(partner)near.add(partner);
    near.delete(n);n.mates=[...near];
    n.known=!!n.p.born;n.year=n.known?+n.p.born:null;
  }
  // Viti që mungon vlerësohet vetëm për vendin në vizatim. Nuk shkruhet askund si e dhënë.
  let open=all.filter(n=>n.year===null);
  const years=list=>list.map(n=>n.year).filter(y=>y!==null);
  while(open.length){
    const found=[];
    for(const n of open){
      const lo=Math.max(...years(n.up)),hi=Math.min(...years(n.kids)),mate=years(n.mates)[0];
      const turn=n.up.length?n.up[0].kids.indexOf(n)%6*3:0;
      const y=isFinite(lo)&&isFinite(hi)?(lo+hi)/2:isFinite(lo)?lo+GEN-4+turn:isFinite(hi)?hi-GEN:mate!==undefined?mate+1:n.p.died?+n.p.died-60:null;
      if(y!==null)found.push([n,y]);
    }
    if(!found.length){
      const base=all.filter(n=>n.year!==null).map(n=>n.year-(n.depth-1)*GEN).sort((a,b)=>a-b);
      const from=base.length?base[base.length>>1]:0;
      const seed=open.reduce((a,b)=>b.depth<a.depth?b:a);
      found.push([seed,from+(seed.depth-1)*GEN]);
    }
    for(const [n,y] of found)n.year=y;
    open=open.filter(n=>n.year===null);
  }
  const byDepth=[...all].sort((a,b)=>a.depth-b.depth);
  for(const n of byDepth)if(!n.known&&n.up.length)n.year=Math.max(n.year,Math.max(...years(n.up))+.01);
  for(const n of byDepth.reverse())if(!n.known&&n.kids.length)n.year=Math.min(n.year,Math.min(...years(n.kids))-.01);
  for(const n of all){
    n.stop=n.p.died?Math.max(+n.p.died,n.year+.5):n.p.life==='living'?Infinity:Math.max(n.year+62,...n.kids.map(k=>k.year+12));
    n.fades=!n.p.died&&n.p.life!=='living';
  }
  // Vija në qendër: gjithmonë djali i parëlindur; kur s'ka djem, vajza e parëlindur.
  // Fëmija pa pasardhës në regjistër ia lë qendrën tjetrit me radhë, që vija të vazhdojë.
  const heir=n=>{
    const order=p=>p.gender==='m'?0:p.gender==='f'?2:1;
    const list=[...n.kids].sort((a,b)=>order(a.p)-order(b.p)||b.known-a.known||a.year-b.year);
    return list.find(k=>k.kids.length)||list[0];
  };
  for(const n of [...all].sort((a,b)=>b.depth-a.depth))n.height=1+Math.max(0,...n.kids.map(k=>k.height));
  const roots=all.filter(n=>!n.up.length).sort((a,b)=>b.height-a.height||(b.p.gender==='m')-(a.p.gender==='m')||(a.p.gender==='f')-(b.p.gender==='f')||a.year-b.year);
  const chain=[];
  for(let n=map.get(rootId)||roots[0];n;n=heir(n))chain.push(n);
  const goal=chain[chain.length-1];
  chain.forEach((n,i)=>n.main=i);
  const mark=(n,kind)=>{if(n.kind===undefined||n.kind>kind)n.kind=kind};
  const above=new Set(chain);for(const n of above)n.up.forEach(a=>above.add(a));
  all.forEach(n=>mark(n,n.main!==undefined?0:above.has(n)?1:n.up.some(a=>a.main!==undefined)||n.mates.some(a=>a.main!==undefined)?2:3));
  const clans=[...new Set(all.map(n=>n.p.group))].sort((a,b)=>(b===goal.p.group)-(a===goal.p.group)||family.compare(a,b));
  for(const n of all)n.color=tints[(clans.length>1?clans.indexOf(n.p.group):n.rank-1)%tints.length];
  // Boshti i kohës: vitet e zbrazëta kalojnë shpejt, lindjet e afërta ndahen që të shihen.
  const births=[...new Set(all.map(n=>n.year))].sort((a,b)=>a-b),origin=births.indexOf(chain[0].year);
  let steps=births.slice(1).map((y,i)=>Math.max(.45,Math.min(5.2,(y-births[i])/PACE)));
  const length=steps.slice(origin).reduce((a,b)=>a+b,0);
  if(length>100)steps=steps.map(s=>s*100/length);
  const marks=[0];steps.forEach((s,i)=>marks.push(marks[i]+s));
  const zero=marks[origin];marks.forEach((m,i)=>marks[i]=m-zero);
  const last=births.length-1;
  const at=y=>{
    if(y===Infinity)return Infinity;
    if(y<=births[0])return marks[0]+(y-births[0])/PACE;
    if(y>=births[last])return marks[last]+(y-births[last])/PACE;
    let a=0,b=last;while(b-a>1){const m=(a+b)>>1;if(births[m]<=y)a=m;else b=m}
    return marks[a]+(y-births[a])/(births[b]-births[a])*(marks[b]-marks[a]);
  };
  const clock=u=>{
    if(u<=marks[0])return births[0]+(u-marks[0])*PACE;
    if(u>=marks[last])return births[last]+(u-marks[last])*PACE;
    let a=0,b=last;while(b-a>1){const m=(a+b)>>1;if(marks[m]<=u)a=m;else b=m}
    return births[a]+(u-marks[a])/(marks[b]-marks[a])*(births[b]-births[a]);
  };
  for(const n of all){n.at=at(n.year);n.end=at(n.stop)}
  // Bashkëshorti pa prindër në regjistër hyn pranë degës pak para fëmijës së parë.
  const couples=[];
  for(const n of all)for(const m of n.mates){
    if(n.p.id>m.p.id)continue;
    const kid=n.kids.filter(k=>k.up.includes(m)).sort((a,b)=>a.at-b.at)[0];
    const free=x=>!x.up.length&&x.main===undefined;
    const guest=free(n)&&free(m)?(n.at>m.at?n:m):free(n)?n:free(m)?m:null;
    if(guest&&!guest.late){
      const host=guest===n?m:n,start=guest.at;
      guest.at=Math.max(start,Math.min(Math.max(host.at+.4,(kid?kid.at:host.at+4)-1.7),guest.end-1));
      guest.late=true;guest.host=host;
    }
    couples.push({n,m,kid});
  }
  for(const c of couples)c.at=c.kid?c.kid.at-1:Math.max(c.n.at,c.m.at)+.5;
  // Korsitë: çdo degë e re zë vendin ngjitur me prindin dhe i shtyn të tjerat jashtë, pa u kryqëzuar.
  const sides=[[],[]];let turn=0;
  const insert=(s,k,n,u)=>{
    const row=sides[s],d=s?1:-1;let e=k;while(row[e])e++;
    for(let j=e;j>k;j--){row[j]=row[j-1];row[j].slot=j;row[j].moves.push([u,d])}
    row[k]=n;n.side=s;n.slot=k;return d*(k+1);
  };
  const filled=s=>sides[s].filter(Boolean).length,lighter=()=>filled(0)<=filled(1)?0:1;
  const edge=s=>{const row=sides[s];while(row.length&&!row[row.length-1])row.pop();return row.length};
  const events=all.flatMap(n=>[{u:n.at,n,start:1},...(n.end<Infinity?[{u:n.end,n,start:0}]:[])]);
  events.sort((a,b)=>a.u-b.u||a.start-b.start||a.n.depth-b.n.depth||(a.n.main!==undefined)-(b.n.main!==undefined));
  const links=[];
  for(const {u,n,start} of events){
    if(!start){n.gone=true;if(n.slot!==undefined&&sides[n.side][n.slot]===n)sides[n.side][n.slot]=undefined;continue}
    n.on=true;
    const ups=n.up.filter(a=>a.on);
    const root=n.main?chain[n.main-1]:ups.sort((a,b)=>!!a.gone-!!b.gone||a.kind-b.kind||!!a.late-!!b.late||(a.slot??-1)-(b.slot??-1))[0];
    if(n.main!==undefined){
      if(root&&root.on&&!root.gone){
        const other=n.up.find(a=>a!==root&&a.on&&a.slot!==undefined),s=other?1-other.side:turn;
        root.moves.push([u,insert(s,0,root,u)]);turn=1-s;
      }
    }else if(root){
      n.x0=laneAt(root,Math.min(u,root.end));
      const s=root.slot===undefined||root.gone&&Math.abs(n.x0)<.5?lighter():root.side;
      const k=root.slot===undefined?0:root.gone?Math.min(edge(s),Math.max(0,Math.round(Math.abs(n.x0))-1)):root.slot+1;
      n.moves.push([u,insert(s,k,n,u)-n.x0]);
    }else{
      const host=n.host&&n.host.on&&!n.host.gone?n.host:null;
      if(host&&host.slot===undefined)n.x0=insert(turn,0,n,u);
      else if(host)n.x0=insert(host.side,host.slot+1,n,u);
      else{const s=lighter();n.x0=insert(s,edge(s),n,u)}
    }
    n.root=root;
    for(const a of ups)if(a!==root&&!a.gone)links.push({a,n});
  }
  const finish=Math.max(...all.map(n=>n.at),0)+2.4;
  const stops=chain.map((n,i)=>INTRO+n.at+Math.min(BEND+.25,((chain[i+1]?.at??finish)-n.at)*.7));
  return {all,chain,goal,roots,couples,links,clock,finish,stops,clans,total:Math.ceil((INTRO+finish+OUTRO)*100)/100,size:''};
}
// Vizatimi llogaritet një herë për madhësinë e ekranit; pastaj vetëm rrëshqet.
function measure(w,h){
  const s=scene;s.size=w+'x'+h;
  s.y0=Math.round(h*.44);s.speed=Math.max(38,Math.min(74,h*.095));
  const lane=Math.max(42,Math.min(104,w*.1)),reach=w/2-12;
  s.px=x=>w/2+Math.sign(x)*reach*(1-Math.exp(-Math.abs(x)*lane/reach));
  // Te regjistrat e mëdhenj degët e largëta ngjeshen në skaje: aty mbetet vetëm vija.
  s.far=(n,x)=>n.kind===3&&Math.abs(x-w/2)>reach*.88;
  const limit=s.finish+OUTRO+1;
  for(const n of s.all){
    const to=Math.min(n.end,limit),path=new Path2D();
    if(n.at>to){n.path=null;continue}
    let u=n.at;path.moveTo(s.px(laneAt(n,u)),-u*s.speed);
    while(u<to){
      const moving=n.moves.some(([at])=>u>=at-1e-6&&u<at+BEND);
      const next=moving?u+.05:Math.min(to,...n.moves.map(m=>m[0]).filter(at=>at>u));
      u=Math.min(to,Math.max(next,u+.001));path.lineTo(s.px(laneAt(n,u)),-u*s.speed);
    }
    n.path=path;n.ink=n.color;
    const enter=!n.root&&n.main===undefined,out=n.fades&&n.end<limit,span=(to-n.at)*s.speed;
    if((enter||out)&&span>4){
      const g=brush.createLinearGradient(0,-n.at*s.speed,0,-to*s.speed),edge=Math.min(.45,60/span);
      g.addColorStop(0,n.color+(enter?'00':'ff'));if(enter)g.addColorStop(edge,n.color+'ff');
      if(out)g.addColorStop(1-edge,n.color+'ff');
      g.addColorStop(1,n.color+(out?'00':'ff'));n.ink=g;
    }
  }
  for(const k of s.links){
    const u=k.n.at,from=Math.max(k.a.at,u-BEND*.9),x=s.px(laneAt(k.a,from)),y=-from*s.speed,tx=s.px(k.n.x0),ty=-u*s.speed;
    k.path=new Path2D();k.path.moveTo(x,y);k.path.bezierCurveTo(x,(y+ty)/2,tx,(y+ty)/2,tx,ty);
  }
  // Emrat që mbeten pas te historia: një herë për person, pa u mbivendosur.
  brush.font='500 11px system-ui';s.notes=[];
  const boxes=[];
  for(const n of [...s.all].sort((a,b)=>a.kind-b.kind||a.at-b.at)){
    if(!n.path||n.end>=limit)continue;
    const age=n.known&&n.p.died?+n.p.died-+n.p.born:'',text=n.name+(n.p.died?' † '+(age===''?n.p.died:age):'');
    const u=n.fades?Math.max(n.at,n.end-60/s.speed):n.end,x=s.px(laneAt(n,u)),y=-u*s.speed,wide=brush.measureText(text).width;
    const right=x+10+wide<w-4&&(x>=w/2||x-10-wide<4),left=right?x+10:x-10-wide;
    if(left<2||left+wide>w-2||s.far(n,x))continue;
    if(boxes.some(b=>Math.abs(b.y-y)<14&&left<b.right+6&&left+wide>b.left-6))continue;
    boxes.push({y,left,right:left+wide});s.notes.push({n,text,u:n.end,left,y});
  }
}
function drawStory(dt=0){
  const w=film.clientWidth,h=film.clientHeight,d=Math.min(2,devicePixelRatio||1),s=scene;
  if(!w||!h||!s)return;
  if(film.width!==Math.round(w*d)||film.height!==Math.round(h*d)){film.width=Math.round(w*d);film.height=Math.round(h*d)}
  if(s.size!==w+'x'+h)measure(w,h);
  const c=brush,u=cursor-INTRO,{y0,speed,px}=s,mid=w/2,year=s.clock(u),closing=smooth((u-s.finish)/1.1);
  const reach=(h-y0)/speed,ink=window.vkPaletteColor('--vk-remap-071612','#071612'),pale=window.vkPaletteColor('--vk-remap-c5dcd8','#c5dcd8');
  const live=s.all.filter(n=>n.at<=u&&n.end>u),seen=n=>n.path&&n.at<=u&&n.end>u-reach;
  const focus=s.chain.findLast(n=>n.at<=u)||s.chain[0];
  for(const n of live)n.lane=laneAt(n,u);
  const crowd=live.length>120;
  const strength=n=>[1,.88,.68,s.all.length>60?.28:.5][n.kind]*(n.kind?1-closing*.55:1);
  const leaving=n=>n.fades?1-smooth((u-n.end+1.1)/1.1):1;
  const dot=(x,y,r,fill,alpha=1)=>{c.globalAlpha=alpha;c.fillStyle=fill;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()};
  c.setTransform(d,0,0,d,0,0);c.clearRect(0,0,w,h);c.lineCap='round';c.lineJoin='round';
  // Boshti dhe hyrja: vija e artë ngjitet te pika e parë.
  const guide=c.createLinearGradient(0,0,0,y0);guide.addColorStop(0,gold+'00');guide.addColorStop(1,gold+'44');
  c.strokeStyle=guide;c.lineWidth=1;c.beginPath();c.moveTo(mid,0);c.lineTo(mid,y0);c.stroke();
  const foot=Math.min(h,y0+(u-s.chain[0].at)*speed);
  if(foot>y0){
    const halo=c.createLinearGradient(mid-30,0,mid+30,0);
    halo.addColorStop(0,gold+'00');halo.addColorStop(.5,gold+'2e');halo.addColorStop(1,gold+'00');
    c.fillStyle=halo;c.fillRect(mid-30,y0,60,foot-y0);
  }
  const opening=1-smooth(u/.9);
  if(opening>0){
    const rise=h-(h-y0)*smooth(cursor/(INTRO*.92));
    c.globalAlpha=opening;c.strokeStyle=gold;c.lineWidth=2;c.beginPath();c.moveTo(mid,h);c.lineTo(mid,Math.max(rise,foot));c.stroke();
    if(u<0){dot(mid,rise,13,gold+'33',opening);dot(mid,rise,3.2,'#fff',opening)}
  }
  // Historia nën vijën e së tashmes. E ardhmja mbetet e prerë, prandaj degët rriten vetë.
  c.save();c.beginPath();c.rect(0,y0,w,h-y0);c.clip();c.translate(0,y0+u*speed);
  for(const k of s.links)if(k.path&&k.n.at<=u+BEND&&k.n.at>u-reach){
    c.globalAlpha=Math.max(strength(k.n),.3)*.75;c.strokeStyle=k.a.color;c.lineWidth=1.2;c.stroke(k.path);
  }
  for(let kind=3;kind>=0;kind--)for(const n of s.all)if(n.kind===kind&&seen(n)){
    c.globalAlpha=strength(n);c.strokeStyle=n.ink;c.lineWidth=[2.4,1.8,1.4,1.1][kind];c.stroke(n.path);
  }
  if(closing>0){
    c.globalAlpha=closing;c.strokeStyle=gold;c.lineWidth=2.8;c.beginPath();
    c.moveTo(mid,-s.chain[0].at*speed);c.lineTo(mid,-Math.min(u,s.goal.end)*speed);c.stroke();
  }
  for(const n of s.all)if(seen(n)&&n.root&&n.at>u-reach&&!s.far(n,px(n.x0)))dot(px(n.x0),-n.at*speed,n.kind<2?3:2.3,n.color,Math.min(1,strength(n)+.25));
  c.font='500 11px system-ui';c.textAlign='left';c.textBaseline='middle';
  for(const t of s.notes)if(t.u<=u&&t.u>u-reach-2){
    const show=smooth((u-t.u)/.5)*Math.min(1,strength(t.n)+.2);
    if(!t.n.fades)dot(px(laneAt(t.n,t.u)),t.y,2.6,t.n.color,show);
    c.globalAlpha=show;c.strokeStyle=ink;c.lineWidth=4;c.strokeText(t.text,t.left,t.y);
    c.fillStyle=pale;c.fillText(t.text,t.left,t.y);
  }
  c.restore();
  // Harku lidh çiftin kur u bashkohen degët.
  for(const {n,m,at} of s.couples){
    const k=smooth((u-at)/.8)*(1-smooth((u-at-2.1)/.7));
    if(k<=.01||n.end<=u||m.end<=u||n.at>u||m.at>u)continue;
    const a=px(laneAt(n,u)),b=px(laneAt(m,u)),top=y0-14-Math.min(46,Math.abs(b-a)*.32);
    c.globalAlpha=k*.8;c.strokeStyle=gold;c.lineWidth=1.2;
    c.beginPath();c.moveTo(a,y0);c.bezierCurveTo(a,top,b,top,b,y0);c.stroke();
    for(const x of [a,b]){c.beginPath();c.arc(x,y0,8,0,Math.PI*2);c.stroke()}
  }
  // Kokat e gjalla te vija e së tashmes.
  for(const n of live)if(n!==focus){
    const pop=smooth((u-n.at)/.35);
    dot(px(n.lane),y0,(n.kind<2?3.2:2.4)*pop,n.kind<3?'#fff':n.color,strength(n)*pop*leaving(n));
  }
  const alive=focus.at<=u&&focus.end>u;
  if(alive){
    const tone=closing>0?gold:focus.color,r=30+closing*26,pop=.5+.5*smooth((u-focus.at)/.4);
    const glow=c.createRadialGradient(mid,y0,1,mid,y0,r);glow.addColorStop(0,tone+'aa');glow.addColorStop(.35,tone+'40');glow.addColorStop(1,tone+'00');
    dot(mid,y0,r,glow);dot(mid,y0,11*pop,tone+'66');dot(mid,y0,4.6*pop,'#fff');
    const wave=(u-focus.at)/1.1;
    if(wave<1){c.globalAlpha=(1-wave)*.7;c.strokeStyle=tone;c.lineWidth=1.4;c.beginPath();c.arc(mid,y0,11+wave*30,0,Math.PI*2);c.stroke()}
  }
  // Emrat sipër: më i afërti me qendrën zë rreshtin më të ulët të lirë.
  const dated=focus.known,used=[],ease=dt?1-Math.exp(-dt*9):1,rows=Math.max(1,Math.floor((y0-34)/17)),small=w>700?12:11;
  const ageOf=n=>dated&&n.known&&(n.p.died||n.p.life==='living')?String(Math.max(0,Math.floor(Math.min(year,new Date().getFullYear())-n.year))):'';
  c.textBaseline='alphabetic';
  const order=live.filter(n=>n!==focus&&!(crowd&&n.kind===3)).sort((a,b)=>Math.abs(a.lane)-Math.abs(b.lane));
  if(alive)order.unshift(focus);
  for(const n of order){
    const main=n===focus,age=ageOf(n);
    c.font=main?'700 '+(small+3)+'px system-ui':'500 '+small+'px system-ui';
    const label=c.measureText(n.name).width,extra=age?c.measureText(' '+age).width+2:0,wide=label+extra;
    const x=px(n.lane),left=Math.max(4,Math.min(w-wide-4,x-wide/2));
    let row=0;while(row<rows&&used.some(b=>b.row===row&&left<b.right+9&&left+wide>b.left-9))row++;
    const fits=row<rows;
    if(fits)used.push({row,left,right:left+wide});
    n.lift=n.lift===undefined||!dt?row:n.lift+((fits?row:n.lift)-n.lift)*ease;
    n.show=n.show===undefined?(dt?0:+fits):dt?n.show+((fits?1:0)-n.show)*ease:+fits;
    if(n.show<.02)continue;
    const y=y0-21-n.lift*17;
    c.globalAlpha=n.show*leaving(n)*(main?1:strength(n)*.95);
    if(!main&&n.lift>.4){c.save();c.globalAlpha*=.4;c.strokeStyle=n.color;c.lineWidth=1;c.beginPath();c.moveTo(x,y+5);c.lineTo(x,y0-6);c.stroke();c.restore()}
    c.textAlign='left';c.strokeStyle=ink;c.lineWidth=4;c.strokeText(n.name,left,y);
    c.fillStyle=main?(closing>0?gold:n.color):pale;c.fillText(n.name,left,y);
    if(age){c.globalAlpha*=.72;c.fillText(age,left+label+c.measureText(' ').width+1,y)}
  }
  c.globalAlpha=1;
  tellStory(focus,u,year,closing);
}
const clanName=g=>/^(fis|famil|shtëpi|shtepi|der[ae]|deg[ae]|shembull)/i.test(g)?g:'Fisi '+g;
// Titulli sipër dhe teksti për lexuesit e ekranit.
function tellStory(focus,u,year,closing){
  const s=scene,first=s.chain[0],i=focus.main,shown=Math.min(Math.floor(year+.001),new Date().getFullYear());
  const phase=u<0?'hyrja':closing>0?'fundi':'koha',folk=s.all.length+(s.all.length===1?' person':' persona');
  const brezat=s.chain.length+(s.chain.length===1?' brez':' breza');
  const head=phase==='hyrja'?(s.chain.every(n=>n.p.group===first.p.group)?clanName(first.p.group):'Fiset Vithkuqare'):phase==='fundi'?(first===s.goal?first.p.full:'Nga '+first.p.full+' te '+s.goal.p.full):focus.known?String(shown):'Brezi '+focus.rank;
  const under=phase==='koha'?clanName(focus.p.group)+(focus.known&&focus.end>u?' · Brezi '+focus.rank:''):phase==='hyrja'&&first!==s.goal?'Nga '+first.p.full+' te '+s.goal.p.full:brezat+' · '+folk;
  seek.value=cursor;
  if(told===phase+head+under+focus.p.id)return;
  told=phase+head+under+focus.p.id;
  story.dataset.phase=phase;
  $('storyYear').textContent=head;$('storyClan').textContent=under;$('storyClan').style.color=phase==='koha'?focus.color:'';
  const name=phase==='koha'?focus.p.full:'';
  if($('storyName').textContent!==name)$('storyName').textContent=name;
  $('prevGen').disabled=i===0;$('nextGen').disabled=i===s.chain.length-1;
  seek.setAttribute('aria-valuetext',phase==='koha'?focus.p.full+' · '+head:head);
}
function playStory(on){
  cancelAnimationFrame(tick);
  playing=on;
  $('playStory').textContent=on?'Ⅱ Pauzë':scene&&cursor>=scene.total-.02?'↻ Riluaj':'▶ Vazhdo';
  lastTick=performance.now();
  if(on)tick=requestAnimationFrame(advance);
}
function advance(now){
  const dt=Math.max(0,Math.min(80,now-lastTick))/1000;
  cursor+=dt;lastTick=now;
  if(cursor>=scene.total){cursor=scene.total;playStory(false)}
  drawStory(dt);
  if(playing)tick=requestAnimationFrame(advance);
}
function openLine(rootId){
  scene=plan(cast,rootId);told='';
  seek.max=scene.total;cursor=quiet.matches?scene.stops[0]:0;
  storyLine.value=scene.chain[0].p.id;
  drawStory();playStory(!quiet.matches);
}
$('journey').onclick=()=>{
  // Shembulli nuk ruhet në regjistër dhe nuk ka vite.
  const demo=[['A'],['B','A'],['C','A'],['D','A'],['E','','','C'],['F','C','E'],['G','C','E'],['H','B'],['I','','','F'],['J','F','I'],['K','F','I'],['L','G'],['M','H'],['N','','','K'],['O','K','N'],['P','K','N'],['Q','J'],['R','M'],['S','O'],['T','O']];
  const couple=Object.fromEntries(demo.filter(r=>r[3]).flatMap(r=>[[r[0],r[3]],[r[3],r[0]]]));
  const level={A:1,B:2,C:2,D:2,E:1,F:3,G:3,H:3,I:1,J:4,K:4,L:4,M:4,N:1,O:5,P:5,Q:5,R:5,S:6,T:6};
  cast=active.length?active:demo.map(([id,a='',b=''])=>({id,full:'Personi '+id,group:'Shembull',surname:'',parent1:a,parent2:b,partner:couple[id]||'',rank:level[id],life:'unknown',gender:'BEIJNLPR'.includes(id)?'f':'m'}));
  // Një zgjedhje për çdo trung: çifti themelues del vetëm një herë.
  const taken=new Set(),starts=plan(cast).roots.filter(n=>n.kids.length&&!n.mates.some(m=>m.up.length||taken.has(m))&&taken.add(n));
  storyLine.replaceChildren(...starts.map(n=>new Option(n.p.full+' · '+clanName(n.p.group),n.p.id)));
  storyLine.parentElement.hidden=starts.length<2;
  story.showModal();openLine();
};
storyLine.onchange=()=>openLine(storyLine.value);
$('playStory').onclick=()=>{
  if(!playing&&cursor>=scene.total-.02)cursor=0;
  playStory(!playing);drawStory();
};
seek.oninput=()=>{cursor=+seek.value;playStory(false);drawStory()};
function jumpGeneration(dir){
  const u=cursor-INTRO,at=Math.max(0,scene.chain.findLastIndex(n=>n.at<=u)),stop=scene.stops[at+dir];
  if(stop===undefined)return;
  cursor=stop;playStory(false);drawStory();
}
$('prevGen').onclick=()=>jumpGeneration(-1);
$('nextGen').onclick=()=>jumpGeneration(1);
$('storyClose').onclick=()=>story.close();
story.onclose=()=>{playStory(false);scene=null;cast=[];told='';storyLine.replaceChildren();seek.removeAttribute('aria-valuetext');film.width=1;for(const id of ['storyName','storyClan','storyYear'])$(id).textContent=''};
new ResizeObserver(()=>{if(story.open)drawStory()}).observe(film);
document.addEventListener('visibilitychange',()=>{if(document.hidden&&story.open)playStory(false)});

function reset(){for(const id of filters)$(id).value='';}
$('clear').onclick=()=>{reset();render();};
$('chart').onclick=()=>{chronicle=false;render();};
$('history').onclick=()=>{chronicle=true;render();};
$('preview').onclick=()=>{sharing=!sharing;reset();warn('');refresh();$('viewport').scrollIntoView({block:'center'});};
filters.forEach(id=>$(id).addEventListener($(id).tagName==='INPUT'?'input':'change',render));
function showFiles(){$('files').replaceChildren();displayFiles($('files'),files,true);}
function consent(){
  fields.public.disabled=fields.life.value!=='deceased';
  if(fields.public.disabled)fields.public.checked=false;
}
fields.life.onchange=consent;
fields.died.oninput=()=>{if(fields.died.value)fields.life.value='deceased';consent();};
function edit(p){
  if(!ready||sharing)return;
  form.reset();editId=p?.id;$('error').textContent='';
  $('title').textContent=p?'Kartela e personit':'Shto person';
  $('del').hidden=!p;
  for(const field of [fields.parent1,fields.parent2,fields.partner]){
    field.replaceChildren(new Option('Pa zgjedhur',''),...people.filter(x=>x!==p&&(field!==fields.partner||!x.partner||x.partner===editId)).map(x=>new Option([x.full,x.group,date(x)].filter(Boolean).join(' · '),x.id)));
  }
  fields.lagjja.replaceChildren(new Option('Pa përcaktuar',''),...[...new Set([...quarters,...(p?.lagjja?[p.lagjja]:[])])].map(n=>new Option(n,n)));
  if(p){
    for(const k of [...keys,'surname','lagjja','partner','life','gender'])fields[k].value=p[k];
    fields.public.checked=p.public;
  }else{
    fields.group.value=$('clan').value;fields.era.value=$('period').value;fields.lagjja.value=$('quarter').value;
  }
  consent();files=[...(p?.files||[])];showFiles();
  const children=people.filter(x=>parents(x).includes(editId)).map(x=>x.full);
  $('children').textContent=children.length?'Fëmijët · '+children.join(', '):'';
  editor.showModal();editor.scrollTop=0;
}
function lock(busy){
  pending=busy;
  for(const btn of form.querySelectorAll('button,input[type=file]'))btn.disabled=busy;
}
editor.oncancel=e=>{if(pending)e.preventDefault();};
editor.onclose=()=>{files=[];form.reset();$('files').replaceChildren();};
for(const id of ['house','docs'])$(id).onchange=async()=>{
  if(pending)return;
  try{
    lock(true);$('error').textContent='';
    const list=[...$(id).files];
    if(files.length+list.length>12)throw Error('Lejohen 12 skedarë për person.');
    const loaded=[];
    for(const f of list){
      if(f.size>9000000)throw Error('Secili skedar duhet të jetë deri në 9 MB.');
      const data=await new Promise((resolve,reject)=>{
        const r=new FileReader();r.onload=()=>resolve(r.result.split(',')[1]);r.onerror=()=>reject(Error('Leximi dështoi.'));r.readAsDataURL(f);
      });
      const obj={data,mime:f.type,name:f.name,kind:id};
      checkFiles(obj);loaded.push(obj);
    }
    files.push(...loaded);showFiles();
  }catch(e){$('error').textContent=e.message;}
  finally{$(id).value='';lock(false);}
};
$('close').onclick=()=>editor.close();
$('add').onclick=()=>edit();
form.onsubmit=async e=>{
  e.preventDefault();if(pending)return;
  const p={id:editId||crypto.randomUUID(),files,public:fields.public.checked};
  for(const k of [...keys,'surname','lagjja','partner','life','gender'])p[k]=fields[k].value.trim();
  try{
    lock(true);
    const next=people.map(x=>x.id===editId?p:x.id===p.partner?{...x,partner:p.id}:x.partner===p.id?{...x,partner:''}:x);
    if(!editId)next.push(p);
    await commit(next);
    editor.close();
    if(!active.some(x=>x.id===p.id))$('clear').click();
    [...tree.querySelectorAll('.person')].find(b=>b.dataset.id===p.id)?.querySelector('button')?.focus();
    warn('U ruajt në këtë shfletues.');
  }catch(e){$('error').textContent=e.message;}
  finally{lock(false);}
};
$('del').onclick=async()=>{
  if(people.some(x=>parents(x).includes(editId))){$('error').textContent='Ndrysho fillimisht lidhjet te fëmijët e këtij personi.';return;}
  if(!confirm('Të hiqet ky person bashkë me skedarët e kartelës?'))return;
  try{
    lock(true);
    await commit(people.filter(x=>x.id!==editId).map(x=>x.partner===editId?{...x,partner:''}:x));
    editor.close();
  }catch(e){$('error').textContent=e.message;}
  finally{lock(false);}
};
function download(publicView){
  if(publicView!==sharing)return;
  const content=publicView?{version:'public-1',people:redacted().map(({id,full,surname,group,lagjja,era,born,died,parent1,parent2,partner})=>({id,full,surname,group,lagjja,era,born,died,parent1,parent2,partner}))}:{version:2,people};
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([JSON.stringify(content,null,2)],{type:'application/json'}));
  a.download='fiset-'+(publicView?'per-ndarje':'private')+'-'+new Date().toISOString().slice(0,10)+'.json';
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000);
}
$('save').onclick=()=>download(false);
$('share').onclick=()=>download(true);
$('restore').onclick=()=>{importMode='restore';$('file').click();};
$('merge').onclick=()=>{importMode='merge';$('file').click();};
$('file').onchange=async()=>{
 const file=$('file').files[0];if(!file||sharing)return;
 try{
   if(file.size>100000000)throw Error('Skedari është shumë i madh.');
   const data=JSON.parse(await file.text());
   if(![1,2].includes(data.version)||!Array.isArray(data.people)||!data.people.length)throw Error('Zgjidh kopjen private të regjistrit.');
   const incoming=data.people.map(normalize);
   validate(incoming);
   if(importMode==='merge'){
     const byId=new Map(people.map(p=>[p.id,p]));
     for(const p of incoming)if(byId.has(p.id)&&byId.get(p.id).group!==p.group)throw Error('Një ID përkon me një fis tjetër. Importi u ndal pa ndryshime.');
     const additions=incoming.filter(p=>!byId.has(p.id));
     if(!additions.length){warn('Ky fis është tashmë në regjistër. Nuk u dublikua asnjë person.');return;}
     const next=people.concat(additions);validate(next);
     if(!confirm('Të shtohen '+additions.length+' persona pa zëvendësuar regjistrin ekzistues?'))return;
     await commit(next,true,people.length>0);$('clear').click();if(new Set(additions.map(p=>p.group)).size===1){$('clan').value=additions[0].group;render();}warn('U shtuan '+additions.length+' persona; të dhënat e tua u ruajtën.');
   }else{
     if(people.length&&!confirm('Të zëvendësohen personat aktualë me '+incoming.length+' persona? Gjendja aktuale do të ruhet për rikthim.'))return;
     await commit(incoming,true,people.length>0);$('clear').click();warn('Kopja u ngarkua.');
   }
 }catch(e){warn(e instanceof SyntaxError||e instanceof TypeError?'Skedari nuk lexohet. Zgjidh kopjen private të regjistrit.':e.message);}
 finally{$('file').value='';importMode='restore';}
};
$('undo').onclick=async()=>{
 if(!confirm('Të rikthehet regjistri para importit?'))return;
 try{
   const prior=await request(db.transaction('records').objectStore('records').get('previous'));
   await commit(prior,true,true);$('clear').click();warn('Gjendja e mëparshme u rikthye.');
 }catch(e){warn(e.message);}
};
new ResizeObserver(connect).observe(tree);
async function boot(){
  const open=indexedDB.open('vk-fiset-private',1);
  open.onupgradeneeded=()=>open.result.createObjectStore('records');
  db=await request(open);
  const store=db.transaction('records').objectStore('records');
  const [v,existing,prior]=await Promise.all([request(store.get('revision')),request(store.get('people')),request(store.count('previous'))]);
  const saved=existing??JSON.parse(localStorage.getItem(key)||'[]');
  revision=v||0;previous=!!prior;ready=true;
  await commit(saved.map(normalize),false);
  if(selected){$('quarter').value=selected;render();}
}
boot().catch(()=>{ready=false;$('add').disabled=$('restore').disabled=$('merge').disabled=true;warn('Nuk u lexua regjistri lokal. Kontrollo ruajtjen në shfletues. Të dhënat e mëparshme mbeten të paprekura.');});
})().catch(()=>{});
