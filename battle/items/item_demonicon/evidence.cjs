'use strict';
module.exports=[
 {
  order: 4,
  ids: ['9167069905'],
  check({regions,b,casts,field,count,unique}){
   const bodies=(k,kind)=>regions(k).filter(z=>z[9]&16&&b.names[z[25]]==='npc_dota_'+kind);
   const k='item_demonicon';
   count(k,5);
   for(const [type,title] of [['warrior','战士'],['archer','弓箭手']]){
    const units=bodies(k,'necronomicon_'+type+'_3');
    field(k,'冥灵书生成的三级'+title+'实体',unique(units.map(z=>z[3])),10);
    field(k,'每次两个'+title,casts(k).filter(c=>units.filter(z=>b.casts[z[2]]===c).length===2).length,5);
   }
  }
 }
];
