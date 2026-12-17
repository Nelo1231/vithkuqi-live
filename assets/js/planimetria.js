(() => {
  'use strict';
  const wings=[
    {title:'Ikona dhe ikonostase',shapes:['octagon','apse','panorama']},
    {title:'Libra dhe dorëshkrime',shapes:['library','fan','octagon']},
    {title:'Veshje dhe objekte',shapes:['atrium','panorama','fan']},
    {title:'Dokumente historike',shapes:['fan','library','apse']},
    {title:'Fotografi',shapes:['panorama','octagon','atrium']}
  ];
  function section(kind){
    if(/ikon|afresk/i.test(kind))return 0;
    if(/libr|dor[eë]shkrim/i.test(kind))return 1;
    if(/dokument|histori gojore/i.test(kind))return 3;
    if(/foto/i.test(kind))return 4;
    return 2;
  }
  function preferred(kind){
    if(/monedh|libra|objekt|dor[eë]shkrim/i.test(kind))return [5,6,0,2,3,1,4];
    return [0,1,2,3,4,5,6];
  }
  function build(records){
    const make=()=>Array(7).fill(null);
    const sections=wings.map(()=>({first:make(),groups:new Map()}));
    const groupKey=item=>JSON.stringify([item.kind,String(item.o.exhibition||'').trim().normalize('NFC').toLowerCase()]);
    for(const item of records){
      if(item.col!=='museum'||!item.img||item.o.private||item.o.draft)continue;
      const slot=item.o.gallerySlot;
      const manual=/^([1-3])-([1-7])$/.exec(slot);
      const auto=/^auto(?:-([1-5]))?$/.exec(slot);
      if(!manual&&!auto)continue;
      const id=manual?.[1]||auto?.[1];
      const target=sections[id?Number(id)-1:section(item.kind)];
      if(manual&&!target.first[manual[2]-1])target.first[manual[2]-1]=item;
      else {
        const key=groupKey(item);
        if(!target.groups.has(key))target.groups.set(key,[]);
        target.groups.get(key).push(item);
      }
    }
    return sections.flatMap(({first,groups},wing)=>{
      const {title,shapes}=wings[wing],pages=[];
      const fixed=new Set(first.filter(Boolean).map(groupKey));
      const label=item=>String(item.o.exhibition||'').trim()||item.kind||title;
      if(fixed.size||!groups.size)pages.push({items:first,title:fixed.size===1?label(first.find(Boolean)):title});
      for(const [key,queue] of groups){
        let page=fixed.size===1&&fixed.has(key)?first:null;
        for(const item of queue){
          if(!page||!page.includes(null)){
            page=make();
            pages.push({items:page,title:label(item)});
          }
          page[preferred(item.kind).find(i=>!page[i])]=item;
        }
      }
      return pages.map((page,i)=>({wing,...page,part:i+1,parts:pages.length,shape:shapes[i%shapes.length]}));
    });
  }
  window.VKFloorPlan={wings,build};
})();
