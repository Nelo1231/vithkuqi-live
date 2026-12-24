(() => {
  'use strict';
  // Pozicioni i diellit në Vithkuq nga koha UTC. E përdorin kreu dhe harta, edhe pa lidhje me shërbimin e motit.
  const rad=Math.PI/180;
  function solar(date){
    const t=date.getTime()/86400000-10957.5;
    const anomaly=(357.529+.98560028*t)*rad;
    const mean=280.459+.98564736*t;
    const longitude=(mean+1.915*Math.sin(anomaly)+.02*Math.sin(2*anomaly))*rad;
    const tilt=(23.439-.00000036*t)*rad;
    const dec=Math.asin(Math.sin(tilt)*Math.sin(longitude));
    const asc=Math.atan2(Math.cos(tilt)*Math.sin(longitude),Math.cos(longitude))/rad;
    const hour=(date.getUTCHours()+date.getUTCMinutes()/60+(20.58279+mean-asc)/15+24)%24;
    const lat=40.52458*rad;
    const altitude=Math.asin(Math.sin(lat)*Math.sin(dec)+Math.cos(lat)*Math.cos(dec)*Math.cos((hour-12)*15*rad))/rad;
    return {hour,altitude};
  }
  const demo=new URLSearchParams(location.search).get('moti');
  window.VKSun=()=>{
    const {hour,altitude}=demo==='nate'?{hour:23,altitude:-30}:demo==='diell'?{hour:12,altitude:45}:solar(new Date());
    return {hour,altitude,phase:altitude< -6?'night':altitude<4?'dusk':'day'};
  };
})();
