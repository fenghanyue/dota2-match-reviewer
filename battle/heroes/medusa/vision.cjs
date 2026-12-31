'use strict';
const assert=require('node:assert/strict');
function begin({d,b,index,visible,known,boundary,boundaries}){
 // Gaze is indexed as an active self state rather than inferred from
 // the cast log. Require that exact state row and independently compare its
 // live location; the opposing team must know the owner from start to now.
 const observedGaze=(item,t,team)=>{
  if(item.key!=='medusa_stone_gaze'||item.cast!==-1||item.from==null)return false;
  const point=index.hero(item.actor,t,team==null?'all':team===2?'rad':'dire');
  if(!point||point[0]!==item.point?.[0]||point[1]!==item.point?.[1])return false;
  return (b.medusaGaze||[]).some(r=>r[2]===0&&r[0]===item.from&&r[0]<=t&&t<r[1]&&
   r[3]===item.actor&&r[4]===item.actor&&r[5]===r[6]&&r[12]===item.radius&&
   (team==null||d.teams[item.actor]===team||visible(r[11],team)&&known(item.actor,r[0],team)&&known(item.actor,t,team)));
 };
 if(boundaries){
  for(const row of b.medusaGaze||[]){
   boundary(row[0]);boundary(row[1]);
   if(Array.isArray(row[13]))for(let j=0;j<row[13].length;j+=4)boundary(row[13][j]);
  }
 }
 function scene({all,s,t,team}){
  for(const [id,m] of s.medusaStates||[]){
   const row=(b.medusaGaze||[]).find(r=>r[0]===m.from&&r[0]<=t&&t<r[1]&&r[3]===m.target&&r[5]===m.handle&&
    (r[2]===2)===m.copy&&(r[2]===0)===(m.state==='modifier_medusa_stone_gaze'));
   assert.ok(row&&all.medusaStates.get(id),d.id+' Medusa marker without live entity');
   if(m.copy){
    const track=row[13];
    let i=-4;
    for(let j=0;j<track.length&&track[j]<=t;j+=4)i=j;
    assert.ok(i>=0&&(d.teams[m.target]===team||visible(row[10],team)&&visible(track[i+3],team)),d.id+' hidden clone stone marker');
    assert.deepEqual(Array.from(m.point),track.slice(i+1,i+3),d.id+' clone shown at main hero');
   }else{
    assert.ok(known(m.target,t,team)&&index.alive(m.target,t),d.id+' hidden/dead Medusa marker');
    assert.ok(d.teams[m.target]===team||visible(row[10],team)&&known(m.target,m.from,team),d.id+' unknown target at onset');
   }
   if(!m.reveal)assert.equal(m.key,null,d.id+' hidden source');
   else assert.ok(m.key===b.names[row[8]]&&(d.teams[row[4]]===team||visible(row[11],team)&&
    known(row[4],m.from,team)&&known(row[4],t,team)),d.id+' hidden Medusa source');
  }
 }
 return {scene,observed:observedGaze};
}
module.exports={begin,
 fields:["medusaStates"],
 raw:["medusaGaze"]
};
module.exports.boundaries={
 cast:start=>start+760,
 hit:start=>start+360,
 action:start=>start+760,
 acceptsAction:(a,t)=>a.at<=t&&t<a.at+760
};
