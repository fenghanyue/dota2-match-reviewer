'use strict';
const assert=require('node:assert/strict');
function begin({d,b,index,visible,known,atMs,boundary,boundaries}){
 const tombs=[...(b.deathTombs||[])];
 for(const z of b.regions){
  const c=b.casts[z[2]];
  if(b.names[c?.[1]]==='undying_tombstone'&&(z[9]&17)===17)
   tombs.push([Math.max(z[0],z[14],c[0]),z[1],null,c[2],z[3],z[4],z[5],z[7],z[8],0,z[11]]);
 }
 const visibleTomb=(id,at,team)=>{
  const row=tombs.find(r=>r[4]===id&&r[0]<=at&&at<r[1]);
  if(!row)return null;
  let point=row.slice(5,7),mask=row[8];
  for(let i=0;i<row[10].length&&row[10][i]<=at;i+=4){
   point=row[10].slice(i+1,i+3);mask=row[10][i+3];
  }
  return d.teams[row[3]]===team||visible(mask,team)?{row,point}:null;
 };
 if(boundaries){
  for(const r of tombs){
   boundary(r[0]);boundary(r[1]);
   if(Array.isArray(r[10]))for(let i=0;i<r[10].length;i+=4)boundary(r[10][i]);
  }
 }
 function scene({s,t,team}){
  for(const z of s.tombstones||[]){
   const seen=visibleTomb(z.handle,t,team);
   assert.ok(seen,d.id+' hidden tombstone at '+t);
   assert.deepEqual(Array.from(z.point),seen.point);
   const row=seen.row,own=d.teams[row[3]]===team;
   if(row[2]!=null)assert.ok(b.globals.some(g=>g[1]===0&&g[2]===row[3]&&g[5]===row[2]),d.id+' missing death talent origin');
   if(!own&&!visible(row[8],team))assert.equal(z.remaining,0,d.id+' hidden tombstone timer');
   if(z.occupant!=null)assert.ok(own&&d.teams[z.occupant]===team&&b.links.some(l=>l[1]===z.occupant&&l[13]===z.handle&&
    l[0]<=t&&(l[9]===-1||t<l[9])&&b.names[l[8]]==='undying_tombstone'),d.id+' private tombstone guest');
  }
  for(const r of s.revivals||[]){
   assert.ok(!index.alive(r.actor,t)&&d.events.some(e=>e[5]==='modifier_undying_ceaseless_dirge_buff'&&
    e[2]==='modifier_add'&&atMs(e[1])===r.at&&(d.teams[r.actor]===team||visible(e[10],team)&&
     known(r.actor,r.at,team)&&known(r.actor,t,team))),d.id+' hidden or unsupported innate revival');
  }
 }
 function badge(m,target,options,{t,team}){
  assert.ok(options.some(r=>r.from<=t&&t<r.end&&
     (d.teams[target]===team||visible(r.mask,team)&&known(target,r.from,team))&&
     (m.key==='modifier_undying_bite_zombie'&&d.teams[target]===team||d.teams[r.actor]===team||
       visible(r.mask,team)&&known(r.actor,r.from,team)&&known(r.actor,t,team))),
   d.id+' hidden status source at '+t+' '+m.key);
  return true;
 }
 function hit(h,{t,team}){
  if(h.key==='undying_soul_rip'&&h.target===-1){
   assert.ok(h.at<=t&&known(h.actor,h.at,team)&&known(h.actor,t,team)&&
    visibleTomb(h.handle,h.at,team)&&visibleTomb(h.handle,t,team),d.id+' hidden hit at '+t);
   return true;
  }
 }
 function aim(item,c,click,{t,team}){
  if(item.key==='undying_soul_rip'&&c[3]===-1){
   const tomb=visibleTomb(c[7],t,team);
   assert.ok(c[16]===3&&click<=t&&visibleTomb(c[7],click,team)&&tomb,d.id+' hidden Soul Rip tombstone');
   assert.deepEqual(Array.from(item.aim),tomb.point);
   return true;
  }
 }
 return {scene,badge,hit,aim};
}
module.exports={begin,
 fields:["tombstones","revivals"],
 details:["undying-bite"],
 raw:["deathTombs"]
};
module.exports.boundaries={
 cast:start=>start+760,
 hit:start=>start+360,
 action:start=>start+760,
 acceptsAction:(a,t)=>a.at<=t&&t<a.at+760
};
