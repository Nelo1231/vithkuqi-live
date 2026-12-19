/* I njëjti formular dhe i njëjti kontroll skedari për të dy burimet. */
(() => {
  'use strict';
  const bound = new WeakSet();
  const kinds = {
    jpg:'image/jpeg', jpeg:'image/jpeg', webp:'image/webp', png:'image/png',
    gif:'image/gif', avif:'image/avif', mp4:'video/mp4', webm:'video/webm',
    mov:'video/quicktime', mp3:'audio/mpeg', m4a:'audio/mp4', ogg:'audio/ogg',
    wav:'audio/wav', pdf:'application/pdf'
  };
  const aliases = {'audio/x-wav':'audio/wav','audio/mp3':'audio/mpeg','audio/x-m4a':'audio/mp4','audio/m4a':'audio/mp4'};
  const message = text => window.VK?.toast(text);

  function allowed(file, accept) {
    if (!file.size) return false;
    const ext = /\.([^.]+)$/.exec(file.name.toLowerCase())?.[1];
    let type = aliases[file.type] || file.type;
    if (ext==='m4a' && (!type || type==='video/mp4')) type='audio/mp4';
    if (ext==='pdf' && !type) type='application/pdf';
    if (ext==='webm' && type==='audio/webm') return accept.includes('audio/webm');
    if (!Object.values(kinds).includes(type) || (ext && kinds[ext]!==type)) return false;
    return accept.split(',').some(rule => rule===type || rule==='.'+ext || rule===type.split('/')[0]+'/*');
  }

  async function fromFiles(input) {
    const select = files => {
      if (!input.isConnected || input.disabled || !files.length) return;
      input.files = files;
      input.dispatchEvent(new Event('change',{bubbles:true}));
    };
    if (window.showOpenFilePicker && window.DataTransfer) {
      try {
        const picked = await window.showOpenFilePicker({multiple:input.multiple,startIn:'documents'});
        const transfer = new DataTransfer();
        for (const item of picked) transfer.items.add(await item.getFile());
        select(transfer.files);
        return;
      } catch (err) {
        if (err.name==='AbortError') return;
        if (err.name!=='SecurityError' && err.name!=='TypeError') return message('Nuk u hap skedari i zgjedhur.');
      }
    }
    // Pa filtrin e galerisë, telefoni mund të ofrojë menaxherin e skedarëve.
    const picker = document.createElement('input');
    picker.type='file';
    picker.multiple=input.multiple;
    picker.onchange=()=>{
      try { select(picker.files); }
      catch { message('Shfletuesi nuk ia kaloi skedarin formularit.'); }
    };
    picker.click();
  }

  function bind(input) {
    if (bound.has(input) || !input.isConnected) return;
    const drop = input.nextElementSibling?.matches('.care-drop') && input.nextElementSibling;
    const label = input.closest('label');
    if (!drop && (!label || !input.matches('.adm-img input,#vkigFiles,#qAdmin input,[data-bulk]'))) return;
    if (!/image\/|video\/|audio\/|\.png|\.pdf/.test(input.accept)) return;
    bound.add(input);
    if (drop) input.accept = Object.values(kinds).filter(t=>/^(image|video)\//.test(t)).join(',');
    input.addEventListener('change', e => {
      if ([...input.files].every(f=>allowed(f,input.accept))) return;
      e.stopImmediatePropagation();
      input.value='';
      message('Skedari është bosh ose nuk përputhet me formatin e kërkuar.');
    },true);

    const controls=document.createElement('div');
    controls.style.cssText='display:flex;gap:8px;flex-wrap:wrap;align-items:center;max-width:100%';
    const button=(text,action)=>{
      const b=document.createElement('button');
      b.type='button';
      b.className='btn btn--ghost btn--sm';
      const span=document.createElement('span');
      span.textContent=text;
      b.append(span);
      b.onclick=()=>{ if (!input.disabled) action(input); };
      controls.append(b);
    };
    if (drop) {
      // Ruaj zonën ekzistuese të tërheqjes dhe hedhjes.
      drop.firstChild.textContent='Galeria · ose tërhiq foto dhe video këtu';
    } else {
      label.style.display='none';
      if (input.id==='vkigFiles') label.parentElement.style.flexWrap='wrap';
      if (/image\/|video\//.test(input.accept)) button('Galeria',el=>{ el.value=''; el.click(); });
    }
    button(input.hasAttribute('data-bulk')?'Skedarët e mi · shto disa PDF':'Skedarët e mi',fromFiles);
    (drop || label).after(controls);
  }
  const selector='input[type="file"]';
  function scan(node) {
    if (node.nodeType!==1) return;
    if (node.matches(selector)) bind(node);
    else if (node.childElementCount) node.querySelectorAll(selector).forEach(bind);
  }
  window.VKFileChoice={bind};
  scan(document.documentElement);
  new MutationObserver(records=>{
    for (const record of records) record.addedNodes.forEach(scan);
  }).observe(document.documentElement,{childList:true,subtree:true});
})();
