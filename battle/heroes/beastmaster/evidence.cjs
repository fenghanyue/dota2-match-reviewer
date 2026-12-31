'use strict';
module.exports=[
 {
  order: 33,
  ids: ['9169518298'],
  check({d,b,field}){
   const unitCasts=(prefix,owner)=>b.casts.filter(c=>c[2]<0&&d.heroNames[c[24]]===owner&&b.names[c[23]]?.startsWith(prefix));
   field('beastmaster_hawk_dive','实际施法单位为战鹰，主人为兽王',unitCasts('npc_dota_beastmaster_hawk','beastmaster')
    .filter(c=>b.names[c[1]]==='beastmaster_hawk_dive').length,56);
  }
 }
];
