/* Fjalori publik — kërkim i ndarë dhe citime të dukshme. */
(()=>{
'use strict';
const data=window.VKFjaloriPublik;if(!data)return;
const norm=t=>String(t??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const el=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e;};
let kind='words',query=null,place=null;
function addLine(host,label,value,cls){if(!value)return;const p=el('p',cls);if(label){const b=el('strong',null,label);p.append(b,document.createTextNode(' '+value));}else p.textContent=value;host.append(p);}
function card(row,isSaying){
 const root=el('details','word-card'),summary=el('summary');root.dataset.entryId=row.id;
 const title=el('b',null,row.title),short=el('span',null,isSaying?(row.body.startsWith('Shpjegim redaktorial:')?row.body:'Shprehje e dokumentuar'):row.body||'');
 summary.append(title,short);root.append(summary);
 const content=el('div');
 if(isSaying){
  if(row.body)addLine(content,null,row.body);
  for(const variant of row.variants||[]){addLine(content,'Variant:',variant.text);addLine(content,'Burimi:',variant.source,'vk-fjalor-source');}
 }else{
  if(row.sourceForm&&row.sourceForm!==row.title)addLine(content,'Trajta në burim:',row.sourceForm);
  addLine(content,'Shembull:',row.example);addLine(content,'Prejardhja:',row.origin);addLine(content,'Vendi:',row.place);
 }
 addLine(content,'Burimi:',row.source,'vk-fjalor-source');
 root.append(content);return root;
}
function init(){
 if(window.VKPages?.key!=='fjalori'||document.body.classList.contains('is-admin'))return;
 const room=document.getElementById('wordRoom'),input=document.getElementById('lookupWord'),where=document.getElementById('whereWord'),cards=document.getElementById('wordCards');
 if(!room||!input||!where||!cards||input.dataset.vkFjalorEnhanced)return;
 input.dataset.vkFjalorEnhanced='1';
 const params=window.VKAdresa?.params?.()||new URLSearchParams(location.search);
 if(query===null){query=params.get('q')||input.value||'';kind=params.get('lloji')==='shprehje'?'sayings':'words';place=params.get('vendi')||where.value||'';}
 input.value=query;
 const controls=input.closest('.collection-controls'),count=room.querySelector('.collection-count');
 if(!controls||!count)return;
 count.setAttribute('aria-live','polite');count.setAttribute('role','status');
 const tabs=el('div','vk-fjalor-tabs');tabs.setAttribute('role','tablist');tabs.setAttribute('aria-label','Lloji i materialit');
 const wordBtn=el('button','vk-fjalor-tab'),sayBtn=el('button','vk-fjalor-tab');
 for(const [b,label,k] of [[wordBtn,'Fjalë','words'],[sayBtn,'Shprehje dhe thënie','sayings']]){b.type='button';b.textContent=label;b.setAttribute('role','tab');b.id='vk-fjalor-tab-'+k;b.setAttribute('aria-controls','wordCards');b.onclick=()=>{kind=k;paint();};b.onkeydown=e=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();kind=kind==='words'?'sayings':'words';if(e.key==='Home')kind='words';if(e.key==='End')kind='sayings';paint();(kind==='words'?wordBtn:sayBtn).focus();};tabs.append(b);}
 controls.before(tabs);cards.setAttribute('role','tabpanel');
 const words=window.VK?.visibleItems?.('words')||[];
 function paint(){
  const isSaying=kind==='sayings',all=isSaying?data.sayings:words;
  input.placeholder=isSaying?'Kërko një shprehje ose thënie…':'Kërko fjalën ose kuptimin…';input.setAttribute('aria-label',input.placeholder);
  where.hidden=isSaying;where.value=place||'';
  const found=all.filter(row=>{
   if(!isSaying&&place&&row.place!==place)return false;
   const hay=[row.title,row.body,row.example,row.origin,row.sourceForm,...(row.variants||[]).map(v=>v.text)].join(' ');
   return norm(hay).includes(norm(query));
  }).slice().sort((a,b)=>a.title.localeCompare(b.title,'sq'));
  for(const [b,k] of [[wordBtn,'words'],[sayBtn,'sayings']]){b.classList.toggle('on',kind===k);b.setAttribute('aria-selected',String(kind===k));b.tabIndex=kind===k?0:-1;}
  wordBtn.textContent='Fjalë ('+words.length+')';sayBtn.textContent='Shprehje dhe thënie ('+data.sayings.length+')';
  cards.setAttribute('aria-labelledby',(isSaying?sayBtn:wordBtn).id);
  count.textContent=(isSaying?found.length+' shprehje dhe thënie':found.length+' fjalë')+' nga '+all.length+'. Zgjidh një zë për burimin.';
  cards.replaceChildren();
  if(!found.length){cards.append(el('p','empty',isSaying?'Nuk u gjet asnjë shprehje.':'Nuk u gjet asnjë fjalë.'));return;}
  const fragment=document.createDocumentFragment();found.forEach(row=>fragment.append(card(row,isSaying)));cards.append(fragment);
 }
 input.oninput=()=>{query=input.value;paint();};where.onchange=()=>{place=where.value;paint();};
 paint();
}
const style=el('style',null,'.vk-fjalor-tabs{display:flex;flex-wrap:wrap;gap:.55rem;margin:1rem 0 .55rem}.vk-fjalor-tab{border:1px solid currentColor;border-radius:999px;color:inherit;font:inherit;padding:.65rem 1rem;background:transparent;cursor:pointer;min-height:44px}.vk-fjalor-tab.on{background:var(--ink,#133047);color:var(--paper,#fff);border-color:transparent;font-weight:700}.vk-fjalor-tab:focus-visible{outline:2px solid currentColor;outline-offset:3px}.vk-fjalor-source{font-size:.88em;opacity:.85}.vk-fjalor-tabs+ .collection-controls [hidden]{display:none!important}#wordCards .word-card summary span{overflow-wrap:anywhere}#wordCards .word-card p{overflow-wrap:anywhere}@media(max-width:520px){.vk-fjalor-tab{font-size:.9rem;padding:.6rem .75rem;flex:1 1 auto}}');
document.head.append(style);window.addEventListener('vk-ready',init);window.addEventListener('vk-content',init);if(document.body.classList.contains('ready'))init();
})();
