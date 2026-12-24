/* Ndarja bëhet para krijimit të commit-it publik. Kopja e fshehur ruhet veçmas. */
(() => {
  'use strict';
  const clone = o => JSON.parse(JSON.stringify(o));
  const listed = v => Array.isArray(v) ? v : [];
  const teaser = new Set(['daily','music','articles','books','forum','news','media']);
  const hidden = o => o?.visibility === 'Fshehur' || o?.visibility === 'Së shpejti';
  const local = o => o?.private || o?.draft;
  const soon = o => o?.visibility === 'Së shpejti' && (!o.publishAt || Date.parse(o.publishAt) <= Date.now());
  const blocked = key => ['__proto__','prototype','constructor'].includes(key);
  // Anëtarët e familjes, shënimet dhe çelësat e pajisjes nuk hyjnë në kopjen e serverit.
  function archive(row) {
    return JSON.parse(JSON.stringify(row,(k,v)=>{
      if (blocked(k) || /^(?:adminHash|recoveryHash|password|token|accessToken|apiKey|privateKey)$/i.test(k)) return;
      if (v && typeof v==='object' && local(v) && !hidden(v)) return;
      return Array.isArray(v) ? v.filter(o=>!local(o)||hidden(o)) : v;
    }));
  }
  const protectedPaths = /^(?:assets\/uploads|media|materiale)\/(?:[\p{L}\p{N}_@-]+\/)*[\p{L}\p{N}_@-][\p{L}\p{N}_. @()-]*\.(?:pdf|webp|png|jpe?g|gif|avif|mp4|mov|webm|mp3|m4a|wav|ogg|oga|aac|flac)$/iu;
  function files(tree, set = new Set()) {
    if (typeof tree === 'string') {
      const path = tree.split(/[?#]/,1)[0].replace(/^\.\//,'');
      if (protectedPaths.test(path) && !path.includes('..')) set.add(path);
    } else if (tree && typeof tree === 'object') {
      for (const value of Object.values(tree)) files(value,set);
    }
    return set;
  }
  // Edicionet e para ishin të publikuara në pjesë. Fshih edhe ato kopje.
  function oldScans(ids, set) {
    if (ids.includes('b-dine1908-1')) {
      for (let n=1;n<=886;n+=100) {
        set.add('assets/uploads/valet-e-detit-1908-'+String(n).padStart(3,'0')+'-'+Math.min(886,n+99)+'.pdf');
      }
      set.add('assets/uploads/valet-e-detit-1908.jpg');
    }
    if (ids.includes('b-grameno1909')) {
      for (const ext of ['pdf','webp']) set.add('assets/uploads/varri-i-pagezimit-1909.'+ext);
    }
  }
  function split(source, db, aux) {
    const withheld = {}, secret = {rows:{},aux:{postime:[],materiale:[]},ig:{custom:[],ov:{}}};
    const clean = {postime:[],materiale:[],evetari:aux.evetari || {}};
    const sections = {news:'lajme',media:'lajme',books:'artikuj',articles:'artikuj',churches:'kishat',
      materials:'materiale',figures:'figurat',daily:'sot',music:'muzika',words:'fjalori',diaspora:'diaspora',events:'koha',
      investments:'investime',ledger:'investime',promos:'promovim'};
    const restricted = id => ['Fshehur','Së shpejti'].includes(source.settings?.['section_'+id]);
    const closed = col => col==='forum' ? source.settings?.forumStatus!=='Publikuar' :
      (col==='museum' || col==='museumRooms') ? (source.settings?.museumStatus || 'Publikuar')!=='Publikuar' :
      Object.hasOwn(sections,col) && restricted(sections[col]);
    for (const [col,rows] of Object.entries(source)) {
      if (!Array.isArray(rows) || (!Array.isArray(db[col]) && !closed(col)) || blocked(col)) continue;
      if (closed(col) && Object.hasOwn(sections,col) && rows.some(o=>!o?.id || local(o)))
        throw Error('Kontrollo skedat lokale ose pa identifikues përpara fshehjes së seksionit '+col);
      const remove = rows.filter(o=>o?.id && (hidden(o)||closed(col)));
      if (!remove.length) continue;
      const ids = new Set(remove.map(o=>o.id));
      const saved = remove.filter(o=>!local(o)||hidden(o));
      db[col] = closed(col) ? [] : db[col].filter(o=>!ids.has(o?.id));
      if (!saved.length) continue;
      secret.rows[col] = archive(saved);
      withheld[col] = [...new Set(saved.map(o=>o.id))];
      if (teaser.has(col) && !closed(col)) {
        for (const o of saved) if (!local(o) && soon(o)) {
          db[col].push({id:o.id,title:o.title || '',visibility:'Së shpejti'});
        }
      }
    }
    const hiddenMaterials = new Set(withheld.materials || []);
    const localMaterials = new Set(listed(source.materials).filter(o=>local(o)&&!hidden(o)).map(o=>o.id));
    for (const o of listed(aux.materiale)) {
      if ((local(o) && !hidden(o)) || localMaterials.has(o.id)) continue;
      if (hiddenMaterials.has(o.id)) secret.aux.materiale.push(archive(o));
      else if (!hidden(o)) clean.materiale.push(o);
    }
    if (withheld.books?.includes('b1') || listed(source.books).some(o=>o.id==='b1'&&local(o))) {
      if (withheld.books?.includes('b1') && aux.evetari && !local(aux.evetari)) secret.aux.evetari = archive(aux.evetari);
      clean.evetari = {};
    }
    const ig = source.ig || {}, removed = new Set(listed(ig.del));
    const gone = new Set(listed(db.ig?.del)), redacted = new Set();
    const raw = new Map([...listed(aux.postime),...listed(ig.custom)].map(o=>[o.id,o]));
    for (const id of new Set([...raw.keys(), ...Object.keys(ig.ov || {})])) {
      if (!id || blocked(id) || removed.has(id)) continue;
      const p = raw.get(id), o = ig.ov?.[id], current = o?.visibility ? o : p;
      if ((!hidden(current) && !restricted('lajme')) || (local(p)&&!hidden(p))) continue;
      redacted.add(id);
      gone.add(id);
      if (o && (!local(o)||hidden(o))) secret.ig.ov[id] = archive(o);
    }
    for (const p of listed(aux.postime)) {
      if (redacted.has(p.id) && (!local(p)||hidden(p))) secret.aux.postime.push(archive(p));
      else if (!removed.has(p.id) && !gone.has(p.id) && !local(p) && p.imja!==false &&
        (!p.prit || ig.ok?.includes(p.id))) clean.postime.push(p);
    }
    if (redacted.size) {
      withheld.posts = [...redacted];
      secret.ig.custom = archive(listed(ig.custom).filter(o=>redacted.has(o.id)));
      const out = db.ig ||= {};
      out.custom = listed(out.custom).filter(o=>!redacted.has(o.id));
      for (const id of redacted) {
        if (out.ov) delete out.ov[id];
        const p = raw.get(id), o = ig.ov?.[id];
        if (!restricted('lajme') && p && !local(p) && !local(o) && !p.prit && soon(o?.visibility ? o : p)) {
          gone.delete(id);
          out.custom.push({id,imja:true,customTitle:o?.customTitle || p.customTitle || 'Kronikë',visibility:'Së shpejti'});
        }
      }
      out.del = [...gone].sort();
    }
    db._withheld = withheld;
    // Faqja e shtatë e Ëvetarit përdorej edhe si kopertinë e artikullit.
    // Kur fshihet libri, mos e lër të shkarkueshme përmes kopertinës.
    if (withheld.books?.includes('b1')) {
      const article=db.articles?.find(o=>o.id==='a1');
      if(article?.cover==='materiale/evetari/f-07.webp'){
        secret.articleCover=article.cover;article.cover='';
      }
    }
    const privateFiles=files(secret);
    for(const id of redacted)if(/^[A-Za-z0-9_-]{11}$/.test(id)){
      privateFiles.add('media/mini/'+id+'.webp');
      if(['C_kLTjxsdn8','DCBWN0TueSj','DOAd95yCAvl'].includes(id))privateFiles.add('assets/atlas/kuader-'+id+'.webp');
    }
    // The same photograph can illustrate a biography and a neighbourhood.
    // Keep just the removed references and their original order in the vault.
    const detach=(row,kind,id)=>{
      if(!Array.isArray(row?.photos))return;
      row.photos=row.photos.filter((photo,index)=>{
        if(!privateFiles.has(photo?.src))return true;
        (secret.references ||= []).push({kind,id,index,photo:archive(photo)});
        return false;
      });
    };
    for(const person of listed(db.figures))detach(person,'figure',person.id);
    for(const [id,q] of Object.entries(db.quarters||{}))detach(q,'quarter',id);
    const publicFiles=files([db,clean]);
    oldScans(withheld.books || [], privateFiles);
    const paths = [], shared = [];
    for (const path of privateFiles) (publicFiles.has(path) ? shared : paths).push(path);
    return {withheld,aux:clean,secret,paths:paths.sort(),shared:shared.sort()};
  }
  function merge(list, saved) {
    const rows = new Map(listed(list).map(o=>[o.id,o]));
    for (const o of listed(saved)) rows.set(o.id,clone(o));
    return [...rows.values()];
  }
  function restore(source,aux,secret) {
    if (!secret) return;
    for(const ref of listed(secret.references)){
      if(blocked(ref.id))continue;
      const row=ref.kind==='figure'?listed(source.figures).find(o=>o.id===ref.id):source.quarters?.[ref.id];
      if(row&&Array.isArray(row.photos)&&!row.photos.some(p=>p.src===ref.photo.src))
        row.photos.splice(ref.index,0,clone(ref.photo));
    }
    if(secret.articleCover){
      const article=source.articles?.find(o=>o.id==='a1');
      if(article&&!article.cover)article.cover=secret.articleCover;
    }
    for (const [col,rows] of Object.entries(secret.rows || {})) {
      if (!blocked(col) && Array.isArray(rows)) source[col] = merge(source[col],rows);
    }
    for (const key of ['postime','materiale']) aux[key] = merge(aux[key],secret.aux?.[key]);
    if (secret.aux?.evetari) aux.evetari = clone(secret.aux.evetari);
    const ids = new Set([...Object.keys(secret.ig?.ov || {}), ...listed(secret.aux?.postime).map(o=>o.id),
      ...listed(secret.ig?.custom).map(o=>o.id)]);
    if (ids.size) {
      const ig = source.ig ||= {};
      ig.del = listed(ig.del).filter(id=>!ids.has(id));
      ig.ov = {...ig.ov,...clone(secret.ig?.ov || {})};
      ig.custom = merge(listed(ig.custom).filter(o=>!ids.has(o.id)),secret.ig?.custom);
    }
  }
  window.VKSplit = {split,restore};
})();
