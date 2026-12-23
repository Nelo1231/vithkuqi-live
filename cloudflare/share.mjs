import {posts,externalVisit,excludedVisitIds} from './instagram.mjs';
const sections={daily:'sot',music:'muzika',articles:'artikuj',books:'artikuj',news:'lajme',materials:'materiale',figures:'figurat',media:'lajme',post:'lajme'};
const visible=p=>p&&!p.private&&!p.draft&&!p.prit&&(!p.visibility||p.visibility==='Publikuar')&&(!p.publishAt||Date.parse(p.publishAt)<=Date.now());
const clean=(s,n)=>String(s||'').replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim().slice(0,n);
export async function preview(request,env,ctx){
  const url=new URL(request.url),q=url.searchParams,id=q.get('id'),kind=q.get('lloji');
  const missing=()=>new Response('Nuk u gjet',{status:404,headers:{'Cache-Control':'no-store'}});
  if(!id||!Object.hasOwn(sections,kind))return missing();
  const asset=path=>env.ASSETS.fetch(new Request(new URL(path,url)));
  const raw=await (await asset('/assets/js/data.js')).text();
  const db=JSON.parse(raw.split('window.VK_DATA =')[1].trim().replace(/;$/,''));
  if(['Fshehur','Së shpejti'].includes(db.settings['section_'+sections[kind]]))return missing();
  let row,photo;
  if(kind==='post'){
    const ig=db.ig||{};
    if(excludedVisitIds.has(id)||(ig.del||[]).includes(id)||String(env.IG_HIDDEN||'').split(',').some(x=>x.trim()===id))return missing();
    const results=await posts(request,env,await asset('/data/postime.json'),ctx);
    const source=[...(ig.custom||[]),...await results.json()].find(p=>p.id===id);
    if(!source)return missing();
    const override=Object.hasOwn(ig.ov||{},id)?ig.ov[id]:{};
    if(externalVisit(source,override))return missing();
    row={...source,...override};
    const i=Number(q.get('foto'))||0;
    photo=row.slides?.[i]?.s||row.gallery?.[i]||row.m?.[i]?.s||row.foto;
  }else row=db[kind]?.find(p=>String(p.id)===id);
  if(!visible(row))return missing();
  const text=String(row.caption||row.tekst||row.summary||row.short||row.description||row.body||'');
  const title=clean(row.customTitle||row.title||row.name||text.split('\n')[0]||'Vithkuqi___',105);
  const description=clean(text,210)||'Vithkuqi___';
  let image=new URL('/assets/img/share.jpg',url).href;
  for(const src of [photo,row.cover,row.image,row.photo,row.thumb,row.mini,row.src]){
    if(typeof src!=='string'||!src)continue;
    try{
      const u=new URL(src,url);
      if((u.origin===url.origin&&/\.(webp|avif|png|jpe?g|gif)$/i.test(u.pathname))||
        (u.protocol==='https:'&&/\.(cdninstagram.com|fbcdn.net)$/.test(u.hostname))){image=u.href;break}
    }catch{}
  }
  const link=new URL('/',url);
  for(const k of ['lloji','id','foto'])if(q.has(k))link.searchParams.set(k,q.get(k));
  return {title,description,image,link:link.href};
}
const esc=s=>s.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');
export async function sharePage(req,env,ctx){
  const meta=await preview(req,env,ctx);
  if(meta instanceof Response)return meta;
  const page=await env.ASSETS.fetch(new Request(new URL('/',req.url)));
  if(!page.ok)return page;
  const entries={'og:type':'article','og:site_name':'Vithkuqi___','og:title':meta.title,'og:description':meta.description,'og:image':meta.image,'og:url':meta.link,'twitter:card':'summary_large_image','twitter:title':meta.title,'twitter:image':meta.image};
  const tags=Object.entries(entries).map(([k,v])=>'<meta '+(k.startsWith('og:')?'property':'name')+'="'+k+'" content="'+esc(v)+'">').join('\n');
  const html=(await page.text()).replace(/<meta property="og:[^>]+>/g,'').replace(/<title>.*?<\/title>/,()=>'<title>'+esc(meta.title)+'</title>'+tags);
  return new Response(html,{headers:{'Content-Type':'text/html; charset=UTF-8','Cache-Control':'private, no-store'}});
}
