'use strict';
module.exports=[
 {
  order: 34,
  ids: ['9169518298'],
  check({d,b,field}){
   const unitCasts=(prefix,owner)=>b.casts.filter(c=>c[2]<0&&d.heroNames[c[24]]===owner&&b.names[c[23]]?.startsWith(prefix));
   const bear=unitCasts('npc_dota_lone_druid_bear','lone_druid');
   field('lone_druid_spirit_bear','熊灵自身施放或使用物品',bear.length,33);
  }
 },
 {
  order: 36,
  ids: ['9169518298'],
  check({regions,field}){
   field('lone_druid_spirit_bear','熊灵召唤和重新召唤',regions('lone_druid_spirit_bear').length,9);
  }
 }
];
