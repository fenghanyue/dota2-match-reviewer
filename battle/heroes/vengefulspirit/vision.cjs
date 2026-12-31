'use strict';
const assert=require('node:assert/strict');
function begin({d,b,frameIndex,visible,known,boundary}){
 const venge='vengefulspirit_',vengeWave=venge+'wave_of_terror',vengeMissile=venge+'magic_missile',
  vengeSwap=venge+'nether_swap',vengeShade=venge+'command_aura';
 const shadeRows=(b.replicas||[]).filter(r=>b.names[r[7]]===vengeShade);
 for(const r of shadeRows){boundary(r[0]);boundary(r[1]);}
 for(const r of b.moves)if(b.names[b.casts[r[2]]?.[1]]===vengeSwap){boundary(r[0]);boundary(r[0]+649);boundary(r[0]+650);}
 for(const r of b.links)if(b.names[r[8]]===vengeMissile){boundary(r[0]);boundary(r[9]);}
 const visibleShade=(r,ms,team)=>{
  if(!r||ms<r[0]||ms>=r[1])return false;
  if(d.teams[r[3]]===team)return true;
  let i=0;while(i+4<r[10].length&&r[10][i+4]<=ms)i+=4;
  return r[10][i]<=ms&&!(r[10][i+3]&16)&&visible(r[10][i+3]&15,team);
 };
 const shadeAt=(handle,ms)=>shadeRows.find(r=>r[5]===handle&&r[0]<=ms&&ms<r[1]);
 function nativeFlight(f,{t,team}){
  if(f.key===vengeWave||f.key===vengeMissile){
   const c=b.casts[f.cast],r=b.flights.find(a=>a[6]===f.cast&&a[9]===f.handle&&a[0]<=t&&t<a[1]);
   const shade=c?.[2]===-1?shadeAt(c[5],c[0]):null,owner=shade?.[3]??c?.[2];
   assert.ok(c&&r&&b.names[c[1]]===f.key&&b.names[r[2]]===f.key&&d.heroNames[owner]==='vengefulspirit'&&
    d.teams[owner]===team&&c[0]<=t,d.id+' hidden Venge trajectory at '+t);
   if(f.key===vengeWave)assert.ok(r[5]===2&&r[7]===c[5]&&f.target===-1&&!f.targetHandle);
   else {
    assert.ok(r[5]===1&&r[16]===c[6]&&f.target>=0&&!f.targetHandle&&visible(r[14],team)&&
     known(f.target,r[0],team)&&known(f.target,t,team),d.id+' hidden Magic Missile target at '+t);
    for(let i=frameIndex(d.frames,r[0]/1000);i<=frameIndex(d.frames,t/1000);i++)
     assert.ok(d.teams[f.target]===team||visible(d.frames[i][2]?.[f.target]?.[7],team));
    if(r[7]!==c[5])assert.ok(b.flights.some(a=>a[6]===f.cast&&a[7]===c[5]&&a[8]===r[7]&&a[1]===r[0]&&known(a[4],r[0],team)));
   }
   return true;
  }
 }
 function badge(m,target,options,{t,team}){
  assert.ok(options.some(r=>{
   if(r.from>t||t>=r.end||!(d.teams[target]===team||visible(r.mask,team)&&known(target,r.from,team)))return false;
   if(d.teams[r.actor]===team)return true;
   const shade=shadeAt(r.raw.vengeSource,r.from);
   return visible(r.mask,team)&&(shade?visibleShade(shade,r.from,team)&&visibleShade(shade,t,team):
    known(r.actor,r.from,team)&&known(r.actor,t,team));
  }),d.id+' hidden Venge stun source at '+t);
  return true;
 }
 function move(m,{s,t,team}){
  if(m.key===vengeSwap){
   const c=b.casts[m.cast],pair=b.moves.filter(r=>r[2]===m.cast),r=pair.find(r=>r[3]===m.actor);
   const shade=c?.[2]===-1?shadeAt(c[5],c[0]):null;
   assert.ok(r&&pair.length===2&&r[0]<=t&&t<r[0]+650&&r[0]===r[1]&&visible(r[8],team)&&
    known(c[3],r[0]-1,team)&&known(c[3],t,team)&&
    (shade?visibleShade(shade,c[0],team)&&(d.teams[shade[3]]===team||visible(c[4],team)&&visibleShade(shade,t,team)):
     known(c[2],r[0]-1,team)&&known(c[2],t,team)),d.id+' hidden Swap endpoint at '+t);
   assert.equal(s.moves.filter(q=>q.cast===m.cast&&q.key===vengeSwap).length,2);
   assert.deepEqual(Array.from(m.origin),r.slice(4,6));assert.deepEqual(Array.from(m.dest),r.slice(6,8));
   return true;
  }
 }
 function origin(item,c,{s,t,team}){
  const vengeCast=c[2]===-1&&[vengeWave,vengeSwap,vengeMissile].includes(item.key)?shadeAt(c[5],c[0]):null;
  if(item.key===vengeSwap&&s.moves.includes(item))return {checked:true};
  if(vengeCast){
   assert.ok(vengeCast[3]===c[24]&&visibleShade(vengeCast,c[0],team)&&
    (d.teams[c[24]]===team||visible(c[4],team)&&visibleShade(vengeCast,t,team)),d.id+' hidden Venge illusion cast at '+t);
   assert.deepEqual(Array.from(item.point),c.slice(13,15));
   return {owner:c[24]};
  }
 }
 return {nativeFlight,badge,move,origin};
}
module.exports={begin,
 details:["venge-stun"]
};
module.exports.boundaries={
 cast:start=>start+760,
 hit:start=>start+360,
 action:start=>start+760,
 acceptsAction:(a,t)=>a.at<=t&&t<a.at+760
};
