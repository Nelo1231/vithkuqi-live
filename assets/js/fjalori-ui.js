/* Fjalori publik — kërkim i ndarë dhe citime të dukshme. */
(()=>{
'use strict';
const data=window.VKFjaloriPublik;if(!data)return;
const norm=t=>String(t??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const el=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e;};
const alphabet=['A','B','C','Ç','D','DH','E','Ë','F','G','GJ','H','I','J','K','L','LL','M','N','NJ','O','P','Q','R','RR','S','SH','T','TH','U','V','X','XH','Y','Z','ZH'];
const initial=t=>{const s=String(t||'').normalize('NFC').toUpperCase().replace(/^[^A-ZÇË]+/,'');return alphabet.includes(s.slice(0,2))?s.slice(0,2):alphabet.includes(s.slice(0,1))?s.slice(0,1):'#';};
const order=l=>l==='#'?alphabet.length:alphabet.indexOf(l);
let kind='words',query=null,letter='';
function addLine(host,label,value,cls){if(!value)return;const p=el('p',cls);if(label){const b=el('strong',null,label);p.append(b,document.createTextNode(' '+value));}else p.textContent=value;host.append(p);}
function card(row,isSaying){
 const hasMore=isSaying?Boolean(row.variants?.length):Boolean(row.example||row.origin||(row.sourceForm&&row.sourceForm!==row.title));
 const root=el(hasMore?'details':'article','word-card'+(hasMore?'':' vk-fjalor-static')),summary=el(hasMore?'summary':'div',hasMore?null:'vk-fjalor-static-summary');root.dataset.entryId=row.id;
 const meaning=(row.body||'').replace(/^Shpjegim redaktorial:\s*/,'').replace(/^Shprehje e regjistruar në burim; shpjegimi mbetet për verifikim\.$/,'Kuptimi në verifikim.');
 const title=el('b',null,row.title),short=el('span',null,meaning);
 summary.append(title,short);root.append(summary);
 const content=el('div');
 if(isSaying){
  for(const variant of row.variants||[]){addLine(content,'Variant:',variant.text);}
 }else{
  if(row.sourceForm&&row.sourceForm!==row.title)addLine(content,'Trajta në burim:',row.sourceForm);
  addLine(content,'Shembull:',row.example);addLine(content,'Prejardhja:',row.origin);
 }
 if(hasMore)root.append(content);return root;
}
function init(){
 if(window.VKPages?.key!=='fjalori'||document.body.classList.contains('is-admin'))return;
 const room=document.getElementById('wordRoom'),input=document.getElementById('lookupWord'),where=document.getElementById('whereWord'),cards=document.getElementById('wordCards');
 if(!room||!input||!where||!cards||input.dataset.vkFjalorEnhanced)return;
 input.dataset.vkFjalorEnhanced='1';
 const params=window.VKAdresa?.params?.()||new URLSearchParams(location.search);
 if(query===null){query=params.get('q')||input.value||'';kind=params.get('lloji')==='shprehje'?'sayings':'words';}
 input.value=query;
 const controls=input.closest('.collection-controls'),count=room.querySelector('.collection-count');
 if(!controls||!count)return;
 count.setAttribute('aria-live','polite');count.setAttribute('role','status');
 const tabs=el('div','vk-fjalor-tabs');tabs.setAttribute('role','tablist');tabs.setAttribute('aria-label','Lloji i materialit');
 const wordBtn=el('button','vk-fjalor-tab'),sayBtn=el('button','vk-fjalor-tab');
 for(const [b,label,k] of [[wordBtn,'Fjalë','words'],[sayBtn,'Shprehje dhe thënie','sayings']]){b.type='button';b.textContent=label;b.setAttribute('role','tab');b.id='vk-fjalor-tab-'+k;b.setAttribute('aria-controls','wordCards');b.onclick=()=>{kind=k;letter='';paint();};b.onkeydown=e=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();kind=kind==='words'?'sayings':'words';if(e.key==='Home')kind='words';if(e.key==='End')kind='sayings';letter='';paint();(kind==='words'?wordBtn:sayBtn).focus();};tabs.append(b);}
 controls.before(tabs);cards.setAttribute('role','tabpanel');
 const filter=el('div','vk-fjalor-letter-filter');const label=el('label',null,'Shkronja');label.htmlFor='vk-fjalor-letter';const choose=el('select','vk-fjalor-letter');choose.id='vk-fjalor-letter';choose.setAttribute('aria-label','Filtro sipas shkronjës');filter.append(label,choose);controls.append(filter);choose.onchange=()=>{letter=choose.value;paint();};
 const words=window.VK?.visibleItems?.('words')||[];
 function paint(){
  const isSaying=kind==='sayings',all=isSaying?data.sayings:words;
  input.placeholder=isSaying?'Kërko një shprehje ose thënie…':'Kërko fjalën ose kuptimin…';input.setAttribute('aria-label',input.placeholder);
  where.hidden=true;where.disabled=true;where.value='';
  const matched=all.filter(row=>{
   const hay=[row.title,row.body,row.example,row.origin,row.sourceForm,...(row.variants||[]).map(v=>v.text)].join(' ');
   return norm(hay).includes(norm(query));
  }).slice().sort((a,b)=>order(initial(a.title))-order(initial(b.title))||a.title.localeCompare(b.title,'sq'));
  const totals=new Map();for(const row of matched){const k=initial(row.title);totals.set(k,(totals.get(k)||0)+1);}
  if(letter&&!totals.has(letter))letter='';
  choose.replaceChildren();const allOption=el('option',null,'Të gjitha ('+matched.length+')');allOption.value='';choose.append(allOption);for(const k of [...alphabet,'#']){if(!totals.has(k))continue;const option=el('option',null,k+' ('+totals.get(k)+')');option.value=k;choose.append(option);}choose.value=letter;
  const found=letter?matched.filter(row=>initial(row.title)===letter):matched;
  for(const [b,k] of [[wordBtn,'words'],[sayBtn,'sayings']]){b.classList.toggle('on',kind===k);b.setAttribute('aria-selected',String(kind===k));b.tabIndex=kind===k?0:-1;}
  wordBtn.textContent='Fjalë ('+words.length+')';sayBtn.textContent='Shprehje dhe thënie ('+data.sayings.length+')';
  cards.setAttribute('aria-labelledby',(isSaying?sayBtn:wordBtn).id);
  count.textContent=(isSaying?found.length+' shprehje dhe thënie':found.length+' fjalë')+' nga '+all.length+'.';
  cards.replaceChildren();
  if(!found.length){cards.append(el('p','empty',isSaying?'Nuk u gjet asnjë shprehje.':'Nuk u gjet asnjë fjalë.'));return;}
  const fragment=document.createDocumentFragment();let previous=null;for(const row of found){const k=initial(row.title);if(previous!==k){const group=el('h3','vk-fjalor-letter-heading');group.append(el('span','vk-fjalor-initial',k),el('span','vk-fjalor-letter-count',totals.get(k)+' '+(isSaying?'shprehje':'fjalë')));fragment.append(group);previous=k;}fragment.append(card(row,isSaying));}cards.append(fragment);
 }
 input.oninput=()=>{query=input.value;paint();};where.onchange=null;
 paint();
}
const style=el('style',null,'.vk-fjalor-tabs{display:flex;flex-wrap:wrap;gap:.55rem;margin:1rem 0 .55rem}.vk-fjalor-tab{border:1px solid currentColor;border-radius:999px;color:inherit;font:inherit;padding:.65rem 1rem;background:transparent;cursor:pointer;min-height:44px}.vk-fjalor-tab.on{background:var(--ink,#133047);color:var(--paper,#fff);border-color:transparent;font-weight:700}.vk-fjalor-tab:focus-visible{outline:2px solid currentColor;outline-offset:3px}.vk-fjalor-static-summary{display:grid;gap:.5rem;padding:1rem}.vk-fjalor-static-summary b{font-family:Georgia,serif;font-size:1.25rem;line-height:1.3}.vk-fjalor-static-summary span{font-size:.95rem;opacity:.83;line-height:1.55;overflow-wrap:anywhere}.vk-fjalor-tabs+ .collection-controls [hidden]{display:none!important}.vk-fjalor-tabs + .collection-controls{display:flex;align-items:end;gap:.65rem;flex-wrap:wrap}.vk-fjalor-tabs + .collection-controls #lookupWord{flex:1 1 12rem;width:auto;min-width:0}.vk-fjalor-letter-filter{display:flex;align-items:center;gap:.4rem;flex:0 0 auto}.vk-fjalor-letter-filter label{font-size:.82rem;font-weight:600;opacity:.78}.vk-fjalor-letter{max-width:10rem;min-height:44px;border-radius:12px;font:inherit;padding:.6rem;color:inherit;background:var(--paper,#f5f5f5);border:1px solid currentColor}.vk-fjalor-letter-heading{grid-column:1/-1;margin:1.3rem 0 .2rem;display:flex;align-items:center;gap:.65rem;border-bottom:1px solid color-mix(in srgb,currentColor 18%,transparent);padding-bottom:.35rem}.vk-fjalor-initial{font-size:1.4rem;font-weight:700;min-width:2rem}.vk-fjalor-letter-count{font-size:.78rem;opacity:.65;font-weight:400}#wordCards .word-card summary span{overflow-wrap:anywhere}#wordCards .word-card p{overflow-wrap:anywhere}@media(max-width:520px){.vk-fjalor-tab{font-size:.9rem;padding:.6rem .75rem;flex:1 1 auto}}');
document.head.append(style);window.addEventListener('vk-ready',init);window.addEventListener('vk-content',init);if(document.body.classList.contains('ready'))init();
})();
