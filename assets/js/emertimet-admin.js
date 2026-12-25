(()=>{
 'use strict';
 const names={faqet:'Titujt e faqeve',top:'Kreu · Navigimi dhe moti',menu:'Menyja dhe cilësimet',hero:'Ballina',zbulo:'Kategoritë e hartës',lajme:'Arkivi',artikuj:'Artikuj',kishat:'Kishat',materiale:'Postera dhe broshura',biblioteka:'Biblioteka',alfabeti:'Alfabeti',figurat:'Figurat',forumi:'Forumi',investime:'Investime',promovim:'Promovim',harta:'Harta',fiset:'Pemët familjare',site:'Titulli kryesor, fundfaqja dhe lexuesit',filters:'Filtrat dhe kërkimi',controls:'Butonat dhe njoftimet'};
 const norm=v=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 window.VKTextAdmin=main=>{
   const v=window.VK, api=window.VKCopy;
   let base={...v.DB.copyEdits};
   const draft=window.VKTextAdmin.unsaved||{...base};
   if(window.VKTextAdmin.unsaved)v.toast('Tekstet që nuk i kishe ruajtur janë ende këtu.');
   const rows=Array.from(api.entries.values());
   main.replaceChildren();
   const add=(p,tag,text='',style='')=>{
     const el=document.createElement(tag);
     if(tag==='button')el.type='button';
     el.textContent=text;
     if(style)el.style.cssText=style;
     p.append(el);return el;
   };
   add(main,'h2','Emërtimet dhe tekstet');
   add(main,'p','Zgjidh një pjesë të faqes dhe ndrysho tekstin në shqip. Përkthimet përdorin tekstin e ri. Për rreshtin mbi e nën titullin e ballinës, përdor Cilësimet.','line-height:1.6;margin:10px 0 18px;font-size:14px');
   const panel=add(main,'div','','display:grid;gap:10px');
   const field='font:inherit;font-size:14px;line-height:1.5;border-radius:12px;padding:10px 12px;color:inherit;border:1px solid #7f918455;background:var(--bg2,#16221e);width:100%;max-width:100%;min-width:0';
   const bar=add(panel,'div','','display:grid;gap:10px;grid-template-columns:repeat(auto-fit,minmax(min(220px,100%),1fr))');
   const q=add(bar,'input','',field);
   q.type='search';q.placeholder='Kërko një tekst ose faqe…';q.setAttribute('aria-label',q.placeholder);
   const group=add(bar,'select','',field);group.setAttribute('aria-label','Pjesa e faqes');
   group.add(new Option('Të gjitha pjesët',''));
   group.add(new Option('Vetëm të ndryshuarat','*'));
   for(const [id,title] of Object.entries(names))if(api.known.includes(id))group.add(new Option(title,id));
   const tools=add(panel,'div','','display:flex;align-items:center;flex-wrap:wrap;gap:12px;margin:4px 0 10px');
   const save=add(tools,'button','Ruaj ndryshimet');save.className='btn btn--primary';
   const count=add(tools,'span','','font-size:13px');
   const message=add(tools,'span','','font-size:13px');message.setAttribute('role','status');
   const list=add(panel,'div','','display:grid;gap:12px');
   let limit=14, shown=[];
   const more=add(panel,'button','Shfaq të tjera');more.className='btn';
   function status(){
     const changes=rows.filter(({key})=>base[key]!==draft[key]).length;
     count.textContent=shown.length+' tekste · '+changes+' ndryshime për ruajtje';
     save.disabled=!changes;
   }
   function draw(){
     const term=norm(q.value.trim()), id=group.value;
     shown=rows.filter(r=>(!id||(id==='*'?!!draft[r.key]:id===r.group))&&norm([names[r.group],r.text,draft[r.key]].join(' ')).includes(term));
     list.replaceChildren();
     status();
     more.hidden=limit>=shown.length;
     for(const {key,group,text} of shown.slice(0,limit)){
       const box=add(list,'div','','display:grid;gap:9px;border:1px solid #82968944;padding:16px;border-radius:18px;background:#84998a09;min-width:0;overflow-wrap:anywhere');
       const row=add(box,'div','','display:flex;justify-content:space-between;gap:10px;align-items:center');
       add(row,'small',names[group],'font-weight:700;opacity:.8');
       const reset=add(row,'button','Rikthe tekstin','font-size:12px;color:inherit;text-decoration:underline;text-underline-offset:3px');
       const label=add(box,'label',text,'display:grid;gap:8px;font-size:14px;line-height:1.5');
       const input=add(label,text.length>65?'textarea':'input','',field);
       input.rows=3;input.value=draft[key]||text;input.maxLength=text.length>65?1800:200;
       const preview=add(box,'div','','font-size:15px;line-height:1.5;padding:10px 14px;background:#79938322;border-radius:12px;white-space:pre-wrap');
       function display(){
         preview.hidden=!draft[key];
         preview.textContent=draft[key]||'';
         reset.disabled=!draft[key];reset.style.opacity=reset.disabled?'.4':'1';
       }
       display();
       input.oninput=()=>{
         const value=input.value.trim();
         if(!value||value===text)delete draft[key];else draft[key]=value;
         display();status();message.textContent='';window.VKTextAdmin.unsaved=draft;
       };
       reset.onclick=()=>{input.value=text;input.oninput();input.focus();};
     }
   }
   q.oninput=group.onchange=()=>{limit=14;draw();};
   more.onclick=()=>{limit+=20;draw();};
   save.onclick=async()=>{
     const prev=v.DB.copyEdits, pending={...draft};
     save.disabled=true;panel.inert=true;message.textContent='Duke ruajtur…';
     try{
       v.DB.copyEdits=pending;
       await window.vkSaveTitles();
       base={...pending};window.VKTextAdmin.unsaved=null;
       api.sync();
       message.textContent='U ruajtën ndryshimet.';
       draw();
     }catch{
       v.DB.copyEdits=prev;
       message.textContent='Ruajtja dështoi. Provo sërish.';
       status();
     }finally{panel.inert=false;}
   };
   draw();
 };
})();