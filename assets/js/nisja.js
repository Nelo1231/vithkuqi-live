// Zgjidh pamjen para vizatimit të parë, pa pritur për hartën dhe arkivin.
(()=>{
  const root=document.documentElement;
  try{
    const theme=localStorage.getItem('vk_theme'),palette=localStorage.getItem('vk_palette');
    if(theme==='light'||(theme==='auto'&&matchMedia('(prefers-color-scheme:light)').matches))root.dataset.theme='light';
    if(['river','iris','rose','amber','mint'].includes(palette))root.dataset.palette=palette;
  }catch{}
  const saved=navigator.connection?.saveData;
  if(saved||/2g|3g/.test(navigator.connection?.effectiveType)||navigator.deviceMemory<=4||
    navigator.hardwareConcurrency<=4||matchMedia('(pointer:coarse)').matches)root.dataset.compact='1';
  const params=new URLSearchParams(location.search);
  if(!params.has('faqja')&&!params.has('lloji')&&!['#muzeu','#fjalori','#diaspora'].includes(location.hash)){
    const hint=document.createElement('link');
    hint.rel='preload';hint.as='image';hint.fetchPriority='high';hint.href='media/foto/DLdlKyvo762_slide_1.webp';
    document.head.append(hint);
  }
  const fonts=document.getElementById('vkFonts');
  if(fonts&&!saved){
    if(fonts.sheet)fonts.media='all';
    else fonts.addEventListener('load',()=>{fonts.media='all'},{once:true});
  }
})();
