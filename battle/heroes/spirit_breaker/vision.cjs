'use strict';
const assert=require('node:assert/strict');
function begin({d,b,known,boundary,boundaries}){
 const breaker=d.heroNames.indexOf('spirit_breaker');
 function observedBreaker(item,t,team){
  if(item.sbPrep){
   const row=(b.phases||[]).find(r=>r[0]===item.from&&r[0]<=t&&t<r[1]&&r[2]===breaker&&
    b.names[r[3]]==='spirit_breaker_nether_strike'&&r[12]===0);
   assert.ok(row&&item.elapsed===t-row[0]&&item.actor===breaker,d.id+' unobserved Nether Strike wind-up');
   if(team)assert.ok(d.teams[breaker]===team&&known(breaker,t,team),d.id+' private Nether Strike wind-up');
   return true;
  }
  if(item.key==='spirit_breaker_greater_bash'&&item.source===breaker&&item.origin){
   const row=b.links.find(r=>r[0]===item.from&&r[1]===item.actor&&r[3]===breaker&&
    b.names[r[2]]==='modifier_spiritbreaker_greater_bash_knockback');
   const hit=b.hits.find(r=>Math.abs(r[0]-item.from)<=35&&r[2]===breaker&&r[3]===item.actor&&
    b.names[r[1]]==='spirit_breaker_greater_bash'&&!(r[12]&(32|128)));
   assert.ok((row||hit)&&item.from<=t,d.id+' unobserved Greater Bash');
   if(team)assert.ok(d.teams[breaker]===team&&known(item.actor,item.from,team)&&known(item.actor,t,team),d.id+' hidden Bash movement');
   return true;
  }
  return false;
 }
 if(boundaries){
  for(const r of b.links)if(/^spirit_breaker_/.test(b.names[r[8]])){boundary(r[0]);boundary(r[9]);}
  for(const r of b.phases||[])if(b.names[r[3]]==='spirit_breaker_nether_strike'){boundary(r[0]);boundary(r[1]);}
 }
 function move(m,{t,team}){
  return observedBreaker(m,t,team);
 }
 return {move,observed:observedBreaker};
}
module.exports={begin,
 flags:{"observed":["sbPrep"]}
};
module.exports.boundaries={
 cast:start=>start+760,
 hit:start=>start+360,
 action:start=>start+760,
 acceptsAction:(a,t)=>a.at<=t&&t<a.at+760
};
