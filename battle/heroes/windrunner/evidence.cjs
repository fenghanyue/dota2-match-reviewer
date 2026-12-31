'use strict';
module.exports=[
 {
  order: 17,
  ids: ['9165034472'],
  check({channels,field,unique}){
   const k='windrunner_powershot';
   field(k,'独立引导起止',unique(channels(k).filter(r=>r[1]>r[0]).map(r=>r[2])),57);
  }
 },
 {
  order: 18,
  ids: ['9165034472'],
  check({channels,field}){
   field('windrunner_powershot','比标准引导短至少一帧',channels('windrunner_powershot').filter(r=>r[1]-r[0]<r[3]-30).length,13);
  }
 },
 {
  order: 21,
  ids: ['9165034472'],
  check({flights,field,unique}){
   const k='windrunner_shackleshot';
   field(k,'追踪发射与施放配对',unique(flights(k).filter(f=>f[5]===1&&f[6]>=0).map(f=>f[6])),35);
  }
 }
];
