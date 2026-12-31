/* Urim për 1 janar 2027 në Europe/Tirane. Janari është UTC+01:00.
   Nuk bllokon faqen, nuk shfaqet jashtë intervalit dhe mbyllja ruhet për seancën. */
(() => {
  "use strict";
  const card=document.getElementById("vkNewYearGreeting"), close=document.getElementById("vkNewYearClose");
  if(!card||!close)return;
  const start=Date.UTC(2026,11,31,23,0,0),end=Date.UTC(2027,0,1,23,0,0),key="vk.urim.2027.dismissed";
  let dismissed=false,timer=0;
  try{dismissed=sessionStorage.getItem(key)==="1";}catch(_){}
  function refresh(){
    clearTimeout(timer);timer=0;
    const now=Date.now();
    card.hidden=dismissed||now<start||now>=end;
    if(!dismissed&&now<end){
      const next=now<start?start:end;
      timer=setTimeout(refresh,Math.min(2147483647,Math.max(1,next-now)));
    }
  }
  close.addEventListener("click",()=>{
    dismissed=true;try{sessionStorage.setItem(key,"1");}catch(_){}
    card.hidden=true;clearTimeout(timer);timer=0;
  });
  document.addEventListener("visibilitychange",refresh);
  window.addEventListener("pageshow",refresh);
  refresh();
})();
