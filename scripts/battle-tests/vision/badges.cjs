'use strict';
const assert=require('node:assert/strict');
function badges({d,index,known,visible,records},rules,view,stats){
 const {s,t,team,side}=view;
 for(const a of s.actions){
  assert.ok(a.at<=t&&d.teams[a.actor]===team&&!('target' in a),d.id+' private action');
 }
 for(let j=0;j<d.heroNames.length;j++){
  if(known(j,t,team))continue;
  assert.equal(index.hero(j,t,side),null,d.id+' hidden pin at '+t);
  stats.pins++;
 }
 for(const [target,badges] of s.badges){
  assert.ok(known(target,t,team)&&index.alive(target,t),d.id+' hidden/dead badge '+target+' at '+t);
  stats.marks+=badges.length;
  for(const m of badges){
   if(m.key===null){assert.equal(m.skill,null);stats.redacted++;continue}
   const options=records[target].get(m.key)||[];
   if(rules.detail(m.detail)?.badge(m,target,options,view))continue;
   rules.forKey(m.skill)?.badgeSource?.(m,target,view);
   assert.ok(options.some(r=>r.from<=t&&t<r.end&&
     (d.teams[target]===team||visible(r.mask,team)&&known(target,r.from,team))&&
     (d.teams[r.actor]===team||visible(r.mask,team)&&known(r.actor,r.from,team)&&known(r.actor,t,team))),
    d.id+' hidden status source at '+t+' '+m.key);
  }
 }
}
module.exports={badges};
