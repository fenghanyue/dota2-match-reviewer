'use strict';
module.exports=[
 {
  order: 14,
  ids: ['9165034472'],
  check({moves,field}){
   field('item_blink','末次点击与实际落点相差超过 100',moves('item_blink').filter(r=>r[9]>100000).length,74);
  }
 },
 {
  order: 23,
  ids: ['9165034472'],
  check({moves,field,unique}){
   field('item_blink','实际位移起终点',unique(moves('item_blink').filter(r=>r.slice(4,8).every(n=>n>0)).map(r=>r[2])),108);
  }
 },
 {
  order: 37,
  ids: ['9167099869'],
  check({d,b,casts,moves,field,count}){
   count('item_blink',83);
   const jumps=moves('item_blink');
   field('item_blink','有实测起终点',jumps.filter(r=>r[10]&&r.slice(4,8).every(n=>n>0)).length,83);
   field('item_blink','起点同时有前一帧和匹配粒子',jumps.filter(r=>r[10]===3).length,67);
   field('item_blink','起点只取前一帧',jumps.filter(r=>r[10]===1).length,14);
   field('item_blink','分身起点取粒子',jumps.filter(r=>r[10]===2&&r[3]<0).length,2);
   field('item_blink','米波分身独立位移',jumps.filter(r=>r[3]<0&&d.heroNames[b.casts[r[2]][24]]==='meepo').length,2,1593667);
  }
 }
];
