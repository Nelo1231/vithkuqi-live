// Vetëm për redaksinë lokale. Skedarët dhe historiku nuk publikohen bashkë me faqen.
(()=>{
 'use strict';
 const V=window.VK, vault='vk-care/', indexKey=vault+'history', mediaKey=vault+'media';
 const admin=()=>document.body.classList.contains('is-admin');
 const guard=()=>{if(!admin())throw Error('Hyr sërish si administrator.');};
 const secret=/token|password|adminhash|recoveryhash|secret|credential|authorization|privatekey|apikey|^(__proto__|constructor|prototype)$/i;
 const clean=obj=>JSON.parse(JSON.stringify(obj,(k,v)=>secret.test(k)?undefined:v));
 const id=()=>crypto.randomUUID();
 const fmt=t=>new Date(t).toLocaleString('sq-AL',{dateStyle:'medium',timeStyle:'short'});
 const mb=n=>(n/1048576).toFixed(1)+' MB';
 const norm=v=>v.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
 const mediaType=/^(image\/(webp|jpeg|png|gif|avif)|video\/(mp4|webm|quicktime))$/i;
 const walk=(item,each)=>{
   if(typeof item==='string')each(item);
   else if(item&&typeof item==='object')for(const v of Object.values(item))walk(v,each);
 };
 let conn;
 async function db(){
   await V.Store.get(indexKey);
   return conn||=(new Promise((resolve,reject)=>{
     const r=indexedDB.open('vithkuqi');
     r.onerror=()=>reject(r.error);
     r.onsuccess=()=>resolve(r.result);
   }));
 }
 async function transaction(run){
   const store=await db();
   return new Promise((resolve,reject)=>{
     const t=store.transaction(['kv','files'],'readwrite');
     t.oncomplete=()=>resolve();
     t.onabort=()=>reject(t.error||Error('Nuk u ruajtën ndryshimet.'));
     try{run(t.objectStore('kv'),t.objectStore('files'));}catch(e){t.abort();reject(e);}
   });
 }
 const saved=async k=>await V.Store.get(k)||[];
 async function archive(content,library=[]){
   const data=clean(content), ids=new Set(),files=[];
   walk([data,library],s=>{if(s.startsWith('idb:'))ids.add(s.slice(4));});
   for(const key of ids){
     const file=await V.Store.getFile(key);
     if(!file)throw Error('Mungon skedari lokal '+key+'.');
     files.push({key,file});
   }
   return {data,library,files};
 }
 async function snapshot(data,note){
   const copy=await archive(data),key=vault+'copy/'+id();
   await transaction(kv=>{
     const read=kv.get(indexKey);
     read.onsuccess=()=>{
       const list=read.result||[];
       list.unshift({key,note,at:Date.now()});
       for(const old of list.splice(12))kv.delete(old.key);
       kv.put(copy,key);kv.put(list,indexKey);
     };
   });
 }
 async function beforeSave(){
   if(!admin())return;
   try{await snapshot(await V.Store.get('vk_data')||window.VK_DATA,'Para redaktimit');}
   catch{V.toast('Nuk u krijua kopja automatike. Kontrollo hapësirën lokale.');}
 }
 // Kopja portative është e koduar. Manifesti dhe çdo skedar kanë nga një nonce të veçantë.
 const enc=new TextEncoder(),dec=new TextDecoder(),magic='VKC1';
 const random=n=>crypto.getRandomValues(new Uint8Array(n));
 async function unlock(pass,salt){
   const key=await crypto.subtle.importKey('raw',enc.encode(pass),'PBKDF2',false,['deriveKey']);
   return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:600000,hash:'SHA-256'},key,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
 }
 const aes=(iv,n)=>({name:'AES-GCM',iv,additionalData:enc.encode(magic+'-'+n)});
 async function pack(pass){
   const {files,...copy}=await archive(V.DB,await saved(mediaKey));
   copy.list=files.map(({key,file})=>({key,type:file.type,size:file.size}));
   const salt=random(16),key=await unlock(pass,salt),parts=[magic,salt];
   let n=0;
   async function add(bytes){
     const iv=random(12),encrypted=await crypto.subtle.encrypt(aes(iv,n++),key,bytes);
     const size=new DataView(new ArrayBuffer(4));size.setUint32(0,encrypted.byteLength);
     parts.push(size,iv,encrypted);
   }
   await add(enc.encode(JSON.stringify(copy)));
   for(const {file} of files)await add(await file.arrayBuffer());
   return new Blob(parts,{type:'application/octet-stream'});
 }
 async function unpack(file,pass){
   let at=0,n=0;
   async function take(count){
     if(at+count>file.size)throw Error('Kopja është e paplotë.');
     const bytes=await file.slice(at,at+count).arrayBuffer();
     at+=count;return bytes;
   }
   if(dec.decode(await take(4))!==magic)throw Error('Zgjidh një kopje VKC të Vithkuqit.');
   const key=await unlock(pass,await take(16));
   async function chunk(){
     const size=new DataView(await take(4)).getUint32(0),iv=await take(12);
     if(size>400*1048576)throw Error('Pjesë shumë e madhe në kopje.');
     try{return await crypto.subtle.decrypt(aes(iv,n++),key,await take(size));}
     catch{throw Error('Fjalëkalim i pasaktë ose kopje e dëmtuar.');}
   }
   const {list,library,data}=clean(JSON.parse(dec.decode(await chunk())));
   if(!Array.isArray(list)||!Array.isArray(library)||!data?.settings||!Array.isArray(data.books)||!Array.isArray(data.figures))throw Error('Përmbajtja nuk përputhet.');
   const files=[];
   for(const {key,type,size} of list){
     const bytes=await chunk();
     if(!/^[\w.-]{1,160}$/.test(key)||bytes.byteLength!==size||!mediaType.test(type)&&type!=='application/pdf'&&type!=='')throw Error('Skedar i pavlefshëm.');
     files.push({key,file:new Blob([bytes],{type})});
   }
   if(at!==file.size)throw Error('Kopje e pavlefshme.');
   return {files,library,data};
 }
 async function restoreLegacy(input){
   guard();
   const record=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
   const data=clean(input);
   if(!record(data)||!record(data.settings)||!Array.isArray(data.news))throw Error('Kopja nuk përputhet me formatin e Vithkuqit.');
   const defaults=window.VK_DATA;
   const sections=new Set([...Object.keys(defaults).filter(k=>Array.isArray(defaults[k])),'covers','museum']);
   for(const key of sections){
     if(Object.hasOwn(data,key)&&(!Array.isArray(data[key])||!data[key].every(record))){
       throw Error('Kontrollo të dhënat në seksionin '+key+'.');
     }
   }
   const merged={...defaults,...data,settings:{...defaults.settings,...data.settings}};
   return restore(await archive(merged));
 }
 async function restore(copy){
   guard();
   if(!copy?.data)throw Error('Nuk u gjet versioni.');
   // Id-ja hyn në adresa dhe në butona: një kopje me id të çuditshme nuk është bërë nga ky panel.
   for(const [name,rows] of Object.entries(copy.data))if(Array.isArray(rows)&&rows.some(row=>row&&typeof row==='object'&&row.id!=null&&!/^[^\s"'<>&\\]{1,1000}$/.test(row.id)))throw Error('Kopja ka një identifikues të pavlefshëm te '+name+'. Nuk u ndryshua asgjë.');
   const stored=await V.Store.get('vk_data');
   if((stored?._v||0)>(V.DB._v||0))throw Error('Faqja ndryshoi në një skedë tjetër. Rifreskoje.');
   if(!confirm('Të rikthehet përmbajtja lokale? Do të ruhet një kopje para rikthimit. Llogaria dhe pema familjare mbeten siç janë.'))return;
   await snapshot(V.DB,'Para rikthimit');
   const data=clean(copy.data),library=await saved(mediaKey);
   for(const [k,v] of Object.entries(V.DB.settings))if(secret.test(k))data.settings[k]=v;
   for(const entry of copy.library||[])if(!library.some(e=>e.src===entry.src))library.push(entry);
   data._v=Date.now();
   guard();
   await transaction((kv,files)=>{
     for(const f of copy.files)files.put(f.file,f.key);
     kv.put(library,mediaKey);kv.put(data,'vk_data');
   });
   V.DB=data;window.VKCopy?.sync();location.reload();
 }
 const el=(parent,tag,text='',cls='')=>{
   const node=document.createElement(tag);
   node.className=cls;node.textContent=text;parent.append(node);return node;
 };
 const button=(p,text,run,cls='')=>{
   const node=el(p,'button',text,cls);node.type='button';
   node.onclick=async()=>{
     node.disabled=true;
     try{guard();await run();}catch(e){V.toast(e.message||'Veprimi nuk përfundoi.');}
     finally{node.disabled=false;}
   };
   return node;
 };
 function download(blob,name){
   const a=document.createElement('a');a.href=URL.createObjectURL(blob);
   a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000);
 }
 function readData(file){
   return new Promise((resolve,reject)=>{
     const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=()=>reject(r.error);r.readAsDataURL(file);
   });
 }
 function inventory(posts,library){
   const seen=new Map();
   function collect(src,name,scope,type){
     if(typeof src!=='string')return;
     const video=type?.startsWith('video/')||/^data:video\/|\.(mp4|webm|mov)(?:[?#]|$)/i.test(src);
     if(src.startsWith('media/mini/'))return;
     if(!video&&!type&&!/^data:image\/(png|jpeg|gif|webp|avif);base64,|\.(jpg|jpeg|webp|png|gif|avif)(?:[?#]|$)/i.test(src))return;
     if(!/^(?:https:\/\/|(?:\.\/)?(?:assets|media|uploads|data|foto|img)\/|idb:|data:(?:image|video)\/)/i.test(src))return;
     const old=seen.get(src);
     if(old){old.keys+=' '+name;return;}
     const file=src.length<650?src.split('/').pop():'';
     seen.set(src,{src,name:name||file||'Pa titull',scope,video,keys:name+' '+file});
   }
   for(const f of library)collect(f.src,f.name,'Lokale',f.type);
   for(const p of posts){
     for(const m of p.media||[]){if(m.v)collect(m.v,p.title,'Arkivi','video/mp4');if(m.s)collect(m.s,p.title,'Arkivi');}
     walk([p.gallery,p.full||p.thumb],s=>collect(s,p.title,'Arkivi'));
   }
   for(const [section,batch] of Object.entries(V.DB)){
     for(const row of Array.isArray(batch)?batch:[batch])walk(row,s=>collect(s,row?.title||row?.name||section,'Faqja'));
   }
   return [...seen.values()];
 }
 let selection=null;
 const asLink=async src=>src.startsWith('idb:')?readData(await V.fileBlob(src)):src;
 const adminBox=document.getElementById('admin');
 if(adminBox)new MutationObserver(()=>{
   if(!admin()){selection=null;return;}
   if(!selection)return;
   for(const target of adminBox.querySelectorAll('[data-imgfield]')){
     if(target.querySelector('.care-place'))continue;
     button(target,'Vendos skedarin e zgjedhur',async()=>{
       const input=target.querySelector('input[type=text]');
       if(!input||!selection)return;
       input.value=await asLink(selection.src);
       input.dispatchEvent(new Event('input',{bubbles:true}));
       V.toast('U vendos në formular. Ruaj redaktimin.');
     },'care-place');
   }
 }).observe(adminBox,{childList:true,subtree:true});
 async function dashboard(main,openHistory=false){
   guard();main.onclick=null;main.replaceChildren();
   const shell=el(main,'div','','care');
   el(shell,'small','VITHKUQI   /   REDAKSIA LOKALE');
   el(shell,'h2','Përmbajtja dhe skedarët');
   const counts=el(shell,'div','','care-stats');
   const nav=el(shell,'div','','care-bar');
   const panel=el(shell,'div','','care-pane');
   const library=await saved(mediaKey);
   if(!shell.isConnected)return;
   const posts=window.vkChroniclesAPI?.all?.()||[];
   const grouped=new Map(posts.map(p=>[p.id,p]));
   let items=inventory([...grouped.values()],library);
   function stats(){
     counts.replaceChildren();
     for(const [name,n] of [['Postime në arkiv',grouped.size],['Foto e kopertina',items.filter(i=>!i.video).length],['Video',items.filter(i=>i.video).length],['Artikuj',V.DB.articles.length],['Libra',V.DB.books.length],['Figura',V.DB.figures.length]]){
       const cell=el(counts,'div');el(cell,'b',n);el(cell,'span',name);
     }
   }
   stats();
   let urls=[];
   function revoke(){urls.forEach(url=>URL.revokeObjectURL(url));urls=[];}
   const observer=new MutationObserver(()=>{if(!shell.isConnected){revoke();observer.disconnect();}});
   observer.observe(adminBox,{childList:true,subtree:true});
   async function versions(){
     revoke();panel.replaceChildren();
     el(panel,'h3','Historiku i përmbajtjes');
     el(panel,'p','Mbajmë 12 versionet e fundit në këtë shfletues. Para çdo redaktimi ruhet përmbajtja e mëparshme. Skedarët e bibliotekës mbeten të disponueshëm.');
     button(panel,'Ruaj version tani',async()=>{await snapshot(V.DB,'Kopje manuale');versions();},'accent');
     const listing=el(panel,'div');
     el(panel,'h3','Kopje e koduar për shkarkim');
     el(panel,'p','Përfshin redaktimet, skedarët e ngarkuar dhe bibliotekën lokale. Fotot e arkivit dhe skedarët e projektit mbeten si lidhje. Llogaria dhe të dhënat e pemëve familjare ruhen veç. Përdor një fjalëkalim të ri dhe ruaje. Hap vetëm kopjet e tua.');
     const actions=el(panel,'div','','care-bar');
     const pass=el(actions,'input');
     pass.type='password';pass.autocomplete='new-password';pass.placeholder='Fjalëkalimi i kopjes · 12+ shenja';
     pass.setAttribute('aria-label','Fjalëkalimi i kopjes');
     const input=el(panel,'input');input.type='file';input.accept='.vkc';input.hidden=true;
     const check=()=>{if(pass.value.length<12)throw Error('Zgjidh një fjalëkalim të paktën 12 shenja.');};
     button(actions,'Shkarko',async()=>{
       check();
       const data=await pack(pass.value);
       guard();download(data,'Vithkuqi-'+new Date().toISOString().slice(0,10)+'.vkc');pass.value='';
     },'accent');
     button(actions,'Ngarko kopjen',()=>{check();input.click();});
     input.onchange=async()=>{
       try{if(input.files.length)await restore(await unpack(input.files[0],pass.value));}
       catch(e){V.toast(e.message);}finally{input.value='';pass.value='';}
     };
     const log=await saved(indexKey);
     if(!log.length)el(listing,'p','Historiku fillon me ruajtjen e parë.');
     for(const row of log){
       const line=el(listing,'div','','care-line');
       el(line,'time',fmt(row.at));el(line,'span',row.note);
       button(line,'Rikthe',async()=>restore(await V.Store.get(row.key)));
     }
   }
   function media(){
     panel.replaceChildren();
     el(panel,'p','Inventari përfshin skedarët unikë të arkivit dhe të redaksisë, edhe materialet e planifikuara. Pa gjurmim vizitorësh.');
     const upload=el(panel,'input');
     upload.type='file';upload.multiple=true;upload.hidden=true;upload.accept='.png,.jpg,.jpeg,.webp,.gif,.avif,.mp4,.webm,.mov';
     const drop=button(panel,'＋  Shto ose tërhiq foto dhe video këtu',()=>upload.click(),'care-drop');
     el(drop,'small','Në këtë pajisje · deri në 25 MB për skedar');
     const tools=el(panel,'div','','care-bar');
     const search=el(tools,'input');search.type='search';search.placeholder='Kërko titullin ose skedarin…';search.setAttribute('aria-label','Kërko në bibliotekë');
     const select=(label,values)=>{
       const input=el(tools,'select');input.setAttribute('aria-label',label);
       for(const v of values)input.add(new Option(v,v));
       return input;
     };
     const type=select('Lloji',['Të gjitha','Foto','Video']),source=select('Burimi',['Çdo burim','Lokale','Arkivi','Faqja']);
     const sum=el(panel,'p');sum.setAttribute('role','status');
     const grid=el(panel,'div','','care-grid');
     let limit=12;
     const more=button(panel,'Shfaq të tjera',()=>{limit+=12;draw();});
     function draw(){
       revoke();grid.replaceChildren();
       const query=norm(search.value);
       const matches=items.filter(i=>(!type.selectedIndex||i.video===(type.selectedIndex===2))&&(!source.selectedIndex||source.value===i.scope)&&norm(i.keys).includes(query));
       sum.textContent=matches.length+' skedarë'+(selection?' · Zgjedhur për formularin e radhës — '+selection.name:'');
       more.hidden=matches.length<=limit;
       for(const row of matches.slice(0,limit)){
         const tile=el(grid,'div','','care-tile');
         const preview=el(tile,row.video?'video':'img');
         preview.loading='lazy';
         if(row.video){preview.controls=true;preview.preload='metadata';preview.playsInline=true;}
         else preview.alt=row.name;
         if(row.src.startsWith('idb:'))V.fileBlob(row.src).then(blob=>{
           if(!tile.isConnected)return;
           const url=URL.createObjectURL(blob);urls.push(url);preview.src=url;
         }).catch(()=>el(tile,'small','Mungon skedari'));
         else if(!row.src.startsWith('https:'))preview.src=row.src;
         else button(tile,'Shfaq nga burimi',()=>{preview.referrerPolicy='no-referrer';preview.src=row.src;});
         el(tile,'small',row.scope+' · '+(row.video?'Video':'Foto'));
         el(tile,'b',row.name);
         const actions=el(tile,'div','','care-bar');
         button(actions,'Përdor',()=>{selection=row;sum.textContent='Hap formularin e redaktimit dhe zgjidh «Vendos skedarin e zgjedhur».';V.toast('Zgjedhur për formularin e radhës.');});
         if(!/^https?:/i.test(row.src))button(actions,'Shkarko',async()=>{
           guard();
           const name=String(row.name||'Vithkuqi').replace(/[^\p{L}\p{N} _.-]/gu,'').trim().slice(0,96)||'Vithkuqi';
           if(row.src.startsWith('idb:')){
             const file=await V.fileBlob(row.src);
             guard();download(file,file.name||name);return;
           }
           const ext=row.src.match(/\.([a-z0-9]+)(?:[?#]|$)/i)?.[1]||row.src.match(/^data:(?:image|video)\/(\w+);/i)?.[1]||(row.video?'mp4':'jpg');
           const a=document.createElement('a');
           a.href=row.src;a.download=name.toLowerCase().endsWith('.'+ext.toLowerCase())?name:name+'.'+ext;a.click();
         });
         button(actions,'Kopjo',async()=>{
           await navigator.clipboard.writeText(await asLink(row.src));V.toast('U kopjua për formularin.');
         });
       }
     }
     for(const ctrl of [type,source,search])ctrl.oninput=()=>{limit=12;draw();};
     draw();
     async function save(files){
       guard();const additions=[];
       const hashes=new Set(library.map(f=>f.digest).filter(Boolean));
       const fingerprint=async blob=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await blob.arrayBuffer())),n=>n.toString(16).padStart(2,'0')).join('');
       let skipped=0;
       if(crypto.subtle){
         for(const f of library){
           if(f.digest||!f.src?.startsWith('idb:'))continue;
           const blob=await V.Store.getFile(f.src.slice(4));
           if(blob&&files.some(x=>x.size===blob.size))hashes.add(await fingerprint(blob));
         }
       }
       for(const file of files){
         if(!mediaType.test(file.type)||file.size>25e6||!file.size)continue;
         const digest=crypto.subtle?await fingerprint(file):'';
         if(digest&&hashes.has(digest)){skipped++;continue}
         if(digest)hashes.add(digest);
         const key='lib-'+id();
         additions.push({file,key,entry:{name:file.name,type:file.type,src:'idb:'+key,digest}});
       }
       if(!additions.length&&skipped)throw Error('Skedarët janë tashmë në bibliotekë.');
       guard();
       if(!additions.length)throw Error('Zgjidh foto ose video të vlefshme deri në 25 MB.');
       const entries=additions.map(a=>a.entry);
       await transaction((kv,bin)=>{
         for(const a of additions)bin.add(a.file,a.key);
         const r=kv.get(mediaKey);
         r.onsuccess=()=>kv.put([...entries,...(r.result||[])],mediaKey);
       });
       library.unshift(...entries);
       items=inventory([...grouped.values()],library);
       stats();source.value='Lokale';type.selectedIndex=0;search.value='';limit=12;draw();
       V.toast('U ruajtën '+entries.length+' nga '+files.length+' skedarë.');
     }
     upload.onchange=()=>save([...upload.files]).catch(e=>V.toast(e.message)).finally(()=>upload.value='');
     drop.ondragover=e=>{e.preventDefault();drop.classList.add('over');};
     drop.ondragleave=()=>drop.classList.remove('over');
     drop.ondrop=e=>{e.preventDefault();drop.classList.remove('over');save([...e.dataTransfer.files]).catch(err=>V.toast(err.message));};
   }
   function comparisonEditor(){
     revoke();panel.replaceChildren();
     const api=window.VKCompare,pics=api.pictures(),rows=api.pairs().slice();
     el(panel,'h3','Bardhezi dhe me ngjyra');
     el(panel,'p','Zgjidh të njëjtën fotografi nga arkivi publik, fillimisht bardhezi dhe pastaj versionin me ngjyra. Pas ruajtjes përdor Publikimi për t’i nxjerrë në faqe.');
     const title=el(panel,'input');title.placeholder='Vendi dhe këndvështrimi';title.maxLength=100;title.setAttribute('aria-label',title.placeholder);
     const fields=el(panel,'div','','care-grid');
     const options=['Bardhezi','Me ngjyra'].map(label=>{
       const side=el(fields,'div');el(side,'b',label);
       const search=el(side,'input');search.type='search';search.placeholder='Kërko foto';search.setAttribute('aria-label',search.placeholder+' · '+label);
       const choose=el(side,'select');choose.setAttribute('aria-label',label);
       const img=el(side,'img');img.alt='';img.hidden=true;img.style.cssText='width:100%;height:150px;object-fit:contain';
       choose.onchange=()=>{img.hidden=!choose.value;if(choose.value)img.src=pics.get(choose.value).src;else img.removeAttribute('src')};
       search.oninput=()=>{
         choose.replaceChildren(new Option('Zgjidh fotografinë',''));
         for(const [key,row] of pics)if(norm(row.title).includes(norm(search.value)))choose.add(new Option(row.title,key));
         choose.onchange();
       };
       search.oninput();return choose;
     });
     const bar=el(panel,'div','','care-bar');
     const result=el(panel,'div');
     function drawRows(){
       result.replaceChildren();
       rows.forEach((r,i)=>{
         const line=el(result,'div','','care-bar');
         el(line,'span',r.title+(pics.has(r.a)&&pics.has(r.b)?'':' · Fotografi e padisponueshme'));
         button(line,'Hiq',()=>{rows.splice(i,1);drawRows()});
       });
     }
     button(bar,'Shto çiftin',()=>{
       const [a,b]=options.map(x=>x.value);
       if(!a||!b||pics.get(a).src===pics.get(b).src||!title.value.trim())throw Error('Vendos titullin dhe dy fotografi të ndryshme.');
       if(rows.some(x=>(x.a===a&&x.b===b)||(x.a===b&&x.b===a)))throw Error('Ky çift ekziston.');
       rows.unshift({a,b,color:true,title:title.value.trim()});drawRows();title.value='';options.forEach(x=>{x.value='';x.onchange()});
     });
     button(bar,'Rikthe shembujt e arkivit',()=>{
       for(const row of api.seed)if(!rows.some(x=>x.a===row.a&&x.b===row.b))rows.push(row);
       drawRows();
     });
     button(bar,'Ruaj krahasimet',async()=>{
       const old=V.DB.settings.photoPairs;
       V.DB.settings.photoPairs=rows.slice();
       try{await V.saveDB()}catch(e){V.DB.settings.photoPairs=old;throw e}
       api.render();V.toast('U ruajtën krahasimet në këtë pajisje.');
     });
     drawRows();
   }
   for(const [title,run] of [['Biblioteka mediatike',media],['Bardhezi / Me ngjyra',comparisonEditor],['Kopjet dhe historiku',versions]]){
     const b=button(nav,title,()=>{
       for(const child of nav.children)child.setAttribute('aria-pressed',String(child===b));
       return run();
     });
   }
   (openHistory?nav.lastElementChild:nav.firstElementChild).click();
 }
 window.VKCare=Object.assign(dashboard,{beforeSave,restoreLegacy});
})();
