'use strict';
const assert=require('node:assert/strict');
function begin({d,b,index,visible,known,times}){
 const jumps=new Set(["enchantress_bunny_hop"]);
 for(const r of b.moves)if(jumps.has(b.names[b.casts[r[2]][1]])){
  times.add(r[0]);times.add(Math.floor((r[0]+r[1])/2));times.add(r[1]);
 }
 for(const r of b.links)if(/^enchantress_/.test(b.names[r[8]])){
  times.add(r[0]);if(r[9]>=0)times.add(r[9]);
 }
 for(const r of b.hits)if(b.names[b.casts[r[13]]?.[1]]==='enchantress_bunny_hop')times.add(r[0]);
 function timer(m,{t,team}){
  const source=d.heroNames.indexOf('enchantress');
  assert.ok(known(source,m.from,team)&&known(source,t,team)&&known(m.target,m.from,team),
   d.id+' hidden skill timer source or target at '+t);
 }
 function hit(h,{t,team}){
  if(h.key==='enchantress_bunny_hop'){
   const hit=b.hits.find(r=>b.names[r[1]]==='enchantress_impetus'&&r[0]===h.at&&r[2]===h.actor&&
    r[3]===h.target&&r[9]>0&&b.names[b.casts[r[13]]?.[1]]===h.key);
   assert.ok(hit&&visible(hit[4],team)&&b.flights.some(f=>f[6]===hit[13]&&f[7]===b.casts[f[6]][5]&&
    f[8]===hit[8]&&f[1]===h.at&&f[15]===4&&known(h.target,f[0],team)&&
    (d.teams[h.target]===team||visible(f[14],team))),d.id+' hidden hop hit at '+t);
  }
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
 return {timer,hit,move};
}
module.exports={begin
};
module.exports.boundaries={
 cast:start=>start+760,
 hit:start=>start+360,
 action:start=>start+760,
 acceptsAction:(a,t)=>a.at<=t&&t<a.at+760
};
