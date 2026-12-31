'use strict';
const assert=require('node:assert/strict');
function begin({d,b,index,visible,known,times}){
 const jumps=new Set(["marci_grapple","marci_companion_run"]);
 for(const r of b.moves)if(jumps.has(b.names[b.casts[r[2]][1]])){
  times.add(r[0]);times.add(Math.floor((r[0]+r[1])/2));times.add(r[1]);
 }
 for(const r of b.links)if(/^marci_/.test(b.names[r[8]])){
  times.add(r[0]);if(r[9]>=0)times.add(r[9]);
 }
 function timer(m,{t,team}){
  const source=d.heroNames.indexOf('marci');
  assert.ok(known(source,m.from,team)&&known(source,t,team)&&known(m.target,m.from,team),
   d.id+' hidden skill timer source or target at '+t);
 }
 function move(m,{t,team,side}){
  if(jumps.has(m.key)){
   const c=b.casts[m.cast],r=b.moves.find(r=>r[2]===m.cast&&r[3]===m.actor&&r[9]===m.handle&&r[10]===m.arc);
   assert.ok(r&&r[0]<=t&&known(c[2],r[0],team)&&m.ended===(t>=r[1]),d.id+' wrong jump leg');
   assert.deepEqual(Array.from(m.origin),r.slice(4,6));
   if(m.actor<0){
    const track=b.regions.find(z=>z[2]===m.cast&&z[3]===m.handle&&z[15]===r[11]);
    assert.ok(track&&d.teams[c[2]]===team,d.id+' private non-hero motion');
    let i=-4;while(i+4<track[11].length&&track[11][i+4]<=t)i+=4;
    assert.deepEqual(Array.from(m.dest),m.ended?r.slice(6,8):i<0?r.slice(4,6):track[11].slice(i+1,i+3));
   }else{
    assert.ok(known(m.actor,r[0],team)&&known(m.actor,t,team),d.id+' hidden jump target');
    if(m.ended)assert.ok(known(m.actor,r[1],team)&&(d.teams[m.actor]===team||visible(r[8],team)));
    assert.deepEqual(Array.from(m.dest),m.ended?r.slice(6,8):Array.from(index.hero(m.actor,t,side)));
   }
   return true;
  }
 }
 return {timer,move};
}
module.exports={begin
};
module.exports.boundaries={
 cast:start=>start+760,
 hit:start=>start+360,
 action:start=>start+760,
 acceptsAction:(a,t)=>a.at<=t&&t<a.at+760
};
