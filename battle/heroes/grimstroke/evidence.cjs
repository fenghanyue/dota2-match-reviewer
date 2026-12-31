'use strict';
module.exports=[
 {
  order: 59,
  ids: ['9167099869'],
  check({b,casts,regions,flights,field,count,unique}){
   const k='grimstroke_ink_creature';
   count(k,36);
   field(k,'戾影独立实体',unique(regions(k).filter(z=>z[9]&16).map(z=>z[3])),39);
   field(k,'返回时按来源实体、目标和技能对应',flights(k).filter(f=>f[6]>=0&&
     f[8]===b.casts[f[6]][5]&&regions(k).some(z=>z[3]===f[7]&&z[2]===f[6])).length,20);
   field(k,'独立子技能句柄',flights(k).filter(f=>f[6]>=0&&f[16]!==b.casts[f[6]][6]).length,2);
  }
 }
];
