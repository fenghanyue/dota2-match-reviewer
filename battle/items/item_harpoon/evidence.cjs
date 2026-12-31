'use strict';
module.exports=[
 {
  order: 35,
  ids: ['9169518298'],
  check({d,b,field}){
   const unitCasts=(prefix,owner)=>b.casts.filter(c=>c[2]<0&&d.heroNames[c[24]]===owner&&b.names[c[23]]?.startsWith(prefix));
   const bear=unitCasts('npc_dota_lone_druid_bear','lone_druid');
   field('item_harpoon','熊灵使用鱼叉',bear.filter(c=>b.names[c[1]]==='item_harpoon').length,5);
  }
 }
];
