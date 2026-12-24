import {posts,externalVisit,excludedVisitIds} from './instagram.mjs';
const origin='https://vithkuqi.com';
const sections={daily:'sot',music:'muzika',articles:'artikuj',books:'artikuj',news:'lajme',materials:'materiale',figures:'figurat',media:'lajme',post:'lajme'};
const types={p:'post',l:'news',a:'articles',f:'figures',d:'daily',m:'music',b:'books',dok:'materials',v:'media'};
const canonicalPrefixes={post:'postime',news:'lajme',articles:'artikuj',figures:'figurat',daily:'sot',music:'muzika',books:'libra',materials:'dokumente',media:'video'};
  const prefixes=canonicalPrefixes;
  Object.assign(types,Object.fromEntries(Object.entries(prefixes).map(([kind,prefix])=>[prefix,kind])));
const valid=id=>typeof id==='string'&&id.length>0&&id.length<=160&&id!=='.'&&id!=='..'&&/^[\p{L}\p{N}_.~-]+$/u.test(id);
function shortPath(kind,id,slide){
  if(!Object.hasOwn(prefixes,kind)||!valid(id))return '';
  return '/'+prefixes[kind]+'/'+encodeURIComponent(id)+(kind==='post'&&Number.isInteger(slide)&&slide>0&&slide<1000000?'/'+slide:'');
}
export function shortShareRequest(request){
  const url=new URL(request.url);
  const m=/^\/(postime|lajme|artikuj|figurat|sot|muzika|libra|dokumente|video|p|l|a|f|d|m|b|dok|v)\/([^/]+)(?:\/([0-9]{1,6}))?\/?$/.exec(url.pathname);
  if(!m||m[3]!==undefined&&types[m[1]]!=='post')return null;
  let id;try{id=decodeURIComponent(m[2])}catch{return null}
  if(!valid(id))return null;
  url.pathname='/';url.search='';url.hash='';
  url.searchParams.set('lloji',types[m[1]]);url.searchParams.set('id',id);
  if(m[3]!==undefined)url.searchParams.set('foto',String(Number(m[3])));
  return new Request(url,request);
}
const visible=p=>p&&!p.private&&!p.draft&&!p.prit&&(!p.visibility||p.visibility==='Publikuar')&&(!p.publishAt||Date.parse(p.publishAt)<=Date.now());
const sampleRE=/^\s*Shembull\s*:|\b(lajm|tekst|numri|foto|video|kartë|artikull|libër|pyetje|përgjigje|debat|thirrje|projekt|promovim)\s+shembull\b/i;
const sample=p=>['title','name','headline','short','summary','excerpt','description','lead','body','caption'].some(k=>p[k]&&sampleRE.test(String(p[k])));
const clean=(s,n)=>String(s||'').replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim().slice(0,n);
const safeMedia=s=>typeof s==='string'&&/^(?:https:\/\/|(?:assets|media|materiale)\/)/i.test(s);
function postPictures(row){
  const entries=Array.isArray(row.media)?row.media:Array.isArray(row.m)?row.m.filter(x=>x&&(x.s||x.v)):Array.isArray(row.slides)?row.slides:[];
  const full=row.full||row.foto||entries[0]?.s||row.mini,thumb=row.thumb||row.mini||entries[0]?.s||row.foto;
  if(entries.length)return entries.map(x=>({s:x?.s||full||thumb,v:x?.v})).filter(x=>safeMedia(x.s)||safeMedia(x.v)).map(x=>x.s);
  const gallery=Array.isArray(row.gallery)?row.gallery:row.galeri;
  if(Array.isArray(gallery)&&gallery.length>1)return gallery.filter(safeMedia);
  return [full||thumb].filter(safeMedia);
}
function imageURL(src,requestOrigin){
  if(typeof src!=='string'||!src)return '';
  try{
    const u=new URL(src,origin+'/');
    if(u.protocol==='https:'&&/\.(cdninstagram.com|fbcdn.net)$/.test(u.hostname))return u.href;
    if(!/\.(webp|avif|png|jpe?g|gif)$/i.test(u.pathname))return '';
    const own=new Set([origin,'https://www.vithkuqi.com','https://www.vithkuqi.workers.dev','https://vithkuqi.workers.dev',requestOrigin]);
    if(u.protocol==='https:'&&own.has(u.origin))return new URL(u.pathname+u.search,origin).href;
    if(u.origin==='https://nelo1231.github.io'&&u.pathname.startsWith('/vithkuqi-live/'))return new URL(u.pathname.slice('/vithkuqi-live'.length)+u.search,origin).href;
  }catch{}
  return '';
}
export async function preview(request,env,ctx){
  const url=new URL(request.url),q=url.searchParams,id=q.get('id'),kind=q.get('lloji');
  const missing=()=>new Response('Nuk u gjet',{status:404,headers:{'Cache-Control':'no-store'}});
  if(!id||!Object.hasOwn(sections,kind))return missing();
  const asset=path=>env.ASSETS.fetch(new Request(new URL(path,url)));
  const raw=await (await asset('/assets/js/data.js')).text();
  const db=JSON.parse(raw.split('window.VK_DATA =')[1].trim().replace(/;$/,''));
  if(['Fshehur','Së shpejti'].includes(db.settings['section_'+sections[kind]]))return missing();
  let row,photo,selected;
  if(kind==='post'){
    const ig=db.ig||{};
    if(excludedVisitIds.has(id)||(ig.del||[]).includes(id)||String(env.IG_HIDDEN||'').split(',').some(x=>x.trim()===id))return missing();
    const results=await posts(request,env,await asset('/data/postime.json'),ctx);
    const source=[...(ig.custom||[]),...await results.json()].find(p=>p.id===id);
    if(!source)return missing();
    const override=Object.hasOwn(ig.ov||{},id)?ig.ov[id]:{};
    if(externalVisit(source,override))return missing();
    if(source.imja===false||source.private||source.draft)return missing();
    row={...source,...override};
    if(source.prit&&(ig.ok||[]).includes(id))row.prit=false;
    const pictures=postPictures(row),i=Number(q.get('foto'));
    selected=Number.isInteger(i)&&i>=0&&i<pictures.length?i:0;
    photo=pictures[selected];
  }else row=db[kind]?.find(p=>String(p.id)===id);
  if(!visible(row)||sample(row))return missing();
  const text=String(row.caption||row.tekst||row.summary||row.short||row.description||row.body||'');
  const title=clean(row.customTitle||row.title||row.name||text.split('\n')[0]||'Vithkuqi___',105);
  const description=clean(text,210)||'Vithkuqi___';
  let image=origin+'/assets/img/share.jpg';
  for(const src of [photo,row.cover,row.image,row.portrait,row.photo,row.thumb,row.mini,row.full,row.foto,row.src,row.attachments?.[0]?.image]){
    const target=imageURL(src,url.origin);if(target){image=target;break}
  }
  const path=shortPath(kind,id,selected),link=new URL(path||'/',origin);
  if(!path)for(const k of ['lloji','id','foto'])if(q.has(k))link.searchParams.set(k,q.get(k));
  return {title,description,image,link:link.href};
}
const esc=s=>s.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');
function shell(html){
  return html.replace(/base-uri 'none'/,"base-uri 'self'").replace(/<head>/i,'<head><base href="/">');
}
function replaceMeta(html,meta){
  const entries={'og:type':'article','og:site_name':'Vithkuqi___','og:title':meta.title,'og:description':meta.description,'og:image':meta.image,'og:url':meta.link,'twitter:card':'summary_large_image','twitter:title':meta.title,'twitter:description':meta.description,'twitter:image':meta.image};
  const tags=Object.entries(entries).map(([k,v])=>'<meta '+(k.startsWith('og:')?'property':'name')+'="'+k+'" content="'+esc(v)+'">').join('\n');
  return shell(html).replace(/<meta\s+(?:property="og:|name="twitter:)[^>]+>/gi,'')
    .replace(/<meta\s+name="description"[^>]*>/gi,'').replace(/<link\s+rel="canonical"[^>]*>/gi,'')
    .replace(/<title>.*?<\/title>/,()=>'<title>'+esc(meta.title)+'</title><link rel="canonical" href="'+esc(meta.link)+'"><meta name="description" content="'+esc(meta.description)+'">'+tags);
}
export async function sharePage(req,env,ctx){
  const meta=await preview(req,env,ctx);
  if(meta instanceof Response)return meta;
  const page=await env.ASSETS.fetch(new Request(new URL('/',req.url)));
  if(!page.ok)return page;
  return new Response(req.method==='HEAD'?null:replaceMeta(await page.text(),meta),{headers:{'Content-Type':'text/html; charset=UTF-8','Cache-Control':'private, no-store'}});
}
export async function referencePage(req,env){
  const page=await env.ASSETS.fetch(new Request(new URL('/',req.url)));
  if(!page.ok)return page;
  const html=shell(await page.text()).replace(/<link\s+rel="canonical"[^>]*>/i,'<link rel="canonical" href="'+origin+'/artikuj">').replace(/<meta property="og:url"[^>]*>/i,'<meta property="og:url" content="'+origin+'/artikuj">');
  return new Response(req.method==='HEAD'?null:html,{headers:{'Content-Type':'text/html; charset=UTF-8','Cache-Control':'private, no-store'}});
}