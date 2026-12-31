'use strict';
const assert=require('node:assert/strict');
function begin({d,b,frameIndex,visible,known,boundary,boundaries}){
 const wards=[...(b.plagueWards||[])];
 for(const z of b.regions){
  const c=b.casts[z[2]];
  if(b.names[c?.[1]]==='venomancer_plague_ward'&&(z[9]&17)===17)
   wards.push([z[0],z[1],null,c[2],z[3],z[4],z[5],z[7],z[8],0,z[11]]);
 }
 for(const r of b.venomancerStates||[]){boundary(r[0]);boundary(r[1]);}
 for(const r of wards){boundary(r[0]);boundary(r[1]);}
 if(boundaries){
  for(const r of b.venomancerStates||[])for(let i=0;i<r[11].length;i+=4)boundary(r[11][i]);
  for(const r of wards){
   boundary(r[0]);boundary(r[1]);
   if(Array.isArray(r[10]))for(let i=0;i<r[10].length;i+=4)boundary(r[10][i]);
  }
 }
 function scene({s,t,team}){
  const wardTrack=r=>{
   let i=-4;
   for(let j=0;j<r[10].length&&r[10][j]<=t;j+=4)i=j;
   return i<0?[r[5],r[6],r[8]]:r[10].slice(i+1,i+4);
  };
  for(const w of s.plagueWards||[]){
   const row=wards.find(r=>r[4]===w.handle&&r[0]<=t&&t<r[1]);
   assert.ok(row&&w.actor==null,d.id+' inactive ward or leaked owner');
   const [x,y,mask]=wardTrack(row);
   assert.ok(d.teams[row[3]]===team||visible(mask,team),d.id+' ward in fog');
   assert.deepEqual(Array.from(w.point),[x,y]);
  }
  for(const m of s.plagues?.values()??[]){
   const r=b.venomancerStates.find(r=>r[5]===m.handle&&r[0]===m.from&&r[2]===m.mode);
   assert.ok(r&&r[0]<=t&&t<r[1]&&m.actor==null,d.id+' inactive infection or leaked caster');
   if(d.teams[m.target]!==team){
    assert.ok(visible(r[8],team),d.id+' hidden infection onset');
    if(r[10]){
     const samples=r[11];let i=0;while(i+4<samples.length&&samples[i+4]<=t)i+=4;
     assert.ok(samples[i]<=t&&visible(samples[i+3],team),d.id+' hidden infection carrier');
     assert.deepEqual(Array.from(m.point),samples.slice(i+1,i+3));
    }else assert.ok(known(m.target,m.from,team)&&known(m.target,t,team),d.id+' hidden infection');
   }
  }
  for(const l of s.plagueLines||[]){
   const f=b.flights.find(f=>f[7]===l.source&&f[8]===l.handle&&f[0]===l.from&&b.names[f[2]]==='venomancer_noxious_plague');
   assert.ok(f&&visible(f[14],team),d.id+' unseen spread');
   for(const i of [3,4])if(f[i]<0){
    assert.ok(b.venomancerStates.some(r=>r[5]===f[i+4]&&r[10]&&d.teams[r[3]]===team),d.id+' unverified carrier');
   }else assert.ok(known(f[i],l.from,team)&&known(f[i],t,team),d.id+' spread through fog');
  }
 }
 function flight(f,{t,team}){
  if(f.key==='venomancer_noxious_plague'){
   const row=b.flights.find(r=>b.names[r[2]]===f.key&&r[5]===1&&r[3]===f.actor&&r[4]===f.target&&r[9]===f.handle&&r[0]<=t&&t<r[1]);
   assert.ok(row&&d.teams[f.actor]===team&&f.target>=0&&!f.targetHandle&&visible(row[14],team),
    d.id+' hidden tracking projectile source');
   assert.ok(known(f.target,row[0],team)&&known(f.target,t,team),d.id+' hidden tracking projectile destination');
   for(let i=frameIndex(d.frames,row[0]/1000);i<=frameIndex(d.frames,t/1000);i++)
    assert.ok(d.teams[f.target]===team||visible(d.frames[i][2]?.[f.target]?.[7],team),
     d.id+' tracking flight through an unseen target at '+t);
   return true;
  }
  if(f.key==='venomancer_venomous_gale'){
   const r=b.flights.find(r=>r[5]===2&&r[3]===f.actor&&r[6]===f.cast&&r[9]===f.handle&&r[0]<=t&&t<r[1]);
   assert.ok(r&&b.names[r[2]]===f.key&&b.casts[r[6]]?.[5]===r[7]&&d.teams[f.actor]===team&&
    f.target===-1&&!f.targetHandle,d.id+' hidden linear flight or latch');
   return true;
  }
 }
 function hit(h,{t,team}){
  if(h.target===-1&&['venomancer_noxious_plague','venomancer_venomous_gale'].includes(h.key)){
   const r=b.venomancerStates.find(r=>r[0]===h.at&&r[4]===h.actor&&r[5]===h.handle&&r[10]);
   assert.ok(r&&known(h.actor,h.at,team)&&known(h.actor,t,team));
   const samples=r[11];let i=0;while(i+4<samples.length&&samples[i+4]<=t)i+=4;
   assert.ok(d.teams[r[3]]===team||visible(r[8],team)&&visible(samples[i+3],team),d.id+' hidden carrier hit');
   return true;
  }
 }
 return {scene,flight,hit};
}
module.exports={begin,
 fields:["plagueWards","plagues","plagueLines"],
 raw:["plagueWards","venomancerStates"]
};
module.exports.boundaries={
 cast:start=>start+760,
 hit:start=>start+360,
 action:start=>start+760,
 acceptsAction:(a,t)=>a.at<=t&&t<a.at+760
};
