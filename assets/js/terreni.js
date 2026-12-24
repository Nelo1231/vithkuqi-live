// Modeli i terrenit nga kuotat Mapzen, i pavarur nga shërbimi i satelitit.
(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const atlas=window.VITHKUQ;
  const osum=new Set(VKWater.osum.map(p=>p.join()));
  // Emërtimet e hartës së M. Çollakut, lidhur me pikën e parë të çdo gjurme.
  const localNames={
    '40.536877,20.585712':'Përroi i Drrasës',
    '40.537167,20.597181':'Përroi i Borishtit',
    '40.51797,20.563901':'Përroi i Fejasit',
    '40.522581,20.581101':'Përroi i Kushtanjkave',
    '40.51434,20.583635':'Përroi i Cilisë',
    '40.515613,20.596294':'Përroi i Shkurtër'
  };
  const regionalNames={
    '40.457833,20.513856':'Lumi i Treskës',
    '40.497772,20.462958':'Përroi i Shkozës',
    '40.421452,20.445154':'Përroi i Koblarit',
    '40.481642,20.468885':'Përroi i Panarit',
    '40.457703,20.631942':'Lumi i Elmicës',
    '40.446535,20.623479':'Përroi i Viligës',
    '40.448851,20.648059':'Lumi Osum'
  };
  const streams=atlas.roads.filter(([kind])=>kind===0).map(([,line])=>{
    const key=line[0].join(),main=osum.has(key);
    // Vetëm një segment për kërkimin e Osumit në fshat.
    return {line,main,name:main?'Lumi Osum':regionalNames[key],regional:key!=='40.538424,20.566393'};
  });
  streams.push(...VKWater.streams.map(line=>({line,main:false,name:localNames[line[0].join()]})));
  // Gjurma e përafërt përmes Urës së Llambit deri te Përroi i Cilisë.
  streams.push({name:'Përroi i Valës',main:false,line:[
    [40.519314,20.590367],[40.51963,20.59057],[40.5200421,20.590919],[40.52027,20.59124],
    [40.5204458,20.5916915],[40.52060,20.59204],[40.5211144,20.5921766],[40.52162,20.59244],
    [40.52205,20.59289],[40.52250,20.59354],[40.52294,20.594449]
  ]});
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  window.vkSpring=p=>p.cat==='Kroje'||/(^|\s)(kroi|kroje|krua|burim[i]?)(?=\s|$)/i.test(p.name||'');
  function inside(rings,y,x){
    let yes=false;
    for(const ring of rings)for(let j=1;j<ring.length;j++){
      const [a,b]=ring[j-1],[c,d]=ring[j];
      if((a>y)!==(c>y)&&x<b+(d-b)*(y-a)/(c-a))yes=!yes;
    }
    return yes;
  }
  // Ndaje rrjedhën te bregu, përfshirë segmentet me të dy skajet jashtë liqenit.
  const originalLakes=window.VKLiQ||[],lakes=[],runs=[];
  const counts={river:0,stream:0};
  const originalRows=streams.map(({line,main,name,regional=false})=>{
    // Ruaj ID-të historike edhe kur klasifikimi i lumit u saktësua.
    const key=main?'river':'stream',n=counts[key]++;
    return {id:key+'-'+n,name:name||'Përrua · '+(n+1),named:!!name,regional,
      kind:main||name?.startsWith('Lumi ')?'river':'stream',points:line};
  });
  let rows=[],revision=0,refreshWater;
  function setWater(edits){
    const byId=new Map(originalRows.map(row=>[row.id,row]));
    for(const row of Array.isArray(edits)?edits:[]){
      if(!row||typeof row.id!=='string')continue;
      if(row.deleted){byId.delete(row.id);continue}
      if(!['lake','reservoir','stream','river'].includes(row.kind)||!Array.isArray(row.points)||
         row.points.length<(['lake','reservoir'].includes(row.kind)?3:2)||row.points.length>10000||
         !row.points.every(p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)))continue;
      byId.set(row.id,{...row,edited:true});
    }
    rows=Array.from(byId.values());
    lakes.length=runs.length=0;
    const edges=ring=>{let s=90,w=180,n=-90,e=-180;for(const [y,x] of ring){if(y<s)s=y;if(y>n)n=y;if(x<w)w=x;if(x>e)e=x}return [s,w,n,e]};
    for(const rings of originalLakes)lakes.push({rings,b:L.latLngBounds(rings[0]),edge:edges(rings[0])});
    for(const row of rows)if(['lake','reservoir'].includes(row.kind)){
      const ring=row.points.slice();
      if(ring[0].join()!==ring.at(-1).join())ring.push(ring[0]);
      lakes.push({rings:[ring],b:L.latLngBounds(ring),edge:edges(ring)});
    }
    for(const {points:line,kind,name,named,edited} of rows){
      if(kind!=='stream'&&kind!=='river')continue;
      const main=kind==='river';
      let part=[];
      const done=()=>{if(part.length>1)runs.push({line:part,main,name:(named||edited)&&typeof name==='string'?name.trim():''});part=[];};
      for(let j=1;j<line.length;j++){
        const a=line[j-1],b=line[j],delta=[b[0]-a[0],b[1]-a[1]];
        const [s,w,n,e]=edges([a,b]),boxes=lakes.filter(({edge})=>edge[2]>=s&&edge[0]<=n&&edge[3]>=w&&edge[1]<=e);
        const cuts=[0,1],at=t=>[a[0]+delta[0]*t,a[1]+delta[1]*t];
        for(const l of boxes)for(const ring of l.rings)for(let k=1;k<ring.length;k++){
          const [c,d]=ring[k-1],u=ring[k][0]-c,v=ring[k][1]-d;
          const det=delta[0]*v-delta[1]*u;
          if(!det)continue;
          const t=((c-a[0])*v-(d-a[1])*u)/det;
          const r=((c-a[0])*delta[1]-(d-a[1])*delta[0])/det;
          if(t>0&&t<1&&r>=0&&r<=1)cuts.push(t);
        }
        cuts.sort((x,y)=>x-y);
        for(let i=1;i<cuts.length;i++){
          const t=cuts[i-1],u=cuts[i];
          if(u-t<1e-8)continue;
          if(boxes.some(l=>inside(l.rings,...at((u+t)/2)))){done();continue;}
          if(!part.length)part.push(at(t));
          part.push(at(u));
        }
      }
      done();
    }
    revision++;
    refreshWater?.();
  }
  window.VKHydro={set:setWater,rows:()=>structuredClone(rows)};
  setWater(window.VK_DATA?.waterEdits);
  function levelWater(heights,N,south,west,north,east){
    const merc=y=>Math.asinh(Math.tan(y*Math.PI/180)),top=merc(north),span=top-merc(south);
    for(const {rings,b} of lakes){
      if(!b.intersects(L.latLngBounds([south,west],[north,east])))continue;
      const ids=[];
      for(let j=0;j<=N;j++){
        const lat=Math.atan(Math.sinh(top-span*j/N))*180/Math.PI;
        if(lat>b.getNorth()||lat<b.getSouth())continue;
        for(let i=0;i<=N;i++){
          const lon=west+(east-west)*i/N;
          if(lon>=b.getWest()&&lon<=b.getEast()&&inside(rings,lat,lon))ids.push(j*(N+1)+i);
        }
      }
      if(ids.length<2)continue;
      const median=ids.map(i=>heights[i]).sort((a,b)=>a-b)[ids.length>>1];
      for(const idx of ids)heights[idx]=median;
    }
  }
  // Etiketa e një emri vendoset vetëm një herë, në pjesën e dukshme të rrjedhës.
  function waterNames(host,project,w,h,occupied,shown){
    const best=new Map();
    for(const run of runs){
      const {line,name,main}=run;
      if(!name||shown.has(name))continue;
      const half=name.length*(main?4.25:3.6)+5;
      let length=0,choice=null;
      const step=Math.max(1,Math.floor(line.length/180));
      let a=project(line[0]);
      for(let i=step;i<line.length+step-1;i+=step){
        const b=project(line[Math.min(i,line.length-1)]),start=a;a=b;
        if(!start||!b)continue;
        const dx=b.x-start.x,dy=b.y-start.y,span=Math.hypot(dx,dy);
        if(span<1)continue;
        length+=span;
        if(Math.min(start.x,b.x)>w||Math.max(start.x,b.x)<0||Math.min(start.y,b.y)>h||Math.max(start.y,b.y)<0)continue;
        const angle=Math.atan2(dy*Math.sign(dx||1),Math.abs(dx));
        const ct=Math.cos(angle),st=Math.sin(angle);
        const rx=half*ct+10*Math.abs(st),ry=half*Math.abs(st)+10*ct;
        const samples=Math.min(32,Math.ceil(span/42));
        for(let k=0;k<samples;k++){
          const t=(k+.5)/samples;
          const x=start.x+t*dx+st*12,y=start.y+t*dy-ct*12;
          if(x<rx+5||x>w-rx-5||y<ry+54||y>h-ry-38)continue;
          const score=Math.hypot(x-w/2,y-h/2)+Math.abs(st)*65;
          if(choice&&choice.score<score)continue;
          if(occupied.some(([a,b,r,s])=>Math.abs(x-a)<rx+r&&Math.abs(y-b)<ry+s))continue;
          choice={x,y,rx,ry,angle,score,main};
        }
      }
      if(choice&&length>half*1.5&&(!best.has(name)||choice.score<best.get(name).score))best.set(name,choice);
    }
    const out=document.createDocumentFragment();
    for(const [name,{x,y,rx,ry,angle,main}] of [...best].sort((a,b)=>b[1].main-a[1].main)){
      if(occupied.some(([a,b,r,s])=>Math.abs(x-a)<rx+r&&Math.abs(y-b)<ry+s))continue;
      const label=document.createElement('span');
      label.translate=false;
      label.textContent=name;
      label.className=main?'vk-water-name river':'vk-water-name';
      label.style.transform='translate('+x+'px,'+y+'px) translate(-50%,-50%) rotate('+angle+'rad)';
      out.append(label);occupied.push([x,y,rx,ry]);
    }
    host.replaceChildren(out);
  }
  window.waterLayer=map=>{
    const sat=map.options.crs!==L.CRS.EPSG3857;
    map.createPane('water').style.cssText='z-index:415;pointer-events:none';
    const labels=map.createPane('waterNames');
    labels.style.cssText='z-index:430;pointer-events:none';
    map.on('movestart',()=>{labels.hidden=true;});
    map.vkWaterNames=(boxes=[])=>{
      const {x:w,y:h}=map.getSize();
      L.DomUtil.setPosition(labels,map.containerPointToLayerPoint([0,0]));
      const pins=map.getContainer().querySelectorAll('.place-pin:not([hidden]) b:not([hidden])');
      const seen=new Set(Array.from(pins,b=>b.textContent));
      waterNames(labels,p=>map.latLngToContainerPoint(p),w,h,boxes.map(([l,t,r,b])=>[(l+r)/2,(t+b)/2,(r-l)/2,(b-t)/2]),seen);
      labels.hidden=false;
    };
    const renderer=L.svg({padding:.32,pane:'water'});
    const options={renderer,interactive:false,smoothFactor:.3};
    const channels=[false,true].map(main=>{
      const paths=runs.filter(w=>w.main===main).map(w=>w.line);
      const line=(color,className='')=>L.polyline(paths,{...options,color,className}).addTo(map);
      return {bank:line('#102f38'),bed:line(main?'#216877':'#378c95'),core:line('#7bc4c1'),flow:line('#e1fffc','vk-river'),main};
    });
    const defs=L.SVG.create('defs'),water=L.SVG.create('linearGradient');
    water.id='vkLakeColor';
    water.setAttribute('x2','36%');water.setAttribute('y2','100%');
    for(const [offset,color] of [['0%','#619e96'],['30%','#327e86'],['67%','#154c62'],['100%','#398f88']]){
      const stop=L.SVG.create('stop');
      stop.setAttribute('offset',offset);stop.setAttribute('stop-color',color);
      water.append(stop);
    }
    defs.append(water);
    channels[0].bed.getElement().ownerSVGElement.prepend(defs);
    const areas=L.layerGroup().addTo(map);
    function updateAreas(){
      areas.clearLayers();
      for(const {rings} of lakes){
        L.polygon(rings,{...options,className:'vk-lake',weight:sat?.75:1.3,color:'#9fdcd0',opacity:sat?.36:.66,fillColor:'url(#vkLakeColor)',fillOpacity:sat?.36:.94}).addTo(areas);
      }
    }
    updateAreas();
    refreshWater=()=>{
      for(const {bank,bed,core,flow,main} of channels){
        const paths=runs.filter(w=>w.main===main).map(w=>w.line);
        for(const layer of [bank,bed,core,flow])layer.setLatLngs(paths);
      }
      updateAreas();
      map.vkWaterNames();
    };
    map.once('unload',()=>{refreshWater=null;});
    function resize(){
      const metres=map.distance(map.containerPointToLatLng([0,0]),map.containerPointToLatLng([100,0]))/100;
      for(const {bank,bed,core,flow,main} of channels){
        const weight=main?Math.min(11,1.6+5/metres):Math.min(3.6,.82+1.2/metres);
        const opacity=sat?(main?.64:.45):main?.94:metres>14?.32:.79;
        bank.setStyle({weight:weight*1.35+.6,opacity:opacity*.47});
        bed.setStyle({weight,opacity});
        core.setStyle({weight:weight*.61,opacity:opacity*.58});
        flow.setStyle({weight:weight*.23,opacity:metres>14&&!main?0:opacity*.6});
      }
    }
    map.on('zoomend',resize);resize();
  };
  const vertex=`
    attribute vec3 point,paint;
    attribute vec2 national;
    attribute vec2 light;
    uniform vec2 horizon;
    uniform vec4 angle;
    uniform vec2 scale,center,camera;
    varying vec2 uv,ground;
    varying vec3 tint;
    varying float elevation,sun,haze;
    void main(){
      uv=point.xy;
      ground=national;
      tint=paint;
      elevation=point.z;
      sun=clamp(1.+dot(light,horizon),.46,1.57);
      vec2 p=point.xy-center;
      vec2 q=vec2(dot(p,angle.xy),dot(p,vec2(-angle.y,angle.x)));
      float z=point.z-camera.x;
      float depth=(q.y*angle.w+z*angle.z)*camera.y;
      haze=smoothstep(.0,.9,-depth)*.30;
      gl_Position=vec4(q.x*scale.x,(z*angle.w-q.y*angle.z)*scale.y,-depth*.15,1.-depth);
    }`;
  const fragment=`
    precision highp float;
    varying vec2 uv,ground;
    varying vec3 tint;
    varying float elevation,sun,haze;
    uniform sampler2D traces,rgb,sharp;
    uniform vec3 rect,uvBox;
    uniform float tick,grain,satellite,objects;
    uniform vec3 sunlight;
    uniform vec4 angle;
    float hash(vec2 p){
      vec3 q=fract(vec3(p.xyx)*.1031);
      q+=dot(q,q.yzx+33.33);
      return fract((q.x+q.y)*q.z);
    }
    float field(vec2 p){
      vec2 f=fract(p),i=floor(p);
      f=f*f*(3.-2.*f);
      return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.)),f.x),f.y);
    }
    uniform float season;
    uniform vec4 climate;
    vec3 illuminate(vec3 c){
      float leaves=smoothstep(.0,.10,c.g-c.r);
      if(season<.5)c=mix(c,c*vec3(1.16,1.16,.96),leaves);
      else if(season>2.5)c=mix(c,vec3(.75,.86,.97)*(.56+.43*sun),.59);
      else if(season>1.5)c=mix(c,c*vec3(1.83,.89,.62),leaves);
      c*=1.-.22*climate.y;
      if(climate.x>.001){
        float patchiness=field(uv*172.)*.38+field(uv*39.)*.25+.24*clamp(abs(sun-1.)*2.,0.,1.);
        float coat=smoothstep(.08,.64,climate.x*1.26+elevation*.60-patchiness+.14);
        c=mix(c,vec3(.79,.87,.94)*(.62+.35*sun),coat*.96);
      }
      return mix(c,vec3(.58,.71,.79),min(.78,haze*(1.+climate.z)+climate.w*.33))*sunlight;
    }
    vec4 imageAt(sampler2D source,vec3 bounds){
      vec2 pos=(ground-bounds.xy)/bounds.z;
      if(bounds.z<0.||min(pos.x,pos.y)<0.||max(pos.x,pos.y)>1.)return vec4(0.);
      return texture2D(source,pos);
    }
    void main(){
      if(objects>.5){
        vec3 surface=mix(tint*(1.-.17*climate.y),vec3(.78,.86,.91),climate.x*smoothstep(.14,.52,tint.r)*.83);
        gl_FragColor=vec4(mix(surface,vec3(.58,.71,.79),haze+climate.w*.28)*sunlight,1.);return;
      }
      float high=smoothstep(-.025,.145,elevation);
      float canopy=.7*field(uv*78.)+.3*field(uv*394.);
      vec3 col=mix(vec3(.083,.202,.173),vec3(.53,.59,.40),high)*(.82+.32*canopy);
      col=mix(col,vec3(.62,.59,.48),smoothstep(.42,.62,abs(sun-1.)+.13*canopy)*.26)*sun;
      float iso=abs(fract(elevation*grain)-.5);
      col+=.016*smoothstep(.455,.49,iso);
      float cover=0.;
      if(satellite>.5){
        vec4 base=imageAt(rgb,rect);
        vec4 detail=imageAt(sharp,uvBox);
        cover=max(base.a,detail.a);
        vec3 photo=mix(base.rgb,detail.rgb,detail.a);
        col=mix(col,(photo*1.08-.024)*(.64+.40*sun),cover);
      }
      vec4 way=texture2D(traces,uv);
      col=illuminate(col);
      if(way.a>.04){
        vec3 ink=way.rgb;
        float opacity=way.a;
        if(way.b>.9||(way.r<.05&&way.b>.45)){
          // Refraktimi ndjek rrjedhën. Në liqen, valët ndriçohen sipas këndit të shikimit.
          bool river=way.b>.9;
          float pulse=river?dot(way.rg*2.-1.,vec2(cos(tick),sin(tick))):0.;
          vec2 p=uv*1200.;
          float phase=tick*(.44+.37*climate.y);
          float swell=sin(p.y*1.63+p.x*.32+phase+sin(.28*p.x-phase*.4)*1.6);
          float ripple=cos(p.x*1.13-p.y*2.61+phase*1.3+.8*swell);
          float crossWave=sin(p.x*.41+p.y*.85-phase*.63+.36*ripple);
          float crest=.49*swell+.36*ripple+.15*crossWave;
          float glint=pow(max(0.,.85*crest+.15*pulse),7.);
          float reflection=.12+.34*angle.w*angle.w+.11*crest;
          float shoal=river?.22+.08*pulse:.15+.12*sin(p.x*.08+p.y*.12);
          ink=mix(vec3(.022,.22,.29),vec3(.18,.55,.50),shoal+.4*(1.-way.a));
          ink=mix(ink,vec3(.47,.72,.78),reflection)+vec3(.62,.72,.76)*glint*(.24+.76*sunlight.r);
          ink+=vec3(.05,.075,.085)*max(0.,crossWave)*(1.-way.a);
          ink=mix(ink,vec3(.62,.76,.81),haze)*sunlight;
          opacity*=1.-(river?.43:.58)*cover;
        }else{
          if(way.r>.86||way.g<.87)opacity*=1.-.89*cover;
          ink=illuminate(ink);
        }
        col=mix(col,ink,opacity);
      }
      gl_FragColor=vec4(col,1.);
    }`;
  function program(gl){
    const shader=gl.createProgram();
    for(const [type,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
      const part=gl.createShader(type);
      gl.shaderSource(part,src);gl.compileShader(part);
      if(!gl.getShaderParameter(part,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(part));
      gl.attachShader(shader,part);gl.deleteShader(part);
    }
    gl.linkProgram(shader);
    if(!gl.getProgramParameter(shader,gl.LINK_STATUS))throw Error('WebGL');
    gl.useProgram(shader);
    return Object.fromEntries(['angle','center','scale','grain','tick','rgb','sharp','rect','uvBox','objects','satellite','camera','horizon','sunlight','season','climate'].map(key=>[key,gl.getUniformLocation(shader,key)]).concat(['point','light','national','paint'].map(key=>[key,gl.getAttribLocation(shader,key)])));
  }
  // I njëjti projeksion Mercator për kuotat e afërta dhe rrethinat.
  const mercY=lat=>Math.asinh(Math.tan(lat*Math.PI/180));
  const fromY=y=>Math.atan(Math.sinh(y))*180/Math.PI;
  const [[s0,w0],[n0,e0]]=atlas.detail;
  const spanX=e0-w0,spanY=mercY(n0)-mercY(s0);
  const wide=[[fromY(mercY(s0)-.75*spanY),w0-.5*spanX],[fromY(mercY(n0)+.25*spanY),e0+.5*spanX]];
  const dem=z=>new Uint16Array(Uint8Array.from(atob(window['VKHeight'+z]),v=>v.charCodeAt(0)).buffer);
  function villageGrid(N){
    const near=dem(14),far=dem(12),out=new Float32Array((N+1)**2);
    const [[s,w],[n,e]]=atlas.overview;
    const step=mercY(n)-mercY(s);
    function sample(grid,x,y){
      const u=Math.max(0,Math.min(240,240*x)),v=Math.max(0,Math.min(240,240*y));
      const a=Math.min(239,Math.floor(u)),b=Math.min(239,Math.floor(v)),k=b*241+a;
      return ((1-u+a)*grid[k]+(u-a)*grid[k+1])*(1-v+b)+((1-u+a)*grid[k+241]+(u-a)*grid[k+242])*(v-b);
    }
    for(let j=0;j<=N;j++){
      const y=2*j/N-.25,v=(mercY(n)-mercY(n0)+y*spanY)/step;
      for(let i=0;i<=N;i++){
        const x=2*i/N-.5,u=(w0+x*spanX-w)/(e-w);
        const t=Math.max(0,Math.min(1,Math.min(x,1-x,y,1-y)*15));
        const alpha=t*t*(3-2*t);
        out[j*(N+1)+i]=sample(far,u,v)*(1-alpha)+sample(near,x,y)*alpha;
      }
    }
    return out;
  }
  function build(gl,U){
    const large=!!gl.getExtension('OES_element_index_uint')&&!(navigator.deviceMemory<=4||navigator.hardwareConcurrency<=4);
    const buffer=gl.createBuffer(),indices=gl.createBuffer(),tex=gl.createTexture();
    gl.enable(gl.DEPTH_TEST);
    const objects=gl.createBuffer();
    let objectCount=0;
    function terrainAttributes(){
      gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
      gl.enableVertexAttribArray(U.point);gl.enableVertexAttribArray(U.light);gl.enableVertexAttribArray(U.national);
      gl.disableVertexAttribArray(U.paint);
      gl.vertexAttribPointer(U.point,3,gl.FLOAT,false,28,0);
      gl.vertexAttribPointer(U.light,2,gl.FLOAT,false,28,12);
      gl.vertexAttribPointer(U.national,2,gl.FLOAT,false,28,20);
      gl.uniform1f(U.objects,0);
    }
    terrainAttributes();
    function renderObjects(){
      if(!objectCount)return;
      gl.bindBuffer(gl.ARRAY_BUFFER,objects);
      gl.disableVertexAttribArray(U.light);gl.disableVertexAttribArray(U.national);
      gl.enableVertexAttribArray(U.paint);
      gl.vertexAttribPointer(U.point,3,gl.FLOAT,false,24,0);
      gl.vertexAttribPointer(U.paint,3,gl.FLOAT,false,24,12);
      gl.uniform1f(U.objects,1);gl.drawArrays(gl.TRIANGLES,0,objectCount);
      terrainAttributes();
    }
    function mesh(N){
    const triangles=N>255?new Uint32Array(N*N*6):new Uint16Array(N*N*6);
    for(let y=0;y<N;y++)for(let x=0;x<N;x++){
      const i=y*(N+1)+x;
      triangles.set([i,i+1,i+N+1,i+N+1,i+1,i+N+2],(y*N+x)*6);
    }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indices);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,triangles,gl.STATIC_DRAW);
    return triangles;
    }
    gl.bindTexture(gl.TEXTURE_2D,tex);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    return (local,border)=>{
      const N=local&&large?480:240;
      const triangles=mesh(N);
      const heights=local?villageGrid(N):dem(12);
      const [[south,west],[north,east]]=local?wide:atlas.overview;
      const metres=40075017*Math.cos((north+south)*Math.PI/360)*(east-west)/360;
      levelWater(heights,N,south,west,north,east);
      const relief=(local?1.45:2.35)/metres,baseline=local?1180:1200;
      const merc=y=>Math.asinh(Math.tan(y*Math.PI/180));
      const top=merc(north),delta=top-merc(south);
      const grid=window.nationalGrid(west,east,top,delta);
      const vertexData=new Float32Array(heights.length*7);
      for(let y=0;y<=N;y++)for(let x=0;x<=N;x++){
        const i=y*(N+1)+x;
        const dx=heights[i+(x<N?1:0)]-heights[i-(x?1:0)];
        const dy=heights[i+(y<N?N+1:0)]-heights[i-(y?N+1:0)];
        const light=N/metres*1.16;
        vertexData.set([x/N,y/N,(heights[i]-baseline)*relief,dx*light,dy*light,...grid(x/N,y/N)],i*7);
      }
      gl.bufferData(gl.ARRAY_BUFFER,vertexData,gl.STATIC_DRAW);
      gl.uniform1f(U.grain,1/(relief*(local?50:150)));
      const xy=([y,x])=>[(x-west)/(east-west),(top-merc(y))/delta];
      // Intervalet e njëjta trekëndore me rrjetën e WebGL, edhe për themelet.
      function altitude(x,y){
        const u=Math.min(N,Math.max(0,x*N)),v=Math.min(N,Math.max(0,y*N));
        const i=Math.min(N-1,Math.floor(u)),j=Math.min(N-1,Math.floor(v));
        const dx=u-i,dy=v-j,k=j*(N+1)+i;
        const a=heights[k],b=heights[k+1],c=heights[k+N+1],d=heights[k+N+2];
        const height=dx+dy<=1 ? a+(b-a)*dx+(c-a)*dy : d+(c-d)*(1-dx)+(b-d)*(1-dy);
        return (height-baseline)*relief;
      }
      const project=p=>{
        const [x,y]=xy([p.xy[1],p.xy[0]]);
        const z=x>=0&&x<=1&&y>=0&&y<=1?altitude(x,y):NaN;
        return {x,y,z,h:Math.round(z/relief+baseline)};
      };
      // Profili në prerje përgjatë buzës së modelit.
      const scenery=window.VKGeometry?.({local,metres,project,altitude,relief})||new Float32Array(0);
      const geometry=new Float32Array(scenery.length+4*N*36);
      geometry.set(scenery);
      let offset=scenery.length;
      const bottom=(heights.reduce((a,b)=>Math.min(a,b),Infinity)-baseline)*relief-.022;
      const rim=([x,y])=>[x,y,altitude(x,y),.13,.21,.19];
      const base=([x,y])=>[x,y,bottom,.015,.052,.061];
      for(const edge of [t=>[t,0],t=>[1,t],t=>[1-t,1],t=>[0,1-t]]){
        for(let i=0;i<N;i++){
          const a=edge(i/N),b=edge((i+1)/N);
          geometry.set([...rim(a),...rim(b),...base(a),...rim(b),...base(b),...base(a)],offset);
          offset+=36;
        }
      }
      objectCount=geometry.length/6;
      gl.bindBuffer(gl.ARRAY_BUFFER,objects);
      gl.bufferData(gl.ARRAY_BUFFER,geometry,gl.STATIC_DRAW);
      terrainAttributes();
      // Kanali i kuq dhe jeshil ruajnë fazën e ujit përgjatë shtratit.
      const surface=document.createElement('canvas'),size=Math.min(2048,gl.getParameter(gl.MAX_TEXTURE_SIZE));
      surface.width=surface.height=size;
      const g=surface.getContext('2d');
      g.scale(size,size);g.lineCap='round';g.lineJoin='round';
      const path=(line,width,col)=>{
        g.strokeStyle=col;g.lineWidth=width/size;g.beginPath();
        for(const coord of line)g.lineTo(...xy(coord));
        g.stroke();
      };
      for(const [type,line] of atlas.roads){
        if(type===1 || (local && type===2))path(line,type===1?2:1.4,type===1?'#f5d2a6b3':'#e4dfc05e');
      }
      for(const row of window.VKRoutes?.drawn()||[])if(!row.base||row.name)path(row.points,row.kind==='route'?3.4:2,row.kind==='route'?'#cdff85':row.kind==='trail'?'#d0e487':'#f1d1a5');
      if(border)for(const ring of (border.type==='Polygon'?border.coordinates:border.coordinates.flat())){
        path(ring.map(([x,y])=>[y,x]),3,'#cef96a');
      }
      const color=d=>'rgb('+Math.round(127+127*Math.cos(d))+','+Math.round(127+127*Math.sin(d))+',255)';
      for(const {line,main} of runs){
        let [x,y]=xy(line[0]),d=0;
        g.lineWidth=(main?(local?5:3.4):local?2.5:1.8)/size;
        for(let i=1;i<line.length;i++){
          const [a,b]=xy(line[i]);
          const length=Math.hypot(a-x,b-y)*size*.11;
          if(length && Math.max(a,x)>=0&&Math.min(a,x)<=1&&Math.max(y,b)>=0&&Math.min(y,b)<=1){
            const grad=g.createLinearGradient(x,y,a,b),steps=Math.ceil(length);
            for(let s=0;s<=steps;s++)grad.addColorStop(s/steps,color(d+length*s/steps));
            g.strokeStyle=grad;g.beginPath();g.moveTo(x,y);g.lineTo(a,b);g.stroke();
          }
          d+=length;x=a;y=b;
        }
      }
      for(const {rings} of lakes){
        g.beginPath();
        for(const ring of rings){
          g.moveTo(...xy(ring[0]));
          for(const point of ring.slice(1))g.lineTo(...xy(point));
          g.closePath();
        }
        g.fillStyle='#037b9d';g.fill('evenodd');
      }
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,surface);
      gl.generateMipmap(gl.TEXTURE_2D);
      return {project,altitude,renderObjects,grid,local,count:triangles.length,indexType:N>255?gl.UNSIGNED_INT:gl.UNSIGNED_SHORT,exaggeration:relief*metres};
    };
  }
  window.mountains=({glyph,pick,close})=>{
    const panel=$('mountains'),canvas=$('terrain3D'),pins=$('pins3D');
    const gl=canvas.getContext('webgl',{alpha:true,antialias:true});
    if(!gl)throw Error('WebGL');
    const U=program(gl),make=build(gl,U);
    let model,waterVersion,local,shape,az,tilt,centerX,centerY,size,mag,items=[],active,frameId;
    const clamp=(n,a,b)=>Math.max(a,Math.min(n,b));
    const stars=document.createElement('canvas');
    stars.className='terrain-stars';
    stars.setAttribute('aria-hidden','true');
    panel.insertBefore(stars,canvas);
    const waterText=document.createElement('div');
    let waterPoints=new WeakMap();
    waterText.className='vk-water-labels';
    panel.insertBefore(waterText,pins);
    let satellite=false;
    function light(hour,season,direct){
      const angle=(hour-12)*Math.PI/12;
      let intensity=direct??Math.max(0,Math.min(1,Math.cos(angle)*1.66+[0,.14,-.04,-.24][season]+.38));
      const cloud=conditions();
      intensity*=1-.25*cloud;
      const warm=4*intensity*(1-intensity)*(1-cloud);
      gl.uniform2f(U.horizon,Math.sin(angle)*1.30,.35+.47*Math.cos(angle));
      gl.uniform3f(U.sunlight,.25+.75*intensity+.24*warm,.34+.66*intensity-.06*warm,.56+.44*intensity-.27*warm);
      gl.uniform1f(U.season,season);
      panel.style.background='linear-gradient('+['#02050e','#573e54','#38667e'][intensity<.2?0:intensity<.92?1:2]+','+['#132033','#eda578','#aac8ce'][intensity<.2?0:intensity<.92?1:2]+' 55%,#122d32)';
      stars.hidden=intensity>=.2||cloud>.76;
      if(cloud>.45)panel.style.background="linear-gradient("+ (intensity<.2?"#091426,#263342":"#566c7d,#a8b9c4") +")";
      draw();
    }
    let manualLight=false;
    function conditions(){
      const current=window.VKTerrainWeather;
      const note=$('terrainWeather');
      const w=manualLight?null:current;
      const snow=w?.snow||0,rain=w?.rain||0,cloud=w?.cloud||0,fog=w?.fog||0;
      gl.uniform4f(U.climate,snow,rain,cloud,fog);
      if(note)note.textContent=manualLight?'Simulim manual':!w?'Moti aktual nuk është i disponueshëm':
        ['Vithkuq',w.time,w.label,Number.isFinite(w.temp)?Math.round(w.temp)+' °C':'',w.cm>0?'Borë në tokë ≈ '+w.cm+' cm':''].filter(Boolean).join(' · ');
      return cloud;
    }

    function daylight(){
      if(manualLight)return;
      const now=window.VKLight?.now();
      if(!now?.enabled){light(14,1);return;}
      const t=Math.max(0,Math.min(1,(now.altitude+6)/28));
      const direct=t*t*(3-2*t);
      light(now.hour,1,direct);
    }
    addEventListener('vk-light',daylight);
    addEventListener('vk-terrain-weather',daylight);
    daylight();
    const imagery=window.satellite3D(gl,U,()=>{
      if(reduced.matches){cancelAnimationFrame(frameId);frame(performance.now());}
    });
    function frame(t){
      frameId=0;
      if(panel.hidden||document.hidden)return;
      gl.uniform1f(U.tick,reduced.matches?0:t*.0038);
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.drawElements(gl.TRIANGLES,model.count,model.indexType,0);
      model.renderObjects();
      if(!reduced.matches)frameId=requestAnimationFrame(next);
    }
    let previous=0;
    function next(t){
      if(t-previous>=48){previous=t;frame(t);}
      else frameId=requestAnimationFrame(next);
    }
    function draw(){
      if(!model||panel.hidden)return;
      const w=panel.clientWidth,h=panel.clientHeight;
      if(!w||!h)return;
      if(!stars.hidden&&(stars.width!==w||stars.height!==h)){
        stars.width=w;stars.height=h;
        const ctx=stars.getContext('2d');
        if(ctx)window.VKLight?.stars?.(ctx,w,h,.86);
      }
      const ratio=Math.min(2,window.devicePixelRatio||1);
      if(canvas.width!==Math.floor(w*ratio)||canvas.height!==Math.floor(h*ratio)){
        canvas.width=w*ratio;canvas.height=h*ratio;
        gl.viewport(0,0,canvas.width,canvas.height);
      }
      size=Math.min(w,h*1.5)*mag;
      const cos=Math.cos(az),sin=Math.sin(az),c=Math.cos(tilt),s=Math.sin(tilt);
      const base=model.altitude(centerX,centerY);
      const perspective=Math.min(5.8,.52*mag);
      gl.uniform2f(U.camera,base,perspective);
      if(satellite)imagery.show(model,centerX,centerY,mag);
      $('pitch3D').value=Math.round(tilt*180/Math.PI);
      $('pitchAngle').textContent=$('pitch3D').value+'°';
      gl.uniform4f(U.angle,cos,sin,c,s);
      gl.uniform2f(U.center,centerX,centerY);
      gl.uniform2f(U.scale,2*size/w,2*size/h);
      $('north3D').style.transform='rotate('+(-az)+'rad)';
      const occupied=[],labels=[];
      const context=local&&items.some(item=>item.p.contextOnly);
      for(const {point:{x,y,z},button,p} of items){
        if(context&&((mag<1.74)!==!!p.contextOnly)){button.hidden=true;continue}
        const dx=x-centerX,dy=y-centerY;
        const along=dy*cos-dx*sin;
        const factor=1-(along*s+(z-base)*c)*perspective;
        const X=w/2+(dx*cos+dy*sin)*size/factor,Y=h/2+(along*c-(z-base)*s)*size/factor;
        button.hidden=factor<.14||!(X>=10&&Y>=16&&X<w-10&&Y<h-15)||occupied.some(([a,b])=>Math.hypot(a-X,b-Y)<36);
        if(button.hidden)continue;
        button.style.transform='translate('+Math.round(X-13)+'px,'+Math.round(Y-13)+'px)';
        const label=button.querySelector('b');
        label.hidden=true;
        button.classList.toggle('active',p===active);
        occupied.push([X,Y,15,15]);
        if(p===active||p.contextOnly||p.name==='Vithkuq'||items.length<=22||mag>=3.8){
          labels.push({label,X,Y,half:p.name.length*(w<550?3.25:3.9)+5});
        }
      }
      for(const {label,X,Y,half} of labels){
        if(X-half<2||X+half>w-2)continue;
        for(const dir of [1,-1]){
          const y=Y+dir*24;
          if(y<12||y>h-10||occupied.some(([a,b,rx,ry])=>Math.abs(a-X)<rx+half&&Math.abs(b-y)<ry+8))continue;
          label.classList.toggle('above',dir===-1);
          label.hidden=false;
          occupied.push([X,y,half,8]);break;
        }
      }
      const shown=new Set(labels.filter(row=>!row.label.hidden).map(row=>row.label.textContent));
      waterNames(waterText,coord=>{
        let point=waterPoints.get(coord);
        if(!point){point=model.project({xy:[coord[1],coord[0]]});waterPoints.set(coord,point);}
        const dx=point.x-centerX,dy=point.y-centerY,dz=point.z-base;
        const along=dy*cos-dx*sin,factor=1-(along*s+dz*c)*perspective;
        if(!(factor>=.14))return null;
        return {x:w/2+(dx*cos+dy*sin)*size/factor,y:h/2+(along*c-dz*s)*size/factor};
      },w,h,occupied,shown);
      cancelAnimationFrame(frameId);frame(performance.now());
    }
    function home(){
      az=local?0:.09;tilt=local?.69:.89;mag=local?1.27:.97;
      centerX=local?.535:.5;centerY=local?.475:.52;
      active=null;draw();
    }
    const maxTilt=76*Math.PI/180;
    let turn=false,gestureFrame=0,lastPair=null,lastTap=null,touchInput=false;
    const hands=new Map();
    function pan(x,y){
      const v=y/Math.cos(tilt);
      centerX=clamp(centerX-(x*Math.cos(az)-v*Math.sin(az))/size,0,1);
      centerY=clamp(centerY-(x*Math.sin(az)+v*Math.cos(az))/size,0,1);
    }
    // Inverto perspektivën në planin e qendrës për të mbajtur pikën nën kursor.
    function zoom(by,x,y){
      const next=clamp(mag*by,.65,local?22:11);
      if(next===mag)return;
      if(Number.isFinite(x)&&Number.isFinite(y)){
        const rect=canvas.getBoundingClientRect();
        const dx=x-rect.left-rect.width/2,dy=y-rect.top-rect.height/2;
        const depth=1+dy*.52*mag*Math.tan(tilt)/size;
        const shift=(mag/next-1)/Math.max(.45,depth);
        pan(dx*shift,dy*shift);
      }
      mag=next;
      draw();
    }
    function orbit(dx,dy){
      az-=dx*.008;
      tilt=clamp(tilt+dy*.006,0,maxTilt);
    }
    $('pitch3D').oninput=e=>{tilt=Number(e.target.value)*Math.PI/180;draw();};
    $('orbit3D').onclick=()=>{
      turn=!turn;$('orbit3D').setAttribute('aria-pressed',String(turn));
      canvas.classList.toggle('orbit',turn);
    };
    $('north3D').onclick=()=>{az=0;draw();};
    canvas.onwheel=e=>{
      e.preventDefault();
      const delta=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?panel.clientHeight:1);
      zoom(Math.exp(-clamp(delta,-240,240)*(e.ctrlKey ? .008 : .0025)),e.clientX,e.clientY);
    };
    canvas.oncontextmenu=e=>e.preventDefault();
    canvas.ondblclick=e=>{
      if(touchInput)return;
      zoom(e.shiftKey ? .5 : 2,e.clientX,e.clientY);
    };
    function pair(){
      const [a,b]=hands.values();
      return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,
        distance:Math.hypot(b.x-a.x,b.y-a.y),angle:Math.atan2(b.y-a.y,b.x-a.x)};
    }
    // Bashko lëvizjet e dy gishtave para se të llogaritet kthimi dhe pjerrësia.
    function movePair(){
      gestureFrame=0;
      if(hands.size!==2||!lastPair)return;
      const prev=lastPair,now=lastPair=pair();
      if(Math.min(prev.distance,now.distance)<8)return;
      const angle=now.angle-prev.angle;
      az-=Math.atan2(Math.sin(angle),Math.cos(angle));
      tilt=clamp(tilt+(now.y-prev.y)*.006,0,maxTilt);
      pan(now.x-prev.x,0);
      const oldMag=mag;
      zoom(now.distance/prev.distance,now.x,now.y);
      if(oldMag===mag)draw();
    }
    canvas.onpointerdown=e=>{
      if(hands.size>=2||e.button>2)return;
      e.preventDefault();
      touchInput=e.pointerType==='touch';
      canvas.focus({preventScroll:true});
      canvas.setPointerCapture(e.pointerId);
      hands.set(e.pointerId,{x:e.clientX,y:e.clientY,button:e.button,start:e.timeStamp,
        tap:e.pointerType==='touch',travel:0});
      if(hands.size===2){
        for(const hand of hands.values())hand.tap=false;
        lastPair=pair();lastTap=null;
      }
    };
    canvas.onpointermove=e=>{
      const hand=hands.get(e.pointerId);
      if(!hand)return;
      const dx=e.clientX-hand.x,dy=e.clientY-hand.y;
      hand.travel+=Math.hypot(dx,dy);
      hand.x=e.clientX;hand.y=e.clientY;
      if(hands.size===2){
        if(!gestureFrame)gestureFrame=requestAnimationFrame(movePair);
        return;
      }
      if(hand.button===2){zoom(Math.exp(-dy*.009),hand.x,hand.y);return;}
      if(turn||hand.button===1||e.shiftKey)orbit(dx,dy);
      else pan(dx,dy);
      draw();
    };
    function release(e){
      const hand=hands.get(e.pointerId);
      if(!hand)return;
      if(gestureFrame){cancelAnimationFrame(gestureFrame);movePair();}
      hands.delete(e.pointerId);
      lastPair=null;
      if(e.type!=='pointerup'||!hand.tap||hand.travel>10||e.timeStamp-hand.start>300){
        lastTap=null;return;
      }
      if(lastTap&&e.timeStamp-lastTap.time<330&&Math.hypot(hand.x-lastTap.x,hand.y-lastTap.y)<32){
        lastTap=null;zoom(2,hand.x,hand.y);
      }else lastTap={x:hand.x,y:hand.y,time:e.timeStamp};
    }
    canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=release;
    canvas.onkeydown=e=>{
      if(e.ctrlKey||e.metaKey||e.altKey)return;
      const key=e.key.toLowerCase();
      if(!['arrowleft','arrowright','arrowup','arrowdown','+','=','-','n','r','u','home'].includes(key))return;
      e.preventDefault();
      if(key==='home')return home();
      if(key==='+'||key==='=')return zoom(1.25);
      if(key==='-')return zoom(.8);
      if(key==='n'||key==='r')az=0;
      if(key==='u'||key==='r')tilt=0;
      if(key.startsWith('arrow')){
        const x=Number(key==='arrowright')-Number(key==='arrowleft');
        const y=Number(key==='arrowdown')-Number(key==='arrowup');
        if(turn||e.shiftKey)orbit(-x*16,-y*16);
        else pan(-x*40,-y*40);
      }
      draw();
    };
    new ResizeObserver(draw).observe(panel);
    reduced.addEventListener('change',draw);
    document.addEventListener('visibilitychange',draw);
    canvas.addEventListener('webglcontextlost',close);
    return {
      altitudeAt(xy){return model.project({xy}).h;},
      liveLight(){manualLight=false;daylight();},
      home,zoom,light(hour,season){manualLight=true;light(hour,season);},
      scene(xy,angle,pitch,distance){
        const point=model.project({xy});
        if(!Number.isFinite(point.z))return;
        centerX=point.x;centerY=point.y;az=angle;tilt=pitch;mag=distance*(local?2:1);
        draw();
      },
      hide(){imagery.clear();panel.hidden=true;cancelAnimationFrame(frameId);cancelAnimationFrame(gestureFrame);gestureFrame=0;hands.clear();lastPair=lastTap=null;},
      focus(p){
        active=p;
        const point=model.project(p);
        if(!Number.isFinite(point.z))return;
        mag=Math.max(mag,local?5.6:2.8);
        centerX=point.x;
        centerY=point.y;
        items.sort((a,b)=>Number(b.p===p)-Number(a.p===p));draw();
      },
      show(village,points,outline,image){
        satellite=image;
        if(!image)imagery.clear();
        panel.hidden=false;
        if(!model||local!==village||shape!==outline||waterVersion!==revision){
          waterVersion=revision;
          local=village;shape=outline;model=make(local,shape);waterPoints=new WeakMap();home();
          $('height3D').textContent='Reliev ×'+model.exaggeration.toFixed(2).replace('.',',');
        }
        pins.replaceChildren();
        items=points.map(p=>{
          const button=document.createElement('button'),label=document.createElement('b'),badge=document.createElement('i');
          const point=model.project(p),icon=glyph(p.cat,p.period);
          button.className='place-pin'+(window.vkSpring(p)?' spring':'');
          button.style.setProperty('--pin',icon.style.getPropertyValue('--tone'));
          button.title=p.name+' · '+point.h+' m';button.setAttribute('aria-label',p.name);
          label.textContent=p.name;label.translate=false;badge.append(icon);
          button.append(badge,label);pins.append(button);
          button.onclick=()=>pick(p);
          return {p,point,button};
        });
        draw();
      }
    };
  };
})();
