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
function normalize(p){
  const row=Object.fromEntries(['id',...keys].map(k=>[k,p[k]]));
  return {...row,lagjja:p.lagjja??'',surname:p.surname??'',partner:p.partner??'',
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
     (p.lagjja&&!allQuarters.includes(p.lagjja))||!['unknown','living','deceased'].includes(p.life)||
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
  render();
}
function redacted(){
  const visible=people.filter(p=>p.public&&p.life==='deceased');
  const ids=new Map(visible.map((p,i)=>[p.id,'p'+(i+1)]));
  return visible.map(p=>normalize({id:ids.get(p.id),full:p.full,group:p.group,lagjja:p.lagjja,surname:p.surname,
    born:p.born,died:p.died,era:p.era,book:'',page:'',notes:'',life:'deceased',parent1:ids.get(p.parent1)||'',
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
// Pamja përdor vetëm rreshtat që lejon filtri aktual dhe mënyra e privatësisë.
const story=$('story'), film=$('lineage'), brush=film.getContext('2d'), seek=$('seek');
const quiet=matchMedia('(prefers-reduced-motion: reduce)');
let lastFocus=null,sequence=[],cursor=0,tick=0,lastTick=0,playing=false;
function drawStory(){
  const w=film.clientWidth,h=film.clientHeight,d=Math.min(2,devicePixelRatio||1);
  if(!w||!h||!sequence.length)return;
  if(film.width!==Math.round(w*d)||film.height!==Math.round(h*d)){
    film.width=Math.round(w*d);film.height=Math.round(h*d);
  }
  const c=brush;
  c.setTransform(d,0,0,d,0,0);c.clearRect(0,0,w,h);
  const i=Math.min(sequence.length-1,Math.floor(cursor)),focus=sequence[i];
  const t=cursor-i,ease=t*t*(3-2*t),next=sequence[i+1]||focus;
  const step=Math.max(46,Math.min(88,h/5)),lane=Math.min(96,w/7);
  const camera=focus.x+(next.x-focus.x)*ease;
  const X=p=>w/2+(p.x-camera)*lane;
  const Y=p=>h*.18+(cursor-p.i)*step;
  const point=(x,y,r,color)=>{c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()};
  const first=Math.max(0,i-Math.ceil(h/step)-1);
  for(let j=first;j<=Math.min(i+1,sequence.length-1);j++){
    const p=sequence[j],x=X(p),y=Y(p),future=j>i;
    const color=p.color;
    c.save();
    if(future)c.globalAlpha=ease;
    for(const a of p.from){
      const sy=Y(a),sx=X(a),bend=Math.min(step*.87,(sy-y)*.48);
      c.save();
      if(future){
        const u=1-ease;
        const cut=sy*u*u*u+3*(sy-bend)*u*u*ease+3*(y+bend)*u*ease*ease+y*ease*ease*ease;
        c.beginPath();c.rect(0,cut,w,h);c.clip();
      }
      c.beginPath();c.moveTo(sx,sy);c.bezierCurveTo(sx,sy-bend,x,y+bend,x,y);
      c.strokeStyle=color;c.lineWidth=j>=i?2.1:1.35;c.globalAlpha=j>=i?.95:.58;c.stroke();
      c.restore();
      if(future&&ease>.03){
        const u=1-ease;
        point(sx+(x-sx)*ease*ease*(3-2*ease),sy*u*u*u+3*(sy-bend)*u*u*ease+3*(y+bend)*u*ease*ease+y*ease*ease*ease,2.5,color);
      }
    }
    if(!p.from.length){
      c.strokeStyle=color;c.globalAlpha=future?.5*ease:.5;c.beginPath();c.moveTo(x,y+step*.4);c.lineTo(x,y);c.stroke()
    }
    c.restore();
    if(future)continue;
    if(j===i){
      const glow=c.createRadialGradient(x,y,1,x,y,32);
      glow.addColorStop(0,color+'99');glow.addColorStop(1,color+'00');point(x,y,32,glow);
      c.strokeStyle=color;c.beginPath();c.arc(x,y,10,0,2*Math.PI);c.stroke();
    }
    point(x,y,j===i?4.8:3.2,j===i?'white':color);
    if(j<i&&y<h-4){
      c.font='500 13px system-ui';
      const needed=Math.min(235,c.measureText(p.full).width);
      const left=x<w/2?x>=needed+16:w-x<needed+16;
      c.textAlign=left?'right':'left';
      const tx=x+(left?-11:11),max=Math.max(40,Math.min(left?tx-4:w-tx-4,235));
      c.strokeStyle=window.vkPaletteColor("--vk-remap-071612","#071612");c.lineWidth=4;c.lineJoin='round';c.strokeText(p.full,tx,y+4,max);
      c.fillStyle=window.vkPaletteColor("--vk-remap-c5dcd8","#c5dcd8");c.fillText(p.full,tx,y+4,max);
    }
  }
  seek.value=cursor;
  if(lastFocus===focus)return;
  lastFocus=focus;
  $('prevGen').disabled=sequence[0].rank===focus.rank;
  $('nextGen').disabled=sequence[sequence.length-1].rank===focus.rank;
  $('storyYear').textContent=focus.born?focus.born+' · Brezi '+focus.rank:'Brezi '+focus.rank;
  $('storyName').textContent=focus.full;
  $('storyClan').textContent=focus.group+' · '+(i+1)+' / '+sequence.length;
  seek.setAttribute('aria-valuetext',focus.full+' · '+$('storyYear').textContent);
}
function playStory(on){
  cancelAnimationFrame(tick);
  playing=on;
  $('playStory').textContent=on?'Ⅱ Pauzë':cursor>=sequence.length-1?'↻ Riluaj':'▶ Vazhdo';
  lastTick=performance.now();
  if(on)tick=requestAnimationFrame(advance);
}
function advance(now){
  cursor+=Math.max(0,Math.min(80,now-lastTick))/2100;lastTick=now;
  if(cursor>=sequence.length){cursor=sequence.length-1;playStory(false)}
  drawStory();
  if(playing)tick=requestAnimationFrame(advance);
}
$('journey').onclick=()=>{
  const lookup=new Map(),palette=['#ffda96','#87e1d0','#afa7ff','#ffa790'];
  // Shembulli nuk ruhet në regjistër.
  const demo=['A','B','C','D','E','F','G'].map((id,i)=>({id,full:'Personi '+id,group:'Shembull',parent1:['','A','A','B','C','C','E'][i],rank:[1,2,2,3,3,3,4][i]}));
  const data=active.length?active:demo;
  const totals=new Map(),counts=new Map();
  for(const p of data){const n=p.rank||ranks.get(p.id);totals.set(n,(totals.get(n)||0)+1)}
  sequence=data.map((p,i)=>{
    const rank=p.rank||ranks.get(p.id),pos=counts.get(rank)||0;
    counts.set(rank,pos+1);
    const from=parents(p).map(id=>lookup.get(id)).filter(Boolean);
    const item={...p,rank,i,x:pos-(totals.get(rank)-1)/2,from,color:palette[(rank-1)%palette.length]};
    lookup.set(p.id,item);return item;
  });
  cursor=0;seek.max=sequence.length-1;seek.disabled=sequence.length===1;
  $('playStory').disabled=seek.disabled;
  story.showModal();drawStory();playStory(!quiet.matches&&!seek.disabled);
};
$('playStory').onclick=()=>{
  if(!playing&&cursor>=sequence.length-1)cursor=0;
  playStory(!playing);drawStory();
};
seek.oninput=()=>{cursor=+seek.value;playStory(false);drawStory()};
function jumpGeneration(dir){
  const at=Math.floor(cursor);
  let n=at;
  while(sequence[n]?.rank===sequence[at].rank)n+=dir;
  if(!sequence[n])return;
  while(n>0&&sequence[n-1].rank===sequence[n].rank)n--;
  cursor=n;playStory(false);drawStory();
}
$('prevGen').onclick=()=>jumpGeneration(-1);
$('nextGen').onclick=()=>jumpGeneration(1);
$('storyClose').onclick=()=>story.close();
story.onclose=()=>{playStory(false);sequence=[];lastFocus=null;seek.removeAttribute('aria-valuetext');film.width=1;for(const id of ['storyName','storyClan','storyYear'])$(id).textContent=''};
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
    for(const k of [...keys,'surname','lagjja','partner','life'])fields[k].value=p[k];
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
  for(const k of [...keys,'surname','lagjja','partner','life'])p[k]=fields[k].value.trim();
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
