'use strict';
const assert=require('node:assert/strict');
function begin({d,b,index,visible,known,boundary}){
 for(const r of b.sunders||[]){boundary(r[0]);boundary(r[0]+1200)}
 for(const r of b.links)if(b.names[r[8]]?.startsWith('terrorblade_')){boundary(r[0]);boundary(r[9])}
 function scene({s,t,team}){
  for(const m of s.sunders||[]){
   const r=b.sunders.find(r=>r[1]===m.cast&&r[0]===m.from),c=b.casts[m.cast];
   assert.ok(r&&r[0]<=t&&t<r[0]+1200,d.id+' stale Sunder');
   for(const [end,j,mask] of [[m.source,c[2],r[4]],[m.dest,c[3],r[5]]]){
    if(!end)continue;
    if(end.handle){
     assert.ok(end.handle===r[2]&&s.replicas.some(q=>q.handle===r[2]&&q.serial===r[3]&&d.teams[q.owner]===team),
      d.id+' hidden or wrong Sunder replica');
     continue;
    }
    assert.ok(end.actor===j&&!s.anonymous.has(j)&&known(j,t,team)&&index.alive(j,t)&&
     (d.teams[j]===team||visible(mask,team)&&visible(c[4],team)&&known(j,r[0],team)),d.id+' hidden Sunder health');
   }
  }
 }
 function badge(m,target,options,{s,t,team}){
  if(m.detail==='tb-form'){
   assert.ok(!s.anonymous.has(target)&&b.links.some(r=>b.names[r[2]]==='modifier_terrorblade_metamorphosis'&&
    r[1]===target&&r[0]<=t&&(r[9]<0||t<r[9])&&(d.teams[target]===team||visible(r[12],team)&&known(target,r[0],team))),
    d.id+' unobserved transformed hero');
   return true;
  }
  assert.ok(options.some(r=>r.from<=t&&t<r.end&&
     (d.teams[target]===team||visible(r.mask,team)&&known(target,r.from,team))&&
     (d.teams[target]===team||d.teams[r.actor]===team||
       visible(r.mask,team)&&known(r.actor,r.from,team)&&known(r.actor,t,team))),
   d.id+' hidden status source at '+t+' '+m.key);
  return true;
 }
 return {scene,badge};
}
module.exports={begin,
 fields:["sunders"],
 details:["tb-form","tb-slow","tb-fear"],
 raw:["sunders"]
};
module.exports.boundaries={
 cast:start=>start+760,
 hit:start=>start+360,
 action:start=>start+760,
 acceptsAction:(a,t)=>a.at<=t&&t<a.at+760
};
