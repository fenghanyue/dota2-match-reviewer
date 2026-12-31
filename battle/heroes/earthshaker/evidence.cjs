'use strict';
module.exports=[
 {
  order: 51,
  ids: ['9166522313'],
  check({flights,field}){
   const k='earthshaker_slugger';
   field(k,'无施法指令的被动击飞线',flights(k).filter(f=>f[5]===2&&f[6]<0&&f[16]===1200).length,123,29733);
  }
 }
];
