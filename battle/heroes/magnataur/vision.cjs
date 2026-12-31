'use strict';
const assert=require('node:assert/strict');
function begin({d,b,records,visible,known,boundary,boundaries}){
 // Check the count against independent victim records, including
 // same-packet dispels that have a movement but no surviving stun.
 const gathered=new Map();
 function gather(cast,target,start,mask){
  const c=b.casts[cast];
  if(b.names[c?.[1]]!=='magnataur_reverse_polarity'||target<0||d.teams[c[2]]===d.teams[target])return;
  if(!gathered.has(cast))gathered.set(cast,[]);
  gathered.get(cast).push({target,start,mask});
 }
 for(const r of b.links)if(b.names[r[2]]==='modifier_magnataur_reverse_polarity_stun')gather(r[13],r[1],r[0],r[12]);
 for(const m of b.moves)if(m[11]===0&&m[0]===m[1])gather(m[2],m[3],m[0],m[8]);
 if(boundaries){
  for(const r of b.links)if(/^magnataur_/.test(b.names[r[8]])){boundary(r[0]);boundary(r[9]);}
 }
 function includeSample(table,r){
  if(table==='links')return b.names[r[8]]?.startsWith('magnataur_');
  if(table==='moves')return b.names[b.casts[r[2]][1]].startsWith('magnataur_');
 }
 function scene({all,s,t,team}){
  const hero='magnus';
  for(const cue of s[hero]||[]){
   const c=b.casts[cue.cast];
   assert.ok(known(cue.actor,t,team),d.id+' hidden '+hero+' source at '+t);
   if(c)assert.ok(c[0]<=t&&known(c[2],c[0],team),d.id+' hidden '+hero+' cast at '+t);
   if(cue.target!=null&&cue.target>=0)
    assert.ok(known(cue.target,t,team),d.id+' hidden '+hero+' target at '+t);
   if(cue.kind==='ring'){
    const whole=all.magnus.find(v=>v.kind==='ring'&&v.cast===cue.cast);
    const seen=new Set();
    for(const {target,start,mask} of gathered.get(cue.cast)||[])if(start<=t&&known(target,start,team)&&
     known(target,t,team)&&(d.teams[target]===team||visible(mask,team)))seen.add(target);
    assert.ok(cue.partial&&whole&&cue.count<=whole.count&&cue.count<=seen.size,d.id+' hidden Reverse Polarity count');
   }
  }
 }
 function flight(f,{t,team}){
  if(f.key==='magnataur_shockwave'){
   assert.equal(d.heroNames[f.actor],'magnataur',d.id+' copied flight');
   const r=b.flights.find(r=>r[5]===2&&r[3]===f.actor&&r[6]===f.cast&&r[9]===f.handle&&r[0]<=t&&t<r[1]);
   assert.ok(r&&b.names[r[2]]===f.key&&b.casts[r[6]]?.[5]===r[7]&&d.teams[f.actor]===team&&
    f.target===-1&&!f.targetHandle,d.id+' hidden linear flight or latch');
   return true;
  }
 }
 return {includeSample,scene,flight};
}
module.exports={begin,
 sampling:{"pool":"channel-boundaries","rows":["links","moves"]},
 fields:["magnus"]
};
module.exports.boundaries={
 cast:start=>start+760,
 hit:start=>start+360,
 action:start=>start+760,
 acceptsAction:(a,t)=>a.at<=t&&t<a.at+760
};
