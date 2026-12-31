'use strict';
const assert=require('node:assert/strict');
module.exports=[
 {
  order: 12,
  ids: ['9165034472'],
  check({field,getStatus}){
   const ability='item_black_king_bar',name='modifier_black_king_bar_immune',n=6;
   const timing=getStatus().get(ability+'/'+name);
   assert.equal(timing.entities,n);assert.equal(timing.logs,n);
   assert.equal(timing.visibleDrift,0);assert.equal(timing.ambiguous,0);
   field(ability,'战斗日志和实体的起止偏差均在 70 毫秒内',timing.ends-timing.late,n);
  }
 },
 {
  order: 25,
  ids: ['9165034472'],
  check({model,field}){
   field('item_black_king_bar','免疫添加和移除',model.run('statuses').flat().filter(r=>r.skill==='item_black_king_bar'&&r.removed>r.from).length,6);
  }
 },
 {
  order: 44,
  ids: ['9169499873'],
  check({b,casts,regions,field}){
   const k='item_black_king_bar',clones=regions(k).filter(z=>z[9]&32768);
   // The modifier lasts 210 ticks. Its icon starts only once the combat
   // log also permits the cast, one tick later for two of these six uses.
   assert.equal(clones.length,6);
   field(k,'分身专属效果，独立父实体与七秒寿命',clones.filter(z=>{
    const c=b.casts[z[2]];
    return c[2]===-1&&c[24]>=0&&c[22]===c[24]&&z[3]===c[5]&&z[7]===7000&&
     z[23]-z[22]===7000&&z[0]===Math.max(z[22],c[0])&&z[1]===z[23]&&
     b.names[z[25]]==='modifier_black_king_bar_immune';
   }).length,6,clones[0]?.[0]);
   assert.deepEqual(clones.filter(z=>z[0]!==z[22]).map(z=>[z[15],z[22],z[0],z[1]]),
    [[231446,4085667,4085700,4092667],[270280,4526400,4526434,4533400]]);
  }
 }
];
