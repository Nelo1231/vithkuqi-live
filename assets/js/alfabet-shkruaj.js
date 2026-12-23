/* Vithkuqi: transliterim në grafemat e koduara në Unicode (U+10570–U+105BF).
   Burimi: WG2 N5138R2, §§3,5,6 dhe tabela Unicode e alfabetit Vithkuqi.
   Katër tinguj pa shkronjë të koduar më vete përdorin shkrimet historike:
   gj = g+ije; rr = r+r (përafrim); xh = ç; zh = sh+z.
   Kjo nuk është rindërtim i drejtshkrimit historik. */
(function(){
  'use strict';
  const upper={a:0x10570,b:0x10572,c:0x10573,'ç':0x10574,d:0x10575,dh:0x10576,e:0x10577,'ë':0x10578,f:0x10579,g:0x1057a,h:0x1057c,i:0x1057e,j:0x10580,k:0x10581,l:0x10582,ll:0x10583,m:0x10584,n:0x10585,nj:0x10586,o:0x10587,p:0x10588,q:0x10589,r:0x1058a,s:0x1058c,sh:0x1058d,t:0x1058e,th:0x1058f,u:0x10590,v:0x10591,x:0x10592,y:0x10594,z:0x10595};
  const variants={gj:[0x1057a,0x1057f],rr:[0x1058a,0x1058a],xh:[0x10574],zh:[0x1058d,0x10595]};
  const digraphs=new Set(['dh','gj','ll','nj','rr','sh','th','xh','zh']);
  function transliterate(value){
    const tokens=Array.from(String(value).normalize('NFC'));
    let text='',approx=false;
    for(let i=0;i<tokens.length;i++){
      const first=tokens[i], second=tokens[i+1]||'';
      const pair=(first+second).toLowerCase();
      const dig=digraphs.has(pair);
      const key=dig?pair:first.toLowerCase();
      const caps=first===first.toUpperCase()&&first!==first.toLowerCase();
      if(Object.prototype.hasOwnProperty.call(variants,key)){
        const fullCaps=caps&&second===second.toUpperCase();
        text+=variants[key].map((cp,pos)=>String.fromCodePoint(cp+((pos===0?caps:fullCaps)?0:39))).join('');
        approx=true;
      }else if(Object.prototype.hasOwnProperty.call(upper,key)){
        text+=String.fromCodePoint(upper[key]+(caps?0:39));
      }else text+=first;
      if(dig)i++;
    }
    return {text,approx};
  }
  const input=document.getElementById('alphaWriterInput');
  if(!input)return;
  const out=document.getElementById('alphaWriterResult'),note=document.getElementById('alphaWriterNote'),copy=document.getElementById('alphaWriterCopy'),status=document.getElementById('alphaWriterStatus');
  if(!out||!note||!copy||!status)return;
  function render(){
    const result=transliterate(input.value);
    out.textContent=result.text||'…';
    note.hidden=!result.approx;copy.disabled=!result.text.trim();status.textContent='';
    return result.text;
  }
  input.addEventListener('input',render);
  copy.addEventListener('click',async ()=>{
    const text=transliterate(input.value).text;
    if(!text.trim())return;
    try{
      await navigator.clipboard.writeText(text);
      status.textContent='U kopjua.';
    }catch{
      const selection=window.getSelection();
      if(selection){const range=document.createRange();range.selectNodeContents(out);selection.removeAllRanges();selection.addRange(range);}
      status.textContent='Mbaje shtypur tekstin për ta kopjuar.';
    }
  });
  render();
})();
