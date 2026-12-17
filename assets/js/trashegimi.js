// Dëshmi të marra nga koleksioni vendor. Nuk përfshihen të dhënat private të pemëve.
(() => {
 const D=window.VK_DATA;
 D.words??=[
  ['Krua','Vend ku del ose mblidhet uji i një burimi për të pirë.','Kroi i Nastos','Grekasi','Kroi i Nastos · arkivi fotografik'],
  ['Lëmë','Shesh i rrafshët ku shihej drithi pas korrjes.','Lëmi i Kolacit','Grekasi','Vangjush Mio · fotografi, 1930'],
  ['Goricë','Kodër e vogël.','Gorica e Fshatit','Grekasi','Gorica e fshatit dhe kryqi mbi Grekas · arkivi fotografik'],
  ['Qimitir','Vend ku ruheshin eshtrat e të ndjerëve.','Qimitiri në kishëzën e Anargjendëve','Kisha e Anargjendëve Kozma dhe Damian','Broshura e Manastirit të Apostujve'],
  ['Hajat','Hapësirë e mbuluar dhe e hapur nga njëra anë.','Hajat me kolona prej guri','Manastiri i Apostujve Pjetër dhe Pavël','Broshura e Manastirit të Apostujve'],
  ['Dërstilë','Mjet tradicional ku punohej e ngjishej pëlhura e leshtë me fuqinë e ujit.','Mulliri i fshatit dhe dërstila','Manastiri i Apostujve Pjetër dhe Pavël','Broshura e Manastirit të Apostujve'],
  ['Konak','Ndërtesë për strehimin e mysafirëve ose të banorëve të manastirit.','Konakët e manastirit','Manastiri i Apostujve Pjetër dhe Pavël','Broshura e Manastirit të Apostujve']
 ].map(([title,body,example,place,source],i)=>({id:'fj-'+i,title,body,example,place,source}));
 D.diaspora??=[
  ['Venedik','Itali',45.44,12.33,'Shek. XVIII','Haxhi Athanas Bimara','Puna në doganat e Venedikut dhe kontributi për manastirin e Apostujve.','fg-bimara','Borisht'],
  ['Brailë','Rumani',45.27,27.97,'Shek. XIX','Naum Veqilharxhi','Në Brailë punoi si jurist dhe mori pjesë në jetën e bashkësisë shqiptare.','fg-naum','Bredhas'],
  ['Shibin el-Kom','Egjipt',30.55,31.01,'1881','Spiro Risto Dine','Themeloi degën egjiptiane të Shoqërisë së të Shtypurit Shkronja Shqip.','fg-dine',''],
  ['Manastir','Maqedoni e Veriut',41.03,21.33,'1908','Grigor Cilka','Nga Vithkuqi u shpërngul në Manastir. Mori pjesë në kongresin për alfabetin shqip.','fg-grigor-cilka',''],
  ['Nju Jork','SHBA',40.71,-74.01,'1938','Stavri Duni','Familja u bashkua në SHBA më 1938. Stavri punoi si jurist në Nju Jork.','fg-dune','']
 ].map(([city,country,lat,lon,year,title,body,figure,place],i)=>({id:'di-'+i,city,country,lat,lon,year,title,body,figure,place}));
 D.museum??=[];
 D.links??=[];
})();