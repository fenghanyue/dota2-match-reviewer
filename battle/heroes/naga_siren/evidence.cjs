'use strict';
module.exports=[
 {
  order: 49,
  ids: ['9166159915'],
  check({b,casts,flights,field,count}){
   const net='naga_siren_ensnare';
   count(net,25);
   field(net,'本体带技能句柄的网',flights(net).filter(f=>f[3]>=0&&f[16]===b.casts[f[6]][6]).length,25);
   field(net,'同一目标的幻象弹道保留各自来源',flights(net).filter(f=>f[3]<0&&f[6]>=0&&
    f[7]!==b.casts[f[6]][5]&&flights(net).some(g=>g[3]>=0&&g[6]===f[6]&&g[8]===f[8]&&g[0]===f[0])).length,38,764733);
  }
 }
];
