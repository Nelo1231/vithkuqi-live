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
