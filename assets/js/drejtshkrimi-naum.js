/* Korrigjim i ngushtë drejtshkrimor në leximin publik.
   Nuk ndryshon botimet, citimet, titujt, lidhjet ose skedarët burimorë. */
(()=>{
'use strict';
const postFrom='Duke qenë ortodoks dhe me lidhje patriotike, babai i Naumit';
const postTo='Duke qenë orthodhoks dhe me lidhje patriotike, babai i Naumit';
const materialFrom='greqisht drejtuar bashkatdhetarëve ortodoksë në Shqipëri';
const materialTo='greqisht drejtuar bashkatdhetarëve orthodhoksë në Shqipëri';
function fix(el,from,to){
 if(!el||!el.textContent.includes(from))return;
 const walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);
 let n;
 while((n=walker.nextNode())){
  if(n.parentElement?.closest('a,cite,blockquote,q,code,pre,textarea,script,style,[contenteditable]'))continue;
  if(n.nodeValue.includes(from))n.nodeValue=n.nodeValue.replaceAll(from,to);
 }
}
function render(){
 if(document.body.classList.contains('is-admin'))return;
 // Vetëm teksti i kronikës për Naumin, jo titulli, media ose shënimi burimor.
 document.querySelectorAll('article.vkig-full[data-read-id="C9uH54FuZDS"] .vkig-full__text, #cinema .cinema__drawer-body')
 .forEach(el=>fix(el,postFrom,postTo));
 // Vetëm leximi shqip i dy botimeve të Naumit; faqet e skanuara dhe PDF-ja mbeten të paprekura.
 const heading=document.querySelector('#modalBody .pdfv__head h2')?.textContent||'';
 if(/Naum.*Veqilharxhi/i.test(heading)){
  document.querySelectorAll('#pdfText article.read__body[lang="sq"] .read__sec > p:not(.read__verse)')
  .forEach(el=>fix(el,materialFrom,materialTo));
 }
}
function start(){
 render();
 const observer=new MutationObserver(render);
 for(const id of ['modalBody','cinema']){
  const target=document.getElementById(id);
  if(target)observer.observe(target,{subtree:true,childList:true,characterData:true});
 }
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});
else start();
window.addEventListener('vk-ready',render);
window.addEventListener('vk-content',render);
})();
