// Ngarkohet vetëm në dosjen private të punës.
window.bindAtlasEditor = api => {
  const $=id=>document.getElementById(id);
  if(!new URLSearchParams(location.search).has('panel') || parent===window){
    (async()=>{
      if(!await window.VKAdminVault?.sessionAuthorized())return;
      const link=document.createElement('a');
      link.href='index.html#admin-harta';link.textContent='Redakto hartën · Admin';
      link.style.cssText='display:block;padding:7px 6px 0;color:#b9c7c2';
      document.querySelector('aside footer').append(link);
      const exit=document.createElement('button');exit.type='button';exit.textContent='Dil nga admini';
      exit.onclick=async()=>{await window.VKAdminVault.endSession();location.reload()};
      document.querySelector('aside footer').append(exit);
      window.VKAdminVault.watchSession(async()=>{if(!await window.VKAdminVault.sessionAuthorized())location.reload()});
      try{
      const req=indexedDB.open('vithkuqi');
      req.onupgradeneeded=()=>req.transaction.abort();
      req.onsuccess=()=>{
        const db=req.result;
        if(db.objectStoreNames.contains('kv')){
          const get=db.transaction('kv').objectStore('kv').get('vk_data');
          get.onsuccess=()=>{
            const saved=get.result;
            if(saved?.waterEdits && !(saved._v<window.VK_DATA._published))api.setWater(saved.waterEdits);
            if(saved?.routeEdits && !(saved._v<window.VK_DATA._published))api.setRoutes(saved.routeEdits);
            if(saved?.villageOutline && !(saved._v<window.VK_DATA._published))api.setBoundary(saved.villageOutline);
            if(saved && !(saved._v<window.VK_DATA._published))api.refresh(window.VKEditorial.atlas(saved.atlasEdits,saved.textChoices,saved.quarters,saved.textVersions));
          };
        }
        db.close();
      };
      }catch{}
    })().catch(()=>{});
    return;
  }
  addEventListener('message',async function init(e){
    if(e.source!==parent || (e.origin!==location.origin && !(location.protocol==='file:' && e.origin==='null')) || e.data?.type!=='vk-atlas' || !e.ports[0])return;
    if(document.querySelector('meta[name="vk-public"][content="yes"]') && !await window.VKAdminVault?.sessionAuthorized())return;
    removeEventListener('message',init);
    const port=e.ports[0];
    const preview=edits=>window.VKEditorial.atlas(edits,e.data.textChoices,e.data.quarters,e.data.textVersions);
    api.setWater(e.data.waterEdits||[]);
    api.setRoutes(e.data.routeEdits||[]);
    api.refresh(preview(e.data.edits));
    if(e.data.outline)api.setBoundary(e.data.outline);
    const tools=document.createElement('details');tools.id='outlineTools';
    tools.innerHTML='<summary>Kufiri i fshatit</summary><button type="button">Ngarko GeoJSON</button><input type="file" accept=".geojson,.json" hidden><button type="button">Hiqe</button><output></output>';
    document.querySelector('aside footer').append(tools);
    const [upload,remove]=tools.querySelectorAll('button'),file=tools.querySelector('input'),result=tools.querySelector('output');
    upload.onclick=()=>file.click();
    file.onchange=async()=>{
      try{
        const selected=file.files[0];if(!selected)return;
        if(selected.size>5000000)throw Error();
        const raw=JSON.parse(await selected.text());
        let g=raw;
        if(g.type==='FeatureCollection'){
          if(g.features?.length!==1)throw Error();
          g=g.features[0];
        }
        if(g.type==='Feature')g=g.geometry;
        if(!['Polygon','MultiPolygon'].includes(g.type))throw Error();
        if(confirm('Të ruhet ky kufi i fshatit Vithkuq? Kontrollo që skedari të jetë për fshatin dhe jo për njësinë administrative.'))port.postMessage({type:'outline',geometry:g});
      }catch{result.textContent='Duhet një poligon i vetëm GeoJSON në WGS84.';}
      file.value='';
    };
    remove.onclick=()=>{if(confirm('Të hiqet konturi i ngarkuar?'))port.postMessage({type:'outline',geometry:null});};
    document.querySelector('.home').remove();
    document.querySelector('h1').textContent='Redakto hartën';
    const css=document.createElement('link');
    css.rel='stylesheet';css.href='assets/css/harta-admin.css';document.head.append(css);
    $('stage').insertAdjacentHTML('beforeend',`
      <nav id="atlasAdd" aria-label="Redaktimi i hartës">
        <button id="newPoint">＋ Vend</button>
        <button id="newSpring" title="Shto burim ose krua">＋ Krua</button>
        <button id="openWater" title="Përrenj, lumenj, liqene dhe rezervuarë">≋ Ujërat</button><button id="openRoutes">Rrugë & shtigje</button>
      </nav>
      <section id="waterPicker" class="water-panel" aria-label="Rrjedhat" hidden>
        <div><strong>Ujërat e Vithkuqit</strong><button id="closeWater">Mbyll</button></div>
        <div><button id="newStream">＋ Përrua</button><button id="newRiver">＋ Lumë</button></div>
        <div><button id="newLake">＋ Liqen</button><button id="newReservoir">＋ Rezervuar</button></div>
        <div id="routeWays" hidden>
          <button id="routeFile" title="GPX, KML ose GeoJSON">Ngarko GPX</button><button id="routeWalk" aria-pressed="false">Regjistro duke ecur</button>
          <button id="routeDone" hidden>Përfundo shtegun</button><button id="routeDrop" hidden>Fshi regjistrimin</button>
          <input id="routeInput" type="file" accept=".gpx,.kml,.geojson,.json,application/gpx+xml" aria-label="Skedari i shtegut" hidden>
        </div>
        <select id="chooseWater" aria-label="Zgjidh një objekt ujor"></select>
        <output id="waterHint" role="status"></output>
      </section>
      <section id="waterForm" class="water-panel" aria-label="Redakto objektin" hidden>
        <div>
          <button id="waterMeta" aria-expanded="false" aria-controls="waterFields" title="Emri, lloji dhe burimi"></button>
          <button id="cancelWater">Anulo</button>
          <button id="saveWater">Ruaj</button>
        </div>
        <div id="waterFields" hidden>
          <input id="waterName" maxlength="120" autocomplete="off" placeholder="Emri në hartë" aria-label="Emri i objektit">
          <select id="waterKind" aria-label="Lloji i rrjedhës"><option value="stream">Përrua</option><option value="river">Lumë</option><option value="lake">Liqen</option><option value="reservoir">Rezervuar</option></select>
          <select id="waterSpring" aria-label="Fillo nga një krua"></select>
          <textarea id="routeNotes" maxlength="1600" rows="3" placeholder="Përshkrimi: ku nis, ku mbaron, çfarë shihet, vështirësia" aria-label="Përshkrimi i shtegut" hidden></textarea>
          <div><button id="flipWater">Kthe drejtimin</button><button id="dropWater">Fshi nga harta</button></div>
        </div>
        <div>
          <button id="routeSnap" aria-pressed="true" title="Vija ndjek rrugët e hartës mes dy prekjeve" hidden>Ndiq rrugët</button>
          <button id="undoWater">Zhbëj</button>
          <button id="delNode">Hiq pikën</button><button id="splitWater">Ndaj rrjedhën këtu</button>
          <button id="fitWater" title="Shfaq gjithë rrjedhën">Shfaq</button>
        </div>
        <output id="waterStatus" role="status"></output>
      </section>
      <div id="pinMsg" hidden role="status"><span></span> <button>Anulo</button></div>
      <form id="pinForm" hidden>
       <div><strong></strong><button type="button" id="cancelPin">Anulo</button></div>
       <label>Emri<input required maxlength="120" name="title" autocomplete="off"></label>
       <label>Kategoria<select name="kind"></select></label>
       <label id="when">Periudha<select name="era"></select></label>
       <section id="qAdmin" hidden>
         <label>Historiku i lagjes<textarea maxlength="6000" rows="6" name="history"></textarea></label>
         <label>Shto fotografi<input type="file" name="images" multiple accept="image/jpeg,image/png,image/webp"></label>
         <section id="qImages"></section>
       </section>
       <label>Shënime<textarea name="notes" maxlength="1600" rows="2"></textarea></label>
       <div><label>Gjerësia N<input name="lat" required type="number" step="any"></label>
       <label>Gjatësia E<input name="lng" required type="number" step="any"></label></div>
       <button type="button" id="movePin">Zgjidh pozicionin në hartë</button>
       <output role="status"></output><button type="submit">Ruaj vendin</button><button type="button" id="deleteToponym" hidden>Fshi toponimin</button>
      </form>`);
    const form=$('pinForm'),f=form.elements,msg=$('pinMsg'),out=form.querySelector('output');
    for(const c of Object.keys(api.colors))f.kind.add(new Option(api.labels[c]||c,c));
    for(const key of ['unknown','old','current','both'])f.era.add(new Option(api.periods[key],key));
    f.kind.onchange=()=>{$('when').hidden=f.kind.value!=='Ura';$('qAdmin').hidden=f.kind.value!=='Lagje';};
    let photos=[];
    function previews(){
      const list=$('qImages');list.replaceChildren();
      photos.forEach((ph,i)=>{
        const row=document.createElement('div'),img=document.createElement('img'),cap=document.createElement('input'),del=document.createElement('button');
        img.src=ph.src;img.width=50;
        cap.value=ph.caption||'';cap.maxLength=200;cap.placeholder='Diçitura';cap.oninput=()=>ph.caption=cap.value;
        del.textContent='Hiq';del.type='button';del.onclick=()=>{photos.splice(i,1);previews();};
        row.append(img,cap,del);list.append(row);
      });
    }
    f.images.onchange=async()=>{
      if(busy)return;
      busy=true;
      try{
        for(const file of f.images.files){
          if(photos.length>=24){out.textContent='Lejohen deri në 24 foto për lagje.';break;}
          const bmp=await createImageBitmap(file);
          const scale=Math.min(1,1920/Math.max(bmp.width,bmp.height));
          const canvas=document.createElement('canvas');
          canvas.width=Math.round(bmp.width*scale);canvas.height=Math.round(bmp.height*scale);
          canvas.getContext('2d').drawImage(bmp,0,0,canvas.width,canvas.height);bmp.close();
          photos.push({src:canvas.toDataURL('image/jpeg',.87),caption:''});previews();
        }
      }catch{out.textContent='Nuk u lexua fotografia.';}finally{busy=false;f.images.value='';}
    };
    let point,choosing=false,marker,timer,busy=false;
    const announce=(text,cancel)=>{
      clearTimeout(timer);msg.hidden=false;msg.querySelector('span').textContent=text;
      msg.querySelector('button').hidden=!cancel;
      if(!cancel)timer=setTimeout(()=>msg.hidden=true,4200);
    };
    function end(){
      choosing=false;api.map.off('click',place);msg.hidden=true;
      document.body.classList.remove('placing');
    }
    function finish(){
      end();marker?.remove();form.hidden=true;$('atlasAdd').hidden=false;
    }
    function setPosition(lat,lng){
      f.lat.value=lat.toFixed(7);f.lng.value=lng.toFixed(7);
      marker?.remove();
      marker=L.circleMarker([lat,lng],{radius:11,fillColor:'#cdfc68',fillOpacity:.9,color:'#112018',weight:3,interactive:false}).addTo(api.map);
    }
    function place(e){
      if(!api.bounds.pad(.1).contains(e.latlng)){announce('Zgjidh një vend në zonën e Vithkuqit.',true);return;}
      end();setPosition(e.latlng.lat,e.latlng.lng);form.hidden=false;
      if(!f.title.value)f.title.focus();
    }
    function choose(){
      choosing=true;form.hidden=true;document.body.classList.add('placing');
      announce('Prek vendin në hartë.',true);api.map.on('click',place);
    }
    function start(p,category){
      if(busy)return;
      finish();point=p;api.map.closePopup();$('sidebar').classList.remove('open');
      $('atlasAdd').hidden=true;out.textContent='';
      form.querySelector('strong').textContent=p?'Ndrysho vendin':'Vend i ri';
      $('deleteToponym').hidden=p?.cat!=='Toponime';
      f.history.value=p?.history||'';photos=(p?.photos||[]).map(ph=>({...ph}));previews();
      f.title.value=p?.name||'';f.notes.value=p?.notes||'';
      f.kind.value=p?.cat||category||api.category||'Toponime';f.kind.onchange();
      f.era.value=p?.period||api.period||'unknown';
      if(p){setPosition(p.xy[1],p.xy[0]);form.hidden=false;}
      else {f.lat.value=f.lng.value='';choose();}
    }
    msg.querySelector('button').onclick=()=>{end();if(f.lat.value)form.hidden=false;else finish();};
    function deleteToponym(p){
      if(busy||p?.cat!=='Toponime'||!confirm('Të fshihet toponimi “'+p.name+'” nga harta dhe lista?'))return;
      busy=true;
      port.postMessage({type:'delete-toponym',row:{id:p.id,name:p.name,alias:p.alias||'',listOnly:!!p.listOnly}});
    }
    $('deleteToponym').onclick=()=>deleteToponym(point);
    $('cancelPin').onclick=()=>{if(!busy)finish();};
    $('movePin').onclick=()=>{if(!busy)choose();};
    $('newPoint').onclick=()=>start();
    $('newSpring').onclick=()=>start(null,'Kroje');
    // Rrjedhat ruhen në drejtimin e ujit, nga kroi te derdhja.
    const picker=$('waterPicker'),panel=$('waterForm'),waterChoice=$('chooseWater');
    const fields=$('waterFields'),waterName=$('waterName'),kind=$('waterKind'),spring=$('waterSpring');
    const waterOutput=$('waterStatus'),hint=$('waterHint');
    let waterMap,paths,handles,baseRow,nodes=[],undo=[],active=-1,modified=false,routeMode=false;
    const routeKinds={road:'Rrugë',alley:'Rrugicë',trail:'Shteg natyror'};
    const fixedRoute=()=>routeMode&&baseRow?.base;
    const drawActive=()=>!picker.hidden||!panel.hidden;
    const allowed=ll=>api.bounds.pad(.1).contains(ll);
    const pair=ll=>[+ll.lat.toFixed(7),+ll.lng.toFixed(7)];
    const toPixel=ll=>waterMap.latLngToContainerPoint(ll);
    const polygon=()=>['lake','reservoir'].includes(kind.value);
    const label=row=>row.name||(routeMode?(routeKinds[row.kind]||'Rrugë')+' · '+row.id.split('-')[1]:(row.kind==='river'?'Lumë':'Përrua'));
    const notes=$('routeNotes'),snap=$('routeSnap');
    let maker,trace;
    // Prekja kapet te rruga kur bie brenda 24 pikselave prej saj, sado i zmadhuar të jetë kuadri.
    const reach=()=>24*waterMap.distance(waterMap.containerPointToLatLng([0,0]),waterMap.containerPointToLatLng([100,0]))/100;
    const following=()=>routeMode&&!!window.VKShteg&&snap.getAttribute('aria-pressed')==='true';
    const most=()=>routeMode?2000:500;
    const count=()=>routeMode&&window.VKShteg&&nodes.length>1?trailSize():nodes.length+' pika'+(active<0?'':' · Zgjedhur '+(active+1));
    function trailSize(){
      const m=window.VKShteg.measure(nodes);
      return window.VKShteg.metres(m.length)+(m.known?' · ngjitje '+Math.round(m.up)+' m · zbritje '+Math.round(m.down)+' m':'');
    }
    function showMeta(on){
      fields.hidden=!on;
      spring.hidden=routeMode||polygon()||spring.options.length<2;
      notes.hidden=!routeMode;snap.hidden=!routeMode||fixedRoute();
      $('flipWater').hidden=fixedRoute()||polygon();$('waterMeta').setAttribute('aria-expanded',String(on));
      $('waterMeta').textContent=(waterName.value.trim()||(routeMode?'Emri dhe përshkrimi':polygon()?'Emri dhe lloji':'Emri dhe burimi'))+(on?' ▴':' ▾');
    }
    function renderNodes(){
      handles.clearLayers();
      if(panel.hidden||!nodes.length)return;
      const visible=waterMap.getBounds().pad(.08);
      let last;
      nodes.forEach((xy,i)=>{
        if(!visible.contains(xy))return;
        const pixel=toPixel(xy);
        if(last&&i!==active&&i!==nodes.length-1&&last.distanceTo(pixel)<22)return;
        last=pixel;
        const node=L.marker(xy,{
          pane:'waterEditPins',draggable:!fixedRoute(),autoPan:true,keyboard:true,bubblingMouseEvents:false,
          title:'Pika '+(i+1),zIndexOffset:i===active?700:0,
          icon:L.divIcon({className:'edit-node'+(i===active?' chosen':'')+(i===0?' source':''),iconSize:[32,32]})
        }).addTo(handles);
        node.on('click',()=>{if(!busy){active=i;sync();}});
        node.on('drag',()=>{
          const copy=nodes.slice();copy[i]=node.getLatLng();
          paths.eachLayer(l=>l.setLatLngs(copy));
        });
        node.on('dragend',()=>{
          const ll=node.getLatLng();
          if(busy||!allowed(ll)){sync('Zgjidh një pikë në zonën e Vithkuqit.');return;}
          remember();active=i;nodes[i]=pair(ll);sync();
        });
      });
    }
    function sync(note){
      paths.clearLayers();
      for(const [color,weight] of [['#03262b',8],['#49dffc',5]]){
        (polygon()&&nodes.length>2?L.polygon:L.polyline)(nodes,{color,weight,interactive:false,smoothFactor:0,fillColor:'#21beff'}).addTo(paths);
      }
      renderNodes();
      $('undoWater').disabled=!undo.length;
      $('delNode').disabled=active<0||fixedRoute();
      const split=$('splitWater');split.hidden=routeMode||!baseRow||polygon();
      split.disabled=!baseRow||polygon()||active<=0||active>=nodes.length-1||kind.value!==baseRow.kind||JSON.stringify(nodes)!==JSON.stringify(baseRow.points);
      $('flipWater').disabled=nodes.length<2;
      $('fitWater').disabled=!nodes.length;
      waterOutput.textContent=note||(!nodes.length?(polygon()?'Prek buzën e ujit në të paktën tri vende.':routeMode?'Prek hartën aty ku nis shtegu.':'Prek burimin në hartë ose zgjidh një krua.'):count()+' · Prek për të shtuar, tërhiq për të lëvizur.');
    }
    function fit(){
      if(!nodes.length)return;
      const size=waterMap.getSize();
      const pad=Math.min(size.y*.45,panel.offsetHeight+56);
      waterMap.fitBounds(nodes,{paddingTopLeft:[36,48],paddingBottomRight:[54,pad],maxZoom:waterMap.getMaxZoom()-1,animate:false});
    }
    function remember(){
      modified=true;
      undo.push([nodes.slice(),active]);if(undo.length>60)undo.shift();
    }
    function capacity(){
      if(nodes.length<Math.max(most(),baseRow?.points.length||0))return true;
      waterOutput.textContent='U arrit kufiri i pikave.';return false;
    }
    function editWater(row,newKind){
      picker.hidden=true;panel.hidden=false;baseRow=row;modified=false;undo=[];
      nodes=row?row.points.slice():[];active=nodes.length-1;
      waterName.value=row?.name||'';kind.value=row?.kind||newKind;notes.value=row?.notes||'';
      $('dropWater').hidden=!row||routeMode&&row.base&&!row.name;
      $('dropWater').textContent=fixedRoute()?'Hiq emrin':'Fshi nga harta';
      spring.replaceChildren(new Option('Fillo nga një krua…',''));
      for(const p of (api.points?.()||[]).filter(p=>p.cat==='Kroje').sort((a,b)=>a.name.localeCompare(b.name,'sq'))){
        spring.add(new Option(p.name,p.id));
      }
      spring.hidden=spring.options.length<2;
      showMeta(!row);sync();
      if(row)fit();
    }
    // Zgjidh një rrjedhë ose fut një pikë të re mbi segmentin më pranë prekjes.
    function nearest(rows,pt,radius){
      let best;
      for(const row of rows){
        let prev;
        const pts=row.kind==='lake'||row.kind==='reservoir'?[...row.points,row.points[0]]:row.points;
        pts.forEach((ll,i)=>{
          const next=toPixel(ll);
          if(i){
            const distance=L.LineUtil.pointToSegmentDistance(pt,prev,next);
            if(distance<radius){radius=distance;best={row,i};}
          }
          prev=next;
        });
      }
      return best;
    }
    function waterClick(evt){
      if(busy)return;
      if(!picker.hidden){
        const hit=nearest(routeMode?api.routeRows():api.waterRows(),evt.containerPoint,22);
        if(hit)editWater(hit.row);
        else hint.textContent='Prek më pranë vijës së ujit ose zgjidhe nga lista.';
        return;
      }
      if(fixedRoute()){waterOutput.textContent='Emri mund të ndryshohet; gjurma origjinale ruhet.';return;}
      if(!allowed(evt.latlng)){waterOutput.textContent='Zgjidh një pikë në zonën e Vithkuqit.';return;}
      if(!capacity())return;
      const hit=nearest([{points:nodes,kind:nodes.length>2?kind.value:null}],evt.containerPoint,12);
      let next=[pair(evt.latlng)];
      if(!hit&&following()){
        // Mes dy prekjeve mbi rrugë merret vija e vërtetë e rrugës, jo një e drejtë.
        const S=window.VKShteg,way=nodes.length?S.follow(nodes.at(-1),next[0],reach()):null,on=!way&&S.touch(next[0],reach());
        if(way)next=way.slice(1).map(p=>p.map(v=>+v.toFixed(7)));else if(on)next=[on.map(v=>+v.toFixed(7))];
        if(nodes.length+next.length>most()){waterOutput.textContent='U arrit kufiri i pikave.';return;}
      }
      remember();const at=hit?.i??nodes.length;
      nodes.splice(at,0,...next);active=at+next.length-1;showMeta(false);sync();
    }
    function attachWater(){
      waterMap=api.map;
      if(!waterMap.getPane('waterEditPins')){
        const pane=waterMap.createPane('waterEditPins');pane.style.zIndex=665;
      }
      handles=L.layerGroup().addTo(waterMap);paths=L.layerGroup().addTo(waterMap);
      waterMap.on('click',waterClick).on('moveend',renderNodes).once('unload',reloadWater);
    }
    function reloadWater(){
      requestAnimationFrame(()=>{if(drawActive()){attachWater();if(!panel.hidden)sync();}});
    }
    function closeWater(){
      waterMap.off('click',waterClick).off('moveend',renderNodes).off('unload',reloadWater);
      maker?.stop();trace?.remove();trace=null;
      handles.remove();paths.remove();picker.hidden=panel.hidden=true;
      $('atlasAdd').hidden=false;document.body.classList.remove('editingWater');api.showRoutes(false);routeMode=false;
    }
    function openWater(routes=false){
      if(busy||drawActive())return;
      routeMode=routes;
      const kinds=routes?routeKinds:{stream:'Përrua',river:'Lumë',lake:'Liqen',reservoir:'Rezervuar'};
      kind.replaceChildren(...Object.entries(kinds).map(([id,label])=>new Option(label,id)));
      $('waterPicker').querySelector('strong').textContent=routes?'Rrugët dhe shtigjet':'Ujërat e Vithkuqit';
      $('newStream').textContent=routes?'＋ Shteg i ri':'＋ Përrua';
      for(const id of ['newRiver','newLake','newReservoir'])$(id).hidden=routes;
      $('newLake').parentElement.hidden=routes;$('routeWays').hidden=!routes;
      if(routes)trailTools();
      api.showRoutes(routes);
      api.map.closePopup();$('sidebar').classList.remove('open');
      $('atlasAdd').hidden=true;picker.hidden=false;msg.hidden=true;
      document.body.classList.add('editingWater');attachWater();
      const rows=routeMode?api.routeRows():api.waterRows();
      waterChoice.replaceChildren(new Option('Ndrysho nga lista…',''));
      if(routeMode)rows.sort((a,b)=>!!b.name-!!a.name||a.name.localeCompare(b.name,'sq'));
      for(const row of rows)waterChoice.add(new Option(label(row),row.id));
      hint.textContent='Për ndryshime, prek vijën në hartë ose zgjidh një emër nga lista.';
    }
    // Rrjeti, lartësitë dhe regjistrimi merren vetëm kur hapen shtigjet.
    async function trailTools(){
      const ways=[...$('routeWays').querySelectorAll('button'),$('newStream')];
      ways.forEach(b=>b.disabled=true);
      try{
        await api.loadRoutes();
        if(!window.VKShtegAdmin)await new Promise((done,fail)=>{const s=document.createElement('script');s.src='assets/js/shtigje-admin.js';s.onload=done;s.onerror=fail;document.head.append(s);});
      }catch{hint.textContent='Mjetet e shtigjeve nuk u ngarkuan. Kontrollo lidhjen.';}
      ways.forEach(b=>b.disabled=false);
      if(!window.VKShtegAdmin||picker.hidden||!routeMode)return;
      const input=$('routeInput');
      maker=window.VKShtegAdmin({
        pane:{walk:$('routeWalk'),done:$('routeDone'),drop:$('routeDrop'),others:[$('routeFile'),$('newStream'),waterChoice],
          trace(points){trace?.remove();trace=points.length>1?L.polyline(points,{color:'#cdff85',weight:5,interactive:false}).addTo(waterMap):null;if(trace)waterMap.panTo(points.at(-1),{animate:false});}},
        status:text=>{hint.textContent=text;},limit:text=>announce(text,false),inZone:p=>allowed(L.latLng(p)),
        finish(points,name){
          trace?.remove();trace=null;editWater(null,'trail');nodes=points;active=nodes.length-1;modified=true;waterName.value=name||'';
          showMeta(true);sync();fit();
        }
      });
      $('routeFile').onclick=()=>input.click();
      input.onchange=()=>{maker.file(input.files[0]);input.value='';};
    }
    snap.onclick=()=>snap.setAttribute('aria-pressed',String(snap.getAttribute('aria-pressed')!=='true'));
    notes.oninput=()=>{modified=true;};
    $('openWater').onclick=()=>openWater(false);
    $('openRoutes').onclick=()=>openWater(true);
    $('closeWater').onclick=closeWater;
    $('newStream').onclick=()=>editWater(null,routeMode?'trail':'stream');
    $('newRiver').onclick=()=>editWater(null,'river');
    $('newLake').onclick=()=>editWater(null,'lake');
    $('newReservoir').onclick=()=>editWater(null,'reservoir');
    waterChoice.onchange=()=>{
      const row=(routeMode?api.routeRows():api.waterRows()).find(r=>r.id===waterChoice.value);
      if(row)editWater(row);
    };
    $('waterMeta').onclick=()=>showMeta(fields.hidden);
    $('cancelWater').onclick=()=>{
      if(!busy&&(!modified||confirm('Të anulohen ndryshimet e paruajtura?'))){if(routeMode)maker?.saved();closeWater();}
    };
    $('fitWater').onclick=fit;
    waterName.oninput=()=>{modified=true;};
    kind.onchange=()=>{modified=true;showMeta(true);sync();};
    spring.onchange=()=>{
      const p=api.points().find(x=>x.id===spring.value);
      spring.value='';
      if(!p||!capacity())return;
      const from=[p.xy[1],p.xy[0]];
      if(nodes.length&&L.latLng(from).equals(nodes[0]))return;
      remember();nodes.unshift(from);active=0;showMeta(false);sync();fit();
    };
    $('flipWater').onclick=()=>{
      remember();nodes.reverse();active=nodes.length-1-active;sync('Drejtimi u kthye. Pika e gjelbër shënon fillimin.');
    };
    $('undoWater').onclick=()=>{if(undo.length){[nodes,active]=undo.pop();sync();}};
    $('delNode').onclick=()=>{
      if(active<0||fixedRoute())return;
      remember();nodes.splice(active,1);active=Math.min(active,nodes.length-1);sync();
    };
    function waiting(on){
      busy=on;panel.querySelectorAll('button,select,input').forEach(el=>el.disabled=on);
      if(on)waterOutput.textContent='Duke ruajtur…';
    }
    $('saveWater').onclick=()=>{
      if(busy)return;
      const name=waterName.value.trim();
      if(!name){showMeta(true);waterName.focus();waterOutput.textContent='Shkruaj një emër.';return;}
      if(polygon()){
        if(nodes.length>2&&L.latLng(nodes[0]).equals(nodes.at(-1)))nodes.pop();
        const area=nodes.reduce((a,[x,y],i)=>{const [u,v]=nodes[(i+1)%nodes.length];return a+(x-u)*(y+v);},0);
        if(nodes.length<3||Math.abs(area)<1e-14){showMeta(false);sync('Konturi kërkon tri pika që formojnë sipërfaqe.');return;}
      }
      if(nodes.length<2||nodes.some((p,i)=>i&&L.latLng(p).equals(nodes[i-1]))){
        showMeta(false);waterOutput.textContent='Duhen të paktën dy pika të ndryshme. Hiq pikat e dyfishta.';return;
      }
      const id=baseRow?.id||'route-new-'+crypto.randomUUID(),slug=window.VKAdresa.slug;
      if(routeMode&&api.routeRows().some(r=>r.id!==id&&r.name&&slug(r.name)===slug(name))){
        showMeta(true);waterName.focus();waterOutput.textContent='Ky emër është i zënë nga një rrugë tjetër. Zgjidh një tjetër.';return;
      }
      waiting(true);
      if(routeMode){port.postMessage({type:'route',row:{id,name,kind:kind.value,notes:notes.value.trim(),...(fixedRoute()?{}:{points:nodes})}});return;}
      port.postMessage({type:'water',row:{id:baseRow?.id||'new-'+crypto.randomUUID(),name,kind:kind.value,points:nodes,regional:!!baseRow?.regional}});
    };
    $('splitWater').onclick=()=>{
      if(busy||!baseRow||polygon()||active<=0||active>=nodes.length-1||kind.value!==baseRow.kind||JSON.stringify(nodes)!==JSON.stringify(baseRow.points))return;
      const first=waterName.value.trim()||baseRow.name;
      const second=prompt('Emri i pjesës së dytë (vija nuk ndryshohet):',first);
      if(second===null)return;
      if(!second.trim()||first.length>120||second.trim().length>120){sync('Emri duhet të ketë 1–120 shenja.');return;}
      if(!confirm('Të ndahet rrjedha në pikën '+(active+1)+'? Të dyja pjesët ruajnë vijën e hartës.'))return;
      waiting(true);
      port.postMessage({type:'water-split',row:{id:baseRow.id,kind:baseRow.kind,points:baseRow.points,regional:!!baseRow.regional},at:active,first,second:second.trim()});
    };
    $('dropWater').onclick=()=>{
      if(busy||!baseRow||!confirm('Të fshihet “'+label(baseRow)+'”?'))return;
      waiting(true);port.postMessage({type:routeMode?'route':'water',row:{...baseRow,deleted:true}});
    };
    form.onsubmit=event=>{
      event.preventDefault();
      if(busy)return;
      const lat=Number(f.lat.value),lng=Number(f.lng.value);
      if(!api.bounds.pad(.1).contains([lat,lng])){out.textContent='Kontrollo koordinatat e vendit.';return;}
      if(!f.title.value.trim()){out.textContent='Shkruaj një emër.';return;}
      const id=point?.id||'new-'+crypto.randomUUID();
      busy=true;out.textContent='Duke ruajtur…';
      port.postMessage({id,...(f.kind.value==='Lagje'?{photos,history:f.history.value.trim()}:{}),name:f.title.value.trim(),cat:f.kind.value,period:api.dated(f.kind.value)?f.era.value:'unknown',notes:f.notes.value.trim(),xy:[lng,lat]});
    };
    port.onmessage=({data})=>{
      if(data.type==='route'){
        waiting(false);if(data.error){sync(data.error);return;}
        maker?.saved();closeWater();api.setRoutes(data.routeEdits);announce(data.deleted?'U hoq nga harta. Publikoje që të hiqet edhe te vizitorët.':'U ruajt. Del te vizitorët kur ta publikosh.',false);return;
      }
      if(data.type==='water'){
        waiting(false);
        if(data.error){sync(data.error);return;}
        closeWater();api.setWater(data.waterEdits);
        announce('Harta u ruajt në këtë shfletues.',false);
        return;
      }
      if(data.type==='toponym'){
        busy=false;
        if(data.error){out.textContent=data.error;announce(data.error,false);return;}
        finish();api.refresh(preview(data.edits));announce('Toponimi u hoq nga harta dhe lista.',false);
        return;
      }
      if(data.type==='outline'){
        result.textContent=data.error||'U ruajt në këtë shfletues.';
        if(!data.error)api.setBoundary(data.geometry);
        return;
      }
      busy=false;
      if(data.error){out.textContent=data.error;return;}
      finish();api.refresh(preview(data.edits),data.id);announce('U ruajt në këtë shfletues.',false);
    };
    api.enable({start,deleteToponym,placing:()=>choosing||!form.hidden||drawActive()});
  });
};
