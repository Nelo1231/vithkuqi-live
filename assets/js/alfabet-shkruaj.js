/* Vithkuqi: transliterim në grafemat e koduara në Unicode (U+10570–U+105BF).
   Burimi: WG2 N5138R2, §§3,5,6 dhe tabela Unicode e alfabetit Vithkuqi.
   Gj, zh, rr, xh shfaqen me vektorët plotësues të tabelës së faqes.
   Për kopjimin tekstual, katër tingujt pa kod Unicode përdorin shkrimet historike:
   gj = g+ije; rr = r+r (përafrim); xh = ç; zh = sh+z.
   Kjo nuk është rindërtim i drejtshkrimit historik. */
(function(){
  'use strict';
  const upper={a:0x10570,b:0x10572,c:0x10573,'ç':0x10574,d:0x10575,dh:0x10576,e:0x10577,'ë':0x10578,f:0x10579,g:0x1057a,h:0x1057c,i:0x1057e,j:0x10580,k:0x10581,l:0x10582,ll:0x10583,m:0x10584,n:0x10585,nj:0x10586,o:0x10587,p:0x10588,q:0x10589,r:0x1058a,s:0x1058c,sh:0x1058d,t:0x1058e,th:0x1058f,u:0x10590,v:0x10591,x:0x10592,y:0x10594,z:0x10595};
  const variants={gj:[0x1057a,0x1057f],rr:[0x1058a,0x1058a],xh:[0x10574],zh:[0x1058d,0x10595]};
  const extraPaths={"gj":"M7 16C15 23 22 4 14 4C7 4 6 13 18 18C27 22 25 34 20 33C13 32 4 24 4 32M21 10L25 5","zh":"M9 5C1 3 0 33 9 32C16 31 16 14 14 14C11 14 12 22 15 22C21 22 21 7 16 6C6 3 8 21 12 21M18 32C28 34 29 4 21 5M10 0H20","rr":"M2 3Q7 0 7 6V22C7 33 23 29 25 16C28 3 17 3 17 13C17 23 29 36 17 37Q8 38 8 32","xh":"M10 6C0 3 -1 33 11 32C22 32 21 14 16 14C10 14 11 33 20 32C29 31 29 14 20 8C14 3 12 1 10 4M19 7C25 8 29 3 24 2C20 1 18 4 19 7"};
  const digraphs=new Set(['dh','gj','ll','nj','rr','sh','th','xh','zh']);
  function transliterate(value){
    const tokens=Array.from(String(value).normalize('NFC'));
    let text='',approx=false;const cells=[];
    for(let i=0;i<tokens.length;i++){
      const first=tokens[i], second=tokens[i+1]||'';
      const pair=(first+second).toLowerCase();
      const dig=digraphs.has(pair);
      const key=dig?pair:first.toLowerCase();
      const caps=first===first.toUpperCase()&&first!==first.toLowerCase();
      const start=text.length;
      const supplemental=Object.prototype.hasOwnProperty.call(variants,key);
      if(supplemental){
        const fullCaps=caps&&second===second.toUpperCase();
        text+=variants[key].map((cp,pos)=>String.fromCodePoint(cp+((pos===0?caps:fullCaps)?0:39))).join('');
        approx=true;
      }else if(Object.prototype.hasOwnProperty.call(upper,key)){
        text+=String.fromCodePoint(upper[key]+(caps?0:39));
      }else text+=first;
      cells.push({text:text.slice(start),glyph:supplemental?key:null,caps,letter:supplemental||Object.prototype.hasOwnProperty.call(upper,key)});
      if(dig)i++;
    }
    return {text,approx,cells};
  }

  // I njëjti shkrues në ballinë, Abetare dhe Fjalor; ruaj një instancë të vetme.
  const writer=document.getElementById('alphaWriter');
  if(!writer)return;
  if(window.VKPages?.key==='fjalori'){
    const room=document.getElementById('wordRoom');
    if(room){room.before(writer);room.classList.add('vk-shkrues-i-perbashket');}
  }
  let input=document.getElementById('alphaWriterInput');
  const out=document.getElementById('alphaWriterResult'),note=document.getElementById('alphaWriterNote'),copy=document.getElementById('alphaWriterCopy'),status=document.getElementById('alphaWriterStatus'),download=document.getElementById('alphaWriterDownload');
  if(!out||!note||!copy||!status||!download||!input)return;
  const LIMIT=1200;
  const textarea=document.createElement('textarea');
  for(const attr of Array.from(input.attributes)){
    if(!['type','value','maxlength'].includes(attr.name))textarea.setAttribute(attr.name,attr.value);
  }
  textarea.rows=4;textarea.maxLength=LIMIT;textarea.value=input.value;
  textarea.placeholder='Shkruaj emrin, një fjali ose një tekst…';
  input.replaceWith(textarea);input=textarea;
  const intro=writer.querySelector('.alpha-writer__head p');
  if(intro)intro.textContent='Shkruaj në shqip, me shkronja të mëdha e të vogla, pikësim dhe paragrafë. Shkarko tekstin në një kartelë të punuar posaçërisht.';
  const count=document.createElement('small');count.className='alpha-writer__count';
  input.after(count);
  const paper=out.parentElement;
  const title=document.createElement('small');title.className='alpha-writer__paper-title';title.textContent='ALFABETI I VITHKUQIT · 1844';
  const seal=document.createElement('small');seal.className='alpha-writer__paper-sign';seal.textContent='VITHKUQI.COM';
  paper.prepend(title);paper.append(seal);
  const styles=document.createElement('style');
  styles.textContent=
    '#fjalori .alpha-writer{min-width:0;display:grid;gap:14px;margin:0 0 24px;padding:clamp(17px,3vw,30px);border:1px solid var(--vk-remap-ecffda-35,#ecffda35);border-radius:26px;background:linear-gradient(150deg,var(--vk-remap-2c4940-e6,#2c4940e6),var(--vk-remap-0c201e-f7,#0c201ef7));color:var(--vk-remap-f4f2e6,#f4f2e6)}'+
    '#wordRoom.vk-shkrues-i-perbashket .word-studio{display:none!important}'+
    '#alphaWriterInput{resize:vertical;min-height:6rem;line-height:1.55;font-weight:500}'+
    '.alpha-writer__count{justify-self:end;opacity:.8;font:500 12px/1.4 var(--sans);margin-top:-9px}'+
    '#alphaWriter .alpha-writer__paper{position:relative;display:grid;justify-items:center;gap:1rem;border:1px solid #b59d71;padding:clamp(24px,4vw,48px) clamp(22px,4vw,62px);min-height:210px;background:radial-gradient(ellipse at 35% 30%,#fffcf3,#f1e2c5);box-shadow:inset 0 0 0 5px #f4e6cb,inset 0 0 0 6.5px #8c3833,inset 0 0 0 10px #f4e6cb,inset 0 0 0 11px #af8757;color:#26394b;border-radius:12px;overflow:hidden}'+
    '.alpha-writer__paper-title,.alpha-writer__paper-sign{font:600 clamp(10px,1.7vw,13px)/1.4 Georgia,serif;letter-spacing:.16em;color:#79342f;text-align:center}.alpha-writer__paper-sign{font-size:10px;letter-spacing:.21em}'+
    '#alphaWriterResult{width:100%;max-width:100%;font:400 clamp(27px,5.3vw,50px)/1.72 "Noto Sans Vithkuqi",Georgia,serif;word-spacing:.22em;color:#26394b;overflow-wrap:anywhere;white-space:pre-wrap}'+
    '#alphaWriterResult .vk-alpha-lower{font-size:.86em}#alphaWriterResult .alpha-writer__extra.vk-alpha-lower{width:.665em;height:.86em;vertical-align:-.1em;font-size:inherit}'+
    '.alpha-writer__keyboard{border:1px solid var(--vk-remap-e3efda-42,#e3efda42);border-radius:14px;padding:.55rem .7rem}.alpha-writer__keyboard summary{cursor:pointer;padding:.35rem;min-height:35px;font:600 14px/1.5 var(--sans)}'+
    '.alpha-writer__keys{display:grid;grid-template-columns:repeat(auto-fit,minmax(44px,1fr));gap:6px;margin:.4rem 0}.alpha-writer__keys button{display:grid;place-content:center;justify-items:center;gap:1px;min-width:0;min-height:48px;background:#ffffff0a;color:inherit;border:1px solid #ffffff24;border-radius:8px;cursor:pointer;font:500 18px/1.2 "Noto Sans Vithkuqi",Georgia,serif}.alpha-writer__keys small{font:500 10px/1.2 var(--sans);opacity:.8}.alpha-writer__keys svg{width:1em;height:1em}.alpha-writer__keys .vk-alpha-lower{font-size:15px}.alpha-writer__keys button:focus-visible{outline:2px solid currentColor;outline-offset:2px}.alpha-writer__keys button[aria-pressed="true"]{background:#ffffff26}.alpha-writer__keys button[data-special="1"]{font:600 13px/1.3 var(--sans)}'+
    '@media(max-width:520px){#fjalori .alpha-writer{padding:16px;gap:11px;border-radius:22px}#alphaWriter .alpha-writer__paper{min-height:190px;padding:24px 22px}.alpha-writer__keys{grid-template-columns:repeat(6,minmax(0,1fr));gap:4px}}';
  document.head.append(styles);
  let saving=false;
  function svgGlyph(cell){
    const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),p=document.createElementNS(ns,'path');
    for(const [name,value] of Object.entries({viewBox:'-2 -3 34 44',fill:'none',stroke:'currentColor','stroke-width':'2.75','stroke-linejoin':'round','stroke-linecap':'round',role:'img','aria-label':cell.caps?cell.glyph[0].toUpperCase()+cell.glyph.slice(1):cell.glyph,'data-glyph':cell.glyph,class:'alpha-writer__extra'+(!cell.caps?' vk-alpha-lower':'')}))svg.setAttribute(name,value);
    p.setAttribute('d',extraPaths[cell.glyph]);svg.appendChild(p);
    return svg;
  }
  function cellNode(cell){
    if(cell.glyph)return svgGlyph(cell);
    if(cell.letter&&!cell.caps){
      const span=document.createElement('span');span.className='vk-alpha-lower';span.textContent=cell.text;return span;
    }
    return document.createTextNode(cell.text);
  }
  function render(){
    const result=transliterate(input.value);
    out.replaceChildren();
    if(!result.cells.length)out.textContent='…';
    else for(const cell of result.cells)out.append(cellNode(cell));
    count.textContent=input.value.length+' / '+LIMIT+' shenja';
    note.hidden=!result.approx;copy.disabled=!result.text.trim();download.disabled=saving||copy.disabled;status.textContent='';
    return result.text;
  }
  input.addEventListener('input',render);
  // E njëjta tastierë me shkronja, hapësirë, pikësim dhe rresht të ri.
  const keyboard=document.createElement('details');keyboard.className='alpha-writer__keyboard';
  const summary=document.createElement('summary');summary.textContent='Tastiera e alfabetit';keyboard.append(summary);
  const keys=document.createElement('div');keys.className='alpha-writer__keys';keyboard.append(keys);
  paper.after(keyboard);
  let major=false;
  const letters='a b c ç d dh e ë f g gj h i j k l ll m n nj o p q r rr s sh t th u v x xh y z zh'.split(' ');
  function insert(value,remove=false){
    const start=input.selectionStart,end=input.selectionEnd;
    if(remove){
      const prev=start===end?Math.max(0,start-(Array.from(input.value.slice(0,start)).pop()?.length||1)):start;
      input.setRangeText('',prev,end,'end');
    }else if(input.value.length+value.length-(end-start)<=LIMIT)input.setRangeText(value,start,end,'end');
    else{status.textContent='Teksti mund të ketë deri në '+LIMIT+' shenja.';return;}
    render();
  }
  function paintKeys(){
    keys.replaceChildren();
    function key(label,action,cell){
      const b=document.createElement('button');b.type='button';b.setAttribute('aria-label',label);
      if(cell){b.append(cellNode(cell));const small=document.createElement('small');small.textContent=label;b.append(small);}
      else{b.textContent=label;b.dataset.special='1';}
      b.addEventListener('mousedown',e=>e.preventDefault());
      b.addEventListener('click',action);keys.append(b);return b;
    }
    const shift=key('Aa',()=>{major=!major;paintKeys();keys.firstElementChild.focus();});shift.setAttribute('aria-label','Shkronjat e mëdha');shift.setAttribute('aria-pressed',String(major));
    for(const letter of letters){
      const v=major?letter[0].toUpperCase()+letter.slice(1):letter;
      key(v,()=>insert(v),transliterate(v).cells[0]);
    }
    for(const p of ['.',',',';',':','?','!','–','«','»','“','”','(',')'])key(p,()=>insert(p));
    key('Hapësirë',()=>insert(' '));key('Rresht',()=>insert('\n'));key('⌫',()=>insert('',true)).setAttribute('aria-label','Fshi shenjën');
  }
  paintKeys();
  copy.addEventListener('click',async ()=>{
    const result=transliterate(input.value),text=result.text;
    if(!text.trim())return;
    try{
      await navigator.clipboard.writeText(text);
      status.textContent=result.approx?'U kopjua me trajtat historike të shkronjave plotësuese.':'U kopjua.';
    }catch{
      if(result.approx){status.textContent='Për shkronjat plotësuese, përdor shkarkimin JPG.';return;}
      const selection=window.getSelection();
      if(selection){const range=document.createRange();range.selectNodeContents(out);selection.removeAllRanges();selection.addRange(range);}
      status.textContent='Mbaje shtypur tekstin për ta kopjuar.';
    }
  });

  // Kartelë e re, e frymëzuar nga korniza e Ëvetarit (1844).
  // Ngjyrat e kartelës nuk ndryshojnë me paletën e faqes.
  const W=1800,MAX_H=4096,INK='#25374b',RED='#78332f',GOLD='#a78349';
  const isSpace=c=>!c.glyph&&/^[^\S\n]+$/u.test(c.text);
  const isBreak=c=>!c.glyph&&c.text==='\n';
  const fontAt=size=>'400 '+size+'px "Noto Sans Vithkuqi", Georgia, serif';
  const cellSize=(cell,size)=>cell.letter&&!cell.caps?size*.86:size;
  function cellWidth(cell,ctx,size){
    if(isSpace(cell))return size*(cell.text==='\t'?.9:.50);
    const s=cellSize(cell,size);
    if(cell.glyph)return s*34/44;
    ctx.font=fontAt(s);return ctx.measureText(cell.text).width;
  }
  function wrapCells(cells,width,ctx,size){
    const lines=[];let line=[],length=0,pending=[],word=[];
    const add=c=>{line.push(c);length+=cellWidth(c,ctx,size);};
    function push(){lines.push(line);line=[];length=0;}
    function flushWord(){
      if(!word.length)return;
      const ww=word.reduce((n,c)=>n+cellWidth(c,ctx,size),0),pw=pending.reduce((n,c)=>n+cellWidth(c,ctx,size),0);
      if(line.length&&length+pw+ww>width){push();pending=[];}
      if(line.length)for(const c of pending)add(c);
      pending=[];
      for(const c of word){
        const w=cellWidth(c,ctx,size);
        if(line.length&&length+w>width)push();
        add(c);
      }
      word=[];
    }
    for(const c of cells){
      if(isBreak(c)){flushWord();pending=[];push();}
      else if(isSpace(c)){flushWord();pending.push(c);}
      else word.push(c);
    }
    flushWord();
    if(line.length||!lines.length)push();
    return lines;
  }
  function drawLine(ctx,line,baseline,size){
    let x=(W-line.reduce((n,c)=>n+cellWidth(c,ctx,size),0))/2;
    ctx.textAlign='left';ctx.textBaseline='alphabetic';ctx.fillStyle=INK;
    for(const cell of line){
      const s=cellSize(cell,size);
      if(cell.glyph){
        ctx.save();const scale=s/44;
        ctx.translate(x+2*scale,baseline-s*.82+3*scale);ctx.scale(scale,scale);
        ctx.strokeStyle=INK;ctx.lineWidth=2.75;ctx.lineJoin='round';ctx.lineCap='round';
        ctx.stroke(new Path2D(extraPaths[cell.glyph]));ctx.restore();
      }else if(!isSpace(cell)){
        ctx.font=fontAt(s);ctx.fillText(cell.text,x,baseline);
      }
      x+=cellWidth(cell,ctx,size);
    }
  }
  function diamond(ctx,x,y,r,fill){
    ctx.beginPath();ctx.moveTo(x,y-r);ctx.lineTo(x+r,y);ctx.lineTo(x,y+r);ctx.lineTo(x-r,y);ctx.closePath();ctx.fillStyle=fill;ctx.fill();
  }
  function corner(ctx,x,y,sx,sy){
    ctx.save();ctx.translate(x,y);ctx.scale(sx,sy);
    ctx.strokeStyle=RED;ctx.lineWidth=3;ctx.lineCap='round';ctx.lineJoin='round';
    ctx.stroke(new Path2D('M0 120 C20 85 19 32 49 18 C80 2 101 27 86 43 C72 57 49 46 57 32 M0 120 C25 71 73 64 120 65 M0 0 C74 0 111 14 120 65 M32 17 C23 50 38 73 67 79 C92 83 102 102 93 119 M18 49 C37 52 51 40 49 21 M49 83 C63 61 88 51 115 61'));
    ctx.fillStyle=GOLD;
    for(const [a,b,r] of [[0,0,8],[119,65,5],[93,119,5],[1,120,5],[49,18,4]])diamond(ctx,a,b,r,GOLD);
    ctx.restore();
  }
  function middleRule(ctx,y){
    ctx.strokeStyle=GOLD;ctx.lineWidth=2;
    ctx.beginPath();ctx.moveTo(300,y);ctx.lineTo(W/2-35,y);ctx.moveTo(W/2+35,y);ctx.lineTo(W-300,y);ctx.stroke();
    diamond(ctx,W/2,y,12,RED);diamond(ctx,W/2-22,y,4,GOLD);diamond(ctx,W/2+22,y,4,GOLD);
  }
  function decorate(ctx,h){
    const gradient=ctx.createRadialGradient(W*.42,h*.35,0,W*.50,h*.50,Math.max(W*.7,h*.72));
    gradient.addColorStop(0,'#fffdf4');gradient.addColorStop(.65,'#f9eed9');gradient.addColorStop(1,'#e4cfaa');
    ctx.fillStyle=gradient;ctx.fillRect(0,0,W,h);
    // Fije të imta letre, të qëndrueshme nga një shkarkim te tjetri.
    let seed=1844;
    for(let i=0;i<Math.min(6500,Math.floor(W*h/450));i++){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;const x=seed%W;
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;const y=seed%h;
      ctx.fillStyle=i%2?'rgba(144,105,57,.032)':'rgba(255,255,255,.22)';ctx.fillRect(x,y,i%5+1,1);
    }
    for(const [inset,lw,color] of [[35,6,RED],[49,2,GOLD],[73,3,GOLD],[83,1,RED]]){
      ctx.strokeStyle=color;ctx.lineWidth=lw;ctx.strokeRect(inset,inset,W-2*inset,h-2*inset);
    }
    corner(ctx,86,86,1,1);corner(ctx,W-86,86,-1,1);corner(ctx,86,h-86,1,-1);corner(ctx,W-86,h-86,-1,-1);
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=RED;
    ctx.font='600 43px Georgia, serif';ctx.fillText('ALFABETI I VITHKUQIT',W/2,133);
    ctx.font='italic 30px Georgia, serif';ctx.fillStyle=INK;ctx.fillText('Naum Veqilharxhi · 1844',W/2,181);
    middleRule(ctx,220);middleRule(ctx,h-155);
    ctx.fillStyle=RED;ctx.font='600 27px Georgia, serif';ctx.fillText('V I T H K U Q I . C O M',W/2,h-113);
  }
  download.addEventListener('click',async ()=>{
    const result=transliterate(input.value),text=result.text.trim();
    if(!text||saving)return;
    saving=true;download.disabled=true;status.textContent='Po përgatitet fotografia…';
    try{
      const faces=await document.fonts.load(fontAt(126),text);
      if(/[\u{10570}-\u{105BF}]/u.test(text)&&!faces.length)throw Error('Fonti nuk u ngarkua');
      const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{alpha:false});
      if(!ctx)throw Error('Fotografia nuk u krijua');
      canvas.width=W;
      const cells=result.cells.slice();
      while(cells.length&&(isSpace(cells[0])||isBreak(cells[0])))cells.shift();
      while(cells.length&&(isSpace(cells[cells.length-1])||isBreak(cells[cells.length-1])))cells.pop();
      let size=cells.length<45?126:cells.length<180?100:cells.length<500?83:68,lines,spacing,h;
      do{
        lines=wrapCells(cells,1420,ctx,size);
        spacing=size*1.55;
        h=Math.max(960,Math.ceil(460+lines.length*spacing));
        if(h<=MAX_H)break;
        size-=4;
      }while(size>=28);
      if(h>MAX_H){status.textContent='Teksti ka shumë rreshta. Ndaje në dy kartela për ta ruajtur të lexueshëm.';return;}
      canvas.height=h;
      decorate(ctx,h);
      const first=240+(h-440-(lines.length-1)*spacing)/2+size*.32;
      lines.forEach((line,i)=>drawLine(ctx,line,first+i*spacing,size));
      const blob=await new Promise((resolve,reject)=>canvas.toBlob(b=>b&&b.type==='image/jpeg'?resolve(b):reject(Error('JPG nuk u krijua')),'image/jpeg',.96));
      const url=URL.createObjectURL(blob),a=document.createElement('a');
      a.href=url;a.download='Alfabeti-i-Vithkuqit.jpg';a.rel='noopener';
      document.body.appendChild(a);a.click();a.remove();
      setTimeout(()=>URL.revokeObjectURL(url),60000);
      status.textContent='Fotografia JPG u përgatit për shkarkim.';
    }catch(e){status.textContent='Fotografia nuk u krijua. Provo sërish pasi të ngarkohet alfabeti.';}
    finally{saving=false;download.disabled=!transliterate(input.value).text.trim();}
  });
  render();
})();
