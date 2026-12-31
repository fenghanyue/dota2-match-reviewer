'use strict';
const assert=require('node:assert/strict');
function begin({d,b,inc}){
 function action(a,s){
  inc(s,'lightning');
  assert.ok(a[5]===2&&a[6]>=0&&a[6]!==a[2]&&a[8]===0);
  const [ms,,actor,,,,target,tick]=a;
  assert.ok(b.hits.some(h=>h[0]===ms&&h[7]===tick&&h[2]===actor&&h[3]===target&&
   b.names[h[1]]==='zuus_arc_lightning'&&(h[12]&512)));
  assert.ok(d.events.some(e=>e[0]===tick&&e[2]==='damage'&&e[3]===d.heroNames[actor]&&
   e[4]===d.heroNames[target]&&e[5]===null&&e[6]>0&&Math.round(e[1]*1000)===ms));
  assert.ok(!b.casts.some(c=>c[8]===tick&&c[2]===actor&&b.names[c[1]]==='zuus_arc_lightning'));
 }
 return {action};
}
function follow(s){if(!s.instances&&s.lightning)return '非英雄目标、弹跳与关闭开关'}
module.exports={begin,follow};
