'use strict';
module.exports=[
 {
  order: 46,
  ids: ['9167599923','9166999993'],
  check({id,b,casts,flights,field,count,unique}){
   const orb='puck_illusory_orb',vector=id==='9167599923',n=vector?138:110;
   count(orb,n);
   const verified=flights(orb).filter(f=>f[6]>=0&&b.casts[f[6]][5]===f[7]&&
    (vector?f[5]===1&&f[15]===6&&f[17]===2&&f[13].length>=6:f[5]===2&&f[16]===1950));
   field(orb,vector?'逐包曲线路径与销毁':'直线射程与施放',unique(verified.map(f=>f[6])),n);
  }
 }
];
