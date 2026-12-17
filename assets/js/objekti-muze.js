/* Maketë për të parë objektin. Pamjet vijnë nga redaksia. */
window.VKObjectView = async function (o, reverse) {
  const T = window.THREE, modal = document.getElementById('modal');
  const img = modal?.querySelector('.curated > img');
  if (!T || !img || !/^(?:[123]-[1-7]|auto(?:-[1-5])?)$/.test(o.gallerySlot)) return;
  const book = o.category==='Libra', cloth = o.category==='Kostume';
  const sheet = ['Dorëshkrime','Dokumente historike','Foto historike'].includes(o.category);
  const scene = new T.Scene(), model = new T.Group(), camera = new T.PerspectiveCamera(34,1,.1,30);
  const view=document.createElement('div');
  let renderer, resize, close, off=false;
  function dispose(){
    if(off)return;
    off=true;
    resize?.disconnect(); close?.disconnect();
    scene.traverse(m=>{m.geometry?.dispose();m.material?.map?.dispose();m.material?.dispose()});
    renderer?.dispose(); renderer?.forceContextLoss();
    view.remove(); img.hidden=false;
  }
  try {
    const back = new Image();
    if(reverse)back.src=reverse;
    await img.decode();
    const hasBack=reverse && await back.decode().then(()=>true,()=>false);
    if(!img.isConnected || !modal.classList.contains('open')) return;
    renderer=new T.WebGLRenderer({alpha:true,antialias:true});
    renderer.setPixelRatio(Math.min(devicePixelRatio,2));
    const canvas=renderer.domElement;
    const texture=source=>{
      const tex=new T.Texture(source);
      tex.colorSpace=T.SRGBColorSpace;
      tex.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
      tex.needsUpdate=true;
      return tex;
    };
    function finish(kind){
      const c=document.createElement('canvas'),g=c.getContext('2d');
      c.width=160;c.height=768;
      const pages=kind==='pages';
      g.fillStyle=pages?'#e7ceb0':kind==='leather'?'#602f1d':'#704224';
      g.fillRect(0,0,c.width,c.height);
      let seed=131;
      const rand=()=>((seed=seed*16807%2147483647)/2147483647);
      for(let i=0;i<(pages?200:6800);i++){
        g.fillStyle=rand()>.55?'#fff2c523':'#13060135';
        g.fillRect(rand()*160,pages?0:rand()*768,1+rand(),pages?768:kind==='wood'?rand()*70:2);
      }
      if(kind==='leather'){
        for(const y of [35,132,216,532,616,713]){
          const band=g.createLinearGradient(0,y,0,y+18);
          for(const [f,col] of [[0,'#230e0b'],[.19,'#ffde98'],[.55,'#a67531'],[1,'#32180f']])band.addColorStop(f,col);
          g.fillStyle=band;g.fillRect(0,y,160,18);
        }
        g.strokeStyle='#cd9649'; g.lineWidth=3;
        g.strokeRect(23,252,114,260);g.strokeRect(30,260,100,244);
      }
      return texture(c);
    }
    scene.add(model,new T.HemisphereLight(0xfff8ee,0xe8daca,1.65));
    const sun=new T.DirectionalLight(0xffedd1,2.2);sun.position.set(-3,4,5);scene.add(sun);
    const rim=new T.DirectionalLight(0xffeacc,1.9);rim.position.set(4,2,-3);scene.add(rim);
    const mat=(color,map=null,roughness=.65,metalness=0)=>new T.MeshStandardMaterial({color,map,roughness,metalness});
    function add(shape,material,x,y,z){
      const mesh=new T.Mesh(shape,material);
      mesh.position.set(x,y,z);model.add(mesh);return mesh;
    }
    const box=(w,h,d,m,x,y,z)=>add(new T.BoxGeometry(w,h,d),m,x,y,z);
    const ratio=img.naturalWidth/img.naturalHeight;
    const w=Math.min(2.8,2.5*ratio),h=w/ratio,t=book?w*.149:sheet?.008:.095;
    if(sheet){
      const photo=o.category==='Foto historike';
      const margin=photo?.055:.009;
      box(w+margin,h+margin,t,mat(photo?0xf9f6ea:0xefdfc3),0,0,0);
    }else if(!cloth){
      const gold=mat(0xd5a15e,null,.42,.54);
      if(book){
        const leather=mat(0x562619,null,.5);
        const paper=mat(0xffffff,finish('pages'));
        box(w*.964,h*.958,t,paper,-.004,0,0);
        for(const s of [-1,1]){
          box(w+.02,h+.035,.038,leather,0,0,s*(t/2+.019));
          box(.012,h+.025,.008,gold,-w*.465,0,s*(t/2+.039));
        }
        const spine=add(new T.CylinderGeometry(t/2+.038,t/2+.038,h+.035,48),mat(0xffffff,finish('leather'),.46),-w/2,0,0);
        spine.scale.x=.62;
      }else{
        box(w+.08,h+.08,t,mat(0xffffff,finish('wood')),0,0,0);
        for(const s of [-1,1]){
          box(w+.07,.025,.028,gold,0,s*(h/2+.014),t/2);
          box(.025,h+.04,.028,gold,s*(w/2+.014),0,t/2);
        }
      }
    }
    function face(photo,side){
      const geo=new T.PlaneGeometry(w,h,cloth?90:1,cloth?55:1);
      if(cloth){
        const a=geo.attributes.position;
        for(let i=0;i<a.count;i++){
          const u=a.getX(i)/w,v=.5-a.getY(i)/h;
          a.setZ(i,side*(.025+.055*v)*Math.cos(u*37+v*.54)+side*.011*Math.cos(u*68-v*3));
          a.setY(i,a.getY(i)-.045*Math.cos(u*3)*v);
        }
        geo.computeVertexNormals();
      }
      const m=mat(0xffffff,texture(photo),cloth?.98:.77);
      m.alphaTest=.14;
      const z=cloth?.002:t/2+(book?.041:.002);
      const panel=add(geo,m,0,0,side*z);
      if(side<0)panel.rotation.y=Math.PI;
    }
    face(img,1);
    if(hasBack)face(back,-1);
    view.className='vk-object';
    view.innerHTML='<div class="vk-object-stage"></div><div class="vk-object-bar"><button type="button" data-act="l" aria-label="Kthe majtas">↶</button><button type="button" data-act="r" aria-label="Kthe djathtas">↷</button><button type="button" data-act="out" aria-label="Largo">−</button><button type="button" data-act="in" aria-label="Afro">+</button><button type="button" data-act="flat">Foto</button></div><small>Maketë 3D · Tërhiq për ta rrotulluar'+(hasBack?'':' · Mungon fotoja nga pas')+'</small>';
    const stage=view.firstChild;
    stage.append(canvas);img.after(view);
    canvas.setAttribute('aria-label',o.title);canvas.setAttribute('role','img');
    let zoom=1,flat=false,point;
    const draw=()=>{
      if(off||flat||!stage.clientWidth||!stage.clientHeight)return;
      const x=stage.clientWidth,y=stage.clientHeight;
      renderer.setSize(x,y,false);
      camera.aspect=x/y;
      camera.position.z=Math.max(h,w/camera.aspect,1.6)*2.04/zoom;
      camera.updateProjectionMatrix();
      renderer.render(scene,camera);
    };
    const turn=(dx,dy)=>{
      model.rotation.y+=dx;
      if(cloth&&!hasBack)model.rotation.y=T.MathUtils.clamp(model.rotation.y,-1.3,1.3);
      model.rotation.x=T.MathUtils.clamp(model.rotation.x+dy,-1.12,1.12);draw();
    };
    canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);point=e};
    canvas.onpointermove=e=>{
      if(point?.pointerId!==e.pointerId)return;
      turn((e.clientX-point.clientX)*.011,(e.clientY-point.clientY)*.008);point=e;
    };
    canvas.onlostpointercapture=()=>{point=null};
    canvas.onwebglcontextlost=()=>{if(!off)dispose()};
    view.onclick=e=>{
      const act=e.target.dataset.act;if(!act)return;
      if(act==='flat'){
        flat=!flat;
        img.hidden=!flat;stage.hidden=flat;view.classList.toggle('flat',flat);
        e.target.textContent=flat?'Maketë 3D':'Foto';
      }
      zoom=T.MathUtils.clamp(zoom*(act==='in'?1.2:act==='out'?1/1.2:1),.68,2.35);
      turn(act==='l'?-.44:act==='r'?.44:0,0);
    };
    close=new MutationObserver(()=>{if(!view.isConnected||!modal.classList.contains('open'))dispose()});
    close.observe(modal,{childList:true,subtree:true,attributes:true,attributeFilter:['class']});
    resize=new ResizeObserver(draw);resize.observe(stage);
    model.rotation.set(-.07,book?.39:.15,0,'YXZ');
    img.hidden=true;draw();
  }catch{dispose()}
};
