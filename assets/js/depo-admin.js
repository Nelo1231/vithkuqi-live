/* Ruajtja private përdor vetëm API-n e autentifikuar. Adresa live nuk shërben dokumente private. */
(() => {
  'use strict';
  const endpoint = 'https://api.github.com/repos/Nelo1231/vithkuqi-privat';
  const clone = value => JSON.parse(JSON.stringify(value));
  function create(token, publicApi, toB64, fromB64, canWrite=async()=>true) {
    let single=false, live={}, notes={}, state, aux, forumSha, saved, pending = Promise.resolve();
    const previous = new Map();
    const request = async (path, payload, method='POST', probe=false) => {
      if(payload&&!probe&&!(await canWrite()))throw Error('Sesioni i administratorit është mbyllur.');
      const r=await fetch(endpoint+path,{
        method:payload?method:'GET',cache:'no-store',credentials:'omit',redirect:'error',
        headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json',
          ...(payload?{'Content-Type':'application/json'}:{})},
        body:payload?JSON.stringify(payload):undefined
      }).catch(()=>{throw Object.assign(Error('Nuk ka lidhje me GitHub.'),{status:0})});
      if(r.status===401||r.status>=500)throw Object.assign(Error('GitHub '+r.status),{status:r.status});
      if(!r.ok)throw Object.assign(Error([409,422].includes(r.status)?
        'Ka ndryshime në server. Rifresko panelin përpara se të shkruash përsëri.':
        'Depoja private nuk u hap ('+r.status+'). Kontrollo lejen Contents për vithkuqi-privat, ose rifresko panelin për të vazhduar vetëm me faqen live.'),{denied:[403,404].includes(r.status)});
      return r.json();
    };
    async function check(){
      const repo=await request('');
      if(!repo.private||repo.full_name.toLowerCase()!=='nelo1231/vithkuqi-privat'||!repo.permissions?.push)
        throw Object.assign(Error('Ruajtja u ndal. Kërkohet depo private me leje shkrimi.'),{denied:true});
    }
    async function read(path){
      const file=await request('/contents/'+path);
      const obj=file.encoding==='base64'?file:await request('/git/blobs/'+file.sha);
      return {sha:file.sha,value:JSON.parse(fromB64(obj.content))};
    }
    // Arkivi lidhet vetë kur e lejon tokeni. Kur jo, paneli punon vetëm me live dhe nuk ndal asgjë.
    async function load(db,head,local=false){
      single=false;notes={};
      try{
        await check();
        // Një token që vetëm lexon e sheh arkivin, por refuzohet te shkrimi. Ky blob është gjithmonë i njëjti dhe nuk hyn në asnjë commit.
        await request('/git/blobs',{content:'\n',encoding:'utf-8'},'POST',true).catch(err=>{if(err.denied||err.status!==undefined)throw err;});
      }catch(err){if(!err.denied)throw err;single=true;}
      const forum=single?{value:{version:1,threads:db.forum||[]}}:await read('forumi.json');
      if(forum.value.version!==1||!Array.isArray(forum.value.threads))throw Error('Formati i forumit nuk njihet.');
      const ref=single?'':db._vault;
      if(ref&&!/^[a-f0-9-]{36}$/.test(ref))throw Error('Referencë arkivi e pavlefshme.');
      state=ref?(await read('arkivi/'+ref+'.json')).value:{files:{},secret:null};
      state.originals ||= {};
      const sources=await Promise.all(['postime','materiale','evetari'].map(async name=>{
        const f=await publicApi('/contents/data/'+name+'.json?ref='+head);
        if(!f?.sha)throw Error('Mungon koleksioni '+name);
        const content=f.encoding==='base64'?f.content:(await publicApi('/git/blobs/'+f.sha)).content;
        if(!content)throw Error('Nuk u lexua koleksioni '+name);
        return [name,JSON.parse(fromB64(content))];
      }));
      aux=Object.fromEntries(sources);
      if(single){
        const f=await publicApi('/contents/assets/js/data.js?ref='+head),body=f?.sha&&await publicApi('/git/blobs/'+f.sha);
        if(!body?.content)throw Error('Nuk u lexua data.js.');
        const text=fromB64(body.content);
        live=JSON.parse(text.slice(text.indexOf('window.VK_DATA =')+16).trim().replace(/;\s*$/,''));
      }
      if(state.secret)window.VKSplit.restore(db,aux,clone(state.secret));
      for(const row of db.materials||[]){
        const sha=state.originals[row.id];
        if(/^[a-f0-9]{40}$/.test(sha||''))row.pdf='privatepdf:'+sha;
      }
      forumSha=forum.sha;
      saved=JSON.stringify(forum.value.threads);
      if(local && forum.value.threads.length && JSON.stringify(db.forum)!==saved)
        throw Error('Forumi ka ndryshime private. Vazhdo nga paneli i faqes live.');
      if(!local)db.forum=forum.value.threads;
      for(const row of db.materials||[])if(row.pdf&&Object.hasOwn(state.files,row.pdf))previous.set('material:'+row.id,row.pdf);
      for(const row of db.books||[])if(row.pdf&&row.pdf===row.link&&Object.hasOwn(state.files,row.pdf))previous.set(row.id,row.pdf);
      return aux.postime;
    }
    function saveForum(rows){
      const text=JSON.stringify(rows||[]);
      const task=pending.catch(()=>{}).then(async()=>{
        if(text===saved)return;
        if(single)throw Error('Temat e forumit ruhen te arkivi privat, që ky token nuk e hap.');
        await check();
        const result=await request('/contents/forumi.json',{
          message:'Ruaj temat dhe përgjigjet e forumit',sha:forumSha,
          content:toB64('{"version":1,"threads":'+text+'}')
        },'PUT');
        forumSha=result.content.sha;saved=text;
      });
      pending=task;
      return task;
    }
    // Kopja për faqen publike. Me arkiv: pa asnjë zë të fshehur. Pa arkiv: zërat live mbeten në vend, të rinjtë në pajisje.
    function copy(source,publicCopy){
      if(!single){notes={};return publicCopy(source);}
      const {db,...rest}=window.VKSplit.inPlace(source,live,aux.postime,publicCopy);
      notes={...rest,pdf:(source.materials||[]).filter(m=>/^(?:idb:|data:application\/pdf)/.test(m.pdf||'')).map(m=>m.title||m.id)};
      return db;
    }
    async function stage(source,db,head,add,remove,say,readLocal){
      if(single)return ()=>{live=clone(db);};
      await check();
      await saveForum(source.forum);
      const {secret,paths,shared,aux:clean}=window.VKSplit.split(source,db,clone(aux));
      notes={shared}; // e përdor edhe një zë publik: skedari mbetet te faqja, zëri fshihet
      if(secret.rows)delete secret.rows.forum; // forumi.json ka kontrollin e vet të versionit.
      const tree=await publicApi('/git/trees/'+head.tree.sha+'?recursive=1');
      if(!tree||tree.truncated)throw Error('Lista e skedarëve nuk u lexua e plotë.');
      const blobs=new Map(tree.tree.filter(x=>x.type==='blob').map(x=>[x.path,x.sha]));
      const wanted=new Set(paths), files={}, changes=[];
      // Kopjet e vogla të një fotoje (assets/foto, tabela data/fotot.js) fshihen dhe kthehen bashkë me origjinalin.
      const copies=new Map();
      for(const [src,[,,name,widths]] of Object.entries(window.VKFotoTabela||{}))for(const w of name?widths:[]){
        const copy='assets/foto/'+name+'-'+w+'.webp';copies.set(copy,src);
        if(wanted.has(src))wanted.add(copy);
      }
      const valid=path=>/^assets\/(?:atlas\/kuader-[\w-]{11}|foto\/[\w-]+)\.webp$/.test(path)||/^(?:assets\/uploads|media|materiale)\/[^?#\\]+[.](?:png|jpe?g|gif|webp|avif|webm|mp4|mov|m4a|mp3|wav|ogg|oga|aac|flac|pdf)$/i.test(path)&&!path.split('/').some(x=>!x||x==='..'||x==='.');
      const entry=(path,sha)=>({path,sha,mode:'100644',type:'blob'});
      const active=JSON.stringify([db,clean]);
      for(const [path,sha] of Object.entries(state.files)){
        if(!valid(path)||!/^[a-f0-9]{40}$/.test(sha))throw Error('Rrugë arkivi e pavlefshme.');
        if(wanted.has(path)){files[path]=sha;continue;}
        const home=copies.get(path)||path, preview=home.match(/^(?:media\/mini\/|assets\/atlas\/kuader-)([\w-]{11})\.webp$/);
        if(!active.includes(JSON.stringify(home))&&!(preview&&clean.postime.some(o=>o.id===preview[1])))continue;
        if(blobs.has(path)&&blobs.get(path)!==sha)throw Error('Skedari është zëvendësuar ndërkohë. '+path);
        if(!blobs.has(path)){
          say('Po rikthehet '+path);
          const media=await request('/git/blobs/'+sha);
          await add(path,media.content.replace(/\s/g,''),'base64');
        }
      }
      for(const path of wanted){
        if(!valid(path))throw Error('Skedar i pambështetur për fshehje. '+path);
        if(!blobs.has(path))continue;
        const sha=blobs.get(path);
        say('Po ruhet privatisht '+path);
        if(files[path]!==sha){
          const raw=await publicApi('/git/blobs/'+sha);
          if(!raw?.content)throw Error('Nuk u lexua skedari '+path);
          const copy=await request('/git/blobs',{content:raw.content.replace(/\s/g,''),encoding:'base64'});
          if(copy.sha!==sha)throw Error('Kopja private nuk përputhet.');
          changes.push(entry('skedare/'+sha,sha));
          files[path]=sha;
        }
        remove(path);
      }
      // PDF-të e mëdha ruhen si blob-e individuale në depon private,
      // jo brenda një JSON-i të përbashkët që do të kalonte kufirin e GitHub.
      const originals={};
      for(const row of source.materials||[]){
        if(!row.id||row.private||row.draft)continue;
        const value=row.pdf||'';
        let sha=state.originals?.[row.id];
        if(value.startsWith('idb:')||value.startsWith('data:application/pdf;')){
          say('Po arkivohet origjinali: '+(row.title||row.id));
          const url=value.startsWith('idb:')?await readLocal(value.slice(4)):value;
          if(!/^data:application\/pdf;base64,JVBERi0/.test(url))throw Error('PDF origjinal i pavlefshëm.');
          const result=await request('/git/blobs',{content:url.slice(url.indexOf(',')+1),encoding:'base64'});
          sha=result.sha;
          if(!/^[a-f0-9]{40}$/.test(sha))throw Error('Origjinali nuk u verifikua.');
          changes.push(entry('skedare/'+sha,sha));
        }else if(value.startsWith('privatepdf:')&&value!=='privatepdf:'+sha){
          throw Error('Referenca e PDF-së private nuk njihet.');
        }
        if(sha&&(/^(?:privatepdf:|idb:|data:application\/pdf;)/.test(value)||!value)){
          originals[row.id]=sha;
          const hiddenRow=secret.rows.materials?.find(x=>x.id===row.id);
          if(hiddenRow)hiddenRow.pdf='privatepdf:'+sha;
        }
      }
      const embed=async obj=>{
        for(const [key,item] of Object.entries(obj)){
          if(typeof item==='string'&&item.startsWith('idb:'))obj[key]=await readLocal(item.slice(4));
          else if(item&&typeof item==='object')await embed(item);
        }
      };
      await embed(secret);
      const pack={files,secret,originals};
      const content=JSON.stringify(pack,(key,v)=>{
        if(/^(?:adminHash|recoveryHash|password|token|accessToken|apiKey|privateKey|__proto__|constructor|prototype)$/i.test(key))return;
        if(typeof v==='string'&&v.startsWith('idb:'))throw Error('Ngarko skedarin e fshehur nga skedari origjinal përpara sinkronizimit.');
        return v;
      });
      if(new Blob([content]).size>90*1024*1024)throw Error('Arkivi privat i këtij botimi tejkalon 90 MB. Ndaje në materiale më të vogla.');
      if(content!==JSON.stringify(state)){
        const ref=crypto.randomUUID();
        const main=await request('/git/ref/heads/main');
        const parent=await request('/git/commits/'+main.object.sha);
        const json=await request('/git/blobs',{content,encoding:'utf-8'});
        changes.push(entry('arkivi/'+ref+'.json',json.sha));
        const root=await request('/git/trees',{base_tree:parent.tree.sha,tree:changes});
        const commit=await request('/git/commits',{message:'Ruaj versionin privat të arkivit',parents:[main.object.sha],tree:root.sha});
        await request('/git/refs/heads/main',{sha:commit.sha,force:false},'PATCH');
        db._vault=ref;
      }
      for(const [name,data] of Object.entries(clean)){
        await add('data/'+name+'.json',JSON.stringify(data),'utf-8');
      }
      await add('data/pamje-lokale.js','window.vkLocalData = '+JSON.stringify(clean)+';\n','utf-8');
      // PDF-ja që tani është në arkiv nuk ngarkohet më në botimin tjetër.
      return ()=>{state=pack;source._vault=db._vault;return originals;};
    }
    async function original(ref){
      const sha=ref.replace(/^privatepdf:/,'');
      if(single||!(await canWrite())||!Object.values(state.originals||{}).includes(sha))throw Error('PDF-ja private nuk është e disponueshme.');
      const data=await request('/git/blobs/'+sha);
      const raw=atob(data.content.replace(/\s/g,''));
      return new Blob([Uint8Array.from(raw,c=>c.charCodeAt(0))],{type:'application/pdf'});
    }
    return {load,saveForum,copy,stage,original,refill:db=>window.VKSplit.refill(db,state.secret),get single(){return single;},get notes(){return notes;},knownScan:(id,path)=>previous.get(id)===path};
  }
  window.VKDepot={create};
})();

/* Drafti i nisur mbi një version më të vjetër bashkohet zë për zë me versionin e ri live.
   "Shenjat" janë përmbledhja e çdo zëri kur nisi redaktimi: tregojnë kush e ndryshoi, pa ruajtur një kopje të dytë. */
window.VKMerge=(()=>{
  'use strict';
  const skip=/^(?:_.*|forum)$/, SEP='\u0001', deep=key=>key==='ig'?2:1;
  function mark(value){
    const text=JSON.stringify(value)??'';
    let a=0xdeadbeef,b=0x41c6ce57;
    for(let i=0;i<text.length;i++){const c=text.charCodeAt(i);a=Math.imul(a^c,2654435761);b=Math.imul(b^c,1597334677);}
    a=Math.imul(a^a>>>16,2246822507)^Math.imul(b^b>>>13,3266489909);b=Math.imul(b^b>>>16,2246822507)^Math.imul(a^a>>>13,3266489909);
    return (4294967296*(2097151&b)+(a>>>0)).toString(36);
  }
  // Një listë ndahet sipas id-ve (ose vlerave të shkurtra), një objekt sipas çelësave. Çdo gjë tjetër merret e plotë.
  function parts(value){
    if(Array.isArray(value)){
      const keys=value.map(x=>x&&typeof x==='object'?x.id:typeof x==='string'?x:null);
      return keys.every(k=>typeof k==='string'&&k)&&new Set(keys).size===keys.length?new Map(value.map((x,i)=>[keys[i],x])):null;
    }
    return value&&typeof value==='object'?new Map(Object.entries(value)):null;
  }
  function marks(db){
    const out={};
    const walk=(value,at,depth)=>{
      const rows=depth>0&&parts(value);
      if(!rows){out[at]=mark(value);return;}
      out[at]='';for(const [key,row] of rows)walk(row,at+SEP+key,depth-1);
    };
    for(const [key,value] of Object.entries(db))if(!skip.test(key))walk(value,key,deep(key));
    return out;
  }
  // keep: 'mine' ose 'live' për zërat që i ndryshuan të dyja palët.
  function merge(mine,live,base,keep='mine'){
    const changed=[],clashes=[];
    const name=(row,at)=>row?.title||row?.name||row?.customTitle||at.split(SEP).slice(-1)[0];
    function pick(m,t,at,depth){
      const a=depth>0?parts(m):null,b=depth>0?parts(t):null;
      if((a||m===undefined)&&(b||t===undefined)&&(a||b)&&(!a||!b||Array.isArray(m)===Array.isArray(t))){
        const list=Array.isArray(m??t),out=[];
        for(const key of new Set([...(b?.keys()||[]),...(a?.keys()||[])])){
          const value=pick(a?.get(key),b?.get(key),at+SEP+key,depth-1);
          if(value!==undefined)out.push([key,value]);
        }
        return list?out.map(([,value])=>value):Object.fromEntries(out);
      }
      const was=Object.hasOwn(base,at),mine=m===undefined?was:!was||mark(m)!==base[at],theirs=t===undefined?was:!was||mark(t)!==base[at];
      if(!mine||m!==undefined&&t!==undefined&&mark(m)===mark(t)||m===undefined&&t===undefined)return t;
      const row={at,name:String(name(m??t,at)).slice(0,80)};
      changed.push(row);
      if(!theirs)return m;
      clashes.push(row);
      return keep==='mine'?m:t;
    }
    const db={...live};
    for(const key of new Set([...Object.keys(live),...Object.keys(mine)])){
      if(skip.test(key))continue;
      const value=pick(mine[key],live[key],key,deep(key));
      if(value===undefined)delete db[key];else db[key]=value;
    }
    return {db,changed,clashes};
  }
  return {marks,merge};
})();
