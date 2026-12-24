import {sharePage,shortShareRequest,referencePage} from './share.mjs';
import { posts, excludedVisitIds } from './instagram.mjs';
import { stats } from './stats.mjs';
import { forum } from './forum.mjs';
import videos from './videos.json' with {type:'json'};

// Each MP4 is stored byte-for-byte in parts below the static asset limit.
export async function movie(request, assets, file, bucket) {
  const headers = new Headers({'Content-Type':'video/mp4','Accept-Ranges':'bytes',
    'Cache-Control':'public, max-age=3600', 'ETag':file.tag});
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
      if(start>end)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+file.size}});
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
export default {
  async scheduled(event,env,ctx){
    if(!env.IG_FEED||!env.IG_TOKEN||!env.IG_SINCE)return;
    await posts(new Request('https://vithkuqi.invalid/data/postime.json'),env,Response.json([]),ctx,true);
  },
  async fetch(request,env,ctx){
    const incoming=new URL(request.url);
    const canonicalHost='vithkuqi.com';
    const oldDocument=['GET','HEAD'].includes(request.method) && incoming.hostname==='www.vithkuqi.workers.dev' &&
      incoming.searchParams.get('legacy')!=='1' &&
      (/^\/(?:index\.html|harta\.html|fiset\.html|artikuj)?\/?$/.test(incoming.pathname) || Boolean(shortShareRequest(request)));
    if (env.PRIMARY_DOMAIN_READY==='true' && ['GET','HEAD'].includes(request.method) &&
       (incoming.hostname==='www.vithkuqi.com'||oldDocument)) {
      incoming.protocol='https:'; incoming.hostname=canonicalHost; incoming.port='';
      return new Response(null,{status:301,headers:{Location:incoming.toString(),'Cache-Control':'public, max-age=300'}});
    }
    const raw=incoming.pathname;
    let path;
    try { path=decodeURIComponent(raw); } catch { return new Response(null,{status:400}); }
    const missing=()=>new Response(null,{status:404,headers:{'Cache-Control':'no-store'}});
    if (/[%\\]|\/\/|(?:^|\/)\.{1,2}(?:\/|$)/.test(path) || /^\/parts(?:\/|$)/i.test(path)) return missing();
    const hidden=[...excludedVisitIds,...String(env.IG_HIDDEN||'').split(',').map(id=>id.trim()).filter(Boolean)];
    if (/^\/(media|assets\/atlas)\//i.test(path) && hidden.some(id=>path.includes(id))) return missing();
    if (path==='/data/postime.json' && request.method!=='GET') return missing();
    if(path==='/api/stats')return stats(request,env);
    if(path==='/api/forum'||path.startsWith('/api/forum/'))return forum(request,env);
    if(!['GET','HEAD'].includes(request.method))return new Response(null,{status:405});
    const short=shortShareRequest(request);
    if(short){try{return await sharePage(short,env,ctx)}catch{return missing()}}
    if(path==='/artikuj'||path==='/artikuj/'){try{return await referencePage(request,env)}catch{return missing()}}
    if((path==='/'||path==='/index.html') && new URL(request.url).searchParams.has('lloji')){
      try{return await sharePage(request,env,ctx)}catch{return missing()}
    }
    if(Object.hasOwn(videos,path))return movie(request,env.ASSETS,videos[path],env.VIDEOS);
    if(path==='/data/postime.json'&&request.method==='GET'){
      const base=await env.ASSETS.fetch(new Request(new URL(path,request.url)));
      if(base.ok)return posts(request,env,base,ctx);
      return base;
    }
    return env.ASSETS.fetch(request);
  }
};
