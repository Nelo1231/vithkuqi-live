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
 const identity=s=>String(s||'').trim().normalize('NFC');
 window.VKAdminVault={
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
