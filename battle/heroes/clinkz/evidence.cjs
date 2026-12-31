'use strict';
module.exports=[
 {
  order: 56,
  ids: ['9169499873'],
  check({b,casts,flights,field,count,unique}){
   const k='clinkz_burning_barrage';
   count(k,12);
   field(k,'魔晶炽烈火雨实际箭数',flights(k).filter(f=>f[6]>=0&&f[5]===2&&
    (b.casts[f[6]][10]&4)&&Math.abs(Math.hypot(f[12],f[13])-1200)<.5).length,50);
   field(k,'每次引导各有射出',unique(flights(k).map(f=>f[6])),12);
  }
 }
];
