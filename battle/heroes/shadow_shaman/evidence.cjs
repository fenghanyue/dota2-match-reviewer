'use strict';
const wards='shadow_shaman_mass_serpent_ward';
const snakes={'9165199984':9,'9166999993':12,'9168079938':7,'9168079939':12};
module.exports=[
 {
  order: 32,
  ids: ['9165199984','9166999993','9168079938','9168079939'],
  check({id,regions,field,count,unique}){
   const n=snakes[id],first=regions(wards).filter(r=>(r[9]&16)&&!(r[9]&256));
   count(wards,n);
   field(wards,'首批蛇棒独立句柄',unique(first.map(r=>r[3])),n*10);
   field(wards,'一次生成十根',unique(first.map(r=>r[2]).filter(i=>first.filter(r=>r[2]===i).length===10)),n);
  }
 }
];
