'use strict';
const assert=require('node:assert/strict');
module.exports=[
 {
  order: 3,
  ids: ['9165034472','9167069905','9168079938'],
  check({b,id,regions,field,count,unique}){
   const bodies=(k,kind)=>regions(k).filter(z=>z[9]&16&&b.names[z[25]]==='npc_dota_'+kind);
   const [land,sticky]=({'9165034472':[141,65],'9167069905':[168,81],'9168079938':[83,32]})[id];
   for(const [k,type,expected] of [['techies_land_mines','techies_land_mine',land],
                                   ['techies_sticky_bomb','techies_remote_mine',sticky]]){
    count(k,expected);
    const uu=bodies(k,type);
    field(k,'按具体单位名核对炸弹种类和独立句柄',unique(uu.map(z=>z[3])),expected);
    field(k,'逐次对应的施放数',unique(uu.map(z=>z[2])),expected);
    assert.equal(regions(k).length,expected,'mixed up Techies mines or extra entities');
   }
  }
 },
 {
  order: 40,
  ids: ['9168079938'],
  check({key,regions,field,unique}){
   for(const [key,n] of [['techies_land_mines',83],['techies_sticky_bomb',32]])
    field(key,'首批独立实体',unique(regions(key).filter(z=>!(z[9]&256)).map(z=>z[3])),n);
  }
 }
];
