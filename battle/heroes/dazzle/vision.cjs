'use strict';
const assert=require('node:assert/strict');
function begin({d,b,index,frameIndex,records,visible,known,times,boundary,boundaries}){
 // In 9166565166 a single Shadow Wave can log two heals at the
 // same position and time, with different masks. Exercise both teams.
 for(const r of b.hits)if(b.names[r[1]]==='dazzle_shadow_wave'&&(r[12]&(1<<20)))times.add(r[0]);
 if(boundaries){
  for(const row of b.dazzleProjection||[]){
   boundary(row[0]);boundary(row[1]);
   for(let j=0;j<row[7].length;j+=7)boundary(row[7][j]);
  }
 }
 function scene({s,t,team}){
  for(const z of s.dazzleSpirits||[]){
   const row=b.dazzleProjection?.find(r=>r[0]===z.from&&r[2]===z.actor&&r[4]===z.soul&&r[5]===z.phase&&r[0]<=t&&t<r[1]);
   assert.ok(row&&row[3]!==row[4],d.id+' inferred Dazzle entity');
   if(d.teams[z.actor]!==team){
    let k=0;while(k+7<row[7].length&&row[7][k+7]<=t)k+=7;
    assert.ok(z.phase===0&&!z.start&&visible(row[7][k+6],team),d.id+' hidden Dazzle spirit or transit');
    if(z.body)assert.ok(visible(row[7][k+3],team)&&known(z.actor,t,team),d.id+' hidden Dazzle body');
   }
  }
  for(const m of s.dazzleStates?.values()??[]){
   const rows=records[m.target].get(m.mode==='grave'?'modifier_dazzle_shallow_grave':'modifier_hexxed')||[];
   assert.ok(known(m.target,t,team)&&index.alive(m.target,t)&&rows.some(r=>
    Math.abs(r.from-m.since)<=1&&r.from<=t&&t<r.end&&
    (d.teams[m.target]===team||visible(r.mask,team)&&known(m.target,r.from,team))),d.id+' hidden Dazzle badge');
  }
 }
 function flight(f,{t,team}){
  if(f.key==='dazzle_poison_touch'&&d.heroNames[f.actor]==='dazzle'){
   const row=b.flights.find(r=>b.names[r[2]]===f.key&&r[5]===1&&r[3]===f.actor&&r[4]===f.target&&r[9]===f.handle&&r[0]<=t&&t<r[1]);
   assert.ok(row&&d.teams[f.actor]===team&&f.target>=0&&!f.targetHandle&&visible(row[14],team),
    d.id+' hidden tracking projectile source');
   assert.ok(known(f.target,row[0],team)&&known(f.target,t,team),d.id+' hidden tracking projectile destination');
   for(let i=frameIndex(d.frames,row[0]/1000);i<=frameIndex(d.frames,t/1000);i++)
    assert.ok(d.teams[f.target]===team||visible(d.frames[i][2]?.[f.target]?.[7],team),
     d.id+' tracking flight through an unseen target at '+t);
   return true;
  }
 }
 function specialHit(h,{t,team}){
  if(h.dazzle){
   const own=d.teams[h.target]===team;
   const r=b.hits.find(r=>b.names[r[1]]===h.key&&r[0]===h.at&&r[2]===h.actor&&r[3]===h.target&&
      !(r[12]&(1|32|128))&&(own||visible(r[4],team))&&r[5]===h.point[0]&&r[6]===h.point[1]&&
      (h.key==='dazzle_poison_touch'?r[12]&(1<<21):r[9]>0&&h.heal===!!(r[12]&(1<<20))));
   assert.ok(r&&h.at<=t&&h.target>=0&&(own||known(h.target,h.at,team)&&known(h.target,t,team)),
    d.id+' hidden or unsupported Dazzle hit at '+t);
   return true;
  }
 }
 function projection(item,c,{t,team}){
  const row=b.dazzleProjection?.find(r=>r[2]===c[2]&&r[4]===c[5]&&r[0]<=c[0]&&c[0]<r[1]&&r[5]!==1);
  assert.ok(row&&d.heroNames[c[2]]==='dazzle',d.id+' unbound projection cast');
  if(d.teams[c[2]]!==team)for(const at of [c[0],t]){
   let k=0;while(k+7<row[7].length&&row[7][k+7]<=at)k+=7;
   assert.ok(at<row[1]&&visible(row[7][k+6],team),d.id+' hidden projection cast');
  }
  assert.deepEqual(Array.from(item.point),c.slice(13,15),d.id+' projection cast origin');
  return {owner:c[2]};
 }
 return {scene,flight,specialHit,projection};
}
module.exports={begin,
 fields:["dazzleSpirits","dazzleStates"],
 flags:{"hit":["dazzle"],"origin":["spirit"]},
 raw:["dazzleProjection"]
};
module.exports.boundaries={
 cast:start=>start+760,
 hit:start=>start+360,
 action:start=>start+760,
 acceptsAction:(a,t)=>a.at<=t&&t<a.at+760
};
