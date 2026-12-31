'use strict';
const assert=require('node:assert/strict');
function begin({d,b,index,visible,known,times,boundary,boundaries}){
 // Include the last live packet and the removal, even in the short run.
 for(const r of b.windTargets||[])for(const ms of [r[0]-1,r[0],r[1]-1,r[1]])if(ms>=0)times.add(ms);
 if(boundaries){
  for(const row of b.windTargets||[])for(let j=0;j<row[10].length;j+=7)boundary(row[10][j]);
 }
 function scene({all,s,t,team,side}){
  for(const m of [...(s.focusTargets||[]),...s.connections.filter(z=>z.key==='windrunner_shackleshot')]){
   const r=b.windTargets?.find(a=>a[2]===m.cast&&a[7]===m.handle&&a[0]<=t&&t<a[1]);
   const c=b.casts[m.cast];
   assert.ok(r&&c&&b.names[c[1]]===m.key&&c[2]===m.actor&&c[0]<=r[0]&&
     known(m.actor,c[0],team)&&known(m.actor,t,team)&&
     (d.teams[m.actor]===team||visible(c[4],team)),d.id+' unobserved Windranger cast at '+t);
   const [start,,,type,,a,,,bSlot,,path]=r;
   let i=0;
   while(i+7<path.length&&path[i+7]<=t)i+=7;
   const point=(j,offset)=>{
    if(d.teams[j]!==team){
     assert.ok(visible(path[offset+2],team)&&visible(path[i+offset+2],team),d.id+' hidden endpoint at '+t);
     if(j>=0)assert.ok(known(j,start,team)&&known(j,t,team),d.id+' hidden hero endpoint at '+t);
    }
    return j>=0?Array.from(index.hero(j,t,side)):path.slice(i+offset,i+offset+2);
   };
   assert.equal(m.target,bSlot);
   if(type===2){
    assert.equal(m.key,'windrunner_focusfire');
    assert.deepEqual(Array.from(m.point),point(bSlot,4));
    assert.ok(all.focusTargets.some(v=>v.cast===m.cast&&v.handle===m.handle));
   }else{
    assert.equal(m.source,a);
    assert.deepEqual(Array.from(m.origin),point(a,1));
    if(type===0)assert.ok(m.tree&&d.teams[m.actor]===team,d.id+' private tree endpoint');
    assert.deepEqual(Array.from(m.dest),type===0?path.slice(4,6):point(bSlot,4));
   }
  }
 }
 function connection(m){
  return m.key==='windrunner_shackleshot';
 }
 return {scene,connection};
}
module.exports={begin,
 fields:["focusTargets"],
 raw:["windTargets"]
};
module.exports.boundaries={
 cast:start=>start+760,
 hit:start=>start+360,
 action:start=>start+760,
 acceptsAction:(a,t)=>a.at<=t&&t<a.at+760
};
