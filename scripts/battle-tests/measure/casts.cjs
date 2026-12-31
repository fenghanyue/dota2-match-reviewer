'use strict';
const assert=require('node:assert/strict');
const {inc,unique,when}=require('./helpers.cjs');
function countCasts(ctx,game,logs,seen){
 const {entry,outliers,form}=ctx;
 const {d,b,id,group,blind,get,located,tested,rules}=game;
 const {upgrades,token,raw}=logs;
 const {victims,controlled,facts,key}=seen;
 for(const [i,c] of b.casts.entries()){
  const k=key(c),s=get(k,c[0]/1000,'instances'),flags=c[10],f=facts[i],definition=entry(k);
  located(k,c[0]/1000);
  if(c[2]<0){
   inc(s,'otherUnit');
   if(c[24]>=0){
    assert.ok(d.heroNames[c[24]]&&b.names[c[23]],'controlled unit identity');
    inc(s,'unitOwner');
   }
  }
  if(c[20]>=0&&c[20]<=2)inc(s,'attribute');
  if(victims[i].size)inc(s,'affectedPairs',victims[i].size);
  if(controlled[i].size)inc(s,'controlledPairs',controlled[i].size);
  // Same-name clones retain the log's roster slot in a separate column.
  // Their actual handle never becomes a primary hero map pin or badge.
  const nominal=c[2]>=0?c[2]:c[22]??-1;
  if(flags&256)inc(s,'passive');
  else if(nominal>=0){
   const q=token(c[8],k,nominal),paired=raw.get(q)?.pop();
   if(paired)inc(s,'paired');
   else{
    inc(s,'extra');outliers.set(id+'/'+i,[id,k,c[8],c[0],'主体或时段超出基线']);
   }
  }
  if(c[7]>0&&c[16]>0)inc(s,'unit');
  if(c[6]>0)inc(s,'abilityEntity');
  for(const name of f)inc(s,name);
  const tags=[];
  if(c[9]>0&&definition.type==='技能')tags.push('等级'+c[9]);
  if(flags&1)tags.push('偷取');
  if(flags&2)tags.push('神杖');
  if(flags&4)tags.push('魔晶');
  if(flags&8)tags.push('开');
  if(flags&16)tags.push('关');
  if(flags&32)tags.push('幻象');
  if(flags&256)tags.push('被动触发');
  if(c[20]>=0)tags.push('切换'+(rules.forKey(k)?.attribute?.(c[20])??c[20]));
  if(c[21]>0||flags&1024)tags.push('充能');
  if(c[2]<0){
   tags.push('非选中单位');
   if(c[24]>=0)tags.push('所属英雄/'+d.heroNames[c[24]]);
  }
  else if(definition.owners.size&&!definition.owners.has(d.heroNames[c[2]]))tags.push('异主/'+d.heroNames[c[2]]);
  if(c[11]===5)tags.push('点地候选');
  if(c[7]>0&&c[16]>0)tags.push(c[7]===c[5]?'目标自己':c[3]<0?'目标非选中单位':'目标其他英雄');
  for(const branch of definition.forms){
   const first=branch.split('/')[0];
   if(first.startsWith('special_bonus_')&&upgrades[c[2]]?.some(([tick,name])=>name===first&&tick<=c[8]))tags.push(branch);
   if((first==='scepter'&&(flags&2))||(first==='shard'&&(flags&4)))tags.push(branch);
  }
  if(definition.forms.size&&!(flags&6)&&c[2]>=0)tags.push('无杖无晶记录');
  const combo=tags.filter(t=>!t.includes('/')&&!['点地候选','无杖无晶记录'].includes(t));
  if(combo.length>=2)tags.push('组合/'+combo.join('+'));
  for(const t of unique(tags)){
   const v=form(definition,t);
   v.total++;if(blind)v.blind++;if(group==='confirmation')v.confirmation++;if(group==='radius')v.radiusTest++;
   if(!v.sample)v.sample=when(id,c[0]/1000);
   if(tested[i])v.checked++;
   if(tested[i]===2)v.passed++;
   if(c[7]>0&&c[16]>0)v.unit++;
   if(f.has('point'))v.point++;if(f.has('flight'))v.flight++;
  }
 }
 for(const [q,pending] of raw)for(const [i,{k,t}] of pending.entries()){
  inc(get(k,t),'miss');
  outliers.set(id+'/'+q+'/'+i,[id,k,q.split('/')[0],Math.round(t*1000),'缺选中英雄句柄匹配']);
 }
}
module.exports={countCasts};
