'use strict';
const assert=require('node:assert/strict');
const hole='enigma_black_hole';
const pits={'9166999993':6,'9169518298':4};
module.exports=[
 {
  order: 28,
  ids: ['9166999993','9169518298'],
  check({id,model,key,regions,channels,field,count}){
   count(hole,pits[id]);
   field(hole,'半径 420 的区域',regions(hole).filter(z=>z[6]===420).length,pits[id]);
   field(hole,'实际引导起止',channels(hole).filter(c=>c[1]>c[0]).length,pits[id]);
   if(id==='9166999993'){
    const short=channels(hole).find(c=>c[1]-c[0]<=140);
    assert.ok(short);
    field(hole,'短引导毫秒',short[1]-short[0],133,short[0]);
    assert.equal(model.index.playbackTime((short[0]-1)/1000,(short[1]+1)/1000,'all'),short[0]/1000);
    assert.equal(model.at((short[0]+90)/1000).cards.find(c=>c.key===hole)?.count,2);
   }else{
    const paused=channels(hole).find(c=>c[10]===242);
    assert.ok(paused&&paused[11]===123,'pause counter');
    field(hole,'跨暂停 242 帧的有效毫秒',paused[1]-paused[0],4000,paused[0]);
    field(hole,'迟入后受控人数',model.at(621).cards.find(c=>c.key===hole)?.count,3,621000);
    field(hole,'圈消失前存活受控人数',model.at(624.499).cards.find(c=>c.key===hole)?.count,2,624499);
    field(hole,'移除记录数',model.run('statuses').flat().filter(s=>s.kind==='modifier_enigma_black_hole_pull'&&s.end===624.533).length,3,624533);
   }
  }
 }
];
