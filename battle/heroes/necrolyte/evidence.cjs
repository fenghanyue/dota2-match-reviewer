'use strict';
module.exports=[
 {
  order: 50,
  ids: ['9168079939'],
  check({flights,field}){
   const k='necrolyte_death_seeker';
   field(k,'直线射出',flights(k).filter(f=>f[5]===2).length,28);
   field(k,'终点再次发出的追踪段',flights(k).filter(f=>f[5]===1&&f[12]===400&&f[6]>=0).length,137);
  }
 }
];
