'use strict';
const assert=require('node:assert/strict');
function checkBears(d,{index,run,at}){
 const b=d.battle,api=run('BattleIndex'),saved=JSON.stringify(index.p);
 for(const g of ['state','item'])api.select(index.p,g,'all');
 let uses=0,attached=0;
 const gaps=[];
 for(const [i,c] of b.casts.entries()){
  if(b.names[c[1]]!=='item_phase_boots'||!/^npc_dota_lone_druid_bear[1-4]?$/.test(b.names[c[23]]))continue;
  uses++;
  const zs=b.regions.filter(z=>z[2]===i&&(z[9]&32768));
  if(!zs.length){gaps.push(c[0]);continue}
  assert.equal(zs.length,1);
  const [z]=zs;
  assert.equal(c[2],-1);
  assert.equal(d.heroNames[c[24]],'lone_druid');
  assert.equal(z[3],c[5]);
  assert.equal(b.names[z[25]],'modifier_item_phase_boots_active');
  const shown=ms=>at(ms/1000).areas.filter(x=>x.cast===i);
  if(z[14]>=z[1]){gaps.push(c[0]);continue}
  for(const t of [z[14],z[1]-1]){
   const areas=shown(t);
   assert.equal(areas.length,1,d.id+' bear '+t);
   assert.equal(areas[0].owner,c[5]);
   assert.equal(areas[0].bearer,'熊灵');
  }
  assert.equal(shown(z[1]).length,0);
  attached++;
 }
 Object.assign(index.p,JSON.parse(saved));
 return {uses,attached,gaps};
}
module.exports={checks:{checkBears},report:'bears',verify:checkBears};
