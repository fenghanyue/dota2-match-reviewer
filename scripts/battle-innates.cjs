// The selected hero's own hidden innate states have a separate denominator.
// A counter change is not a new cast. Probe both sides at each transition.
'use strict';
const assert=require('node:assert/strict');
const columns=['比赛','分组','内部名','所属英雄','槽位','状态名','序号数','计数时段','首次毫秒','正计数时段','最大计数',
 '同一状态计数变化','首次变化毫秒','起止检查','存活检查','敌方隐藏检查'];

function auditInnates(d,group,index){
 const b=d.battle,rows=new Map(),last=new Map();
 for(const [from,end,slot,hero,handle,skill,name,serial,value] of b.innates||[]){
  const k=b.names[skill],kind=b.names[name],owner=d.heroNames[slot],key=[slot,k,kind].join(':');
  const side=d.teams[slot]===2?'rad':'dire',enemy=side==='rad'?'dire':'rad';
  const id=[hero,handle,serial].join(':');
  assert.ok(owner&&kind.startsWith('modifier_')&&end>from);
  if(!rows.has(key))rows.set(key,{k,owner,slot,kind,serials:new Set(),first:from,spans:0,positive:0,max:0,
   changed:0,changeAt:null,checks:0,alive:0,hidden:0});
  const x=rows.get(key),before=last.get(id);
  x.serials.add(serial);
  x.spans++;
  if(value>0)x.positive++;
  x.max=Math.max(x.max,value);
  if(before&&before.key===key){
   assert.ok(before.end<=from,d.id+' overlapping innate serial '+id);
   if(before.end===from&&before.value!==value){
    x.changed++;
    x.changeAt??=from;
   }
  }
  last.set(id,{key,value,end});
  const match=(t,view)=>index.innates(slot,t/1000,view).some(z=>z.key===k&&
   z.records.some(r=>r.kind===kind&&r.serial===serial&&r.at===from/1000&&r.count===value));
  for(const t of new Set([from-1,from,end-1,end])){
   if(t<0)continue;
   const expected=from<=t&&t<end&&index.alive(slot,t);
   assert.equal(match(t,'all'),expected,d.id+' '+key+' all '+t);
   assert.equal(match(t,side),expected,d.id+' '+key+' team '+t);
   assert.equal(index.innates(slot,t/1000,enemy).length,0,d.id+' '+key+' opponent '+t);
   x.checks++;
   if(expected)x.alive++;
   x.hidden++;
  }
 }
 return [...rows.values()].map(x=>[d.id,group,x.k,x.owner,x.slot,x.kind,x.serials.size,x.spans,
  x.first,x.positive,x.max,x.changed,x.changeAt,x.checks,x.alive,x.hidden]);
}
module.exports={columns,auditInnates};
