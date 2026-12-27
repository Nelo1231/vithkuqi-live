(() => {
  'use strict';
  const atlas = window.VITHKUQ;
  const $ = id => document.getElementById(id);
  const params = window.VKAdresa.params();
  const colors = {Lagje:'#d1fc77',Kisha:'#ffc088',Manastire:'#ff886b',Kroje:'#56d7ff',Ura:'#e4c0ff',Toponime:'#ffda63',Objekte:'#ff9ebc',HEC:'#acafff',Fshat:'#cef96a'};
  const labels={Kroje:'Burime / kroje',HEC:'Hidrocentrale',Fshat:'Fshat'};
  // Ujërat mbeten gjeometri. Shenja shërben vetëm për kërkim dhe përzgjedhje.
  const hydro={
    stream:{cat:'Përrenj',label:'Përrua',color:'#79ebff'},
    river:{cat:'Lumenj',label:'Lumë',color:'#6fbfff'},
    lake:{cat:'Liqene',label:'Liqen',color:'#6af1ee',polygon:true},
    reservoir:{cat:'Rezervuarë',label:'Rezervuar',color:'#9aacff',polygon:true}
  };
  const waterCats=Object.values(hydro).map(h=>h.cat);
  const TRAILS='Shtigje';
  const pinColors={...colors,...Object.fromEntries(Object.values(hydro).map(h=>[h.cat,h.color])),[TRAILS]:'#d0e487'};
  function waterPlaces(){
    const rows=window.VKHydro.rows().filter(r=>(r.edited||r.named)&&typeof r.name==='string'&&r.name.trim());
    const names=new Set(rows.filter(r=>!r.regional).map(r=>r.name));
    return rows.filter(r=>{
      if(!r.regional||r.edited)return true;
      if(names.has(r.name))return false;
      names.add(r.name);
      return true;
    }).map(r=>{
      // Pika e mesit të të gjithë segmentit të Osumit bie jashtë modelit 3D të fshatit.
      // Për kërkimin përdor vetëm pjesën brenda relievit të detajuar, pa ndryshuar gjurmën.
      if(!r.edited&&!r.regional&&r.kind==='river'){
        const extent=L.latLngBounds(atlas.detail);
        const end=r.points.findIndex(ll=>!extent.contains(ll));
        if(end>1)r={...r,points:r.points.slice(0,end)};
      }
      const type=hydro[r.kind],points=r.points;
      let center;
      if(type.polygon)center=L.latLngBounds(points).getCenter();
      else{
        const lengths=points.map((ll,i)=>i?L.latLng(ll).distanceTo(points[i-1]):0);
        let distance=lengths.reduce((sum,x)=>sum+x,0)/2;
        center=L.latLng(points[0]);
        for(let i=1;i<points.length;i++){
          if(distance<=lengths[i]&&lengths[i]){
            const t=distance/lengths[i];
            center=L.latLng(points[i-1].map((x,j)=>x+(points[i][j]-x)*t));
            break;
          }
          distance-=lengths[i];
        }
      }
      return {name:r.name,id:r.id,cat:type.cat,alias:type.label+' '+type.cat,water:r,edited:!!r.edited,xy:[center.lng,center.lat]};
    });
  }
  let waters=waterPlaces();
  const routeKinds={road:'Rrugë',alley:'Rrugicë',trail:'Shteg natyror'};
  const routeBase=atlas.roads.flatMap(([kind,points],i)=>{
    if(kind!==1&&kind!==2)return [];
    let hash=2166136261;for(const c of JSON.stringify(points))hash=Math.imul(hash^c.charCodeAt(0),16777619);
    return [{id:'road-'+i+'-'+(hash>>>0).toString(16),kind:kind===1?'road':'trail',points,name:'',base:true}];
  });
  let routeEdits=window.VK_DATA?.routeEdits||[],routeLayer,allRoutes=false;
  function routeRows(){
    const base=new Map(routeBase.map(r=>[r.id,r]));
    for(const row of Array.isArray(routeEdits)?routeEdits:[]){
      if(!row||!Object.hasOwn(routeKinds,row.kind)||typeof row.name!=='string')continue;
      const prior=base.get(row.id);
      if(prior){base.set(row.id,{...prior,kind:row.kind,name:row.name,notes:row.notes});continue;}
      if(!/^route-new-[a-f0-9-]+$/i.test(row.id)||!Array.isArray(row.points)||row.points.length<2||
        !row.points.every(pt=>Array.isArray(pt)&&pt.length===2&&pt.every(Number.isFinite)))continue;
      base.set(row.id,{...row,base:false});
    }
    return [...base.values()];
  }
  let routeOpen=null,routeWalk=null,routeTrace=null;
  // Relievi 3D vizaton edhe rrugën e hapur, jo vetëm shtigjet me emër.
  window.VKRoutes={rows:routeRows,drawn:()=>[...routeRows(),...[routeOpen,routeWalk].filter(Boolean).map(r=>({points:r.line,kind:'route',name:r.name}))]};
  const lineLength=points=>points.reduce((sum,ll,i)=>i?sum+L.latLng(ll).distanceTo(points[i-1]):0,0);
  // Rrugët dhe shtigjet me emër dalin në listë dhe në kërkim si çdo vend tjetër.
  function trailPlaces(){
    return routeRows().filter(r=>r.name.trim()).map(r=>{
      const half=lineLength(r.points)/2;let sum=0,i=1;
      while(i<r.points.length-1&&(sum+=L.latLng(r.points[i]).distanceTo(r.points[i-1]))<half)i++;
      return {name:r.name,id:r.id,cat:TRAILS,alias:routeKinds[r.kind],trail:r,xy:[r.points[i][1],r.points[i][0]]};
    });
  }
  let trails=trailPlaces();
  let routeFiles;
  function loadRoutes(){
    return routeFiles??=Promise.all($('routePanel').dataset.skedare.split(' ').map(src=>new Promise((done,fail)=>{
      const css=/\.css/.test(src),el=document.createElement(css?'link':'script');
      if(css){el.rel='stylesheet';el.href=src;}else{el.src=src;el.async=false;}
      el.onload=done;el.onerror=()=>{routeFiles=null;fail(Error(src));};document.head.append(el);
    }))).then(()=>window.VKShteg);
  }
  const say=text=>{$('notice').textContent=text;$('notice').hidden=false;setTimeout(()=>{if($('notice').textContent===text)$('notice').hidden=true;},5200);};
  const routeSide={
    far:()=>new Promise((done,fail)=>{
      const script=document.createElement('script');script.src=$('mountains').dataset.skedare.split(' ').find(src=>src.includes('dem-12'));
      script.onload=done;script.onerror=fail;document.head.append(script);
    }).catch(()=>{window.VKHeight12||='';}),
    points:()=>atlas.points,center:()=>{const v=atlas.villages.find(v=>v.name==='Vithkuq');return [v.xy[1],v.xy[0]];},say,
    draw(route){
      routeOpen=route;routeWalk=routeTrace=null;paintRoutes();draw3D();
      if(!route)return;
      const size=map.getSize(),narrow=size.x<=900;
      map.fitBounds([...route.line,...[route.before,route.after].filter(Boolean)],{animate:false,maxZoom:map.getMaxZoom()-1,
        paddingTopLeft:[narrow?30:Math.min(440,size.x*.4),narrow?84:90],paddingBottomRight:[narrow?56:90,narrow?Math.min(size.y*.55,$('routePanel').offsetHeight+30):70]});
    },
    mark(at){
      if(!routeTrace)routeTrace=L.circleMarker(at,{radius:7,color:'#10221c',weight:3,fillColor:'#fff',fillOpacity:1,interactive:false}).addTo(routeLayer);
      routeTrace.setLatLng(at);
    },
    walk(points,name){window.VKShteg.close();selected=null;routeWalk={line:points,name};time.follow(points,name);draw3D();}
  };
  function openRoute(run){
    map.closePopup();
    loadRoutes().then(run,()=>say('Rruga nuk u ngarkua. Kontrollo lidhjen dhe provo sërish.'));
  }
  function paintRoutes(){
    routeLayer?.remove();routeLayer=L.layerGroup().addTo(map);routeTrace=null;
    for(const r of routeRows()){
      if(!allRoutes&&!r.name)continue;
      const line=L.polyline(r.points,{color:r.kind==='trail'?'#d0e487':r.kind==='alley'?'#e4c1a6':'#f1d1a5',weight:allRoutes?3:2.5,opacity:allRoutes?.85:.72,dashArray:r.kind==='trail'?'7 5':null,interactive:!allRoutes}).addTo(routeLayer);
      if(r.name&&!allRoutes){
        const label=document.createElement('span');label.textContent=r.name;line.bindTooltip(label,{sticky:true});
        // Vija e hollë kapet me gisht nga një shirit i padukshëm mbi të.
        const open=e=>{L.DomEvent.stop(e);const p=trails.find(t=>t.id===r.id);if(p)pick(p);};
        line.on('click',open);
        L.polyline(r.points,{weight:22,opacity:0,color:'#000'}).on('click',open).addTo(routeLayer);
      }
    }
    if(routeOpen){
      const still={interactive:false,lineCap:'round',lineJoin:'round'},{line,before,after}=routeOpen;
      for(const [a,b] of [[before,line[0]],[line.at(-1),after]])if(a&&b&&L.latLng(a).distanceTo(b)>8)
        L.polyline([a,b],{...still,color:'#fff',weight:2.5,opacity:.85,dashArray:'2 8'}).addTo(routeLayer);
      L.polyline(line,{...still,color:'#0b1a15',weight:9,opacity:.75}).addTo(routeLayer);
      L.polyline(line,{...still,color:'#cdff85',weight:4.5}).addTo(routeLayer);
      for(const [at,fill] of [[before||line[0],'#fff'],[after||line.at(-1),'#ff9f6b']])
        L.circleMarker(at,{interactive:false,radius:6,color:'#10221c',weight:2.5,fillColor:fill,fillOpacity:1}).addTo(routeLayer);
    }
  }
  function waterMeasure(row){
    const shape=hydro[row.kind].polygon;
    const points=row.points.map(([y,x])=>transform.forward([x,y]));
    let n=0;
    if(shape){
      const [x0,y0]=points[0];
      points.forEach(([x,y],i)=>{
        const [u,v]=points[(i+1)%points.length];
        n+=(x-x0)*(v-y0)-(u-x0)*(y-y0);
      });
      n=Math.abs(n)/2;
    }else{
      for(let i=1;i<points.length;i++)n+=Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]);
    }
    const scale=shape?1000000:1000,large=n>=scale;
    const formatted=(large?n/scale:n).toLocaleString('sq-AL',{maximumFractionDigits:large?2:1});
    return (shape?'Sipërfaqja':row.edited?'Gjatësia':'Gjatësia e segmentit')+' ≈ '+formatted+(large?' km':' m')+(shape?'²':'');
  }
  function waterGeometry(row){
    const line=row.points.map(([lat,lon])=>[lon,lat]);
    if(!hydro[row.kind].polygon)return {type:'LineString',coordinates:line};
    if(line[0].join()!==line.at(-1).join())line.push(line[0]);
    return {type:'Polygon',coordinates:[line]};
  }
  const periods={old:'Të vjetra',current:'Aktuale',both:'Të dyja',unknown:'Pa klasifikuar'};
  const dated=cat=>cat==='Lagje'||cat==='Ura';
  // E njëjta shenjë për filtrin, rreshtin në listë dhe vendin në hartë.
  const symbols={
    All:'M3 4h7v7H3zM14 4h7v7h-7zM3 15h7v6H3zM14 15h7v6h-7z',
    Village:'M2 12 12 3l10 9M5 10v11h14V10M10 21v-7h4v7',
    Lagje:'M2 12 9 5l7 7M4 10v11h10V10M8 21v-5h2v5M13 6l3-3 6 6M20 8v10h-3',
    LagjeOld:'M2 11 12 4l10 7M5 9v12h14V9M9 21v-5a3 3 0 0 1 6 0v5M7 12h10',
    Kisha:'M12 2v6M9 4h6M3 14l9-6 9 6M5 13v8h14v-8M10 21v-4a2 2 0 0 1 4 0v4',
    Manastire:'M2 21h20M3 21V10l5 3m8 0 5-3v11M8 21V9a4 4 0 0 1 8 0v12M8 10h8M12 2v3M12 15v6',
    Kroje:'M12 2C10 6 5 10 5 14a7 7 0 1 0 14 0c0-4-5-8-7-12ZM9 14a3 3 0 0 0 3 3',
    'Përrenj':'M3 4q14 1 8 6T21 20',
    Lumenj:'M3 3q14 1 8 6T21 18M3 8q9 0 4 5T21 22',
    Liqene:'M2 10l6-7 5 5 3-3 6 5M2 14q3-3 6 0t6 0t7 0M3 19q3-3 6 0t6 0t6 0',
    'Rezervuarë':'M3 5h18M5 5v14m14-14v14M5 12q3-3 7 0t7 0M5 18q3-3 7 0t7 0',
    Shtigje:'M5 21c5-1 8-3 6-6s-6-3-3-7 6-2 9-5M14 3h4v4',
    Ura:'M2 9h20M3 9V5m6 4V5m6 4V5m6 4V5M2 5h20M4 9v10m16-10v10M4 19a8 8 0 0 1 16 0',
    UraOld:'M2 13Q12 0 22 13M3 12v7h3a6 6 0 0 1 12 0h3v-7M12 7v3',
    Toponime:'M2 20 10 5l5 9 3-5 5 11H2ZM7 11l3 2 3-2M15 14l-3 6',
    HEC:'M13 2 5 13h6l-1 8 9-12h-7zM2 21q2-2 4 0m10 0q2-2 5 0',
    Objekte:'M2 9 12 3l10 6H2ZM5 12v6m7-6v6m7-6v6M3 21h18'
  };
  function glyph(cat,era){
    const key=dated(cat)&&era==='old'?cat+'Old':cat||'Village';
    const icon=document.createElementNS('http://www.w3.org/2000/svg','svg');
    icon.setAttribute('viewBox','0 0 24 24');
    icon.setAttribute('aria-hidden','true');
    icon.setAttribute('class','place-glyph');
    icon.style.setProperty('--tone',pinColors[cat]||'#cef96a');
    const path=document.createElementNS(icon.namespaceURI,'path');
    path.setAttribute('d',symbols[key]||symbols.Village);
    icon.append(path);
    return icon;
  }
  const knownPeriods=new Map([
    ['Lias','old'],['Borisht','old'],['Tatac','old'],['Kovaças','old'],['Rusas','old'],
    ['Ura e Liasit','old'],['Ura e Zotos','both']
  ]);
  const currentNames={'Saraq':'Saraqi','Dukas':'Dukasi','Grekas (Krekas)':'Grekasi'};
  const time=window.VKJourney;
  function related(box,p){
    const links=addText(box,'div','','map-related');
    const place=encodeURIComponent(p.name);
    addText(links,'a','Muzeu i vendit ↗').href='index.html?faqja=muzeu&vendi='+place;
    if(p.cat==='Lagje')addText(links,'a','Pemët familjare ↗').href='fiset.html?lagjja='+place;
    if(time.hasPair(p))addText(links,'button','Dikur dhe sot ↔').onclick=()=>time.compare(p);
  }
  function quarterView(p){
    const dlg=$('quarter');
    dlg.replaceChildren();dlg.setAttribute('aria-label',p.name);
    const close=addText(dlg,'button','×','q-close');
    close.setAttribute('aria-label','Mbyll');close.onclick=()=>dlg.close();
    addText(dlg,'small',p.cat==='Toponime'?'Toponim':p.period==='current'?'Lagje aktuale':'Lagje e vjetër');
    addText(dlg,'h2',p.name).translate=false;
    related(dlg,p);
    addText(dlg,'h3','Historiku');
    addText(dlg,'p',p.history||'Historiku ende nuk është plotësuar.');
    addText(dlg,'h3','Fotografi');
    const photos=p.photos||[];
    if(!photos.length)addText(dlg,'p','Nuk ka ende fotografi të kësaj lagjeje.','q-empty');
    else{
      const gallery=addText(dlg,'div','','quarter-gallery');
      const main=addText(gallery,'button','','quarter-main');
      const hero=addText(main,'img',''),caption=addText(gallery,'p','');
      const strip=addText(gallery,'div','','quarter-strip');
      const select=i=>{
        const file=photos[i];hero.src=file.src;hero.alt=file.caption||p.name;
        caption.textContent=file.caption||'';
        Array.from(strip.children).forEach((n,j)=>n.setAttribute('aria-pressed',String(i===j)));
      };
      for(const [i,file] of photos.entries()){
        const button=addText(strip,'button','');
        const th=addText(button,'img','');th.src=file.src;th.alt=file.caption||p.name+' '+(i+1);
        button.onclick=()=>select(i);
      }
      select(0);strip.hidden=photos.length<2;
      main.onclick=()=>gallery.classList.toggle('large');
    }
    if(editor)addText(dlg,'button','Ndrysho historikun dhe fotot','q-edit').onclick=()=>{dlg.close();editor.start(p);};
    dlg.showModal();dlg.scrollTop=0;
  }
  const toponyms=new Set(['Kanellat','Matrënga','Caushkat','Turkat','Gjik Zaode','Cicpemë','Palasë','Miroçkas','Budere','Arra e thatë','Makërza']);
  const historicalNames={'Cilia':'Prençka (Cilia)','Kallogjerkas':'Koligjergjas (Kallogjerkas)'};
  const originals=atlas.points.map(p=>{
    const cat=toponyms.has(p.name)?'Toponime':historicalNames[p.name]?'Lagje':/^HEC\b/i.test(p.name)?'HEC':p.cat;
    const name=currentNames[p.name]||historicalNames[p.name]||p.name;
    return {...p,...window.VK_DATA.quarters?.[p.name],cat,name,alias:p.name,
      period:cat==='Lagje'?(currentNames[p.name]?'current':'old'):knownPeriods.get(p.name)||'unknown',id:p.id||'p-'+p.u+'-'+p.v};
  });
  // Vendosje orientuese nga përshkrimet e historikut të vitit 1981.
  for(const row of [
    {id:'lagje-qyran',name:'Qyran',cat:'Lagje',period:'old',xy:[20.5971,40.5280],history:'Lagjja shtrihej në perëndim të Urës së Zotos, rrëzë kodrës së Shën Pjetrit. Pozicioni në hartë është orientues.'},
    {id:'lagje-palaja',name:'Palaja',cat:'Lagje',period:'old',xy:[20.5963,40.5204],history:'Lagjja shtrihej në lindje të Saraqit, pranë Bregut të Çupave dhe poshtë pyllit të Shën Kollit. Pozicioni në hartë është orientues.'}
  ])if(!originals.some(p=>p.id===row.id)) originals.push(row);
  let period=params.get('kategoria')==='Lagje'&&params.get('periudha')==='current'?'current':'',editor;
  const baseVillages=atlas.villages.slice();
  let removedToponyms=[];
  function applyEdits(edits=[]){
    removedToponyms=[];
    const byId=new Map(originals.map(p=>[p.id,p]));
    for(const row of edits){
      if(row?.deleted===true&&row.cat==='Toponime'){
        const old=byId.get(row.id);
        if(!old||old.cat==='Toponime'){
          removedToponyms.push(...[row.name,row.alias,old?.name,old?.alias].filter(Boolean));byId.delete(row.id);
        }
        continue;
      }
      if(!row?.id || !Object.hasOwn(colors,row.cat) || !row.name || !Array.isArray(row.xy) || row.xy.length!==2 || !row.xy.every(Number.isFinite))continue;
      const previous=byId.get(row.id);
      const point={...previous,id:row.id,name:row.name,cat:row.cat,xy:row.xy,period:row.period,notes:row.notes,edited:true};
      if(previous?.cat==='Lagje')point.cat='Lagje';
      else if(point.cat==='Lagje')point.cat='Toponime';
      if(typeof row.history==='string')point.history=row.history;
      if(Array.isArray(row.photos))point.photos=row.photos;
      if(point.cat==='Lagje'){
        point.history=row.history??previous?.history??'';
        point.photos=row.photos??previous?.photos??[];
        if(previous?.cat==='Lagje'){
          point.period=previous.period;
          if(row.name===previous.alias)point.name=previous.name;
        }else point.period='old';
      }
      if(previous && previous.xy.join()!==row.xy.join())delete point.check;
      byId.set(row.id,point);
    }
    atlas.points=Array.from(byId.values()).filter(p=>p.cat!=='Fshat');
    atlas.villages=baseVillages.concat(Array.from(byId.values()).filter(p=>p.cat==='Fshat'));
  }
  applyEdits(window.VK_DATA?.atlasEdits);
  const norm = value => value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim();
  // Katalog vendor: emrat pa koordinata mbeten vetëm në listë.
  const springKey = value => String(value).normalize('NFC').toLocaleLowerCase('sq').replace(/[’']/g,'').trim().replace(/\s+/g,' ');
  function unlocatedSprings(points, names){
    const mapped = new Set(points.filter(p=>p.cat==='Kroje').map(p=>springKey(p.name)));
    return names.filter(name=>!mapped.has(springKey(name))).map((name,i)=>({id:'krua-liste-'+i,name,cat:'Kroje',listOnly:true}));
  }
  function unlocatedToponyms(points,names){
    const mapped=new Set(points.flatMap(p=>[p.name,p.alias].filter(Boolean).map(springKey)));
    const removed=new Set(removedToponyms.map(springKey));
    return names.filter(name=>!mapped.has(springKey(name))&&!removed.has(springKey(name))).map(name=>({id:'toponim-liste-'+encodeURIComponent(name),name,cat:'Toponime',listOnly:true}));
  }
  const lookup = params.get('vendi');
  const initialPlace = atlas.points.concat(waters,trails).find(p => lookup && (p.slug===lookup || norm(p.name)===norm(lookup)))
    || atlas.points.concat(waters,trails,atlas.villages).find(p => lookup && (window.VKAdresa.slug(p.name)===lookup || norm(p.name).startsWith(norm(lookup))));
  const unit = 'unit', village = 'village';
  const localWaterCategory=cat=>cat===TRAILS?trails.length>0:waters.some(p=>!p.water.regional&&p.cat===cat);
  let category = params.get('kategoria')!=='Fshat' && (Object.hasOwn(colors,params.get('kategoria'))||localWaterCategory(params.get('kategoria'))) ? params.get('kategoria') : '';
  let area = initialPlace?.water?.regional ? unit : category || initialPlace || params.get('niveli')==='fshat' ? village : unit;
  let layer = area===village && navigator.onLine && !['3d','sat3d'].includes(params.get('pamja'))?'sat':'terrain', map, selected, markers, pointsShown=[], zoomGroup, detail, dense;
  let manualLayer=false, terrain3D, showing3D=false, satelliteMode=false;
  const panelOnly=!!window.bindAtlasEditor&&params.has('panel')&&parent!==window;
  if(panelOnly)document.querySelectorAll('[data-layer$="3d"]').forEach(b=>b.hidden=true);
  function draw3D(){
    if(!showing3D)return;
    terrain3D.show(area===village,markers.map(item=>item.p),area===village?villageOutline:atlas.boundary.geometry,satelliteMode);
    $('credit').textContent=(satelliteMode?'ASIG RGB 2026 · ':'')+'Mapzen · ASIG · © OpenStreetMap · Përrenjtë ≈ M. Çollaku';
  }
  function leave3D(){
    showing3D=false;
    terrain3D?.hide();
    $('map').inert=false;
    $('map').style.visibility='';
    $('credit').textContent=(layer==='sat'?'RGB 2026 · ASIG':'Reliev · Mapzen')+'  /  ASIG · © OpenStreetMap · Përrenjtë ≈ M. Çollaku';
    activeButtons('layers','layer',layer);
    map.invalidateSize();
  }
  // Kuotat, pyjet dhe ndërtesat 3D (rreth 400 KB) merren vetëm kur hapet pamja 3D.
  let relief3D;
  const has3D=()=>!!window.VKHeight14&&!!window.VKGeometry&&!!window.satellite3D;
  function load3D(then){
    if(has3D())return then();
    $('notice').textContent='Po hapet pamja 3D…';$('notice').hidden=false;
    relief3D??=Promise.all($('mountains').dataset.skedare.split(' ').map(src=>new Promise((done,fail)=>{
      const script=document.createElement('script');
      script.src=src;script.async=false;script.onload=done;script.onerror=fail;document.head.append(script);
    })));
    relief3D.then(()=>{$('notice').hidden=true;then()},()=>{
      relief3D=null;$('notice').textContent='Pamja 3D nuk u ngarkua. Kontrollo lidhjen dhe provo sërish.';
      setTimeout(()=>$('notice').hidden=true,5200);
    });
  }
  function start3D(sat=false){
    if(panelOnly)return;
    if(!has3D())return load3D(()=>start3D(sat));
    satelliteMode=sat;
    try{
      terrain3D??=window.mountains({glyph,pick,close:leave3D});
      manualLayer=true;
      if(layer==='sat')changeLayer('terrain');
      map.closePopup();
      showing3D=true;
      $('map').inert=true;
      $('map').style.visibility='hidden';
      activeButtons('layers','layer',sat?'sat3d':'3d');
      draw3D();
      if(selected)terrain3D.focus(selected);
    }catch(error){
      console.warn('3D',error);
      leave3D();$('mountains').hidden=true;
      $('notice').textContent='Për pamjen 3D nevojitet WebGL. Harta vazhdon në 2D.';
      $('notice').hidden=false;
      setTimeout(()=>$('notice').hidden=true,5200);
    }
  }
  const coords = p => [p.xy[1],p.xy[0]];
  const bounds = L.geoJSON(atlas.boundary).getBounds();


  const mobile = matchMedia('(max-width:900px)');
  const placePhotos = {
    'Manastiri i Apostujve Pjetër dhe Pavël':'DLdlKyvo762_slide_1',
    'Grekas (Krekas)':'DCM2kwSuLPT', 'Saraq':'DOAd95yCAvl',
    'Kisha e Shën Gjergjit':'CrWQbXyMmlM_slide_1', 'Nasto Kroi':'C0ZjgmzskC3', 'Ura e Zotos':'C6mIYBiMTlG'
  };
  const transform = proj4('EPSG:4326','+proj=tmerc +lat_0=0 +lon_0=20 +k=1 +x_0=500000 +y_0=0 +ellps=GRS80 +units=m +no_defs');
  // Shkallët e shërbimit ASIG në KRGJSH, EPSG:6870.
  const steps = [2500000,1000000,500000,250000,100000,50000,25000,10000,5000,2500];
  const scales = steps.map(den=>2500/(.6614596562526459*den));
  const national = L.extend({},L.CRS.Earth,{
    code:'EPSG:6870', infinite:true,wrapLng:undefined,
    transformation:new L.Transformation(1,5123200,-1,10002100),
    projection:{
      project(latlng){return L.point(transform.forward([latlng.lng,latlng.lat]));},
      unproject(pt){const [lng,lat]=transform.inverse([pt.x,pt.y]);return L.latLng(lat,lng);}
    },
    scale(z){
      const i=Math.max(0,Math.min(8,Math.floor(z)));
      return scales[i]*Math.pow(scales[i+1]/scales[i],z-i);
    },
    zoom(factor){
      let i=0;
      while(i<8 && scales[i+1]<factor)i++;
      return i+Math.log(factor/scales[i])/Math.log(scales[i+1]/scales[i]);
    }
  });
  function addText(parent,tag,copy,cls) {
    const el=document.createElement(tag);
    if(cls) el.className=cls;
    el.textContent=copy;
    parent.append(el);
    return el;
  }
  function activeButtons(group,key,value){
    $(group).querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset[key]===value)));
  }
  let villageOutline=window.VK_DATA?.villageOutline||null, outlineGroup;
  // Kuadri i pamjes nuk është kufi administrativ.
  const villageBounds=()=>{
    const extent=L.latLngBounds([[40.485,20.540],[40.546,20.617]]);
    if(villageOutline)extent.extend(L.geoJSON(villageOutline).getBounds());
    return extent;
  };
  function showBoundary(){
    outlineGroup?.remove();
    outlineGroup=L.layerGroup().addTo(map);
    const villageMode=area===village;
    const geo=villageMode?villageOutline:atlas.boundary.geometry;
    $('outlineState').textContent=villageMode?(geo?'Kufi i ngarkuar nga redaksia':'Fshati · kufiri i paverifikuar'):'Njësia administrative · kufi orientues';
    if(!geo)return;
    const polys=geo.type==='Polygon'?[geo.coordinates]:geo.coordinates;
    const rings=polys.flat().map(ring=>ring.map(([x,y])=>[y,x]));
    L.polygon([[[39,19],[39,22],[42,22],[42,19]],...rings],{interactive:false,stroke:false,fillColor:'#061111',fillOpacity:.65,fillRule:'evenodd',smoothFactor:0}).addTo(outlineGroup);
    L.geoJSON(geo,{interactive:false,style:{fill:false,weight:2,smoothFactor:0,color:'#cef96a'}}).addTo(outlineGroup);
  }
  let wideResolution=Infinity;
  const viewScale=()=>map.distance(map.containerPointToLatLng([0,0]),map.containerPointToLatLng([100,0]))/100;
  function home(){
    if(showing3D)terrain3D.home();
    const drawn=category===TRAILS||waterCats.includes(category);
    const target=drawn&&pointsShown.length
      ?L.latLngBounds(pointsShown.flatMap(p=>(p.water||p.trail).points)):area===unit?bounds:villageBounds();
    const wideView=area===village&&!drawn;
    map.fitBounds(target,{paddingTopLeft:wideView?[8,60]:[32,118],paddingBottomRight:wideView?[10,40]:[51,94],animate:false});
    if(wideView)wideResolution=viewScale();
  }
  function addBase(){
    const sat=layer==='sat';
    if(map){map.off('zoomend moveend',layout);map.remove();}
    markers=[];
    map=L.map('map',{
      crs:sat?national:L.CRS.EPSG3857,
      minZoom:sat?2:10,maxZoom:sat?10:19,
      zoomSnap:.25,zoomControl:false,attributionControl:false,preferCanvas:true,
      maxBounds:bounds.pad(.7),maxBoundsViscosity:.86
    });
    home();
    zoomGroup=L.layerGroup().addTo(map);
    {
      // Relievi i plotë (1 MB) vjen vetëm kur zmadhimi e kërkon.
      const small='assets/atlas/reliev-12-1536.webp',overview=L.imageOverlay(small,atlas.overview,{pane:'tilePane',zIndex:0,interactive:false}).addTo(map);
      const here=map,sharpen=()=>{
        const [a,b]=atlas.overview.map(p=>here.latLngToLayerPoint(p));
        if(Math.abs(b.x-a.x)*Math.min(devicePixelRatio||1,2)<1900||!here.hasLayer(overview))return;
        here.off('zoomend',sharpen);
        const full=new Image();full.src='assets/atlas/reliev-12.webp';
        full.decode().then(()=>{if(here===map)overview.setUrl(full.src)}).catch(()=>{});
      };
      here.on('zoomend',sharpen);setTimeout(()=>{if(here===map)sharpen()},1200);
      if(sat){
        const imagery=L.tileLayer('https://di-albania-satellite1.img.arcgis.com/arcgis/rest/services/rgb/Albania2026RGB/MapServer/tile/{z}/{y}/{x}',{zIndex:2,noWrap:true,bounds:bounds.pad(.15),maxNativeZoom:9,maxZoom:10,keepBuffer:1});
        let failures=0;
        imagery.on('tileerror',()=>{
          if(++failures===3 && map.hasLayer(imagery)){
            manualLayer=true;changeLayer('terrain');
            $('notice').hidden=false;
            $('notice').textContent='Sateliti nuk u ngarkua. Po shfaqet relievi lokal.';
            setTimeout(()=>$('notice').hidden=true,5000);
          }
        });
        imagery.addTo(map);
      }else{
        detail=L.imageOverlay('assets/atlas/reliev-14.webp',atlas.detail,{interactive:false});
        dense=L.layerGroup();
        const paths=[[],[],[],[]];
        atlas.roads.forEach(([k,line])=>paths[k].push(line));
        const style={interactive:false,smoothFactor:1.2};

        L.polyline(paths[1],{...style,color:'#ffdfae',opacity:.71,weight:1.65}).addTo(map);
        L.polyline(paths[2],{...style,color:'#d7ddd6',opacity:.64,weight:1.2}).addTo(dense);
        L.polygon(paths[3],{...style,color:'#fff3d3',weight:.5,fillOpacity:.6}).addTo(dense);
      }
      window.waterLayer(map);
      paintRoutes();
      L.control.scale({imperial:false,maxWidth:85}).addTo(map);
      $('credit').textContent=(sat?'RGB 2026 · ASIG':'Reliev · Mapzen')+'  /  ASIG · © OpenStreetMap · Përrenjtë ≈ M. Çollaku';
    }
    map.on('zoomend moveend',layout);
    map.on('click',()=>{
      selected=null;
      $('places').querySelector('.active')?.classList.remove('active');
      layout();
    });
    activeButtons('layers','layer',layer);
    update();
  }
  function layout(){
    const z=map.getZoom();
    if(layer==='terrain'){
      for(const [item,visible] of [[detail,z>=13.75],[dense,z>=14]]){
        if(visible!==map.hasLayer(item)) visible?item.addTo(map):map.removeLayer(item);
      }
    }
    // Grupe pranë njëra-tjetrës në ekran, pa ndryshuar koordinatat e pikave.
    const context=markers.some(m=>m.p.contextOnly);
    const overview=context&&viewScale()>=wideResolution*.76;
    const groups=[];
    const sorted=markers.slice().sort((a,b)=>Number(b.p===selected)-Number(a.p===selected));
    const radius=mobile.matches?36:32;
    for(const item of sorted){
      const {marker,p}=item;
      const anchor=marker.getElement();
      if(!anchor)continue;
      item.group=null;
      if(context&&overview!==!!p.contextOnly){anchor.hidden=true;continue}
      anchor.hidden=false;
      const at=map.latLngToContainerPoint(coords(p));
      const group=p.cat && z<map.getMaxZoom() && groups.find(g=>g.p.cat && g.p!==selected && g.at.distanceTo(at)<radius);
      if(group){
        group.members.push(p);
        anchor.hidden=true;
      }else{
        groups.push({item,anchor,at,p,members:[p]});
      }
    }
    const boxes=groups.map(({at,members})=>{
      const r=members.length>1?17:13;
      return [at.x-r,at.y-r,at.x+r,at.y+r];
    });
    const size=map.getSize();
    for(const {item,anchor,at,p,members} of groups){
      const cluster=members.length>1;
      const focus=p===selected || p.name==='Vithkuq';
      item.group=cluster?members:null;
      const name=cluster?members.length+' vende · zmadho':p.name;
      anchor.title=name;
      anchor.setAttribute('aria-label',name);
      anchor.classList.toggle('cluster',cluster);
      anchor.classList.toggle('active',focus);
      anchor.querySelector('i span').textContent=cluster?members.length:'';
      const label=anchor.querySelector('b');
      label.hidden=true;
      item.marker.setZIndexOffset(focus?900:0);
      if(cluster) continue;
      const half=p.name.length*(mobile.matches?3.3:3.9)+6;
      for(const above of [false,true]){
        const y=at.y+(above?-36:16);
        const box=[at.x-half,y,at.x+half,y+20];
        const overlap=boxes.some(b=>box[0]<b[2]&&box[2]>b[0]&&box[1]<b[3]&&box[3]>b[1]);
        if(!focus && (overlap || box[0]<0 || box[2]>size.x))continue;
        label.hidden=false;
        label.classList.toggle('above',above);
        boxes.push(box);
        break;
      }
    }
    map.vkWaterNames?.(boxes);
  }
  function pin(p){
    const dot=document.createElement('div');
    dot.style.setProperty('--pin',pinColors[p.cat] || '#cef96a');
    const badge=addText(dot,'i','');
    badge.append(glyph(p.cat,p.period));
    addText(badge,'span','');
    addText(dot,'b',p.name);
    dot.style.display='contents';
    const icon=L.divIcon({className:'place-pin'+(window.vkSpring(p)?' spring':'')+(p.name==='Vithkuq'?' main-place':''),html:dot,iconSize:[26,26],iconAnchor:[13,13]});
    const marker=L.marker(coords(p),{icon,title:p.name,alt:p.name,keyboard:true}).addTo(zoomGroup);
    marker.getElement().setAttribute('aria-label',p.name);
    const item={p,marker};
    marker.on('click',()=>{
      if(!item.group)return pick(p);
      map.closePopup();
      const center=L.latLngBounds(item.group.map(coords)).getCenter();
      map.setView(center,Math.min(map.getZoom()+1.5,map.getMaxZoom()),{animate:false});
    });
    markers.push(item);
  }
  function pick(p){
    if(p.listOnly||editor?.placing())return;
    window.VKShteg?.close();
    if(p.contextOnly&&p.name==='Vithkuq'){
      if(showing3D)terrain3D.focus(p);
      else map.setView(coords(p),Math.min(map.getZoom()+1.75,map.getMaxZoom()),{animate:false});
      return;
    }
    if(!p.cat && p.name==='Vithkuq'){time.inform(p);changeArea(village);return;}
    time.inform(p);
    selected=p;
    $('sidebar').classList.remove('open');
    if(area===unit && p.cat && p.cat!=='Fshat' && !p.water?.regional){
      area=village;
      if(!manualLayer && navigator.onLine && layer!=='sat'){layer='sat';addBase();}
      else update();
    }
    if(p.trail){
      for(const child of $('places').children)child.classList.toggle('active',child.dataset.id===p.id);
      layout();
      if(editor)return;
      return openRoute(S=>S.trail(routeSide,p.trail));
    }
    const min=layer==='sat'?(p.cat?9:6):(p.cat?17:14);
    if(p.water){
      const height=map.getSize().y;
      map.fitBounds(p.water.points,{paddingTopLeft:[32,Math.min(180,height*.34)],paddingBottomRight:[55,Math.min(85,height*.19)],maxZoom:map.getMaxZoom()-.5,animate:false});
    }else map.setView(coords(p),Math.max(map.getZoom(),min),{animate:false});
    const box=document.createElement('div');
    if(!p.water && p.cat!=='Lagje' && placePhotos[p.name]){
      const img=document.createElement('img');img.src='media/foto/'+placePhotos[p.name]+'.webp';img.alt=p.name;box.append(img);
    }
    addText(box,'small',p.water?hydro[p.water.kind].label:({Kisha:'Kishë',Manastire:'Manastir',Kroje:'Krua',Ura:'Urë',Toponime:'Toponim',Objekte:'Objekt',HEC:'Hidrocentral',Lagje:'Lagje'})[p.cat]||'Fshat');
    addText(box,'h3',p.name).translate=false;
    addText(box,'p',p.water?waterMeasure(p.water):p.xy[1].toFixed(5)+'° N, '+p.xy[0].toFixed(5)+'° E');
    related(box,p);
    time.evidence(box,p);
    if(!editor&&p.cat&&p.cat!=='Fshat'&&!p.water)addText(box,'button','Rruga deri këtu →','route-open').onclick=()=>{$('place3D').close();openRoute(S=>S.to(routeSide,p));};
    if(p.slug){
      const id=['poster-','broshure-'].map(prefix=>prefix+p.slug).find(id=>
        window.VK_DATA?.materials?.some(m=>m.id===id&&m.tekst&&!m.private));
      if(id){
        const link=addText(box,'a','Lexo historinë ↗');
        link.href='index.html?faqja=materiale&id='+encodeURIComponent(id);
        link.target='_blank';link.rel='noopener';
      }
    }
    if(p.cat==='Lagje'||p.cat==='Toponime'&&(p.history||p.photos?.length)){
      if(p.photos?.length){
        const photo=addText(box,'img','');photo.src=p.photos[0].src;photo.alt=p.photos[0].caption||p.name;
        photo.onclick=()=>quarterView(p);
      }
      addText(box,'button','Historiku dhe fotot →','quarter-open').onclick=()=>quarterView(p);
    }
    if(dated(p.cat))addText(box,'p',({both:'Historike dhe aktuale',old:'E dokumentuar historikisht',current:'Aktuale'})[p.period]||periods.unknown);
    if(p.notes)addText(box,'p',p.notes);
    if(editor && p.cat && !p.water)addText(box,'button','Ndrysho vendin').onclick=()=>editor.start(p);
    if(showing3D){
      terrain3D.focus(p);
      const dlg=$('place3D');dlg.setAttribute('aria-label',p.name);
      const close=document.createElement('button');
      close.className='q-close';close.textContent='×';close.setAttribute('aria-label','Mbyll');
      close.onclick=()=>dlg.close();
      dlg.replaceChildren(close,box);
      const go=addText(box,'button','Shih në 2D →');
      go.onclick=()=>{dlg.close();leave3D();pick(p);};
      dlg.showModal();
    }else{
    const popup=L.popup({offset:[0,-10],autoPanPaddingTopLeft:[12,114],autoPanPaddingBottomRight:[39,98]}).setLatLng(coords(p)).setContent(box).openOn(map);
    const shut=popup.getElement().querySelector('.leaflet-popup-close-button');shut.setAttribute('aria-label','Mbyll');
    shut.addEventListener('click',()=>{
      selected=null;
      $('places').querySelector('.active')?.classList.remove('active');
      layout();
    });
    }
    for(const child of $('places').children) child.classList.toggle('active',child.dataset.name===p.name&&child.dataset.id===(p.id||''));
    layout();
  }
  function update(){
    if(!outlineGroup||!map.hasLayer(outlineGroup)||outlineGroup.mode!==area){showBoundary();outlineGroup.mode=area;}
    const q=norm($('query').value);
    const villages=[...atlas.villages].sort((a,b)=>a.name==='Vithkuq'?-1:b.name==='Vithkuq'?1:a.name.localeCompare(b.name,'sq'));
    const listSprings=(category==='Kroje'||q)&&!panelOnly?unlocatedSprings(atlas.points,window.VK_KROJET||[]):[];
    const listToponyms=(category==='Toponime'||q)&&(!panelOnly||editor)?unlocatedToponyms(atlas.points.concat(atlas.villages,waters),window.VK_TOPONIMET||[]):[];
    const localPlaces=atlas.points.concat(trails,area===unit?waters:waters.filter(p=>!p.water.regional),listSprings,listToponyms);
    const entries=area===unit?(q?[...villages,...localPlaces]:villages):localPlaces;
    for(const btn of $('categories').querySelectorAll('[data-water]')){
      btn.hidden=!localWaterCategory(btn.dataset.category);
    }
    pointsShown=entries.filter(p=>(p.listOnly||time.visible(p))&&(!category || p.cat===category)&&(!period || (p.period||'unknown')===period || p.period==='both' && period!=='unknown')&&q.split(/\s+/).every(word=>norm(p.name+' '+(p.alias||'')+(p.name==='Nasto Kroi'?' Kroi i Nastos':'')).includes(word)));
    $('enter').hidden=area!==unit;
    $('categories').hidden=area===unit;
    $('periods').hidden=area===unit || !dated(category);
    const quarters=category==='Lagje';
    for(const btn of $('periods').children){
      btn.hidden=quarters&&btn.dataset.period==='unknown';
      const titles=quarters?{old:'Lagjet e vjetra',current:'Lagjet aktuale'}:{old:'Të vjetra',current:'Aktuale'};
      if(titles[btn.dataset.period])btn.replaceChildren(glyph(category,btn.dataset.period),titles[btn.dataset.period]);
    }
    $('periods').classList.toggle('quarter-filter',quarters);
    activeButtons('periods','period',period);
    activeButtons('levels','area',area);
    activeButtons('categories','category',category);
    const unlocated=pointsShown.filter(p=>p.listOnly).length;
    $('total').textContent=pointsShown.length+(area===unit&&!q?' vendbanime':pointsShown.length===1?' vend':' vende')+(unlocated?' · '+unlocated+' pa koordinata':area===village?' · pozicione të përafërta':'');
    time.count(pointsShown.length);
    $('places').replaceChildren();
    $('places').scrollTop=0;
    zoomGroup.clearLayers();markers=[];
    if(area===village&&!q&&!category&&!period){
      const nearby=villageBounds().pad(.09);
      for(const p of villages)if(nearby.contains(coords(p)))pin({...p,contextOnly:true});
    }
    for(const p of pointsShown){
      const row=addText($('places'),'button','');
      row.dataset.name=p.name;row.dataset.id=p.id||'';
      row.append(glyph(p.cat,p.period));
      const text=addText(row,'span',p.name);
      if(p.cat==='Kroje'||p.cat==='Toponime')text.translate=false;
      if(p.listOnly){
        addText(text,'small','Në listë · pa koordinata');
        const source=window.VK_TOPONIM_BURIME?.[p.name];
        if(source){
          if(editor)addText(text,'small', '«'+source.section+'», f. '+source.page);
          if(source.category==='Përrenj')addText(text,'small',source.category);
        }
        if(editor&&p.cat==='Toponime'){addText(text,'small','Fshi toponimin');row.onclick=()=>editor.deleteToponym(p);}
        else row.disabled=true;
        continue;
      }
      addText(text,'small',p.water?hydro[p.water.kind].label:p.trail?routeKinds[p.trail.kind]+' · '+lengthText(p.trail.points):dated(p.cat)?p.cat+' · '+(periods[p.period]||periods.unknown):labels[p.cat]||p.cat||(p.name==='Vithkuq'?'Hyr në fshat':'Fshat'));
      row.onclick=()=>pick(p);
      if(!p.water||p.edited||category||q)pin(p);
    }
    if(!pointsShown.length) addText($('places'),'p',period&&!q?'Nuk ka ende vende të shënuara për këtë periudhë.':'Asnjë vend. Provo një emër tjetër.');
    layout();
    draw3D();
  }
  const lengthText=points=>{const m=lineLength(points);return m<1000?Math.round(m/10)*10+' m':String(+(m/1000).toFixed(1)).replace('.',',')+' km';};
  function changeArea(mode){
    window.VKShteg?.close();
    if(mode===unit)time.reset();
    area=mode;period='';category='';selected=null;$('query').value='';
    $('sidebar').classList.remove('open');
    map.closePopup();
    const next=manualLayer?layer:area===village && navigator.onLine?'sat':'terrain';
    if(next!==layer){layer=next;addBase();}
    else {home();update();}
  }
  function changeLayer(mode){
    if(mode==='3d'||mode==='sat3d')return start3D(mode==='sat3d');
    if(showing3D){leave3D();if(!selected&&!routeOpen)home();}
    if(mode===layer){if(routeOpen)routeSide.draw(routeOpen);else if(selected)pick(selected);return;}
    const keep=!selected;
    const center=map.getCenter();
    const resolution=map.distance(map.containerPointToLatLng([0,0]), map.containerPointToLatLng([100,0]))/100;
    layer=mode;
    const previous=selected;
    addBase();
    // Rruga e hapur mbetet në ekran kur ndërrohet shtresa.
    if(routeOpen)routeSide.draw(routeOpen);
    else if(previous)pick(previous);
    else if(keep){
      const z=mode==='sat'?national.zoom(1/resolution):Math.log2(156543.03*Math.cos(center.lat*Math.PI/180)/resolution);
      map.setView(center,z,{animate:false});
    }
  }
  for(const cat of ['',...Object.keys(pinColors).filter(c=>c!=='Fshat')]){
    const button=addText($('categories'),'button',labels[cat]||cat||'Të gjitha');
    button.dataset.category=cat;
    if(cat===TRAILS||waterCats.includes(cat))button.dataset.water='';
    button.prepend(glyph(cat||'All'));
    button.onclick=()=>{
      window.VKShteg?.close();category=cat;period='';selected=null;map.closePopup();$('query').value='';update();home();
      if(!dated(cat)&&!['Kroje','Toponime'].includes(cat))$('sidebar').classList.remove('open');
    };
  }
  for(const [key,title] of [['','Të gjitha'],['old','Të vjetra'],['current','Aktuale'],['unknown','Pa klasifikuar']]){
    const btn=addText($('periods'),'button',title);
    btn.dataset.period=key;
    btn.onclick=()=>{
      period=key;$('query').value='';selected=null;map.closePopup();update();home();
      if(pointsShown.length && category!=='Lagje')$('sidebar').classList.remove('open');
    };
  }
  $('query').oninput=()=>{selected=null;map.closePopup();update();};
  $('query').onkeydown=e=>{if(e.key==='Enter'&&pointsShown.length)pick(pointsShown[0]);};
  $('levels').onclick=e=>{if(e.target.dataset.area) changeArea(e.target.dataset.area);};
  $('layers').onclick=e=>{if(e.target.dataset.layer){manualLayer=true;changeLayer(e.target.dataset.layer);}};
  $('enter').onclick=()=>changeArea(village);
  $('plus').onclick=()=>showing3D?terrain3D.zoom(1.32):map.zoomIn();
  $('minus').onclick=()=>showing3D?terrain3D.zoom(1/1.32):map.zoomOut();
  $('homeView').onclick=()=>{selected=null;map.closePopup();home();layout();$('places').querySelector('.active')?.classList.remove('active');};
  const rail=$('sidebar'),toggle=$('listToggle');
  const listState=()=>toggle.setAttribute('aria-expanded',String(rail.classList.contains('open')));
  new MutationObserver(listState).observe(rail,{attributes:true,attributeFilter:['class']});
  toggle.onclick=()=>{rail.classList.add('open');$('query').focus({preventScroll:true});};
  const shut=addText(rail,'button','×','close-list');
  shut.setAttribute('aria-label','Mbyll filtrat');
  shut.onclick=()=>{rail.classList.remove('open');toggle.focus();};
  const eye=$('toolsToggle');
  function reveal(hide){
    document.body.classList.toggle('quietMap',hide);
    rail.classList.remove('open');
    eye.setAttribute('aria-pressed',String(hide));
    eye.title=hide?'Shfaq komandat':'Fshih komandat';
    eye.setAttribute('aria-label',eye.title);
  }
  eye.onclick=()=>reveal(!document.body.classList.contains('quietMap'));
  document.addEventListener('keydown',e=>{
    if(e.key!=='Escape'||document.querySelector('dialog[open]'))return;
    if(document.body.classList.contains('quietMap'))reveal(false);
    else if(rail.classList.contains('open'))shut.click();
  });
  $('full').hidden=!document.fullscreenEnabled;
  $('full').onclick=async()=>{
    try{
      if(document.fullscreenElement)await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    }catch{
      $('notice').textContent='Shfletuesi nuk lejoi ekranin e plotë.';
      $('notice').hidden=false;setTimeout(()=>$('notice').hidden=true,3000);
    }
  };
  document.addEventListener('fullscreenchange',()=>{
    const label=document.fullscreenElement?'Dil nga ekrani i plotë':'Ekran i plotë';
    $('full').setAttribute('aria-label',label);$('full').title=label;
    $('full').setAttribute('aria-pressed',String(!!document.fullscreenElement));
    map.invalidateSize();
  });
  if(panelOnly){$('export').hidden=false;rail.classList.add('open');}
  else $('export').remove();
  if(panelOnly)$('export').onclick=()=>{
    const features=pointsShown.filter(p=>!p.listOnly).map(p=>({type:'Feature',geometry:p.water?waterGeometry(p.water):{type:'Point',coordinates:p.xy},properties:{name:p.name,category:p.cat||'Fshat',period:dated(p.cat)?periods[p.period]||periods.unknown:undefined,notes:p.notes,source:p.edited?'Redaksia e Vithkuqit':!p.cat||p.water?.regional||p.water?.kind==='river'?'OpenStreetMap · ODbL':'Minuel Çollaku · pozicion i përafërt'}}));
    const link=document.createElement('a');
    link.href=URL.createObjectURL(new Blob([JSON.stringify({type:'FeatureCollection',features})],{type:'application/geo+json'}));
    link.download='Vithkuq.geojson';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),2000);
  };
  const museum=addText($('sidebar').querySelector('footer'),'a','Muzeu i Vithkuqit ↗','museum-home');
  museum.href='index.html?faqja=muzeu&vendi=Vithkuq';
  time.bind({
    get points(){return atlas.points;},
    get camera(){return showing3D?terrain3D:null;},
    get unit(){return area===unit;},
    village(){
      manualLayer=true;
      changeArea(village);
    },
    ready3D:has3D,load3D,
    camera3D(){
      if(!showing3D)start3D(layer==='sat');
      return showing3D?terrain3D:null;
    }
  },panelOnly);
  addBase();
  if(['3d','sat3d'].includes(params.get('pamja')))start3D(params.get('pamja')==='sat3d');
  if(initialPlace)pick(initialPlace);
  const goal=!panelOnly&&params.get('deri'),goalPlace=goal&&atlas.points.find(p=>window.VKAdresa.slug(p.name)===goal);
  if(goalPlace)openRoute(S=>{if(area!==village)changeArea(village);S.to(routeSide,goalPlace,params.get('nga'));});
  if(['Kroje','Toponime'].includes(category)&&!initialPlace)rail.classList.add('open');
  if(!panelOnly)time.init(params);
  window.bindAtlasEditor?.({
    get map(){return map;},colors,labels,periods,dated,bounds,
    points:()=>atlas.points.concat(atlas.villages),
    waterRows:()=>window.VKHydro.rows(),routeRows,
    setRoutes(edits){routeEdits=edits||[];trails=trailPlaces();if(category===TRAILS&&!trails.length)category='';paintRoutes();update();},
    showRoutes(on){allRoutes=!!on;paintRoutes();},loadRoutes,
    setWater(edits){
      window.VKHydro.set(edits);waters=waterPlaces();
      if(selected?.water){selected=null;map.closePopup();}
      if(waterCats.includes(category)&&!localWaterCategory(category))category='';
      update();
    },
    enable(api){editor=api;update();},
    setBoundary(geo){
      villageOutline=geo||null;
      showBoundary();outlineGroup.mode=area;
      if(area===village){home();draw3D();}
    },
    get category(){return waterCats.includes(category)?'':category;},get period(){return period;},
    refresh(edits,id){
      applyEdits(edits);
      const item=atlas.points.concat(atlas.villages).find(p=>p.id===id);
      if(item){area=item.cat==='Fshat'?unit:village;category=period='';$('query').value='';}
      update();
      if(item)pick(item);
      else if(selected){const fresh=atlas.points.concat(atlas.villages).find(p=>p.id===selected.id);if(fresh)pick(fresh);else if(!selected.water){map.closePopup();selected=null;layout();}}
    }
  });
})();
