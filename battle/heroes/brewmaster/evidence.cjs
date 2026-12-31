'use strict';
module.exports=[
 {
  order: 38,
  ids: ['9169999913'],
  check({d,b,casts,regions,flights,field,count}){
   const unitCasts=(prefix,owner)=>b.casts.filter(c=>c[2]<0&&d.heroNames[c[24]]===owner&&b.names[c[23]]?.startsWith(prefix));
   const split='brewmaster_primal_split',stone='brewmaster_earth_hurl_boulder';
   count(split,8);
   field(split,'三种元素单位独立存在',regions(split).filter(r=>r[9]&16).length,24);
   const rocks=unitCasts('npc_dota_brewmaster_earth','brewmaster').filter(c=>b.names[c[1]]===stone);
   field(stone,'由大地元素发起',rocks.length,15);
   field(stone,'弹道匹配大地元素完整句柄',flights(stone).filter(f=>rocks.includes(b.casts[f[6]])&&
    b.casts[f[6]][5]===f[7]&&f[3]===-1).length,15,597067);
  }
 }
];
