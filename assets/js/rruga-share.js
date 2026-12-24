// Lidhjet e shkurtra publike mbajnë identitetin e materialit, jo titullin e ndryshueshëm.
(()=>{
  'use strict';
  const types={p:'post',l:'news',a:'articles',f:'figures',d:'daily',m:'music',b:'books',dok:'materials',v:'media'};
  const canonicalPrefixes={post:'postime',news:'lajme',articles:'artikuj',figures:'figurat',daily:'sot',music:'muzika',books:'libra',materials:'dokumente',media:'video'};
  const prefixes=canonicalPrefixes;
  Object.assign(types,Object.fromEntries(Object.entries(prefixes).map(([kind,prefix])=>[prefix,kind])));
  const valid=id=>typeof id==='string'&&id.length>0&&id.length<=160&&id!=='.'&&id!=='..'&&/^[\p{L}\p{N}_.~-]+$/u.test(id);
  function parse(path){
    if(path==='/artikuj'||path==='/artikuj/')return {collection:'artikuj'};
    const m=/^\/(postime|lajme|artikuj|figurat|sot|muzika|libra|dokumente|video|p|l|a|f|d|m|b|dok|v)\/([^/]+)(?:\/([0-9]{1,6}))?\/?$/.exec(path);
    if(!m||m[3]!==undefined&&types[m[1]]!=='post')return null;
    try{const id=decodeURIComponent(m[2]);if(!valid(id))return null;
      return {kind:types[m[1]],id,slide:m[3]===undefined?undefined:Number(m[3])};}catch{return null}
  }
  function params(input=location.href){
    const u=new URL(input,location.href),q=new URLSearchParams(u.search),r=parse(u.pathname);
    if(!r)return q;
    for(const k of ['faqja','lloji','id','foto'])q.delete(k);
    if(r.collection)q.set('faqja',r.collection);
    else {q.set('lloji',r.kind);q.set('id',r.id);if(r.slide!==undefined)q.set('foto',String(r.slide));}
    return q;
  }
  function link(kind,id,slide,base='https://vithkuqi.com/'){
    if(!Object.hasOwn(prefixes,kind)||!valid(String(id??'')))return '';
    const path='/'+prefixes[kind]+'/'+encodeURIComponent(String(id))+
      (kind==='post'&&Number.isInteger(slide)&&slide>0&&slide<1000000?'/'+slide:'');
    return new URL(path,base).href;
  }
  window.VKShareRoute={parse,params,link};
})();
