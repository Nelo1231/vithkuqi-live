(() => {
  'use strict';
  const publicSite=document.querySelector('meta[name="vk-public"][content="yes"]');
  if(!publicSite||!window.isSecureContext||!/^https?:$/.test(location.protocol)||!('serviceWorker' in navigator))return;
  const button=document.getElementById('installSite');
  let request=null;
  if(button){
    window.addEventListener('beforeinstallprompt',event=>{
      event.preventDefault();
      request=event;button.hidden=false;
    });
    window.addEventListener('appinstalled',()=>{request=null;button.hidden=true;});
    button.addEventListener('click',async()=>{
      if(!request)return;
      const current=request;request=null;button.hidden=true;
      try{await current.prompt();await current.userChoice;}catch{/* Shfletuesi e kontrollon instalimin. */}
    });
  }
  navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'})
    .catch(()=>console.warn('Leximi pa internet nuk u aktivizua.'));
})();