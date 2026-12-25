// Një vend për paletën e parazgjedhur. Zgjedhjet e përdoruesit ruhen.
(()=>{
 'use strict';
 const root=document.documentElement;
 const options=['forest','river','iris','rose','amber','mint'];
 window.VK_DEFAULT_PALETTE='river';
 let saved;
 try{saved=localStorage.getItem('vk_palette')}catch{}
 const choice=options.includes(saved)?saved:window.VK_DEFAULT_PALETTE;
 if(choice==='forest')delete root.dataset.palette;
 else root.dataset.palette=choice;
})();
