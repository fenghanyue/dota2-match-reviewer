'use strict';
module.exports=[
 {
  order: 58,
  ids: ['9166189909'],
  check({flights,field,count}){
   const blast='winter_wyvern_splinter_blast';
   count(blast,112);
   field(blast,'碎裂冲击首段速度',flights(blast).filter(f=>f[6]>=0&&f[12]===1200).length,112);
   field(blast,'饰品分裂段与施放配对',flights(blast).filter(f=>f[6]>=0&&f[12]===1000).length,268);
  }
 }
];
