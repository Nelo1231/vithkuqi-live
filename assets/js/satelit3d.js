// KRGJSH / EPSG:6870. Dy rezolucione të imazherisë ASIG sipas shkallës së kamerës.
(() => {
  const transform=proj4('EPSG:4326','+proj=tmerc +lat_0=0 +lon_0=20 +k=1 +x_0=500000 +y_0=0 +ellps=GRS80 +units=m +no_defs');
  const pitch=[661.4596562526459,264.5838625010584,132.2919312505292,66.1459656252646,26.458386250105836,13.229193125052918,6.614596562526459,2.6458386250105836,1.3229193125052918,.6614596562526459];
  const origin=[560000,4490000];
  window.nationalGrid=(west,east,top,delta)=>{
    const points=[];
    for(let j=0;j<=16;j++){
      for(let i=0;i<=16;i++){
        const [e,n]=transform.forward([west+i*(east-west)/16,Math.atan(Math.sinh(top-delta*j/16))*180/Math.PI]);
        points.push([e-origin[0],origin[1]-n]);
      }
    }
    return (x,y)=>{
      const i=Math.min(15,Math.floor(x*16)),j=Math.min(15,Math.floor(y*16)),k=j*17+i;
      const dx=16*x-i,dy=16*y-j;
      return [0,1].map(t=>(points[k][t]*(1-dx)+points[k+1][t]*dx)*(1-dy)+(points[k+17][t]*(1-dx)+points[k+18][t]*dx)*dy);
    };
  };
  window.satellite3D=(gl,U,repaint)=>{
    const label=document.getElementById('satStatus');
    const slots=[1,2].map(n=>{
      const tex=gl.createTexture(),at=gl.TEXTURE0+n;
      gl.activeTexture(at);gl.bindTexture(gl.TEXTURE_2D,tex);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
      gl.uniform1i(n===1?U.rgb:U.sharp,n);
      return {at,tex,rect:n===1?U.rect:U.uvBox};
    });
    gl.activeTexture(gl.TEXTURE0);
    let timer,model,request;
    function status(text=''){label.hidden=!text;label.textContent=text;}
    function load(slot,z,c,n){
      const width=256*pitch[z],offset=[origin[0]+5123200,10002100-origin[1]];
      const [left,top]=c.map((x,k)=>(x+offset[k])/width);
      if(slot.z===z&&Math.abs(slot.mid[0]-left)<1.6&&Math.abs(slot.mid[1]-top)<1.6)return;
      const X=Math.round(left-n/2),Y=Math.round(top-n/2);
      slot.z=z;slot.mid=[X+n/2,Y+n/2];
      const job=slot.job={};
      gl.activeTexture(slot.at);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,n*256,n*256,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
      gl.uniform3f(slot.rect,X*width-offset[0],Y*width-offset[1],n*width);
      gl.activeTexture(gl.TEXTURE0);
      let loaded=0,done=0;
      const tiles=Array.from({length:n*n},(_,i)=>[i%n,Math.floor(i/n)]);
      const dist=([x,y])=>Math.hypot(x-(n-1)*.5,y-(n-1)*.5);
      tiles.sort((a,b)=>dist(a)-dist(b));
      async function worker(){
        while(tiles.length&&slot.job===job){
          const [x,y]=tiles.shift(),image=new Image();
          image.crossOrigin='anonymous';image.referrerPolicy='no-referrer';
          image.src='https://di-albania-satellite1.img.arcgis.com/arcgis/rest/services/rgb/Albania2026RGB/MapServer/tile/'+z+'/'+(Y+y)+'/'+(X+x);
          try{
            await image.decode();
            if(slot.job!==job)return;
            if(image.width===256&&image.height===256){
              gl.activeTexture(slot.at);
              gl.texSubImage2D(gl.TEXTURE_2D,0,x*256,y*256,gl.RGBA,gl.UNSIGNED_BYTE,image);
              gl.activeTexture(gl.TEXTURE0);loaded++;
            }
          }catch{/* Një pllakë që mungon lë të dukshëm relievin bazë. */}
          if(slot.job!==job)return;
          done++;
          if(done===n*n && n===8){
            gl.activeTexture(slot.at);
            gl.generateMipmap(gl.TEXTURE_2D);
            gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
            gl.activeTexture(gl.TEXTURE0);
          }
          if(slot===slots[0]&&done===n*n){
            status(!loaded?'Sateliti nuk u ngarkua. Po shfaqet relievi.':loaded<done?'Mbulim satelitor i pjesshëm':'');
          }
          if(!request)request=requestAnimationFrame(()=>{request=null;repaint();});
        }
      }
      for(let i=0;i<4;i++)worker();
    }
    function clear(){
      clearTimeout(timer);model=null;
      for(const slot of slots){
        slot.job=null;slot.z=null;gl.uniform3f(slot.rect,0,0,-1);
      }
      gl.uniform1f(U.satellite,0);status();
    }
    function show(scene,x,y,mag){
      const local=scene.local;
      if(model!==scene){
        clear();model=scene;
        gl.uniform1f(U.satellite,1);
        status('Po ngarkohet sateliti…');
        load(slots[0],local?5:4,scene.grid(.5,.5),local?5:6);
      }
      clearTimeout(timer);
      timer=setTimeout(()=>{
        const z=local?(mag>11.2?9:mag>4.8?8:mag>2?7:6):(mag>6.4?7:mag>2.7?6:5);
        load(slots[1],z,scene.grid(x,y),8);
      },360);
    }
    return {show,clear};
  };
})();
