'use strict';
const assert=require('node:assert/strict');
function begin({d,b,index,boundary,boundaries}){
 const observedOrbit=(item,t,team)=>{
  if(item.key!=='wisp_spirits'||!item.orbit)return false;
  const own=team==null||team===d.teams[item.actor],side=team==null?'all':team===2?'rad':'dire';
  const p=index.hero(item.actor,t,side);
  if(!p||p[0]!==item.point[0]||p[1]!==item.point[1])return false;
  const r=(b.ioSpirits||[]).find(r=>r[0]===item.from&&r[0]<=t&&t<r[1]&&r[2]===item.actor&&r[3]===item.owner);
  if(!r)return false;
  const track=r[5];
  let lo=0,hi=track.length/3;
  while(lo<hi){const mid=(lo+hi)>>>1;if(track[3*mid]<=t)lo=mid+1;else hi=mid;}
  if(!lo||item.radius<=0)return false;
  const i=3*(lo-1),r0=track[i+1];
  if(!own)return track[i+2]>0&&track[i+2]===item.radius;
  if(i+3>=track.length||track[i+3]-track[i]>70||Math.abs(track[i+4]-r0)>25)return item.radius===r0;
  const fraction=(t-track[i])/(track[i+3]-track[i]);
  return Math.abs(item.radius-(r0*(1-fraction)+track[i+4]*fraction))<1e-6;
 };
 if(boundaries){
  for(const r of b.ioSpirits||[]){
   boundary(r[0]);boundary(r[1]);
   for(let i=0;i<r[5].length;i+=3)boundary(r[5][i]);
  }
  for(const r of b.ioTethers||[])for(const t of r[5])boundary(t);
  for(const r of b.relocates||[]){boundary(r[0]);boundary(r[1]);if(r[3]===1||r[3]===3)boundary(r[0]+1040);}
 }
 function beforeCast(item,c,t,team){
  if(c&&item.key==='wisp_relocate'&&d.heroNames[c[2]]==='wisp'&&
     (team==null||d.teams[c[2]]===team)&&c[0]-t<=100&&item.elapsed!=null)
   return (b.relocates||[]).some(r=>r[2]===item.cast&&r[3]===0&&r[0]<=t&&t<r[1]&&t-r[0]===item.elapsed);
 }
 function scene({all,s,t,team}){
  for(const z of s.relocates||[]){
   assert.equal(d.teams[z.actor],team,d.id+' enemy Relocate private coordinates');
   const proved=(b.relocates||[]).find(r=>r[2]===z.cast&&r[3]===z.phase&&r[0]===z.at&&r[0]<=t&&t<(r[3]===1||r[3]===3?r[0]+1040:r[1]));
   assert.ok(proved&&all.relocates.some(r=>r.cast===z.cast&&r.phase===z.phase&&r.at===z.at),d.id+' unsupported Relocate');
   if(z.passenger!=null)assert.ok(proved[5]===z.passenger&&d.teams[z.passenger]===team,d.id+' hidden passenger');
  }
 }
 function area(z,{t,team}){
  return observedOrbit(z,t,team);
 }
 function connectionFlag(m,{t}){
  if(m.overcharged){
   const r=(b.ioTethers||[]).find(r=>r[2]===m.cast&&r[3]===m.handle&&r[0]===m.from&&r[0]<=t&&t<r[1]);
   assert.ok(m.key==='wisp_tether'&&r&&r[5].some((a,i)=>i%2===0&&a<=t&&t<r[5][i+1]),d.id+' boost from wrong recipient');
  }
 }
 return {beforeCast,scene,area,connectionFlag,observed:observedOrbit};
}
module.exports={begin,
 fields:["relocates"],
 flags:{"connection":["overcharged"]},
 raw:["ioSpirits","ioTethers","relocates"]
};
module.exports.boundaries={
 cast:start=>start+760,
 hit:start=>start+360,
 action:start=>start+760,
 acceptsAction:(a,t)=>a.at<=t&&t<a.at+760
};
