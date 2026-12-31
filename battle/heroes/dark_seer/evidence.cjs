'use strict';
module.exports=[
 {
  order: 39,
  ids: ['9169999913'],
  check({regions,field,count}){
   const wall='dark_seer_wall_of_replica';
   count(wall,9);
   for(const [length,n] of [[1300,2],[1340,3],[1360,4]])field(wall,'两端距离约 '+length,regions(wall)
    .filter(z=>z[13]===2&&Math.abs(Math.hypot(z[4]-z[16],z[5]-z[17])-length)<2).length,n);
   field(wall,'结束前仍在场的墙单列截断',regions(wall).filter(z=>z[9]&4096).length,1,2766667);
  }
 }
];
