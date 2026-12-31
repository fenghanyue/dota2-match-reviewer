'use strict';
module.exports=[
 {
  order: 45,
  ids: ['9166159915'],
  check({flights,field}){
   const k='mirana_arrow';
   field(k,'最后一箭在录像结束时仍飞行',flights(k).filter(f=>f[20]&4096).length,1,2913667);
  }
 }
];
