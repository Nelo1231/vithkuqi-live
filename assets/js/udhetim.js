// Harta e dëshmive përdor datën e dokumentimit, jo vitin e supozuar të themelimit.
window.VKJourney=(()=>{
  const $=id=>document.getElementById(id);
  const dates=[1700,1850,1930,1990,Infinity];
  const images='media/foto/';
  const history={
    'kryeengjejt':[1682,'Mbishkrimi daton përfundimin e ndërtimit më 1682.'],
    'shen-maria':[1679,'Datimi i propozuar është 1670–1679. Shifra e fundit e mbishkrimit është dëmtuar.'],
    'ungjillezimi':[1685,'Posteri lidh një ikonë të vitit 1685 me ikonostasin e kishës.'],
    'shen-minai':[1800,'Sipas vlerësimit stilistik, kisha i përket shekullit XVIII.'],
    'anargjendet':[1736,'Kisha u ndërtua në 1736.'],
    'apostujt-pjeter-pavel':[1710,'Faza e parë e kompleksit u përurua më 1710. Kisha e Apostujve u ndërtua gjatë viteve 1759–1764.'],
    'shen-gjergji':[1896,'Rindërtimi dokumentohet më 1896. Data e ndërtimit të parë mbetet e pasigurt.'],
    'Grekas (Krekas)':[1930,'Vangjush Mio, 1930. Pamje nga lëmi i Kolacit.','C-ktRGLsge9_slide_1'],
    'Saraq':[1930,'Vangjush Mio, 1930. Pamje nga Miçuçi.','C-ktRGLsge9_slide_4'],
    'Dukas':[1930,'Vangjush Mio, 1930. Në të njëjtin kuadër duket edhe Saraqi.','C-ktRGLsge9_slide_3'],
    'Kisha e Shën Parashqevisë':[1930,'Kisha e vjetër dallohet në fotografinë e Vangjush Mios, 1930.','C-ktRGLsge9_slide_3'],
    'Miçuç':[1930,'Arkivi i Vangjush Mios e identifikon Miçuçin si vendin e shkrepjes më 1930.','C-ktRGLsge9_slide_4'],
    'Kushtanjkat':[1935,'Shkrepur te Kushtanjkat, arkivi i Vangjush Mios, 1930–1935.','C-qgf6aOwYR_slide_2'],
    'Varri i Pagëzimit':[1935,'Arkivi i Vangjush Mios, 1930–1935.','C-qgf6aOwYR_slide_1'],
    'HEC Vithkuq 1 & 2':[1936,'Posteri i Ungjillëzimit përmend hidrocentralin e vitit 1936 pranë kishës. Datimi i referohet vetëm hidrocentralit të parë.',null,'ungjillezimi']
  };
  const lookup=p=>Object.hasOwn(history,p.slug)?history[p.slug]:Object.hasOwn(history,p.alias)?history[p.alias]:null;
  const hiddenPosts=new Set(window.VK_DATA?._withheld?.posts||[]);
  const available=file=>!hiddenPosts.has(String(file).split('_slide_')[0]);
  const pairs=[
    ['Grekasi','C-ktRGLsge9_slide_1','C_kLTjxsdn8','06.09.2024','Grekasi nga lëmi i Kolacit.'],
    ['Dukasi','C-ktRGLsge9_slide_3','DCBWN0TueSj','06.11.2024','Saraqi dhe Dukasi nga Miçuçi.'],
    ['Saraqi','C-ktRGLsge9_slide_4','DOAd95yCAvl','31.08.2025','Saraqi nga Miçuçi.']
  ].filter(([,old,current])=>available(old)&&available(current));
  const buttons=(id,selector='button')=>Array.from($(id).querySelectorAll(selector));
  const states=(items,index)=>items.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));
  let api,epoch=4,total=0,mode='era',season=1,trip=null,animation=0;
  const pairPath=file=>images+file+'.webp';
  function evidence(box,p){
    const doc=lookup(p);
    if(!doc)return;
    const para=document.createElement('p');para.className='attested';
    para.textContent=doc[1];
    if((doc[2]&&available(doc[2]))||doc[3]){
      const a=document.createElement('a');
      a.textContent=doc[2]?'Fotografia nga arkivi ↗':'Posteri ↗';
      a.href=doc[2]?pairPath(doc[2]):'index.html?faqja=materiale&lloji=materials&id=poster-'+encodeURIComponent(doc[3]);
      a.target='_blank';a.rel='noopener';para.append(' ',a);
    }
    box.append(para);
  }
  function selectPair(i){
    if(!pairs[i])return;
    const [,first,last,date,caption]=pairs[i];
    $('thenView').src=pairPath(first);$('nowView').src='assets/atlas/kuader-'+last+'.webp';
    $('thenLabel').textContent='1930';$('nowLabel').textContent=date.slice(-4);
    $('pairNote').textContent=caption+' Arkivi i Vangjush Mios, 1930. Përballë, kuadër nga videoja e @vithkuqi___ publikuar më '+date+'. Këndet e fotografimit ndryshojnë.';
    states(buttons('photoPairs'),i);resetDrag();
  }
  function resetDrag(){
    $('dragCompare').value=50;
    $('pairImages').style.setProperty('--portion','50%');
  }
  function compare(p){
    if(!pairs.length)return;
    stop();selectPair(Math.max(0,pairs.findIndex(x=>x[0]===p?.name)));
    $('comparison').showModal();$('comparison').scrollTop=0;
  }
  let revision=0;
  async function custom(){
    const n=++revision,files=[$('ownOld').files[0],$('ownNew').files[0]];
    if(files.some(f=>!f))return;
    try{
      const views=await Promise.all(files.map(file=>new Promise((resolve,reject)=>{
        if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>16*1024*1024)return reject();
        const reader=new FileReader();
        reader.onload=async()=>{
          const img=new Image();img.src=reader.result;
          try{await img.decode();resolve(img.src);}catch{reject();}
        };
        reader.onerror=reject;reader.readAsDataURL(file);
      })));
      if(n!==revision)return;
      $('thenView').src=views[0];$('nowView').src=views[1];
      $('thenLabel').textContent='Dikur';$('nowLabel').textContent='Sot';
      $('pairNote').textContent='Pamje nga pajisja jote.';
      $('ownStatus').textContent='Fotot u hapën lokalisht.';
      states(buttons('photoPairs'),-1);resetDrag();
    }catch{$('ownStatus').textContent='Provo dy foto JPEG, PNG ose WebP deri në 16 MB secila.';}
  }
  function count(n){
    total=n;
    $('epochCaption').textContent=epoch===4?'Lëviz në kohë për të parë vendet e dokumentuara.':
      n+(n===1?' vend i dëshmuar deri më ':' vende të dëshmuara deri më ')+dates[epoch]+'. Harta bazë është e sotme. Prek një pikë për dëshminë.';
    $('exploreTime').querySelector('span').textContent=epoch===4?'Koha & turet':'Deri më '+dates[epoch];
    $('epochRange').value=epoch;
    $('epochRange').setAttribute('aria-valuetext',epoch===4?'Sot':String(dates[epoch]));
    states(buttons('epochs'),epoch);
  }
  function choose(i){stop();epoch=i;api.village();}
  function section(key){
    mode=key;
    if(key!=='trip')stop();
    for(const el of document.querySelectorAll('[data-view]'))el.hidden=el.dataset.view!==key;
    for(const el of document.querySelectorAll('[data-mode]'))el.setAttribute('aria-pressed',String(el.dataset.mode===key));
    $('timeDock').hidden=false;$('exploreTime').setAttribute('aria-expanded','true');
    if(key==='light'&&$('liveLight').getAttribute('aria-pressed')==='true')resetLight();
  }
  function close(){
    stop();$('timeDock').hidden=true;$('exploreTime').setAttribute('aria-expanded','false');
  }
  function resetLight(){
    if(!api.ready3D())return api.load3D(resetLight);
    const camera=api.camera3D();
    if(!camera)return;
    camera.liveLight();
    $('liveLight').setAttribute('aria-pressed','true');
    states(buttons('seasons'),-1);
    const clock=new Intl.DateTimeFormat('sq-AL',{timeZone:'Europe/Tirane',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date());
    $('sunLabel').textContent=clock;
    $('sunRange').value=parseInt(clock,10);
  }
  function light(){
    $('liveLight').setAttribute('aria-pressed','false');
    const hour=Number($('sunRange').value);
    $('sunLabel').textContent=String(hour).padStart(2,'0')+':00';
    states(buttons('seasons'),season);
    if(!api.ready3D())return api.load3D(light);
    api.camera3D()?.light(hour,season);
  }
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  function inform(p){window.dispatchEvent(new CustomEvent('vk-place',{detail:{cat:p.cat||'Fshat',name:p.name}}));}
  function stop(){
    if(!trip)return;
    cancelAnimationFrame(animation);trip=null;
    $('tripPlayer').hidden=true;
    $('tourProfile').hidden=true;
    $('tripTitle').textContent='Ndiq një tur 3D në relievin e Vithkuqit.';
    $('tripNote').textContent='';
    states(buttons('timeDock','[data-tour]'),-1);
    $('stage').classList.remove('touring');
  }
  // Rruga më e shkurtër midis nyjeve rrugore pranë tre lagjeve, nga rrjeti lokal OSM.
  const walk=[[20.581849,40.52657],[20.58194,40.526457],[20.582014,40.526368],[20.582065,40.526326],[20.582339,40.526375],[20.582763,40.526465],[20.582876,40.526519],[20.582907,40.526638],[20.582763,40.526693],[20.582722,40.526901],[20.582724,40.527001],[20.582844,40.527103],[20.582859,40.527137],[20.58295,40.527265],[20.583081,40.527245],[20.5832,40.527234],[20.583316,40.527212],[20.583321,40.52718],[20.583346,40.527155],[20.583466,40.527087],[20.583641,40.527018],[20.583823,40.526951],[20.583891,40.526864],[20.583924,40.526806],[20.583937,40.526712],[20.583916,40.526585],[20.583843,40.526401],[20.58379,40.526314],[20.583701,40.52623],[20.58361,40.526128],[20.583568,40.526032],[20.583543,40.525964],[20.583521,40.525858],[20.583543,40.525779],[20.583581,40.525678],[20.583621,40.525595],[20.583654,40.525493],[20.583718,40.525154],[20.58377,40.52502],[20.583847,40.524919],[20.583898,40.524879],[20.583928,40.524858],[20.583942,40.52484],[20.58397,40.524822],[20.584002,40.524813],[20.584032,40.524812],[20.583676,40.524593],[20.583658,40.524543],[20.583749,40.524518],[20.583945,40.524513],[20.584163,40.524515],[20.58431,40.524315],[20.584437,40.524129],[20.584571,40.52403],[20.585353,40.523709],[20.585421,40.523616],[20.585475,40.523563],[20.585591,40.523464],[20.585583,40.523179],[20.585436,40.523187],[20.585205,40.523188],[20.585436,40.523187],[20.585583,40.523179],[20.585907,40.523221],[20.586338,40.523106],[20.586564,40.523069],[20.586688,40.523077],[20.586819,40.523094],[20.587193,40.523227],[20.587444,40.522777],[20.587569,40.522553],[20.58765,40.522485],[20.587691,40.522457],[20.587755,40.522412],[20.587834,40.522366],[20.58796,40.522339],[20.588266,40.522284],[20.58829,40.522267],[20.588311,40.522251],[20.588334,40.522206],[20.588324,40.522154],[20.588282,40.522102],[20.588218,40.522069],[20.588136,40.522063],[20.58785,40.522104],[20.587376,40.522161],[20.58699,40.522236],[20.586529,40.522306],[20.586305,40.522319],[20.586196,40.522306],[20.586144,40.522266],[20.58612,40.522228],[20.586127,40.522194],[20.586158,40.522161],[20.586244,40.522137],[20.586367,40.52212],[20.58649,40.522097],[20.586601,40.522075],[20.586721,40.522031],[20.586816,40.52201],[20.586949,40.521971],[20.587397,40.521741],[20.587774,40.521499],[20.587872,40.521449],[20.587974,40.52141],[20.588069,40.521383],[20.588275,40.521351],[20.588727,40.52139],[20.589278,40.521422],[20.589445,40.521432],[20.589606,40.521461],[20.589658,40.5214],[20.589736,40.52131],[20.589788,40.521261],[20.589841,40.521253],[20.58991,40.521248],[20.590014,40.521265],[20.590228,40.521335],[20.590367,40.521357],[20.590559,40.52137],[20.590737,40.521377],[20.590909,40.521362],[20.591417,40.521249],[20.591707,40.521118],[20.591832,40.520999],[20.591926,40.520816],[20.591215,40.520376],[20.590998,40.520057],[20.590692,40.519867],[20.59017,40.519875],[20.589913,40.519931],[20.589702,40.520015],[20.589644,40.520051],[20.589595,40.519841],[20.589683,40.51954]];
  const blend=(a,b,t)=>a+(b-a)*t;
  function sample(points,dist,d){
    let i=1;while(i<dist.length-1&&dist[i]<d)i++;
    const t=Math.max(0,Math.min(1,(d-dist[i-1])/(dist[i]-dist[i-1])));
    return points[i].map((x,k)=>blend(points[i-1][k],x,t));
  }
  function profile({camera,points,dist}){
    const total=dist.at(-1);
    const samples=Array.from({length:81},(_,i)=>camera.altitudeAt(sample(points,dist,i*total/80)));
    if(!samples.every(Number.isFinite))return '';
    const low=Math.min(...samples),high=Math.max(...samples);
    const curve=samples.map((v,i)=>i*4+','+(35-31*(v-low)/Math.max(1,high-low)).toFixed(1)).join(' L');
    $('tourSlope').setAttribute('d','M'+curve+' V42 H0 Z');
    $('tourProfile').hidden=false;
    return 'Kuotat e modelit '+low+'–'+high+' m · Disniveli '+(high-low)+' m. ';
  }
  // "own" është një rrugë ose shteg i zgjedhur nga vizitori: e njëjta ecje, mbi vijën e tij.
  function travel(type,own){
    if(!api.ready3D())return api.load3D(()=>travel(type,own));
    stop();
    if(api.unit||epoch!==4)choose(4);
    const camera=api.camera3D();
    if(!camera)return;
    const foot=type==='walk';
    const keys=foot?['Grekasi','Dukasi','Saraqi']:['kryeengjejt','Grekasi','Dukasi','Saraqi','shen-maria','apostujt-pjeter-pavel'];
    const stages=own?[{name:own.name}]:keys.map(key=>api.points.find(p=>p.slug===key||p.name===key||({Saraq:'Saraqi',Dukas:'Dukasi','Grekas (Krekas)':'Grekasi'})[p.alias]===key)).filter(Boolean);
    const points=own?own.points.map(([y,x])=>[x,y]):foot?walk:stages.map(p=>p.xy);
    if(points.length<2)return;
    const dist=[0];
    points.slice(1).forEach(([x,y],i)=>dist.push(dist[i]+Math.hypot((x-points[i][0])*84600,(y-points[i][1])*111100)));
    trip={points,dist,stages,foot,own:!!own,camera,playing:false,length:own?Math.max(16000,Math.min(140000,dist.at(-1)*42)):foot?95000:42000,progress:0};
    $('stage').classList.add('touring');
    $('tripPlayer').hidden=false;
    trip.summary=foot?profile(trip)+(own?'Ecje virtuale mbi modelin e relievit, pa udhëzime për terrenin.':'Rrugë virtuale sipas OSM, pa udhëzime për ecje në terren.'):'Pamje nga lart mbi lagjet dhe monumentet e fshatit.';
    $('tripNote').textContent=trip.summary;
    states(buttons('timeDock','[data-tour]'),own?-1:foot?1:0);
    show(0);if(!reduced.matches)play();else $('tripPlay').textContent='Nisu';
  }
  function show(t){
    if(!trip)return;
    const {dist,points,foot,stages,camera}=trip;
    trip.progress=t;$('tripPos').value=Math.round(t*1000);
    const segment=Math.max(0,Math.min(stages.length-2,Math.floor(t*(stages.length-1))));
    const frac=t*(stages.length-1)-segment;
    const ease=frac*frac*(3-2*frac);
    const d=foot?dist.at(-1)*t:blend(dist[segment],dist[segment+1],ease);
    const xy=sample(points,dist,d);
    if(foot&&!$('tourProfile').hidden){
      const x=(320*t).toFixed(1);
      $('tourHere').setAttribute('x1',x);$('tourHere').setAttribute('x2',x);
      const info=Math.round(d)+' / '+Math.round(dist.at(-1))+' m · Lartësia ≈ '+camera.altitudeAt(xy)+' m';
      if($('tourAltitude').textContent!==info)$('tourAltitude').textContent=info;
    }
    const before=sample(points,dist,d-52),after=sample(points,dist,d+52);
    const heading=foot?Math.atan2((after[0]-before[0])*.76,before[1]-after[1]):-.39+1.22*t;
    const fov=foot?10.7:4.9-2.1*Math.sin(Math.PI*frac);
    camera.scene(xy,heading,foot?1.16:.81+.12*Math.cos(2*Math.PI*t),fov);
    const index=trip.own?0:foot?(d<437?0:d<1575?1:2):segment+Number(frac>=.5);
    const p=stages[index];
    if(p&&trip.prev!==p){
      trip.prev=p;if(!trip.own)inform(p);
      $('tripNote').textContent=foot?trip.summary:lookup(p)?.[1]||trip.summary;
      $('tripTitle').textContent=trip.own?p.name:(index+1)+' / '+stages.length+' · '+p.name;
    }
  }
  function play(){
    if(!trip)return;
    if(trip.playing){cancelAnimationFrame(animation);trip.playing=false;$('tripPlay').textContent='Vazhdo';return;}
    if(trip.progress===1)trip.progress=0;
    trip.playing=true;$('tripPlay').textContent='Pauzë';
    let last=performance.now();
    function animate(t){
      if(!trip?.playing)return;
      if(t-last>35){
        show(Math.min(1,trip.progress+Math.min(t-last,250)/trip.length));last=t;
        if(trip.progress===1){trip.playing=false;$('tripPlay').textContent='Rinis';return;}
      }
      animation=requestAnimationFrame(animate);
    }
    animation=requestAnimationFrame(animate);
  }
  function bind(controller,admin){
    api=controller;
    if(admin){$('exploreTime').hidden=true;return;}
    $('exploreTime').onclick=()=>$('timeDock').hidden?section(mode):close();
    $('closeTime').onclick=close;
    $('epochRange').oninput=e=>choose(+e.target.value);
    buttons('epochs').forEach((b,i)=>b.onclick=()=>choose(i));
    buttons('timeDock','[data-mode]').forEach(b=>b.onclick=()=>section(b.dataset.mode));
    buttons('timeDock','[data-tour]').forEach(b=>b.onclick=()=>travel(b.dataset.tour));
    $('tripPlay').onclick=play;$('tripStop').onclick=stop;
    $('tripPos').oninput=e=>{if(trip?.playing)play();show(+e.target.value/1000);};
    reduced.addEventListener('change',()=>{if(reduced.matches&&trip?.playing)play();});
    $('compareStart').hidden=!pairs.length;
    $('compareStart').onclick=()=>compare();
    $('closeComparison').onclick=()=>$('comparison').close();
    $('dragCompare').oninput=e=>$('pairImages').style.setProperty('--portion',e.target.value+'%');
    $('ownOld').onchange=$('ownNew').onchange=custom;
    $('comparison').onclose=()=>{revision++;$('ownOld').value=$('ownNew').value='';selectPair(0);};
    pairs.forEach(([name],i)=>{
      const b=document.createElement('button');b.textContent=name;b.onclick=()=>selectPair(i);$('photoPairs').append(b);
    });
    $('liveLight').onclick=resetLight;
    $('sunRange').oninput=light;
    buttons('seasons').forEach((b,i)=>b.onclick=()=>{season=i;light();});
    document.addEventListener('click',e=>{
      if(!e.target.closest('#timeDock,#exploreTime,#comparison')&&!$('timeDock').hidden)close();
    },true);
    document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!document.querySelector('dialog[open]'))close();});
    document.addEventListener('visibilitychange',()=>{if(document.hidden&&trip?.playing)play();});
  }
  function init(params){
    const year=dates.indexOf(Number(params.get('viti')));
    if(year>=0){section('era');choose(year);}
    if(params.get('krahaso'))compare({name:params.get('krahaso')});
    if(params.get('turi')){section('trip');travel(params.get('turi')==='ecje'?'walk':'fly');}
  }
  function follow(points,name){section('trip');travel('walk',{points,name});}
  return {bind,init,inform,follow,count,evidence,compare,hasPair:p=>pairs.some(x=>x[0]===p.name),
    visible:p=>epoch===4||lookup(p)?.[0]<=dates[epoch],
    reset(){stop();epoch=4;count(total);}};
})();
