import {HOME,page,notFound,sitemap,robots,secure} from './faqe.mjs';
import '../assets/js/adresat.js';
import { posts, excludedVisitIds } from './instagram.mjs';
import { stats } from './stats.mjs';
import { forum } from './forum.mjs';
import videos from './videos.json' with {type:'json'};

// Edhe gabimet mbajnë kokat e sigurisë të faqes.
const bare=(status,headers={})=>new Response(null,{status,headers:secure(new Headers(headers))});
// Each MP4 is stored byte-for-byte in parts below the static asset limit.
export async function movie(request, assets, file, bucket) {
  const headers = secure(new Headers({'Content-Type':'video/mp4','Accept-Ranges':'bytes',
    'Cache-Control':'public, max-age=3600', 'ETag':file.tag}));
  if (file.download) headers.set('Content-Disposition','attachment; filename="'+file.name+'"');
  let start=0, end=file.size-1, status=200;
  const range=request.headers.get('Range');
  if (range && (!request.headers.has('If-Range') || request.headers.get('If-Range')===file.tag)) {
    const match=/^bytes=(\d*)-(\d*)$/i.exec(range.trim());
    if(match && (match[1]||match[2])){
      if(!match[1]) start=Math.max(0,file.size-Number(match[2]));
      else {
        start=Number(match[1]);
        if(match[2])end=Math.min(end,Number(match[2]));
      }
      if(start>end)return bare(416,{'Content-Range':'bytes */'+file.size});
      headers.set('Content-Range','bytes '+start+'-'+end+'/'+file.size);
      status=206;
    }
  }
  headers.set('Content-Length',String(end-start+1));
  if(request.method==='HEAD')return new Response(null,{status,headers});
  // Only manifest entries are addressable. A new edition gets a new object key.
  if (bucket && /^"[a-f0-9]{64}"$/.test(file.tag)) {
    try {
      const length=end-start+1;
      const key='mp4/'+file.tag.slice(1,-1)+'.mp4';
      const object=await bucket.get(key,status===206?{range:{offset:start,length}}:{});
      if(object?.body){
        if(object.size===file.size && (status===200 ||
            (object.range?.offset===start && object.range?.length===length))){
          return new Response(object.body,{status,headers});
        }
        await object.body.cancel();
      }
    } catch {
      // Keep the local segments available during outages or staged migration.
    }
  }
  let position=start, reader, skip=0;
  const body=new ReadableStream({
    async pull(controller){
      if(position>end){controller.close();return;}
      if(!reader){
        const n=Math.floor(position/file.chunk);
        const left=position%file.chunk, right=Math.min(end-n*file.chunk,file.chunk-1);
        const url=new URL('/parts/'+file.key+'-'+n+'.bin',request.url);
        const part=await assets.fetch(new Request(url,{headers:{Range:'bytes='+left+'-'+right}}));
        if(![200,206].includes(part.status))throw Error('Video segment unavailable');
        skip=part.status===200?left:0;
        reader=part.body.getReader();
      }
      for(;;){
        const {done,value}=await reader.read();
        if(done)throw Error('Truncated segment');
        if(skip>=value.length){skip-=value.length;continue;}
        const data=value.subarray(skip,skip+Math.min(end-position+1,file.chunk-position%file.chunk));
        skip=0;
        position+=data.byteLength;
        controller.enqueue(data);
        if(position>end||position%file.chunk===0){
          await reader.cancel();
          reader=null;
          if(position>end)controller.close();
        }
        return;
      }
    },
    cancel(reason){return reader?.cancel(reason)}
  });
  return new Response(body,{status,headers});
}
// Lexuesi i PDF-ve kërkon vetëm copat që shfaq, por pdf.js e bën këtë vetëm kur sheh "Accept-Ranges".
// Kur "assets" e kthen skedarin të plotë edhe për një kërkesë me Range, copa nxirret këtu.
export function pieces(request,reply){
  const size=Number(reply.headers.get('Content-Length'));
  if(![200,206].includes(reply.status)||!size||reply.headers.has('Content-Encoding'))return reply;
  const headers=new Headers(reply.headers);headers.set('Accept-Ranges','bytes');
  const range=/^bytes=(\d+)-(\d*)$/i.exec((request.headers.get('Range')||'').trim()),same=request.headers.get('If-Range');
  if(reply.status===206||!range||!reply.body||same&&same!==reply.headers.get('ETag'))return new Response(reply.body,{status:reply.status,headers});
  const start=Number(range[1]),end=Math.min(size-1,range[2]?Number(range[2]):size-1);
  if(start>end){reply.body.cancel();return bare(416,{'Content-Range':'bytes */'+size})}
  headers.set('Content-Range','bytes '+start+'-'+end+'/'+size);headers.set('Content-Length',String(end-start+1));
  const reader=reply.body.getReader();let position=0;
  return new Response(new ReadableStream({
    async pull(controller){
      for(;;){
        const {done,value}=await reader.read();
        if(done)return controller.close();
        const from=position,data=value.subarray(Math.max(0,start-from),Math.max(0,end+1-from));
        position+=value.length;
        if(data.length)controller.enqueue(data);
        if(position>end){await reader.cancel();return controller.close()}
        if(data.length)return;
      }
    },
    cancel(reason){return reader.cancel(reason)}
  }),{status:206,headers});
}
// Skedarët me shenjën e ndërtimit (?v=k-…) nuk ndryshojnë kurrë. Fotot rifreskohen në sfond.
function dressed(reply,url,path){
  const headers=secure(new Headers(reply.headers));
  // Edhe dokumentet statike nuk duhet të konkurrojnë me kreun në kërkim.
  if (/\b(?:text\/html|application\/pdf)\b/i.test(headers.get('Content-Type')||'') && path!=='/') headers.set('X-Robots-Tag','noindex, follow');
  if(reply.ok||reply.status===304){
    if(/^k-[a-f0-9]{12}$/.test(url.searchParams.get("v")||"")||/^\/assets\/fonts\/[\w-]+-\d+\.\d+\.\d+[\w-]*\.woff2$/.test(path))headers.set('Cache-Control','public, max-age=31536000, immutable');
    else if(/\.(?:webp|avif|png|jpe?g|gif|svg|woff2|mp3|pdf)$/i.test(path))headers.set('Cache-Control','public, max-age=86400, stale-while-revalidate=604800');
  }
  // Një prezantim i ngarkuar ose një SVG e hapur më vete nuk merr origjinën e faqes: aty ruhet sesioni i administratorit.
  if(/^\/kishat\//i.test(path))headers.set('Content-Security-Policy','sandbox allow-scripts allow-pointer-lock allow-downloads');
  else if(/\.svg$/i.test(path))headers.set('Content-Security-Policy',"default-src 'none'; style-src 'unsafe-inline'; img-src data:; sandbox");
  return new Response(reply.body,{status:reply.status,statusText:reply.statusText,headers});
}
export default {
  async scheduled(event,env,ctx){
    if(!env.IG_FEED||!env.IG_TOKEN||!env.IG_SINCE)return;
    await posts(new Request('https://vithkuqi.invalid/data/postime.json'),env,Response.json([]),ctx,true);
  },
  async fetch(request,env,ctx){
    const incoming=new URL(request.url);
    // www dhe adresa e vjetër Workers çojnë te vithkuqi.com. Me ?legacy=1 kopja e vjetër mbetet e arritshme.
    if(env.PRIMARY_DOMAIN_READY==='true'&&['GET','HEAD'].includes(request.method)&&(incoming.hostname==='www.vithkuqi.com'||incoming.hostname==='vithkuqi.com'&&incoming.protocol==='http:'||
      incoming.hostname==='www.vithkuqi.workers.dev'&&incoming.searchParams.get('legacy')!=='1'&&
      (/^\/(?:index|harta|fiset)\.html$/.test(incoming.pathname)||globalThis.VKAdresa.parse(incoming.pathname)))){
      return new Response(null,{status:301,headers:{Location:HOME.origin+incoming.pathname+incoming.search,'Cache-Control':'public, max-age=300'}});
    }
    const raw=incoming.pathname;
    let path;
    try { path=decodeURIComponent(raw); } catch { return bare(400); }
    const missing=()=>bare(404,{'Cache-Control':'no-store'});
    if (/[%\\]|\/\/|(?:^|\/)\.{1,2}(?:\/|$)/.test(path) || /^\/parts(?:\/|$)/i.test(path)) return missing();
    const hidden=[...excludedVisitIds,...String(env.IG_HIDDEN||'').split(',').map(id=>id.trim()).filter(Boolean)];
    if (/^\/(media|assets\/atlas)\//i.test(path) && hidden.some(id=>path.includes(id))) return missing();
    if (path==='/data/postime.json' && request.method!=='GET') return missing();
    if(path==='/api/stats')return stats(request,env);
    if(path==='/api/forum'||path.startsWith('/api/forum/'))return forum(request,env);
    if(!['GET','HEAD'].includes(request.method))return bare(405,{Allow:'GET, HEAD','Cache-Control':'no-store'});
    if(path==='/sitemap.xml'||path==='/robots.txt'){
      try{return path==='/robots.txt'?robots(request,env):await sitemap(request,env,ctx)}catch{return missing()}
    }
    const html=await page(request,env,ctx,path).catch(error=>{console.error('Faqja',path,error);return null});
    if(html)return html;
    if(Object.hasOwn(videos,path))return movie(request,env.ASSETS,videos[path],env.VIDEOS);
    if(path==='/data/postime.json'&&request.method==='GET'){
      const base=await env.ASSETS.fetch(new Request(new URL(path,request.url)));
      const live=base.ok?await posts(request,env,base,ctx):base;
      return new Response(live.body,{status:live.status,headers:secure(new Headers(live.headers))});
    }
    const reply=await env.ASSETS.fetch(request);
    return reply.status===404?notFound(request,env):dressed(/\.pdf$/i.test(path)?pieces(request,reply):reply,new URL(request.url),path);
  }
};
