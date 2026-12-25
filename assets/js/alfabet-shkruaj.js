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
      cells.push({text:text.slice(start),glyph:supplemental?key:null,caps});
      if(dig)i++;
    }
    return {text,approx,cells};
  }
  const input=document.getElementById('alphaWriterInput');
  if(!input)return;
  const out=document.getElementById('alphaWriterResult'),note=document.getElementById('alphaWriterNote'),copy=document.getElementById('alphaWriterCopy'),status=document.getElementById('alphaWriterStatus'),download=document.getElementById('alphaWriterDownload');
  if(!out||!note||!copy||!status||!download)return;
  let saving=false;
  function svgGlyph(cell){
    const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),p=document.createElementNS(ns,'path');
    for(const [name,value] of Object.entries({viewBox:'-2 -3 34 44',fill:'none',stroke:'currentColor','stroke-width':'2.75','stroke-linejoin':'round','stroke-linecap':'round',role:'img','aria-label':cell.caps?cell.glyph[0].toUpperCase()+cell.glyph.slice(1):cell.glyph,'data-glyph':cell.glyph,class:'alpha-writer__extra'}))svg.setAttribute(name,value);
    p.setAttribute('d',extraPaths[cell.glyph]);svg.appendChild(p);
    return svg;
  }
  function render(){
    const result=transliterate(input.value);
    out.replaceChildren();
    if(!result.cells.length)out.textContent='…';
    else for(const cell of result.cells)out.append(cell.glyph?svgGlyph(cell):document.createTextNode(cell.text));
    note.hidden=!result.approx;copy.disabled=!result.text.trim();download.disabled=saving||copy.disabled;status.textContent='';
    return result.text;
  }
  input.addEventListener('input',render);
  copy.addEventListener('click',async ()=>{
    const text=transliterate(input.value).text;
    if(!text.trim())return;
    try{
      await navigator.clipboard.writeText(text);
      status.textContent='U kopjua.';
    }catch{
      if(transliterate(input.value).approx){status.textContent='Për shkronjat plotësuese, përdor shkarkimin JPG.';return;}
      const selection=window.getSelection();
      if(selection){const range=document.createRange();range.selectNodeContents(out);selection.removeAllRanges();selection.addRange(range);}
      status.textContent='Mbaje shtypur tekstin për ta kopjuar.';
    }
  });

  // JPG i pavarur nga pamja e ekranit, me fontin real të alfabetit.
  const FONT_SIZE=126, GLYPH_WIDTH=FONT_SIZE*34/44;
  function cellWidth(cell,ctx){return cell.glyph?GLYPH_WIDTH:ctx.measureText(cell.text).width;}
  function wrapCells(cells,width,ctx){
    const lines=[];let line=[],length=0,pending=[];
    function push(){if(line.length){lines.push(line);line=[];length=0;}}
    const words=[];let word=[];
    for(const cell of cells){
      if(/^\s+$/u.test(cell.text)&&!cell.glyph){
        if(word.length){words.push({cells:word,space:false});word=[];}
        words.push({cells:[cell],space:true});
      }else word.push(cell);
    }
    if(word.length)words.push({cells:word,space:false});
    for(const part of words){
      if(part.space){if(line.length)pending.push(...part.cells);continue;}
      const ww=part.cells.reduce((n,c)=>n+cellWidth(c,ctx),0),pw=pending.reduce((n,c)=>n+cellWidth(c,ctx),0);
      if(line.length&&length+pw+ww>width){push();pending=[];}
      if(line.length){line.push(...pending);length+=pw;}
      pending=[];
      for(const cell of part.cells){
        const w=cellWidth(cell,ctx);
        if(line.length&&length+w>width)push();
        line.push(cell);length+=w;
      }
    }
    push();return lines;
  }
  function drawLine(ctx,line,y){
    let x=900-line.reduce((n,c)=>n+cellWidth(c,ctx),0)/2;
    ctx.textAlign='left';
    for(const cell of line){
      if(cell.glyph){
        ctx.save();const scale=FONT_SIZE/44;
        ctx.translate(x+2*scale,y-FONT_SIZE/2+3*scale);ctx.scale(scale,scale);
        ctx.strokeStyle=window.vkPaletteColor("--vk-remap-182f27","#182f27");ctx.lineWidth=2.75;ctx.lineJoin='round';ctx.lineCap='round';
        ctx.stroke(new Path2D(extraPaths[cell.glyph]));ctx.restore();
      }else ctx.fillText(cell.text,x,y);
      x+=cellWidth(cell,ctx);
    }
  }
  download.addEventListener('click',async ()=>{
    const result=transliterate(input.value),text=result.text.trim();
    if(!text||saving)return;
    saving=true;download.disabled=true;status.textContent='Po përgatitet fotografia…';
    try{
      const font='400 126px "Noto Sans Vithkuqi"';
      // Mos prodho fotografi me simbole bosh nëse fonti s'është ngarkuar.
      const faces=await document.fonts.load(font,text);
      if(/[\u{10570}-\u{105BF}]/u.test(text)&&!faces.length)throw Error('Fonti nuk u ngarkua');
      const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{alpha:false});
      if(!ctx)throw Error('Fotografia nuk u krijua');
      canvas.width=1800;
      ctx.font=font+', Georgia, serif';
      const lines=wrapCells(result.cells,1540,ctx);
      canvas.height=Math.max(720,220+lines.length*170);
      ctx.font=font+', Georgia, serif';
      const gradient=ctx.createRadialGradient(900,canvas.height*.42,20,900,canvas.height*.5,Math.max(980,canvas.height*.7));
      gradient.addColorStop(0,window.vkPaletteColor("--vk-remap-fffbed","#fffbed"));gradient.addColorStop(1,window.vkPaletteColor("--vk-remap-e7d1a4","#e7d1a4"));
      ctx.fillStyle=gradient;ctx.fillRect(0,0,canvas.width,canvas.height);
      ctx.strokeStyle=window.vkPaletteColor("--vk-remap-aa8a57-48","#aa8a5748");ctx.lineWidth=3;ctx.strokeRect(42,42,canvas.width-84,canvas.height-84);
      ctx.fillStyle=window.vkPaletteColor("--vk-remap-182f27","#182f27");ctx.textAlign='center';ctx.textBaseline='middle';
      const first=(canvas.height-(lines.length-1)*170)/2;
      lines.forEach((line,i)=>drawLine(ctx,line,first+i*170));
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
