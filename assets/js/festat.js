/* Miniaturat e festave. Vizatimet dhe ngjyrat janë pjesë e faqes. */
(()=>{
 'use strict';
 const many=(n,draw)=>Array.from({length:n},(_,i)=>draw(i)).join('');
 const gleam=(x,y,size=1)=>`<g transform="translate(${x} ${y}) scale(${size})"><path class="vkfs-glint" fill="#fffde4" d="M0-6Q.3-.4 4.8 0 .3.4 0 6-.3.4-4.8 0-.3-.4 0-6Z"/></g>`;
 const gold='<linearGradient id="gold" x2=".8" y2="1"><stop stop-color="#fffad0"/><stop offset=".23" stop-color="#fbd16a"/><stop offset=".48" stop-color="#ba6817"/><stop offset=".68" stop-color="#ffe9a0"/><stop offset="1" stop-color="#cc781c"/></linearGradient>';
 const pearl='<radialGradient id="snow" cx=".38" cy=".22" r=".87"><stop stop-color="#fff"/><stop offset=".5" stop-color="#fffbee"/><stop offset=".81" stop-color="#d6d7dd"/><stop offset="1" stop-color="#9c9bac"/></radialGradient>';
 const glow='<radialGradient id="glow"><stop stop-color="#ffe291" stop-opacity=".7"/><stop offset="1" stop-color="#ffd070" stop-opacity="0"/></radialGradient>';
 function drawing(prefix,defs,body){
   return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 76 76" width="76" height="76" focusable="false" aria-hidden="true" class="vkfs-art" style="pointer-events:none;overflow:visible">
    <style>@media(prefers-reduced-motion:no-preference){
     @keyframes vkfsFlare{0%,100%{opacity:.42;transform:scale(.66)}50%{opacity:1;transform:scale(1.03)}}
     @keyframes vkfsSway{0%,100%{transform:rotate(-2deg)}50%{transform:rotate(2deg)}}
     .vkfs-glint{animation:vkfsFlare 2.9s ease-in-out infinite;transform-box:fill-box;transform-origin:center}
     .vkfs-sway{animation:vkfsSway 5.8s ease-in-out infinite;transform-origin:38px 9px}
    }</style>
    <defs>${defs}</defs><g stroke-linejoin="round" stroke-linecap="round">${body}</g></svg>`
    .replaceAll('id="','id="vkfs-'+prefix+'-').replaceAll('url(#','url(#vkfs-'+prefix+'-');
 }
 const branch=(x,y,angle,s)=>`<g transform="translate(${x} ${y}) rotate(${angle}) scale(${s})"><path d="M0 0Q13-1 30 0" fill="none" stroke="#92603c" stroke-width="1.65"/>${many(15,i=>{
   const a=i*1.7,b=8-i*.32;
   return `<path d="M${a} 0q5 -1 9 ${b}M${a} 0q5 -4 8 ${-b}" fill="none" stroke="${['#123c34','#21705a','#509764','#83b277','#3c7651'][i%5]}" stroke-width="1.45"/>`;
 })}</g>`;
 const christmas=drawing('noel',gold+glow,`
   <circle cx="41" cy="46" r="33" fill="url(#glow)"/>
   <g class="vkfs-sway">
    <path d="M41 7V23" stroke="#fed58a" stroke-width=".9"/>
    <circle cx="41" cy="22" r="2" fill="none" stroke="#ffe095" stroke-width="1.4"/>
    <g transform="translate(41 48)">
     <path d="M0-25 7-9 26-8 11 4 16 22 0 12-16 22-11 4-26-8-7-9Z" fill="url(#gold)" stroke="#ffe6ac" stroke-width="1.2"/>
     ${many(5,i=>`<g transform="rotate(${i*72})"><path d="M0 0-7.05-9.7 0-25Z" fill="${['#fff0ad','#fff8dc','#fec447','#e69928','#ffd768'][i]}"/><path d="M0 0 7.05-9.7 0-25Z" fill="${['#eb9822','#c26311','#99450e','#ffdf7d','#d48113'][i]}"/><path d="M0 0V-24" stroke="#fff4c7" stroke-width=".55"/></g>`)}
    </g>${gleam(34,39,1.1)}${gleam(55,65,.7)}
   </g>
   <path d="M3 1Q33 13 70 8" fill="none" stroke="#734425" stroke-width="2"/>
   ${branch(8,3,76,.9)}${branch(12,5,38,1.1)}${branch(39,9,158,.82)}${branch(16,6,2,1)}${branch(45,9,22,.9)}${branch(39,10,-5,1)}
   <g fill="#be2232" stroke="#f47557" stroke-width=".55"><circle cx="21" cy="10" r="3.5"/><circle cx="27" cy="9" r="3"/><circle cx="25" cy="14" r="3.4"/></g>
   <path stroke="#ffcab2" stroke-width="1.4" d="M19 9h.6m6.3-1h.4m-3 5h.55"/>${gleam(60,9,.7)}
 `);
 const hat=drawing('hat',pearl+`
   <linearGradient id="felt" x1=".05" x2=".95" y1=".25" y2=".52"><stop stop-color="#ac0d22"/><stop offset=".3" stop-color="#ff5140"/><stop offset=".63" stop-color="#eb1727"/><stop offset="1" stop-color="#8c0619"/></linearGradient>
   <pattern id="knit" width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(16)"><path d="M.5.6 1.4 2l1-1.5" fill="none" stroke="#ffd8b7" stroke-opacity=".22" stroke-width=".58"/></pattern>
   <path id="cap" d="M9 45C12 33 23 18 36 13Q45 7 54 11C62 14 65 27 66 36L60 38 52 26Q57 37 51 54Z"/>`,`
   <use href="#cap" fill="url(#felt)"/>
   <path d="M52 25Q57 28 61 37L67 36Q65 20 57 14Q62 23 62 30L53 21Z" fill="#8d071a"/>
   <path d="M16 36Q30 13 48 12 31 19 28 32L35 25Q28 36 27 42Z" fill="#ff9170" opacity=".36"/>
   <path d="M36 47C46 44 45 29 51 23Q54 30 48 42L54 37 51 51Z" fill="#97061b" opacity=".55"/>
   <path d="M28 39Q43 34 47 27Q42 37 30 41M13 35Q24 32 27 29L20 38Z" fill="#b50a22" opacity=".38"/>
   <use href="#cap" fill="url(#knit)"/>
   <path id="cuff" d="M6 40Q7 37 11 38 14 35 18 37Q20 35 23 37Q26 36 29 38Q32 37 35 40Q39 39 41 42Q44 41 47 45Q50 44 52 48Q57 49 56 53Q59 56 56 59Q57 63 53 64Q50 68 46 64Q42 65 40 62Q37 63 34 59Q30 60 28 57Q24 58 21 55Q17 56 14 54Q11 56 8 54Q4 55 3 51Q0 49 3 45Q2 42 6 40Z" fill="url(#snow)"/>
   <path d="M5 47Q8 40 16 41M19 40Q32 39 43 47M9 51Q15 50 19 52M32 54Q44 56 49 62" stroke="#fff" stroke-width="1.3" opacity=".69" fill="none"/>
   <g transform="translate(64 40)">
    <path d="M-9-1Q-11-6-6-7Q-5-11-1-9Q2-12 5-8Q10-8 9-3Q13 1 9 4Q9 8 5 8Q3 12-1 9Q-6 11-7 6Q-12 6-9-1" fill="url(#snow)"/>
    ${many(16,i=>`<path transform="rotate(${22.5*i})" d="M0-7q1-1 1-3" stroke="${i<6||i>11?'#fffbf3':'#d1d1dc'}" stroke-width="1.35"/>`)}
    ${gleam(-3,-4,.6)}
   </g>`).replaceAll('href="#cap"','href="#vkfs-hat-cap"');
 const baptism=drawing('water',gold+pearl+glow+`
   <linearGradient id="water" x2="0" y2="1"><stop stop-color="#d1ffff"/><stop offset=".33" stop-color="#50d4ec"/><stop offset="1" stop-color="#1262b4"/></linearGradient>`,`
   <circle cx="30" cy="36" r="35" fill="url(#glow)"/>
   <path d="M3 58Q12 53 23 56T45 56Q61 52 74 57Q63 64 52 62Q58 66 69 64Q50 73 23 67Q14 65 3 68L15 62Q9 62 3 58Z" fill="url(#water)"/>
   <path d="M23 58V37H12A4 4 0 1 1 6 32A4 4 0 0 1 12 27H23V19A4 4 0 0 1 23 11A5 5 0 0 1 33 11A4 4 0 0 1 33 19V27H43A4 4 0 1 1 49 32A4 4 0 0 1 43 37H33V58Z" fill="url(#gold)" stroke="#ffefc1" stroke-width="1.1"/>
   <path d="M26 57V34H10V30H26V12H30V30H45V34H30V57" fill="#7f320d" stroke="#f9cd6f" stroke-width=".75"/>
   <path d="M28 13V57M11 32H45" stroke="#ffda70" stroke-width="1.2"/>
   <path d="M28 26 34 32 28 38 22 32Z" fill="#129ac7" stroke="#ffefb1" stroke-width="1.4"/>
   <path d="M5 58Q14 54 25 58T50 57Q63 53 72 57M13 64Q20 61 28 63T45 63M36 68Q45 70 57 67" fill="none" stroke="#ecffff" stroke-width="1.6"/>
   <g fill="url(#snow)" stroke="#fff" stroke-width=".55"><path d="M55 17Q52 5 43 2Q41 8 45 13Q44 15 48 18L56 22Z"/>
    <path d="M39 22Q42 15 47 18L51 19Q55 9 71 4Q70 10 64 13L68 13Q67 17 60 19L64 20Q61 23 58 23L71 31 62 32 56 27Q50 30 45 25L42 22Z"/>
   </g><path d="M40 20 36 22 41 22Z" fill="#ffca5d"/><circle cx="44" cy="20" r=".9" fill="#334858"/>
   ${gleam(22,13,.82)}${gleam(49,57,1.1)}${gleam(17,65,.65)}
 `);
 const flags=drawing('fair',gold,`
   <g class="vkfs-sway"><path d="M2 8Q38 33 74 8" fill="none" stroke="#fff3bb" stroke-width="1.5"/>
   ${many(5,i=>`<g transform="translate(${10+i*14} ${[13,18.8,20.5,18.8,13][i]}) rotate(${[27,14,0,-14,-27][i]})">
   <path d="M-6 0H6L0 20Z" fill="${['#e83437','#09b9ae','url(#gold)','#ed3b44','#11b1a8'][i]}" stroke="#ffedb6" stroke-width=".65"/>
   <path d="M0 0H6L0 20Z" fill="#4e1b0c" opacity=".23"/>
   <path d="M-5 3H5M-2 7H2L0 11Z" stroke="#fff5d5" stroke-width=".75" fill="none"/></g>`)}
   </g>
   <path d="M6 42Q40 70 71 42" stroke="url(#gold)" stroke-width="1.25" fill="none"/>
   ${many(7,i=>`<g transform="translate(${9+i*9.7} ${[44,50,54,56,54,51,45][i]})"><path d="M0 0V5" stroke="#ffd582"/><circle cy="8" r="3.4" fill="${['#ffe79d','#ff706a','#74eeeb'][i%3]}"/><circle cx="-1" cy="7" r="1.2" fill="#fffbd8"/></g>`)}
   ${gleam(38,64,1.14)}${gleam(12,15,.88)}${gleam(60,39,.95)}
 `);
 const burst=(x,y,s,color)=>`<g transform="translate(${x} ${y}) scale(${s})">
   <circle r="30" fill="url(#glow)" opacity=".68"/>
   ${many(15,i=>`<g transform="rotate(${i*24})"><path fill="none" d="M0-4Q-2-13 1-${i%2?17:22}" stroke="${i%3?color:'#ffeed0'}" stroke-width="${i%2?1.4:2}"/><circle cx="2.6" cy="-${i%2?21:27}" r="${i%3?1.3:1.9}" fill="${i%2?'#fff1ba':color}"/></g>`)}
   ${gleam(0,0,1.2)}${gleam(15,-22,.7)}${gleam(-23,12,.73)}
 </g>`;
 const fireworks=drawing('fete',glow,`
   <path d="M40 73Q38 47 27 34M55 69Q53 59 59 46" fill="none" stroke="#ffe6a0" stroke-dasharray="2 3" stroke-width="1.5"/>
   ${burst(28,30,.97,'#ffbf44')}${burst(57,45,.61,'#ff8578')}${burst(60,13,.4,'#79efe6')}${gleam(21,65,.85)}
 `);
 const themes=new Map([['Krishtlindje',christmas],['Viti i Ri',hat],['Theofania',baptism],['Festë e fshatit',flags],['Tjetër',fireworks]]);
 window.VKFestat=theme=>themes.get(theme)||'';
})();
