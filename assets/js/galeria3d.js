// Hapësira e ekspozitës. Një njësi e skenës përfaqëson një metër.
window.VKGallery=function(canvas,ui){
 'use strict';
 const T=window.THREE,pi=Math.PI,half=pi/2;
 const engine=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'low-power'});
 const scene=new T.Scene(),eye=new T.PerspectiveCamera(56,1,.035,48);
 eye.rotation.order='YXZ';
 const abort=new AbortController(),listen=(el,k,fn)=>el.addEventListener(k,fn,{signal:abort.signal});
 const clamp=T.MathUtils.clamp,mod=(n,b)=>(n%b+b)%b;
 const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
 let seed=9276;
 function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 let disposed=false,frame=0,room=0,current=0,flight=null,last=0,held=0,drag=null;
 const keys=new Set(),mounts=[],pick=[],rooms=ui.rooms,roomCount=rooms.length;
 const slots=['Paneli qendror','Korniza 1','Korniza 2','Korniza 3','Korniza 4','Vitrina 1','Vitrina 2'];
 let route=[],bounds=[],depth=6;
 const resources=new Set();
 function track(x){resources.add(x);return x}
 function paint(w,h,draw){
   const c=document.createElement('canvas'); c.width=w;c.height=h;
   const ctx=c.getContext('2d');draw(ctx,w,h);
   const t=track(new T.CanvasTexture(c));t.colorSpace=T.SRGBColorSpace;t.anisotropy=Math.min(8,engine.capabilities.getMaxAnisotropy());return t;
 }
 function fill(c,color,x,y,w,h){c.fillStyle=color;c.fillRect(x,y,w,h)}
 function glow(c,x,y,w,h,color){
   c.save();c.translate(x,y);c.scale(w,h);
   const g=c.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,color);g.addColorStop(1,'transparent');
   fill(c,g,-1,-1,2,2);c.restore();
 }
 function grain(c,w,h,strength){
   const im=c.getImageData(0,0,w,h),d=im.data;
   for(let i=0;i<d.length;i+=4){
     const n=strength*(random()-.5);
     d[i]+=n;d[i+1]+=n;d[i+2]+=n
   }
   c.putImageData(im,0,0)
 }
 function finish(c,w,h){
   for(const [a,b] of [[0,.7],[.045,.15],[.14,0],[.8,0],[.95,.19],[1,.8]]){
     if(a===0)c.vignette=c.createLinearGradient(0,0,0,h);
     c.vignette.addColorStop(a,'rgba(0,0,0,'+b+')');
   }
   fill(c,c.vignette,0,0,w,h);grain(c,w,h,9)
 }
 function wall(side,plaster=false){
   return paint(1536,640,(c,w,h)=>{
     fill(c,plaster?'#b3a694':'#193432',0,0,w,h);
     for(let i=0;i<3200;i++)glow(c,random()*w,random()*h,random()*28+2,random()*35+4,random()>.5?'#e1b88309':'#0508070b');
     for(const x of side?[384,1152]:[210,768,1326]){
       glow(c,x,300,side?380:300,390,'#96785379');
       glow(c,x,212,side?220:136,284,'#ffe4a567');
       glow(c,x,154,104,160,'#fff4d252');
     }
     for(const x of [0,1536])glow(c,x,h/2,130,1000,'#000c');
     finish(c,w,h);
   })
 }
 const timber=paint(1024,256,(c,w,h)=>{
   fill(c,'#58301e',0,0,w,h);
   for(let i=0;i<980;i++){
     const y=random()*h;
     c.strokeStyle=random()>.54?'#180e0b35':'#99654932';c.lineWidth=random()*3;
     c.beginPath();c.moveTo(0,y);c.bezierCurveTo(320,y+10,480,y-12,1024,y+5*random());c.stroke()
   }
   finish(c,w,h)
 });
 const floor=paint(1536,1536,(c,w,h)=>{
   fill(c,'#291d18',0,0,w,h);
   for(let row=0;row<48;row++)for(let j=-1;j<6;j++){
     const x=256*j+row%3*85,y=32*row;
     fill(c,['#805338','#6b442e','#75503a','#725033','#78553c'][Math.floor(5*random())],x,y,255,31);
     for(let i=0;i<140;i++)fill(c,random()>.5?'#180c0625':'#efbf9320',x+random()*180,y+random()*30,random()*75,random()*1.8);
     fill(c,'#e5c79d4d',x,y,255,1);
   }
   for(const [s,width,col] of [[110,46,'#2c211b'],[89,3,'#bd955a'],[128,4,'#ba9055'],[141,3,'#3b2d23']]){
     c.strokeStyle=col;c.lineWidth=width;c.strokeRect(s,s,w-s*2,h-s*2)
   }
   for(let i=0;i<4;i++){
     c.save();c.translate(w/2,h/2);c.rotate(i*half);c.translate(-w/2,-h/2);
     glow(c,w/2,0,w,260,'#120d0bed');glow(c,w/2,0,w,64,'#000b');c.restore()
   }
   for(const x of [208,768,1328])glow(c,x,168,155,300,'#ffcd8878');
   for(const x of [122,1414])for(const y of [384,1152])glow(c,x,y,240,153,'#ffc98f67');
   glow(c,768,768,460,460,'#f7c88641');grain(c,w,h,14)
 });
 const shadow=paint(128,128,c=>glow(c,64,64,64,64,'#090604e8'));
 const unit=track(new T.BoxGeometry()),sheet=track(new T.PlaneGeometry()),mats=new Map();
 function surface(value){
   if(value?.isMaterial)return value;
   if(!mats.has(value))mats.set(value,track(value?.isTexture?new T.MeshBasicMaterial({map:value}):new T.MeshLambertMaterial({color:value})));
   return mats.get(value)
 }
 function put(parent,obj,x,y,z,rot=0){
   parent.add(obj);obj.position.set(x,y,z);obj.rotation.y=rot;return obj
 }
 function group(parent,x,y,z,rot){return put(parent,new T.Group(),x,y,z,rot)}
 function box(parent,x,y,z,w,h,d,mat){
   const mesh=put(parent,new T.Mesh(unit,surface(mat)),x,y,z);mesh.scale.set(w,h,d);return mesh
 }
 function plane(parent,x,y,z,w,h,mat,rx=0){
   const mesh=put(parent,new T.Mesh(sheet,surface(mat)),x,y,z);mesh.scale.set(w,h,1);mesh.rotation.x=rx;return mesh
 }
 function clearMat(options){return track(new T.MeshBasicMaterial({transparent:true,depthWrite:false,...options}))}
 const soft=clearMat({map:shadow}),gold=0xc79950,light=0xffdc8d,black=0x160f0c;
 const lamp=track(new T.MeshBasicMaterial({color:0xffeab9}));
 // Teksturat ruhen me faqen edhe kur ajo hapet drejtpërdrejt nga disku.
 function texture(name,repeat,linear=false){
   const src=window.VKSurface?.[name];
   if(!src)return null;
   const t=track(new T.TextureLoader().load(src,()=>{reflectionDirty=true;requestDraw()}));
   t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(repeat,repeat);
   if(!linear)t.colorSpace=T.SRGBColorSpace;
   t.anisotropy=Math.min(8,engine.capabilities.getMaxAnisotropy());
   return t
 }
 let reflectionDirty=true;
 const hardwood=track(new T.MeshStandardMaterial({
   color:0x976b54,map:texture('wood_table_001_diff',1)||timber,
   normalMap:texture('wood_table_001_nor_gl',1,true),roughness:.52
 }));
 mats.set(timber,hardwood);
 const brass=track(new T.MeshStandardMaterial({color:0xdda558,metalness:.73,roughness:.34}));
 const skylight=new T.HemisphereLight(0xfff2dc,0xb9977d,1.48);
 scene.add(skylight);
 put(scene,new T.DirectionalLight(0xffdeb7,1.74),3,6,4);
 put(scene,new T.DirectionalLight(0xfff7e9,.94),-5,2,-4);
 const spots=[];
 for(const x of [-4.4,0,4.4]){
   const lamp=put(scene,new T.SpotLight(0xffe0a9,18,6,pi/4,.9,2),x,4.58,-4.35);
   spots.push(lamp);
   lamp.target=put(scene,new T.Object3D(),x,1.78,-5.82)
 }
 const oak=texture('wood_floor_diff',4.3);
 const floorMat=track(new T.MeshStandardMaterial({
   color:0xe4c39a,map:oak||floor,roughness:.58,
   normalMap:texture('wood_floor_nor_gl',4.3,true),normalScale:new T.Vector2(.34,.34)
 }));
 const boards=plane(scene,0,0,0,12,12,floorMat,-half);
 const floorLight=plane(scene,0,.001,0,12,12,clearMat({map:floor,opacity:.36}),-half);
 const glossy=track(new T.WebGLRenderTarget(512,320,{depthBuffer:true,minFilter:T.LinearFilter}));
 const reflected=new T.PerspectiveCamera(),size2=new T.Vector2();
 const mirror=plane(scene,0,.002,0,12,12,track(new T.ShaderMaterial({
   uniforms:{tex:{value:glossy.texture},resolution:{value:size2},ripple:{value:floorMat.normalMap||floor}},
   vertexShader:'varying vec2 ground;void main(){ground=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`uniform sampler2D tex,ripple;uniform vec2 resolution;varying vec2 ground;
   void main(){
     vec2 p=gl_FragCoord.xy/resolution;p.y=1.-p.y;
     vec2 n=texture2D(ripple,ground*4.3).rg-.5;
     p+=n*.05;
     vec3 radiance=vec3(0.);
     for(int i=-3;i<=3;i++){
       float j=float(i);radiance+=texture2D(tex,p+vec2(j*.001,j*.006)).rgb/7.;
     }
     gl_FragColor=vec4(radiance,clamp(p.y*.32,.07,.24));
     #include <colorspace_fragment>
   }`,transparent:true,depthWrite:false
 })),-half);
 mirror.renderOrder=-2;floorLight.renderOrder=-3;
 const capture=track(new T.WebGLCubeRenderTarget(128,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter}));
 const envCam=new T.CubeCamera(.1,26,capture);
 envCam.position.set(0,1.45,-.5);
 const glass=track(new T.MeshPhysicalMaterial({
   color:0x94bfc8,roughness:.08,metalness:.3,transparent:true,opacity:.16,
   side:T.FrontSide,depthWrite:false,envMapIntensity:1.7
 }));
 function drawRoom(){
   if(reflectionDirty){
     reflectionDirty=false;
     glass.visible=mirror.visible=false;
     const prev=scene.environment;scene.environment=null;
     envCam.update(engine,scene);
     scene.environment=prev||capture.texture;
     glass.visible=true;
     brass.envMapIntensity=1.65;
     hardwood.envMapIntensity=.45;
     floorMat.envMapIntensity=.32
   }
   reflected.copy(eye);reflected.position.y*=-1;
   reflected.rotation.set(-eye.rotation.x,eye.rotation.y,0,'YXZ');
   boards.visible=floorLight.visible=mirror.visible=false;
   engine.getDrawingBufferSize(size2);
   engine.setRenderTarget(glossy);engine.render(scene,reflected);engine.setRenderTarget(null);
   boards.visible=floorLight.visible=mirror.visible=true;
   engine.render(scene,eye)
 }
 const ceiling=group(scene,0,0,0);
 box(ceiling,0,5.05,0,12,.1,12,0x281a15);
 const sideMap=wall(true),frontMap=wall(false);
 const faces=[];
 for(let i=0;i<8;i++){
   const face=group(scene,0,0,0,i*half);face.translateZ(-6);faces.push(face);
   plane(face,0,2.5,0,12,5,i%2?sideMap:frontMap);
   for(const [y,h,d,m] of [[.14,.28,.14,timber],[.286,.018,.16,brass],[.33,.055,.12,timber],[4.5,.07,.15,timber],[4.56,.023,.18,light],[4.68,.21,.22,timber],[4.81,.02,.25,brass],[4.92,.19,.4,timber]]){
     box(face,0,y,d/2,12,h,d,m)
   }
   if(i>3)continue;
   for(const x of i%2?[-5.8,0,5.8]:[-5.8,-3.12,3.12,5.8]){
     box(face,x,2.44,.095,.31,4.55,.23,timber);
     for(const dx of [-.13,.13])box(face,x+dx,2.43,.22,.024,4.24,.03,brass);
     for(const y of [.4,4.37]){
       box(face,x,y,.15,.44,.22,.32,timber);
       box(face,x,y+(y<1?.118:-.118),.15,.45,.025,.34,light)
     }
   }
 }
 for(const z of [-5,-2.5,0,2.5,5]){
   box(ceiling,0,4.85,z,12,.28,.24,timber);
   box(ceiling,0,4.71,z,12,.014,.065,brass);
   for(const x of [-4.4,-2.2,0,2.2,4.4]){
     box(ceiling,x,4.59,z,.14,.2,.14,black);
     box(ceiling,x,4.48,z,.12,.02,.12,lamp)
   }
 }
 // Panelet, ndriçimi i ngrohtë dhe vitrinat e ekspozitës.
 const colors=['#133633','#50252a','#182c43','#48352c','#242832'];

 const rim=clearMat({color:0xe6ffff,opacity:.28});
 const glowMap=paint(256,128,c=>glow(c,128,64,128,64,'#ffcf763d'));
 const halo=clearMat({map:glowMap,blending:T.AdditiveBlending});
 function panel(w,h,color,title,number){
   return paint(w,h,(c,w,h)=>{
     fill(c,color,0,0,w,h);
     glow(c,w/2,h*.24,w*.76,h*.81,'#fbe0a03e');
     for(let i=0;i<4;i++){
       c.strokeStyle=i%2?'#c99954':'#f8dea0';c.lineWidth=i===0?5:1;
       const pad=[12,22,25,46][i];
       c.strokeRect(pad,pad,w-2*pad,h-2*pad)
     }
     c.strokeStyle='#f1cc8c';c.lineWidth=2;
     for(const x of [46,w-46])for(const y of [46,h-46]){
       c.beginPath();c.arc(x,y,16,0,2*pi);c.stroke();
     }
     c.textAlign='center';c.fillStyle='#fae3ad';
     if(title){
       c.save();c.translate(w/2-67,h*.24-60);c.scale(2.7,2.7);
       c.strokeStyle='#f7ce87';c.lineWidth=2;c.lineJoin='round';c.lineCap='round';
       c.stroke(new Path2D('M5 37 20 13 35 37H45L32 18 26 24M13 37 20 26 27 37'));
       c.beginPath();c.arc(31,11,2,0,2*pi);c.fill();c.restore();
       c.font='500 26px Georgia';c.fillText('V I T H K U Q I   /   M U Z E U',w/2,h*.41);
       c.font='italic 78px Georgia';c.fillText(title,w/2,h*.59,w*.86);
       c.font='32px Georgia';c.fillText('S A L L A   '+number,w/2,h*.77);
     }else{
       c.font='44px Georgia';c.fillText(number,w/2,h*.52);
       for(const y of [h*.39,h*.61]){
         fill(c,'#cfaa6d',w*.35,y,w*.30,1);
         c.save();c.translate(w/2,y);c.rotate(pi/4);fill(c,'#e6c083',-5,-5,10,10);c.restore()
       }
     }
     finish(c,w,h)
   });
 }
 // Rozeta të gdhendura, stola dhe ndriçim i tërthortë nga dritaret.
 const millwork=paint(512,512,(c,w,h)=>{
   c.translate(256,256);c.strokeStyle='#d7aa57';c.lineWidth=4;
   for(const r of [82,88,192,207,244]){
     c.beginPath();c.arc(0,0,r,0,pi*2);c.stroke()
   }
   for(let j=0;j<24;j++){
     c.rotate(pi/12);
     c.beginPath();c.moveTo(0,78);c.bezierCurveTo(84,161,0,209,0,209);c.bezierCurveTo(-15,194,-48,119,0,78);c.stroke();
     c.beginPath();c.arc(0,226,6,0,2*pi);c.fillStyle='#ddaf62';c.fill()
   }
 });
 const ornament=clearMat({map:millwork,opacity:.75});
 for(const face of faces.slice(4)){
   box(face,0,2.48,.02,10,4.04,.036,timber);
   for(const x of [-4.8,4.8])box(face,x,2.48,.044,.06,3.88,.018,brass);
   plane(face,0,2.52,.055,6,1.48,ornament);
   for(const y of [1.18,3.86])box(face,0,y,.047,8,.018,.018,brass);
   plane(face,0,3.32,.08,11,3,halo)
 }
 for(const face of faces.slice(0,4)){
   for(const x of [-4.43,4.43]){
     plane(face,x,3.97,.035,.52,.52,ornament);
     for(const dx of [-.36,.36])box(face,x+dx,3.97,.03,.24,.009,.01,brass)
   }
 }
 const benches=[],stands=[],pools=[];
 for(const sign of [-1,1]){
   const bench=group(scene,sign*4.65,0,3.35,half);
   benches.push(bench);
   plane(bench,0,.008,0,3.46,1.46,soft,-half);
   for(const x of [-.87,.87])for(const z of [-.21,.21]){
     box(bench,x,.19,z,.082,.37,.082,timber);
     box(bench,x,.08,z,.086,.05,.086,brass)
   }
   box(bench,0,.37,0,2.02,.09,.65,timber);
   box(bench,0,.425,0,2,.014,.635,brass);
   box(bench,0,.48,0,1.99,.11,.63,0x5b2823);
 }
 const daylight=paint(512,512,(c,w,h)=>{
   c.translate(256,256);c.rotate(.23);c.translate(-256,-256);
   c.shadowColor='#ffd9ad';c.shadowBlur=26;
   for(let x=0;x<4;x++)for(let y=0;y<3;y++)
     fill(c,'#ffe2b3',70+94*x,90+114*y,84,104)
 });
 const lightFall=clearMat({map:daylight,opacity:.145,blending:T.AdditiveBlending});
 for(const sign of [-1,1]){
   const pool=plane(scene,sign*3.65,.003,2.88,5,3.1,lightFall,-half);
   pools.push(pool);
   pool.renderOrder=-1
 }
 const signMaterial=track(new T.MeshBasicMaterial());
 let signRoom=-1;
 const backs=colors.map(color=>surface(paint(512,512,(c,w,h)=>{
   fill(c,color,0,0,w,h);glow(c,w/2,h*.2,w*.62,h,'#d0ba8c40');finish(c,w,h)
 })));
 const pivot=group(faces[2],0,2.28,.14);
 box(pivot,0,0,-.07,4.96,3.05,.1,timber);
 plane(pivot,0,0,0,4.8,2.88,signMaterial);
 function frameMoulding(g,w,h){
   for(const [delta,b,z,mat] of [[.095,.115,.064,timber],[.152,.024,.115,brass],[.115,.014,.12,light],[.077,.035,.117,0x6c4424],[.057,.014,.125,brass],[.022,.033,.095,brass],[.006,.009,.115,light]]){
     for(const dir of [-1,1]){
       box(g,0,dir*(h/2+delta),z,w+2*delta+b,b,b+.025,mat);
       box(g,dir*(w/2+delta),0,z,b,h+delta*2-b,b+.025,mat)
     }
   }
 }
 function mount(i,g,w,h){
   const back=plane(g,0,0,.055,w,h,i?panel(480,600,colors[0],'',String(i).padStart(2,'0')):signMaterial);
   const art=plane(g,0,0,.132,w,h,track(new T.MeshBasicMaterial({transparent:true,alphaTest:.02})));
   art.visible=false;
   back.userData.slot=i;pick.push(back);
   mounts[i]={g,back,placeholder:back.material,art,w,h};
 }
 const positions=[[0,0,2.32,5.45,3.27],[0,-4.42,2.15,1.28,1.66],[1,2.65,2.15,1.52,1.97],[3,-2.65,2.15,1.52,1.97],[0,4.42,2.15,1.28,1.66]];
 positions.forEach(([side,x,y,w,h],i)=>{
   const g=group(faces[side],x,y,.016);
   plane(g,0,-.13,0,w*1.65,h*1.66,soft);
   box(g,0,0,.025,w+.19,h+.2,.05,black);
   frameMoulding(g,w,h);
   const above=h/2+.34;
   box(g,0,above,.26,w*.57,.063,.09,brass);
   box(g,0,above-.039,.26,w*.56,.015,.068,lamp);
   for(const side of [-1,1])box(g,side*w*.21,above,.12,.022,.022,.24,brass);
   plane(g,0,above-.14,.30,w*.95,.7,halo);
   mount(i,g,w,h);
 });
 // Drita e dritareve të harkuara në muret anësore.
 const windowMap=paint(400,720,(c,w,h)=>{
   const g=c.createLinearGradient(0,0,0,h);
   g.addColorStop(0,'#ffe6bb');g.addColorStop(.66,'#c3c7ac');g.addColorStop(1,'#897a5f');
   c.beginPath();c.arc(200,200,197,pi,pi*2);c.lineTo(397,720);c.lineTo(3,720);c.closePath();c.clip();
   fill(c,g,0,0,w,h);c.strokeStyle='#4c3624';c.lineWidth=18;c.stroke();
   for(const x of [100,200,300])fill(c,'#4c3624',x-4,0,8,h);
   for(const y of [200,360,520])fill(c,'#4c3624',0,y,w,9);
   c.lineWidth=5;c.beginPath();c.arc(200,200,96,pi,pi*2);c.stroke();grain(c,w,h,9)
 });
 for(const side of [1,3]){
   const win=group(faces[side],side===1?-3:3,2.41,.06);
   plane(win,0,0,0,1.67,3.06,clearMat({map:windowMap}));
   box(win,0,-1.55,.06,1.94,.10,.28,timber);
   plane(win,0,.24,.11,4.8,5.3,halo)
 }
 for(const sign of [-1,1]){
   const i=sign===-1?5:6;
   const stand=group(scene,sign*2.52,0,-.45,-sign*.23);
   stands.push(stand);
   plane(stand,0,.004,0,3.38,2.6,soft,-half);
   box(stand,0,.055,0,1.46,.11,.92,black);
   box(stand,0,.119,0,1.45,.018,.91,brass);
   box(stand,0,.5,0,1.34,.75,.83,timber);
   box(stand,0,.5,.419,1.17,.56,.012,brass);
   box(stand,0,.5,.429,1.15,.54,.018,0x241a16);
   box(stand,0,.927,0,1.53,.11,1,black);
   box(stand,0,.975,0,1.55,.023,1.01,brass);
   box(stand,0,1.003,0,1.48,.032,.95,0x162622);
   box(stand,0,1.347,0,1.48,.65,.94,glass);
   for(const d of [-1,1]){
     for(const z of [-.47,.47])box(stand,d*.74,1.347,z,.011,.65,.011,rim);
     box(stand,d*.74,1.67,0,.009,.009,.94,rim);
     box(stand,0,1.67,d*.47,1.48,.009,.009,rim);
   }
   const support=group(stand,0,1.207,.01);
   support.rotation.x=-1.12;
   box(support,0,0,0,.88,.75,.032,0x4d3c24);
   mount(i,support,.84,.72);
 }
 const pages=paint(128,64,(c,w,h)=>{
   fill(c,'#dec794',0,0,w,h);
   for(let i=0;i<64;i+=2)fill(c,'#77533055',0,i,w,1)
 });
 for(const [i,m] of mounts.entries()){
   const plaque=group(i<5?m.g:stands[i-5],0,i===0?-1.91:i<5?-m.h/2-.37:.5,i<5?.18:.45);
   if(i===0)plaque.scale.y=.71;
   const length=i===0?1.02:i<5?1.03:.96;
   box(plaque,0,0,-.016,length+.034,.224,.025,brass);
   m.tag=plane(plaque,0,0,.002,length,.20,track(new T.MeshBasicMaterial()));
   m.plaque=plaque;
 }
 // Në sallat e librave, numri i vendit përcakton radhën e leximit.
 // Çdo vëllim ka një vitrinë të veçantë, edhe në një sallë me objekte të përziera.
 const isBook=item=>!!item&&(item.col==='books'||window.VKFloorPlan.isVolume(item.kind));
 const fixed=mounts.slice(),cases=[],bookWalls=group(faces[0],0,0,.035);
 let bookCount=0,readingRoom=false;
 const cloth=track(new T.MeshStandardMaterial({color:0x22423b,roughness:.94}));
 const leather=track(new T.MeshStandardMaterial({color:0x602e20,roughness:.48}));
 const roundSpine=track(new T.CylinderGeometry(.056,.056,1,24));
 const gilding=track(new T.CylinderGeometry(.059,.059,.013,24));
 const leafEdges=surface(paint(256,64,(c,w,h)=>{
   fill(c,'#d6ba8a',0,0,w,h);
   for(let i=0;i<h;i+=2)fill(c,'rgba(80,41,18,'+(.13+random()*.34)+')',0,i,w,1);
   grain(c,w,h,12)
 }));
 // Raftet e bibliotekës anash emrit të sallës.
 function libraryWall(){
   const bindings=['#762e25','#62432a','#302923','#194039','#472e32','#534733'];
   for(const x of [-4.43,4.43]){
     const cabinet=group(bookWalls,x,.44,.06);
     box(cabinet,0,1.58,.015,2.29,3.16,.09,timber);
     const shelf=paint(512,960,(c,w,h)=>{
       fill(c,'#170e09',0,0,w,h);
       for(let y=157;y<h;y+=160){
         let x=5;
         for(;x<w-28;){
           const dx=16+Math.floor(random()*17),height=Math.round(98+53*random());
           fill(c,bindings[Math.floor(random()*bindings.length)],x,y-height,dx-1,height);
           const shade=c.createLinearGradient(x,0,x+dx,0);
           shade.addColorStop(0,'#000000b0');shade.addColorStop(.3,'#dda67545');shade.addColorStop(1,'#000000aa');
           fill(c,shade,x,y-height,dx,height);
           for(const dy of [7,11,height-12,height-9])fill(c,'#e2b45988',x+2,y-dy,dx-4,1.7);
           fill(c,'#c5995140',x+4,y-height+23,dx-8,20);
           x+=dx;
         }
         const shade=c.createLinearGradient(0,y-155,0,y);
         shade.addColorStop(0,'#000000ca');shade.addColorStop(.65,'#00000012');shade.addColorStop(1,'#00000045');
         fill(c,shade,0,y-155,w,155)
       }
       finish(c,w,h);
     });
     plane(cabinet,0,1.58,.068,2.13,3.07,shelf);
     for(const side of [-1,1])box(cabinet,side*1.095,1.58,.12,.085,3.17,.22,timber);
     for(let j=0;j<=6;j++){
       box(cabinet,0,.045+j*.512,.14,2.22,.042,.18,timber);
       box(cabinet,0,.052+j*.512,.236,2.18,.006,.006,brass)
     }
     box(cabinet,0,3.17,.125,2.38,.09,.32,timber);
     box(cabinet,0,3.115,.177,2.26,.012,.045,lamp)
   }
   box(bookWalls,0,2.66,.04,4.74,2.84,.07,timber);
   plane(bookWalls,0,2.66,.08,4.66,2.76,signMaterial);
   plane(bookWalls,0,3.85,.14,5.6,1.65,halo)
 }
 function displayCase(slot){
   const stand=group(scene,0,0,0);
   plane(stand,0,.006,0,2.82,2.16,soft,-half);
   box(stand,0,.05,0,1.22,.10,.87,black);
   box(stand,0,.108,0,1.19,.016,.85,brass);
   box(stand,0,.46,0,1.14,.69,.80,timber);
   for(const d of [-1,1]){
     box(stand,d*.57,.46,0,.013,.60,.685,brass);
     box(stand,d*.578,.46,0,.016,.58,.665,timber);
     box(stand,d*.533,.46,.403,.014,.68,.012,brass)
   }
   box(stand,0,.47,.405,1,.53,.025,0x271913);
   box(stand,0,.47,.42,.96,.49,.025,timber);
   box(stand,0,.805,0,1.25,.07,.92,black);
   box(stand,0,.847,0,1.36,.018,1.04,brass);
   box(stand,0,.873,0,1.34,.044,1.025,timber);
   box(stand,0,.905,0,1.29,.02,.976,cloth);
   // Xhami me kënde të lëmuara dhe ndriçim brenda bazamentit.
   box(stand,0,1.32,0,1.292,.83,.976,glass);
   for(const d of [-1,1]){
     for(const z of [-.488,.488])box(stand,d*.646,1.32,z,.006,.83,.006,rim);
     box(stand,d*.646,1.736,0,.007,.007,.976,rim);
     box(stand,0,1.736,d*.488,1.292,.007,.007,rim);
     box(stand,d*.593,.924,0,.024,.024,.91,brass);
     box(stand,d*.58,.929,0,.004,.012,.888,lamp)
   }
   const g=group(stand,0,1.23,-.064);
   g.rotation.x=-.83;
   for(const d of [-1,1]){
     box(stand,d*.205,1.105,-.23,.028,.39,.025,brass);
     box(stand,d*.205,.932,-.015,.036,.035,.65,brass)
   }
   box(g,0,0,-.005,.93,.829,.062,timber);
   box(g,0,0,.035,.915,.816,.013,brass);
   box(g,0,0,.046,.90,.80,.015,cloth);
   const back=plane(g,0,0,.055,.888,.796,cloth);
   const art=plane(g,0,0,.17,.88,.78,track(new T.MeshBasicMaterial({transparent:true,alphaTest:.02})));
   back.userData.slot=art.userData.slot=slot;
   const volume=group(g,0,0,.104);
   box(volume,0,0,.008,.977,.977,.076,pages);
   // Rreshtat e fletëve ndjekin trashësinë e librit në secilën faqe të prerjes.
   plane(volume,.489,0,.008,.973,.076,leafEdges).rotation.set(0,half,half);
   plane(volume,0,-.489,.008,.975,.076,leafEdges,half);
   plane(volume,0,.489,.008,.975,.076,leafEdges,-half);
   for(const z of [-.038,.052])box(volume,0,0,z,1,1,.015,leather);
   const spine=put(volume,new T.Mesh(roundSpine,leather),-.489,0,.008);
   spine.scale.x=.62;
   for(const y of [-.43,-.35,.35,.43]){
     put(volume,new T.Mesh(gilding,brass),-.489,y,.008).scale.x=.62
   }
   box(g,0,-.397,.112,.76,.025,.132,brass);
   box(g,0,-.381,.112,.75,.008,.127,cloth);
   const plaque=group(stand,0,.725,.459);
   plaque.rotation.x=-.34;
   box(plaque,0,0,-.012,1.01,.219,.019,brass);
   const tag=plane(plaque,0,0,0,.99,.198,track(new T.MeshBasicMaterial()));
   stand.visible=false;
   return {stand,g,back,art,plaque,volume,tag,placeholder:cloth,w:.85,h:.742}
 }
 // Librat ndjekin dy anët e korridorit, nga hyrja drejt bibliotekës.
 function readingPosition(index,total,d){
   const side=index%2?1:-1,row=Math.floor(index/2),pairs=Math.ceil(total/2);
   const near=pairs<3?.35:Math.min(2.25,d-4.35);
   const far=Math.max(-d+2.05,pairs<=2?-3.95:-6.1);
   const z=pairs===1?-.85:near+(far-near)*row/(pairs-1);
   return {x:side*2.3,z,yaw:-side*.63};
 }
 function furnish(items){
   const itemsHere=items.filter(Boolean);
   bookCount=itemsHere.filter(isBook).length;
   readingRoom=bookCount>0&&bookCount===itemsHere.length;
   if(readingRoom&&!bookWalls.children.length)libraryWall();
   bookWalls.visible=readingRoom;
   pick.length=0;
   let index=0;
   for(let i=0;i<items.length;i++){
     const book=isBook(items[i]),m=fixed[i],last=mounts[i];
     const frame=i<5?m.g:stands[i-5];
     frame.visible=!readingRoom&&!book;
     if(i>=5){
       if(!frame.visible)frame.removeFromParent();
       else if(!frame.parent)scene.add(frame)
     }
     last.art.visible=false;
     last.art.material.map=null;
     if(cases[i])cases[i].stand.visible=false;
     if(!book){
       mounts[i]=m;
       if(items[i])pick.push(m.back);
       continue
     }
     const display=cases[i]??=displayCase(i);
     const stand=display.stand;
     stand.visible=true;
     if(readingRoom){
       const {x,z,yaw}=readingPosition(index,bookCount,depth);
       stand.position.set(x,0,z);
       stand.rotation.y=yaw;
     }else{
       const rows=Math.ceil(bookCount/3),row=Math.floor(index*rows/bookCount);
       const start=Math.ceil(row*bookCount/rows),count=Math.ceil((row+1)*bookCount/rows)-start;
       const column=index-start-(count-1)/2;
       const front=rows>1?.32:-2.95;
       stand.position.set(column*1.84,0,front-(rows-row-1)*2.65+Math.abs(column)*.28);
       stand.rotation.y=-column*.235;
     }
     mounts[i]=display;
     pick.push(display.art,display.back);
     index++
   }
 }
 function tag(m,item){
   m.plaque.visible=!!item;
   if(item){
     m.tag.userData.slot=m.back.userData.slot;
     m.tag.userData.info=true;
     pick.push(m.tag);
   }
   if(m.tagged===item)return;
   const mat=m.tag.material;
   if(mat.map){resources.delete(mat.map);mat.map.dispose();mat.map=null}
   m.tagged=item;
   if(!item)return;
   mat.map=paint(640,128,(c,w,h)=>{
     const {heading,meta,facts}=window.VKDiscover.labelData(item);
     fill(c,'#f4ebd7',0,0,w,h);
     fill(c,'#9a6f33',16,16,5,h-32);
     c.fillStyle='#71491e';c.font='bold 21px sans-serif';c.fillText(meta,40,34,w-65);
     c.fillStyle='#261b13';c.font='bold 36px Georgia';c.fillText(heading,40,facts?76:92,w-65);
     if(facts){c.fillStyle='#524232';c.font='italic 23px Georgia';c.fillText(facts,40,110,w-65)}
   });
   mat.needsUpdate=true;
 }
 // Gjysmëgjerësitë përpara dhe prapa, gjysmëgjatësia, prerjet e qosheve,
 // pastaj pozicioni dhe rrotullimi i vitrinave. Muret përcaktojnë edhe kufijtë e ecjes.
 const layouts={
   octagon:[8,8,7,2.9,2.9,2.65,.1,.45],
   library:[4.95,4.95,8.4,0,0,1.78,-1.5,.12],
   atrium:[7.6,7.6,6.4,3,3,3.85,.45,.66],
   fan:[7.8,4.65,6.4,0,0,2.38,.2,.34],
   panorama:[8.6,8.6,5.25,2.2,0,4.7,1.65,.83],
   apse:[8.2,8.2,8,3,0,2.2,-2,.28]
 };
 const skylightFrame=group(ceiling,0,4.63,0);
 box(skylightFrame,0,0,0,4.45,.08,2.62,timber);
 box(skylightFrame,0,-.05,0,4.28,.03,2.48,lamp);
 for(let i=-3;i<=3;i++)box(skylightFrame,i*.55,-.08,0,.045,.05,2.5,brass);
 for(const z of [-.6,0,.6])box(skylightFrame,0,-.08,z,4.3,.05,.045,brass);
 // Galeria e librave. Tavani ndahet në kaseta të thelluara mes trarëve.
 const coffers=group(ceiling,0,0,0);
 const coffer=paint(512,512,(c,w,h)=>{
   fill(c,'#443729',0,0,w,h);
   for(const [inset,color] of [[4,'#d3b679'],[9,'#8b6c4d'],[16,'#f3ebd5'],[26,'#957444'],[30,'#d2b786'],[34,'#726148'],[39,'#dfd5bc']]){
     fill(c,color,inset,inset,w-inset*2,h-inset*2)
   }
   const g=c.createRadialGradient(256,250,12,256,256,242);
   g.addColorStop(0,'#fff9e5');g.addColorStop(1,'#b1a083');
   fill(c,g,40,40,432,432);
   c.strokeStyle='#8e6534';c.lineWidth=4;
   for(let j=0;j<16;j++){
     c.save();c.translate(256,256);c.rotate(j*pi/8);
     c.beginPath();c.moveTo(0,0);c.bezierCurveTo(-50,65,0,85,0,85);c.bezierCurveTo(31,74,7,22,0,0);c.stroke();c.restore()
   }
   grain(c,w,h,12)
 });
 coffer.wrapS=coffer.wrapT=T.RepeatWrapping;coffer.repeat.set(5,4);
 plane(coffers,0,4.975,0,12,10,coffer,half);
 for(let i=-2;i<=2;i++){
   const x=i*2.4;
   box(coffers,x,4.81,0,.15,.25,11.8,0xe3d3af);
   box(coffers,x,4.675,0,.045,.035,11.8,brass)
 }
 // Harqe të gdhendura mbi ikonat. Profili ndjek gjerësinë e çdo kornize.
 const arcades=[];
 for(let i=1;i<=4;i++){
   const {g,w,h}=mounts[i];
   const arch=group(g,0,h/2+.08,.06);
   arcades.push(arch);
   for(const [extra,radius,mat] of [[.19,.105,timber],[.1,.018,brass],[.26,.023,light]]){
     const arc=track(new T.TorusGeometry(w/2+extra,radius,8,48,pi));
     put(arch,new T.Mesh(arc,surface(mat)),0,0,.02).scale.y=.97
   }
   for(const sign of [-1,1]){
     box(arch,sign*(w/2+.19),-h/2,0,.17,h,.2,timber);
     box(arch,sign*(w/2+.19),-h/2,.112,.022,h,.015,brass);
     box(arch,sign*(w/2+.19),0,.06,.28,.09,.22,brass)
   }
 }
 // Atriumi. Katër çerekrrathë lidhin muret dhe drita vjen nga një kupolë me brinjë.
 const rotunda=group(scene,0,0,0);
 const ivory=track(new T.MeshStandardMaterial({color:0xe4dac5,roughness:.86,side:T.DoubleSide}));
 const limestone=[wall(false,true),wall(true,true)];
 const curve=track(new T.CylinderGeometry(3,3,5,32,1,true,0,half));
 const bend=track(new T.TorusGeometry(2.95,.075,10,32,half));
 for(let i=0;i<4;i++){
   const corner=group(rotunda,i<2?4.6:-4.6,0,i===0||i===3?3.4:-3.4,i*half);
   put(corner,new T.Mesh(curve,ivory),0,2.5,0);
   for(const y of [.18,4.65,4.84]){
     const trim=put(corner,new T.Mesh(bend,y===.18?hardwood:brass),0,y,0);
     trim.rotation.x=half
   }
 }
 const roof=new T.Shape();
 roof.moveTo(-7.65,-6.45);roof.lineTo(7.65,-6.45);roof.lineTo(7.65,6.45);roof.lineTo(-7.65,6.45);roof.closePath();
 const oculus=new T.Path();oculus.absarc(0,0,4.48,0,pi*2,true);roof.holes.push(oculus);
 put(rotunda,new T.Mesh(track(new T.ShapeGeometry(roof,64)),ivory),0,5,0).rotation.x=half;
 const daylightGlass=track(new T.MeshBasicMaterial({color:0xfff6dd,side:T.DoubleSide}));
 const vault=track(new T.SphereGeometry(4.5,96,24,0,2*pi,0,half));
 put(rotunda,new T.Mesh(vault,daylightGlass),0,5,0).scale.y=.58;
 for(const r of [1.15,2.34,3.52,4.25,4.45,4.52]){
   const y=4.94+.58*Math.sqrt(Math.max(0,4.45*4.45-r*r));
   const hoop=track(new T.TorusGeometry(r,r>4.4?.115:.034,8,96));
   put(rotunda,new T.Mesh(hoop,r>4.4?ivory:brass),0,y,0).rotation.x=half
 }
 const rib=track(new T.TorusGeometry(4.42,.056,8,48,pi));
 for(let i=0;i<10;i++)put(rotunda,new T.Mesh(rib,brass),0,4.94,0,i*pi/10).scale.y=.58;
 const pool=plane(rotunda,0,.007,0,12.6,12.6,halo,-half);
 pool.renderOrder=-1;
 const domeLight=put(scene,new T.PointLight(0xfff2cf,0,11,2),0,4.42,0);
 const lightByWing=[
   [0xffdeb0,0x91664a,1.28],[0xffedd2,0xbe9878,1.5],[0xffe6cc,0xb18369,1.44],
   [0xfff3df,0xbaab97,1.55],[0xecf6ff,0xa2a9ac,1.65]
 ];
 function arrange({shape,style,wing:legacy,roomId}){
   const wing=style??legacy;
   const [sky,ground,strength]=lightByWing[wing]||lightByWing[1];
   skylight.color.setHex(sky);
   skylight.groundColor.setHex(ground);
   skylight.intensity=strength;
   domeLight.color.setHex(roomId==='arkeologjia'?0xffd4a1:0xfff2cf);
   const [a,b,d,f,r,cx,cz,angle]=layouts[shape];
   depth=d;
   const width=Math.max(a,b);
   for(const mesh of [boards,floorLight,mirror])mesh.scale.set(2*width,2*d,1);
   ceiling.scale.set(width/6,1,d/6);
   const round=shape==='atrium';
   rotunda.visible=round;
   ceiling.visible=!round;
   domeLight.intensity=round?42:0;
   skylightFrame.visible=shape==='panorama';
   coffers.visible=shape==='library';
   for(const arch of arcades)arch.visible=wing===0;
   faces.slice(0,4).forEach((face,i)=>{
     face.children[0].material=surface(round||wing===4?limestone[i%2]:i%2?sideMap:frontMap);
   });
   for(const t of [oak,floorMat.normalMap])t?.repeat.set(width*.72,d*.72);
   bounds=[];
   function edge(i,x,z,u,v){
     const face=faces[i],len=Math.hypot(u-x,v-z);
     face.visible=len>0;
     if(!len)return;
     const yaw=Math.atan2(z-v,u-x);
     face.position.set((x+u)/2,0,(z+v)/2);
     face.rotation.y=yaw;
     face.scale.x=len/12;
     bounds.push({x,z,nx:Math.sin(yaw),nz:Math.cos(yaw)});
   }
   edge(0,-a+f,-d,a-f,-d);
   edge(1,-b,d-r,-a,-d+f);
   edge(2,b-r,d,-b+r,d);
   edge(3,a,-d+f,b,d-r);
   if(round){
     faces.slice(4).forEach(face=>{face.visible=false});
     for(const sx of [-1,1])for(const sz of [-1,1])for(let i=1;i<12;i++){
       const nx=-sx*Math.cos(i*half/12),nz=-sz*Math.sin(i*half/12);
       bounds.push({nx,nz,x:sx*(a-f)-nx*f,z:sz*(d-f)-nz*f});
     }
   }else{
     edge(4,-a,-d+f,-a+f,-d);
     edge(5,a-f,-d,a,-d+f);
     edge(6,b,d-r,b-r,d);
     edge(7,-b+r,d,-b,d-r);
   }
   spots.forEach((spot,i)=>{
     const x=(i-1)*(a-f)*.74;
     spot.position.set(x,4.58,-d+1.65);spot.target.position.set(x,1.78,-d+.18)
   });
   benches.forEach((bench,i)=>{
     const sign=i?1:-1,stand=stands[i];
     bench.position.set(sign*(b-r*.45-1.5),0,d-2.22);
     bench.rotation.y=shape==='panorama'||shape==='atrium'?0:half;
     pools[i].position.set(sign*(b-r*.44-2.1),.003,d-2.75);
     stand.position.set(sign*cx,0,cz);
     stand.rotation.y=-sign*angle;
     if(shape==='library')stand.position.z+=sign*1.45;
   });
   furnish(rooms[room].items);
   scene.updateMatrixWorld(true);
   for(const [i,m] of mounts.entries()){
     const point=m.g.getWorldPosition(new T.Vector3());
     if(m.stand){
       const yaw=m.stand.rotation.y,dist=1.14;
       m.view=[point.x+Math.sin(yaw)*dist,2.065,point.z+Math.cos(yaw)*dist,yaw,-.62];
       continue;
     }
     const yaw=i<5?m.g.parent.rotation.y:stands[i-5].rotation.y;
     const distance=i===0?Math.min(d,6.2):i<5?3.15:1.48;
     m.view=[point.x+Math.sin(yaw)*distance,i<5?1.73:2.03,point.z+Math.cos(yaw)*distance,yaw,i<5?.11:-.53];
   }
   if(signRoom!==room){
     const prev=signMaterial.map;
     signMaterial.map=panel(1280,768,colors[wing],rooms[room].title,String(room+1).padStart(2,'0'));
     signMaterial.needsUpdate=true;
     signRoom=room;
     if(prev){resources.delete(prev);prev.dispose()}
   }
   for(const map of [frontMap,sideMap])surface(map).color.setHex([0xffffff,0xffbaa9,0xbad9ff,0xffdbab,0xc8ccdd][wing]);
 }
 // Vetëm fotografitë e sallës aktive mbahen në memorien e kartës grafike.
 const images=new Map();
 function exhibit(m,i){
   const {items,style,wing:legacy}=rooms[room],item=items[i],wing=style??legacy;
   tag(m,item);
   m.item=item||{empty:true,title:slots[i]};
   m.art.visible=false;
   m.art.material.map=null;
   if(m.volume)m.volume.visible=false;
   m.back.material=item&&!m.stand?backs[wing]:m.placeholder;
   if(!item)return;
   function display(t){
     if(disposed||m.item!==item)return;
     const aspect=t.image.width/t.image.height;
     const scale=m.g.getWorldScale(new T.Vector3());
     const localRatio=aspect*scale.y/scale.x;
     const w=Math.min(m.w*.97,m.h*.97*localRatio),h=w/localRatio;
     m.art.scale.set(w,h,1);m.art.material.map=t;m.art.material.needsUpdate=true;
     if(m.stand){
       m.volume.visible=true;
       m.volume.scale.set(w+.016,h+.016,1);
       m.art.position.z=m.volume.position.z+.061;
     }else m.art.position.z=i<5?.132:.064;
     m.art.visible=true;reflectionDirty=true;requestDraw()
   }
   let entry=images.get(item.img);
   if(!entry){
     entry={users:[]};
     images.set(item.img,entry);
     new T.TextureLoader().load(item.img,t=>{
       if(disposed||images.get(item.img)!==entry){t.dispose();return}
       t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;
       entry.texture=track(t);entry.users.splice(0).forEach(fn=>fn(t));
     },undefined,()=>{
       if(disposed||images.get(item.img)!==entry)return;
       images.delete(item.img);
       for(const other of mounts)if(other.item.img===item.img)other.back.material=other.placeholder;
       requestDraw()
     });
   }
   if(entry.texture)display(entry.texture);else entry.users.push(display);
 }
 // Kamera ecën vetëm brenda sallës. Kur nuk ka lëvizje, nuk kërkohen kuadro të reja.
 const ray=new T.Raycaster();
 function requestDraw(){if(!frame&&!disposed)frame=requestAnimationFrame(draw)}
 function pose(){return [eye.position.x,eye.position.y,eye.position.z,eye.rotation.y,eye.rotation.x]}
 function apply([x,y,z,yaw,pitch]){
   eye.position.set(x,y,z);eye.rotation.set(pitch,yaw,0,'YXZ')
 }
 function home(){
   if(readingRoom){
     const near=readingPosition(0,bookCount,depth);
     const extent=Math.abs(near.x)+.88;
     const range=clamp(near.z+.65+extent/(Math.tan(eye.fov*pi/360)*eye.aspect),near.z+4.4,depth-.65);
     const height=2.08;
     return [0,height,range,0,-Math.atan2(height-1.42,range)]
   }
   const shape=rooms[room].shape;
   const pitch=shape==='atrium'?.21:shape==='library'?.115:.05;
   return [0,1.66,depth*(eye.aspect<.75?.78:shape==='atrium'?.72:.53),0,pitch]
 }
 function stop(){held=0;keys.clear()}
 function select(i,immediate=false,overview=false){
   current=i;
   const m=mounts[current],to=overview?home():m.view.slice();
   if(!overview&&eye.aspect<.8){
     const extra=m.stand ? .42 : current===0?depth*.78:current<=4?1.1:.44;
     to[0]+=Math.sin(to[3])*extra;to[2]+=Math.cos(to[3])*extra;
     if(m.stand||current>4)to[4]=-.46;
   }
   stop();
   const from=pose();
   to[3]=from[3]+mod(to[3]-from[3]+pi,2*pi)-pi;
   flight=null;
   if(reduced||immediate)apply(to);
   else flight={from,to,start:performance.now()};
   ui.select(m.item,route.indexOf(i),route.length,room,roomCount);
   requestDraw()
 }
 function enter(delta,slot){
   room=mod(room+delta,roomCount);reflectionDirty=true;
   const page=rooms[room];
   route=page.items.flatMap((item,i)=>item?[i]:[]);
   if(!route.length)route=[0];
   const active=new Set(page.items.filter(Boolean).map(item=>item.img));
   for(const [src,entry] of images){
     entry.users.length=0;
     if(active.has(src))continue;
     if(entry.texture){entry.texture.dispose();resources.delete(entry.texture)}
     images.delete(src);
   }
   drag=null;
   arrange(page);
   mounts.forEach(exhibit);
   select(route.includes(slot)?slot:route[0],true,slot==null);
 }
 function blocked(x,z){
   if(bounds.some(b=>(x-b.x)*b.nx+(z-b.z)*b.nz<.52))return true;
   return [...benches,...stands,...cases.map(c=>c?.stand)].some((obj,i)=>{
     if(!obj?.visible)return false;
     const dx=x-obj.position.x,dz=z-obj.position.z;
     const c=Math.cos(obj.rotation.y),s=Math.sin(obj.rotation.y);
     return Math.abs(dx*c-dz*s)<(i<2?1.22:1.02)&&Math.abs(dx*s+dz*c)<(i<2?.55:.75);
   });
 }
 function walk(amount,across=0){
   const a=eye.rotation.y;
   const x=eye.position.x-Math.sin(a)*amount+Math.cos(a)*across;
   const z=eye.position.z-Math.cos(a)*amount-Math.sin(a)*across;
   if(!blocked(x,eye.position.z))eye.position.x=x;
   if(!blocked(eye.position.x,z))eye.position.z=z;
   if(amount||across){
     const blend=1-Math.exp(-Math.hypot(amount,across)*2.6);
     eye.position.y+=(1.7-eye.position.y)*blend;
   }
 }
 function draw(now){
   frame=0;
   if(disposed)return;
   if(canvas.closest('[inert]'))stop();
   const dt=clamp((now-last)/1000,.008,.05);last=now;
   if(flight){
     const {from,to,start}=flight;
     const t=clamp((now-start)/850,0,1),k=t*t*(3-2*t);
     apply(from.map((v,i)=>v+(to[i]-v)*k));
     if(t>=1)flight=null
   }
   if(keys.size||held){
     const pressed=(...codes)=>Number(codes.some(s=>keys.has(s)));
     eye.rotation.y+=dt*1.34*(pressed('ArrowLeft')-pressed('ArrowRight'));
     walk(dt*2.45*(held+pressed('KeyW','ArrowUp')-pressed('KeyS','ArrowDown')),dt*2.45*(pressed('KeyD')-pressed('KeyA')))
   }
   drawRoom();
   if(flight||keys.size||held)requestDraw()
 }
 function resize(){
   const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight);
   engine.setPixelRatio(Math.min(devicePixelRatio||1,2,Math.sqrt(3600000/(w*h))));
   engine.setSize(w,h,false);eye.aspect=w/h;
   eye.fov=clamp(57/Math.pow(eye.aspect/1.55,.44),52,85);
   eye.updateProjectionMatrix();requestDraw()
 }
 function hit(e){
   const r=canvas.getBoundingClientRect();
   ray.setFromCamera({x:(e.clientX-r.left)/r.width*2-1,y:1-(e.clientY-r.top)/r.height*2},eye);
   return ray.intersectObjects(pick.filter(mesh=>route.includes(mesh.userData.slot)),false)[0]?.object.userData
 }
 listen(canvas,'pointerdown',e=>{
   if(!e.isPrimary||e.button!==0)return;
   canvas.setPointerCapture(e.pointerId);
   drag={x:e.clientX,y:e.clientY,yaw:eye.rotation.y,pitch:eye.rotation.x,moved:false};
   flight=null
 });
 listen(canvas,'pointermove',e=>{
   if(!e.isPrimary)return;
   if(!drag){canvas.style.cursor=hit(e)!=null?'pointer':'grab';return}
   const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
   if(Math.hypot(dx,dy)<5&&!drag.moved)return;
   drag.moved=true;canvas.style.cursor='grabbing';
   eye.rotation.y=drag.yaw+dx*3.2/Math.max(560,canvas.clientWidth);
   eye.rotation.x=clamp(drag.pitch+dy*2.1/Math.max(480,canvas.clientHeight),-1.22,1.22);
   requestDraw()
 });
 listen(canvas,'pointerup',e=>{
   if(!e.isPrimary||!drag)return;
   const click=!drag.moved;drag=null;canvas.style.cursor='grab';
   if(click){
     const target=hit(e);
     if(target){
       select(target.slot);
       const item=mounts[target.slot].item;
       if(!item.empty){
         if(target.info)ui.label();
         else ui.open(item);
       }
     }
   }
 });
 listen(canvas,'lostpointercapture',e=>{if(e.isPrimary)drag=null});
 listen(canvas,'wheel',e=>{e.preventDefault();flight=null;walk(clamp(-e.deltaY*.004,-.62,.62));requestDraw()});
 listen(window,'keydown',e=>{
   if(e.altKey||e.ctrlKey||e.metaKey||canvas.closest('[inert]'))return;
   if(!/^(Key[WASD]|Arrow(Left|Right|Up|Down))$/.test(e.code))return;
   e.preventDefault();keys.add(e.code);flight=null;requestDraw()
 });
 listen(window,'keyup',e=>keys.delete(e.code));
 listen(window,'blur',stop);
 listen(canvas,'webglcontextlost',()=>{stop();flight=null;ui.error()});
 const observer=new ResizeObserver(resize);
 observer.observe(canvas);resize();enter(ui.start||0);
 return {
   room:enter,step(delta){select(route[mod(route.indexOf(current)+delta,route.length)])},
   move(dir){
     if(!dir){stop();return}
     flight=null;
     if(!held)walk(.13*dir);
     held=dir;requestDraw()
   },
   dispose(){
     disposed=true;abort.abort();observer.disconnect();cancelAnimationFrame(frame);
     resources.forEach(r=>r.dispose());engine.dispose();engine.forceContextLoss();
   }
 };
};
