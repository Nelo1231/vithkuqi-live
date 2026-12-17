'use strict';
/* Maketë e Vithkuqit. Gjurmët e ndërtesave nga © OpenStreetMap contributors.
   Lartësitë, çatitë, fasadat dhe kurorat janë interpretime ilustruese. */
window.VKGeometry = function({local, metres, project, altitude, relief}) {
  if (!local) return new Float32Array(0);
  const out=new Float32Array(249999*6), m=1/metres, data=window.VKPyjet;
  let cursor=0, seed=10588;
  function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
  function vertex(p,r,g,b){
    out[cursor++]=p[0];out[cursor++]=p[1];out[cursor++]=p[2];
    out[cursor++]=r;out[cursor++]=g;out[cursor++]=b;
  }
  function tri(a,b,c,col,brightness=1){
    const r=Math.min(1,col[0]*brightness),g=Math.min(1,col[1]*brightness),v=Math.min(1,col[2]*brightness);
    vertex(a,r,g,v);vertex(b,r,g,v);vertex(c,r,g,v);
  }
  function quad(a,b,c,d,col,brightness=1){tri(a,b,c,col,brightness);tri(c,d,a,col,brightness);}
  const lerp=(a,b,t,z)=>[a[0]*(1-t)+b[0]*t,a[1]*(1-t)+b[1]*t,z];
  const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
  const ground=(x,y)=>[x,y,altitude(x,y)+.26*relief];
  const shadow=[.12,.18,.13],wood=[.31,.21,.13],glass=[.13,.19,.20];
  const colors=[[.69,.32,.21],[.60,.26,.15],[.48,.30,.22],[.52,.47,.40],[.76,.42,.28],[.49,.43,.39]];
  // Mbyll edhe çatitë e ndërtesave me planimetri në trajtë L ose U.
  function cover(p,sign,tint){
    const ring=p.slice();
    while(ring.length>2){
      const index=ring.findIndex((b,i)=>{
        const a=ring.at(i-1),c=ring[(i+1)%ring.length];
        return cross(a,b,c)*sign>0&&!ring.some(q=>q!==a&&q!==b&&q!==c &&
          cross(a,b,q)*sign>=0&&cross(b,c,q)*sign>=0&&cross(c,a,q)*sign>=0);
      });
      if(index<0)break;
      tri(ring.at(index-1),ring[index],ring[(index+1)%ring.length],tint,1.05);
      ring.splice(index,1);
    }
  }
  function building(path){
    const tag=data?.meta?.[path[0].join(',')];
    const church=tag==='place_of_worship',flat=tag==='flat';
    const base=path.slice(0,-1).map(([lat,lng])=>{
      const {x,y}=project({xy:[lng,lat]});return [x,y];
    });
    if(base.length<3 || base.some(([x,y])=>x<.005||x>.995||y<.005||y>.995))return;
    let area=0;
    for(let i=1;i<base.length-1;i++)area+=cross(base[0],base[i],base[i+1]);
    const sign=Math.sign(area),square=Math.abs(area)*metres*metres*.5;
    if(square<4)return;
    const levels=(flat||tag==='school'||(!church&&square>68&&random()>.47))?2:1;
    const groundHeights=base.map(([x,y])=>altitude(x,y));
    const eaves=Math.max(...groundHeights)+(church?5.3:levels*2.85+.65)*relief;
    const bottom=Math.min(...groundHeights)-1.1*relief;
    const wall=church?[.85,.77,.63]:[.86,.79,.68].map(c=>c*(.88+random()*.12));
    const tiles=church?colors[3]:colors[Math.floor(random()*colors.length)];
    const p=base.map(([x,y])=>[x,y,eaves]);
    const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
    for(let i=0;i<p.length;i++){
      const a=p[i],b=p[(i+1)%p.length],len=dist(a,b);
      if(len<.2*m)continue;
      const nx=sign*(b[1]-a[1])/len,ny=sign*(a[0]-b[0])/len;
      const light=.81-.18*nx-.24*ny;
      quad(a,b,[b[0],b[1],bottom],[a[0],a[1],bottom],wall,light);
      if(nx*.6+ny*.8>0){
        const shade=q=>ground(q[0]+m*levels*1.9,q[1]+m*levels*2.6);
        quad(ground(a[0],a[1]),ground(b[0],b[1]),shade(b),shade(a),shadow);
      }
      const openings=Math.min(5,Math.floor(len*metres/3.3));
      const win=(t,z)=>[a[0]+(b[0]-a[0])*t+nx*m*.07,a[1]+(b[1]-a[1])*t+ny*m*.07,z];
      for(let j=0;j<openings;j++)for(let k=0;k<levels;k++){
        const t=(j+.5)/openings,dx=(church?.35:.62)*m/len;
        const top=eaves-(.72+k*2.84)*relief,low=top-relief*(church?2.2:1.36);
        quad(win(t-dx,top),win(t+dx,top),win(t+dx,low),win(t-dx,low),glass,light);
      }
    }
    if(p.length!==4||flat){cover(p,sign,flat?colors[3]:tiles);return;}
    if(dist(p[0],p[1])<dist(p[1],p[2]))p.push(p.shift());
    const [a,b,c,d]=p,width=dist(a,d)*metres;
    const z=eaves+Math.min(width*.31,4)*relief;
    const hip=Math.min(.43,.44*width/(dist(a,b)*metres));
    const left=lerp(a,d,.5,z),right=lerp(b,c,.5,z);
    const u=lerp(left,right,hip,z),v=lerp(left,right,1-hip,z);
    const shade=(s,t)=>1.05+sign*(.15*(t[0]-s[0])-.2*(t[1]-s[1]))/dist(s,t);
    quad(a,b,v,u,tiles,shade(a,b));tri(b,c,v,tiles,shade(b,c));
    quad(c,d,u,v,tiles,shade(c,d));tri(d,a,u,tiles,shade(d,a));
  }
  for(const [kind,path] of window.VITHKUQ.roads) if(kind===3)building(path);

  const foliage=[[.25,.39,.19],[.34,.47,.19],[.23,.34,.15],[.16,.32,.21],[.18,.36,.25]];
  for(const xy of data?.trees||[]){
    if(cursor>out.length-360)break;
    const {x,y}=project({xy});
    if(x<.005||x>.995||y<.005||y>.995)continue;
    const z=altitude(x,y),pine=random()<.38;
    const color=foliage[Math.floor(random()*(pine?2:3))+(pine?3:0)];
    const h=(pine?12:8)+random()*8, radius=m*h*(pine?.23:.39);
    const tint=.78+random()*.43,rotation=random()*Math.PI;
    const top=[x,y,z+relief*h],low=[x,y,z+relief*h*.16];
    const ring=[];
    for(let i=0;i<5;i++){
      const a=rotation+Math.PI*.4*i,r=radius*(.86+random()*.22);
      ring.push([x+r*Math.cos(a),y+r*Math.sin(a),z+relief*h*((pine?.32:.53)+random()*.09)]);
    }
    // Hije e shtrirë mbi reliev sipas ndriçimit nga veriperëndimi.
    const side=(r,t)=>ground(x+radius*r*.8+h*m*.6*t,y-radius*r*.6+h*m*.8*t);
    const tip=side(0,.89),s=side(-.88,.47),t=side(.88,.47);
    quad(side(.51,-.04),side(-.51,-.04),s,t,shadow,.96);
    tri(t,s,tip,shadow,1.15);
    for(let i=0;i<2;i++){
      const dx=i?0:.32*m,dy=i?.32*m:0;
      quad([x-dx,y-dy,z-relief],[x+dx,y+dy,z-relief],[x+dx,y+dy,z+.5*h*relief],[x-dx,y-dy,z+.5*h*relief],wood);
    }
    for(let i=0;i<ring.length;i++){
      const a=rotation+Math.PI*.4*(i+.5),light=.95-.24*Math.cos(a)-.31*Math.sin(a);
      const p=ring[i],q=ring[(i+1)%5];
      tri(p,q,top,color,light*tint);
      tri(q,p,low,color,.57*light*tint);
    }
  }
  return out.subarray(0,cursor);
};
