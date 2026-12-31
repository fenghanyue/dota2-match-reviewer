// Recalculate three affected shapes using the player's recorded level,
// innate counters, active items and actual talent time. Keep both radii
// so the effect of the talent is independently visible in the report.
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {load}=require('../../../scripts/battle-tests/player.cjs');
const talent='special_bonus_unique_rubick_curiosity_factor';
const base=new Map([['monkey_king_boundless_strike',150],['undying_decay',325],['item_meteor_hammer',400]]);
const bonus={shivas_guard:60,gungir:60,chasm_stone:40};
function check(d){
 const b=d.battle,{at,index,run}=load(d),frames=run('frames');
 const name=c=>b.names[c[1]];
 const learned=d.skillUpgrades.find(r=>r[3]===talent);
 if(!learned)return;
 const [tick,,slot]=learned;
 assert.equal(d.heroNames[slot],'rubick');
 for(const [i,c] of b.casts.entries()){
  const k=name(c);
  if(c[2]!==slot||c[8]<tick||!base.has(k))continue;
  const label=d.id+' '+c[8]+' '+k;
  const frame=frames.findLast(f=>f[0]<=c[8]);
  const hero=frame[2][slot],level=hero[6];
  const equipment=hero[8].slice(0,6).reduce((v,k)=>v+(bonus[k]||0),0);
  const stacks=ms=>{
   const values=b.innates.filter(r=>r[2]===slot&&r[3]===c[5]&&r[0]<=ms&&ms<r[1]&&b.names[r[5]]==='rubick_curiosity');
   const get=m=>values.find(r=>b.names[r[6]]===m)?.[8]||0;
   return [get('modifier_rubick_curiosity_from_heroes_tracker'),get('modifier_rubick_curiosity')];
  };
  const [kills,temporary]=stacks(c[0]),count=level+kills+temporary;
  const standard=base.get(k)+equipment+2*count,expected=standard+count;
  const areas=b.regions.filter(z=>z[2]===i);
  assert.equal(areas.length,1,label);
  const [z]=areas;
  assert.deepEqual([z[6],z[20],z[21]],[expected,expected,expected],label);
  const item=k.startsWith('item_');
  index.p.overrides[(item?'item:':'skill:')+k]=true;
  const area=ms=>at(ms/1000).areas.find(a=>a.cast===i);
  assert.equal(area(z[0])?.radius,expected,label);
  if(item){
   const channel=b.channels.find(r=>r[2]===i);
   assert.ok(channel&&channel[7]===expected&&channel[1]===z[0],label);
   const warning=area(channel[8]);
   assert.ok(warning?.warning&&warning.radius===expected,label);
  }
  console.log([d.id,tick,k,c[8],c[0],c[8]-frame[0],level,kills,temporary,equipment,base.get(k),standard,
   expected,z[20],z[6],stacks(z[0])[1]].join('\t'));
 }
}
const directories=process.argv.slice(2);
assert.ok(directories.length,'node scripts/test-battle-curiosity.cjs current-dir [extra-dir]');
console.log('比赛 天赋学习帧 内部名 到达帧 施放毫秒 等级取样提前帧 等级 永久层 临时层 装备加成 基础值 原倍率计算 天赋计算 特效值 显示值 区域出现时临时层'.split(' ').join('\t'));
for(const dir of directories)for(const f of fs.readdirSync(dir).sort()){
 if(!/^\d+\.json$/.test(f))continue;
 const raw=fs.readFileSync(path.join(dir,f));
 if(raw.includes(talent))check(JSON.parse(raw));
}
