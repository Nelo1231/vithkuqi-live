// Një vend për paletën e parazgjedhur. Zgjedhjet e përdoruesit ruhen.
(()=>{
 'use strict';
 const root=document.documentElement;
 const options=['forest','river','iris','rose','amber','mint'];
 window.VK_DEFAULT_PALETTE='river';
 let saved;
 try{saved=localStorage.getItem('vk_palette')}catch{}
 const choice=options.includes(saved)?saved:window.VK_DEFAULT_PALETTE;
 window.vkPaletteColor=(token,fallback)=>getComputedStyle(root).getPropertyValue(token).trim()||fallback;
 window.VKPaletteThemeColor=()=>{const meta=document.querySelector('meta[name=theme-color]');if(!meta)return;const dark=root.dataset.theme!=='light';const value=getComputedStyle(root).getPropertyValue('--bg').trim()||(dark?'#091a2e':'#f1f7ff');meta.content=value;};
 // Ngjyrat e paletave të tjera janë një skedar më vete: vjen vetëm kur njëra prej tyre zgjidhet.
 const extra=()=>{const link=document.getElementById('paletat');if(link&&link.rel!=='stylesheet'&&/^(?:iris|rose|amber|mint)$/.test(root.dataset.palette||''))link.rel='stylesheet';};
 new MutationObserver(()=>{extra();window.VKPaletteThemeColor()}).observe(root,{attributes:true,attributeFilter:['data-palette','data-theme']});
 document.addEventListener('DOMContentLoaded',()=>window.VKPaletteThemeColor(),{once:true});
 if(choice==='forest')delete root.dataset.palette;
 else root.dataset.palette=choice;
 extra();
})();
