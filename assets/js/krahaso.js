// Lidhjet ruhen si ID e postimit dhe numri i fotografisë. Mos kopjo skedarë në cilësime.
(()=>{
 'use strict';
 const V=window.VK,root=document.getElementById('krahaso');
 const labels=['Grekasi nga lëmi i Kolacit','Grekasi nga spitali','Saraqi dhe Dukasi nga Miçuçi','Saraqi nga Miçuçi'];
 const seed=labels.map((title,i)=>({title,a:'C-ktRGLsge9:'+i,b:'C-ks6IBsz_e:'+i,color:true}));
 seed.push(
   {title:'Manastiri i Apostujve Pjetër dhe Pavël',a:'CncX6CPNZvv:1',b:'DLdlKyvo762:3',label:'HYRJA E MANASTIRIT',tags:['Dikur','Pamje e re']},
   {title:'Ikonostasi i kishës së manastirit',a:'DOJLsEYiB6z:0',b:'DLdm7QLI_dM:0',label:'APOSTUJT PJETËR DHE PAVËL',tags:['Vitet 1970–80','Pamje e re']},
   {title:'Kisha e Shën Gjergjit',a:'CrWQbXyMmlM:1',b:'C_zjJwLMZjA:0',label:'PAMJE TË JASHTME',tags:['Dikur','Pamje e re']},
   {title:'Kisha e Kryeengjëjve Mikael dhe Gabriel',a:'C3zRDUMM1tw:1',b:'DCEpGGToDeI:1',label:'PORTIKU NË DY PAMJE',tags:['Pamja I','Pamja II']},
   {title:'Kisha e Shën Nikollës',a:'CsigOQdMo8R:0',b:'C7KDtpmMUfv:0',label:'DY KËNDVËSHTRIME',tags:['Fasada','Hyrja']}
 );
 let active='',signature='';
 const pairs=()=>Array.isArray(V.DB.settings.photoPairs)?V.DB.settings.photoPairs:seed;
 const pictures=()=>window.vkChroniclesAPI?.pictures?.()||new Map();
 const available=(pics,records=pairs())=>records.filter(r=>r?.title&&r.a!==r.b&&pics.has(r.a)&&pics.has(r.b));
 function mount(host,rows,pics,start=0){
   host.innerHTML=`<div class="cmp-stage">
     <img decoding="async" loading="lazy" alt=""><img decoding="async" loading="lazy" alt="">
     <div class="cmp-legend" aria-hidden="true"><span></span><span></span></div>
     <div class="cmp-handle" aria-hidden="true"><i>‹ ›</i></div>
     <input type="range" min="0" max="100" value="50" aria-label="Krahaso fotografitë">
   </div><div class="cmp-side"><small></small><h3></h3><p></p>
   <div class="cmp-controls"><button type="button" aria-label="Çifti i mëparshëm">←</button><output aria-live="polite"></output><button type="button" aria-label="Çifti tjetër">→</button></div></div>`;
   const $=sel=>host.querySelector(sel),imgs=host.querySelectorAll('img'),tags=host.querySelectorAll('.cmp-legend span');
   const input=$('input');
   const move=()=>{
     $('.cmp-stage').style.setProperty('--split',input.value+'%');
     input.setAttribute('aria-valuetext',tags[0].textContent+' '+input.value+'%, '+tags[1].textContent+' '+(100-input.value)+'%');
   };
   input.oninput=move;
   let index=start;
   function show(n){
     index=(n+rows.length)%rows.length;
     const r=rows[index];
     if(host===root)active=r.a;
     const names=r.tags||(r.color?['Origjinale','E ngjyrosur']:['Dikur','Sot']);
     [r.a,r.b].forEach((key,i)=>{
       tags[i].textContent=names[i];imgs[i].alt=r.title+' · '+names[i];
       imgs[i].src=pics.get(key).src;
     });
     $('h3').textContent=r.title;
     $('small').textContent=r.label||(r.color?'ARKIVI I VANGJUSH MIOS · 1930':'VITHKUQI · DIKUR / SOT');
     $('.cmp-stage').classList.toggle('cmp-fit',!r.color);
     $('p').textContent='Tërhiq vijën për të krahasuar dy pamjet.';
     $('output').textContent=(index+1)+' / '+rows.length;
     $('.cmp-controls').hidden=rows.length===1;
     input.value=50;move();
   }
   $('.cmp-controls button').onclick=()=>show(index-1);
   $('.cmp-controls button:last-child').onclick=()=>show(index+1);
   show(index);
 }
 function render(){
   if(!root||window.VKPages?.key)return;
   const state=V.sectionStatus('krahaso');
   if(state==='Së shpejti'){
     root.hidden=false;root.innerHTML='<h2 class="sec__title">Dikur dhe sot</h2><p>Së shpejti</p>';signature='';return;
   }
   const pics=pictures(),rows=V.sectionStatus('krahaso')==='Publikuar'?available(pics):[];
   const sig=JSON.stringify(rows.map(r=>[r,pics.get(r.a).src,pics.get(r.b).src]));
   root.hidden=!rows.length;
   if(sig===signature)return;
   signature=sig;
   if(!rows.length){root.replaceChildren();return}
   mount(root,rows,pics,Math.max(0,rows.findIndex(r=>r.a===active)));
 }
 function attach(el,links){
   if(V.sectionStatus('krahaso')!=='Publikuar')return;
   const keys=new Set(links.map(s=>s.post.id+':'+s.index));
   const rows=pairs().filter(r=>keys.has(r.a)&&keys.has(r.b));
   if(!rows.length)return;
   const pics=pictures(),valid=available(pics,rows);
   if(!valid.length)return;
   const host=document.createElement('details'),summary=document.createElement('summary');
   host.className='cmp-inset';
   summary.textContent='Krahaso pamjet · '+valid.length;
   const frame=document.createElement('div');frame.className='cmp';
   host.ontoggle=()=>{if(host.open&&!frame.children.length)mount(frame,valid,pics)};
   host.append(summary,frame);el.append(host);
 }
 window.VKCompare={pairs,pictures,mount,render,seed,available,attach};
 addEventListener('vk-archive',render);
 addEventListener('vk-content',render);
 render();
})();