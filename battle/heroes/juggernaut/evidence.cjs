'use strict';
module.exports=[
 {
  order: 8,
  ids: ['9165034472'],
  check({regions,b,field,count}){
   const bodies=(k,kind)=>regions(k).filter(z=>z[9]&16&&b.names[z[25]]==='npc_dota_'+kind);
   const healing='juggernaut_healing_ward';
   count(healing,8);
   field(healing,'治疗守卫实体',bodies(healing,healing).length,8);
  }
 }
];
