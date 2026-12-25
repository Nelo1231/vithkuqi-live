/* Hyrja e adminit në pajisjen e tij: tokeni nuk ruhet asnjëherë i hapur. */
(()=>{
 'use strict';
 const STORE='keys', DB='vk-admin-vault-v1', RECORD='credential', DEVICE='device';
 const bytes=(n)=>crypto.getRandomValues(new Uint8Array(n)), enc=new TextEncoder(), dec=new TextDecoder();
 function db(){
  return new Promise((resolve,reject)=>{
   const req=indexedDB.open(DB,1);
   req.onupgradeneeded=()=>req.result.createObjectStore(STORE);
   req.onerror=()=>reject(Error('Ruajtja e sigurt nuk është e disponueshme në këtë shfletues.'));
   req.onsuccess=()=>resolve(req.result);
  });
 }
 async function use(method,key,value){
  const d=await db();
  return new Promise((resolve,reject)=>{
   const tx=d.transaction(STORE,method==='get'?'readonly':'readwrite'), s=tx.objectStore(STORE);
   const r=method==='get'?s.get(key):method==='add'?s.add(value,key):method==='delete'?s.delete(key):s.put(value,key);
   tx.oncomplete=()=>{d.close();resolve(r.result)};
   tx.onerror=tx.onabort=()=>{d.close();reject(tx.error||r.error||Error('Ruajtja dështoi.'))};
  });
 }
 async function device(create=false){
  let key=await use('get',DEVICE);
  if(!key&&create){
   const candidate=await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt']);
   try{await use('add',DEVICE,candidate);key=candidate}catch{key=await use('get',DEVICE)}
  }
  if(!key)throw Error('Kjo pajisje nuk ka çelësin e ruajtur.');
  return key;
 }
 const context=()=>enc.encode('Vithkuqi-admin:'+location.origin);
 function validPin(pin){return /^[0-9]{6}$/.test(pin)}
 async function derive(pin,salt){
  if(!validPin(pin))throw Error('Kodi duhet të ketë 6 shifra.');
  const material=await crypto.subtle.importKey('raw',enc.encode(pin),'PBKDF2',false,['deriveKey']);
  return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:600000,hash:'SHA-256'},material,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
 }
 async function seal(payload,pin,key){
  const salt=bytes(16), iv=bytes(12), wrap=bytes(12), pinKey=await derive(pin,salt), additionalData=context();
  const inner=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData},pinKey,enc.encode(JSON.stringify(payload)));
  const blob=await crypto.subtle.encrypt({name:'AES-GCM',iv:wrap,additionalData},key,inner);
  return {v:1,salt,iv,wrap,blob};
 }
 async function unseal(record,pin,key){
  if(record?.v!==1)throw Error('Hyrja e ruajtur nuk është e vlefshme.');
  const additionalData=context(), inner=await crypto.subtle.decrypt({name:'AES-GCM',iv:record.wrap,additionalData},key,record.blob);
  const pinKey=await derive(pin,record.salt), text=await crypto.subtle.decrypt({name:'AES-GCM',iv:record.iv,additionalData},pinKey,inner);
  return JSON.parse(dec.decode(text));
 }
 const SESSION='active-session', DRAFT='draft-v1:',FORMS='forms-v1';
 const draftKey=stamp=>{if(!/^[0-9a-f]{40}(?::[0-9a-f]{40}){3}$/.test(stamp))throw Error('Version i pavlefshëm i draftit.');return DRAFT+stamp};
 const draftAAD=stamp=>enc.encode('Vithkuqi-admin:draft:'+location.origin+':'+stamp);
 async function draftWrite(sid,key,value){
  const d=await db();
  return new Promise((resolve,reject)=>{
   const tx=d.transaction(STORE,'readwrite'),s=tx.objectStore(STORE),r=s.get(SESSION);
   r.onsuccess=()=>{if(r.result?.sid!==sid){tx.abort();return;}if(value===null)s.delete(key);else s.put(value,key)};
   tx.oncomplete=()=>{d.close();resolve()};
   tx.onerror=tx.onabort=()=>{d.close();reject(Error('Sesioni ose ruajtja e draftit nuk është e vlefshme.'))};
  });
 }
 const sessionAAD=()=>enc.encode('Vithkuqi-admin:active-session:'+location.origin);
 const signalKey='vk_admin_session_event';
 const events=typeof BroadcastChannel==='function'?new BroadcastChannel('vk-admin-session'):null;
 function notify(){
  events?.postMessage('change');
  try{localStorage.setItem(signalKey,crypto.randomUUID())}catch{}
 }
 async function readSession(){
  const record=await use('get',SESSION);
  if(!record)return null;
  try{
   const raw=await crypto.subtle.decrypt({name:'AES-GCM',iv:record.iv,additionalData:sessionAAD()},await device(),record.blob);
   const value=JSON.parse(dec.decode(raw));
   if(!value.token||!value.sid||value.sid!==record.sid)throw Error();
   return value;
  }catch{return null;}
 }
 async function beginSession({token,privateArchive}){
  if(!token)throw Error('Mungon çelësi i publikimit.');
  const sid=crypto.randomUUID(),iv=bytes(12);
  const blob=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:sessionAAD()},await device(true),
   enc.encode(JSON.stringify({sid,token,privateArchive:!!privateArchive})));
  await use('put',SESSION,{v:1,sid,iv,blob});notify();return sid;
 }
 const identity=s=>String(s||'').trim().normalize('NFC');
 window.VKAdminVault={
  beginSession,
  resumeSession:readSession,
  async isCurrent(sid){return !!sid&&(await use('get',SESSION))?.sid===sid;},
  async endSession(){await use('delete',SESSION);notify();},
  async sessionAuthorized(){
   const value=await readSession();
   if(!value)return false;
   try{
    const response=await fetch('https://api.github.com/repos/Nelo1231/vithkuqi-live',{
      cache:'no-store',credentials:'omit',redirect:'error',
      headers:{Accept:'application/vnd.github+json',Authorization:'Bearer '+value.token}});
    if(!response.ok)return false;
    const repo=await response.json();
    return !!(repo.permissions?.push&&repo.full_name?.toLowerCase()==='nelo1231/vithkuqi-live'&&(await use('get',SESSION))?.sid===value.sid);
   }catch{return false;}
  },
  watchSession(callback){
   const changed=()=>callback();
   const storage=e=>{if(e.key===signalKey)changed()};
   events?.addEventListener('message',changed);
   addEventListener('storage',storage);
   addEventListener('pageshow',changed);
   return ()=>{events?.removeEventListener('message',changed);removeEventListener('storage',storage);removeEventListener('pageshow',changed);};
  },
  async saveDraft(sid,stamp,value){
   const key=draftKey(stamp),iv=bytes(12);
   const blob=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:draftAAD(stamp)},await device(),enc.encode(JSON.stringify(value)));
   await draftWrite(sid,key,{v:1,iv,blob,at:Date.now()});
  },
  async readDraft(sid,stamp){
   if(!await this.isCurrent(sid))return null;
   const value=await use('get',draftKey(stamp));if(!value)return null;
   const raw=await crypto.subtle.decrypt({name:'AES-GCM',iv:value.iv,additionalData:draftAAD(stamp)},await device(),value.blob);
   return await this.isCurrent(sid)?JSON.parse(dec.decode(raw)):null;
  },
  async clearDraft(sid,stamp){await draftWrite(sid,draftKey(stamp),null);},
  // Drafti më i ri i një versioni tjetër të faqes: bashkohet, nuk hidhet.
  async olderDraft(sid,stamp){
   if(!await this.isCurrent(sid))return null;
   let best=null;
   for(const key of await this.draftKeys(stamp)){const row=await use('get',key);if(row&&(!best||(row.at||0)>=best.at))best={stamp:key.slice(DRAFT.length),at:row.at||0};}
   return best&&{...best,value:await this.readDraft(sid,best.stamp)};
  },
  // Tekstet e shkruara në formularë, para "Ruaj". Një regjistër i vetëm, i enkriptuar me çelësin e pajisjes.
  async saveForms(sid,value){
   const iv=bytes(12);
   const blob=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:draftAAD(FORMS)},await device(),enc.encode(JSON.stringify(value)));
   await draftWrite(sid,FORMS,value.length?{v:1,iv,blob}:null);
  },
  async readForms(sid){
   if(!await this.isCurrent(sid))return [];
   const value=await use('get',FORMS);if(!value)return [];
   return JSON.parse(dec.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:value.iv,additionalData:draftAAD(FORMS)},await device(),value.blob)));
  },
  async draftKeys(stamp){
   const d=await db(),keys=await new Promise((resolve,reject)=>{
    const tx=d.transaction(STORE,'readonly'),r=tx.objectStore(STORE).getAllKeys();
    tx.oncomplete=()=>{d.close();resolve(r.result)};
    tx.onerror=tx.onabort=()=>{d.close();reject(tx.error)};
   });
   return keys.filter(key=>typeof key==='string'&&key.startsWith(DRAFT)&&key!==draftKey(stamp));
  },
  async exists(){return !!await use('get',RECORD)},
  async save({token,first,last,pin,privateArchive}){
   if(!token||identity(first)!=='Minuel'||identity(last)!=='Çollaku')throw Error('Emri ose mbiemri nuk përputhen.');
   const record=await seal({token,first:identity(first),last:identity(last),privateArchive:!!privateArchive},pin,await device(true));
   await use('put',RECORD,record);
  },
  async unlock(first,last,pin){
   try{
    const record=await use('get',RECORD), p=await unseal(record,pin,await device());
    if(identity(first)!==p.first||identity(last)!==p.last||!p.token)throw Error();
    return p;
   }catch{throw Error('Emri, mbiemri ose kodi nuk përputhen.')}
  }
 };
})();
