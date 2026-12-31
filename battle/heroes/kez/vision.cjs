'use strict';
const assert=require('node:assert/strict');
function begin({d,b,records,visible,known}){
 // Dance immunity starts before the formal cast. Check its actual
 // modifier packet and both visibility samples rather than a future cast.
 const observedDance=(item,t,team)=>{
  if(item.key!=='kez_raptor_dance'||item.cast!=null||!item.bar)return false;
  const from=t-item.elapsed,j=item.actor;
  const matches=b.links.filter(r=>r[1]===j&&r[3]===j&&r[0]===from&&
   b.names[r[2]]==='modifier_kez_raptor_dance_immune'&&b.names[r[8]]===item.key);
  const seen=mask=>team==null||d.teams[j]===team||visible(mask,team)&&known(j,from,team)&&known(j,t,team);
  if(matches.length)return matches.some(r=>(r[9]<0||r[9]>t)&&seen(r[12]));
  return records[j].get('modifier_kez_raptor_dance_immune')?.some(r=>
   r.actor===j&&r.from===from&&t<r.end&&seen(r.mask));
 };
 const kez=d.heroNames.indexOf('kez');
 function scene({s,t,team}){
  for(const cue of s.kez||[]){
   if(cue.target>=0)assert.ok(known(cue.target,t,team),d.id+' hidden Kez target at '+t);
   if(cue.kind==='weapon')assert.ok(known(kez,t,team),d.id+' hidden weapon at '+t);
   else if(cue.kind==='state'){
    if(cue.key)assert.ok(known(kez,t,team)&&known(kez,cue.from,team),d.id+' hidden state source at '+t);
    if(cue.text==='隐身')assert.equal(d.teams[kez],team,d.id+' private invisibility');
   }else assert.equal(d.teams[kez],team,d.id+' private Kez geometry at '+t);
  }
 }
 return {scene,observed:observedDance};
}
module.exports={begin,
 fields:["kez"]
};
module.exports.boundaries={
 cast:start=>start+760,
 hit:start=>start+360,
 action:start=>start+760,
 acceptsAction:(a,t)=>a.at<=t&&t<a.at+760
};
