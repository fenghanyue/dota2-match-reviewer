'use strict';
const assert=require('node:assert/strict');
function begin({d,b,index,visible,known,boundary,boundaries}){
 const observedTideAuto=(item,t,team)=>{
  if(item.key!=='tidehunter_anchor_smash'||!item.auto||item.cast!==-1||item.from==null)return false;
  return (b.links||[]).some(r=>b.names[r[2]]==='tidehunter_anchor_hero'&&b.names[r[8]]==='tidehunter_anchor_smash'&&
   r[0]===item.from&&r[0]<=t&&t<r[0]+275&&r[1]===item.actor&&r[3]===item.actor&&r[6]===item.owner&&r[13]===item.radius&&
   (team==null||d.teams[item.actor]===team||visible(r[12],team)&&known(item.actor,r[0],team)&&known(item.actor,t,team)));
 };
 if(boundaries){
  for(const row of b.links){
   const m=b.names[row[2]];
   if(m==='tidehunter_kraken_shell_purge'){boundary(row[0]);boundary(row[0]+900);}
   else if(m==='tidehunter_anchor_hero'){boundary(row[0]);boundary(row[0]+275);}
   else if(m==='modifier_tidehunter_kraken_shell_boost'||m==='modifier_tidehunter_ravage'){boundary(row[0]);boundary(row[9]);}
  }
  for(const row of b.tideAnchors||[]){
   boundary(row[0]);boundary(row[1]);
   if(Array.isArray(row[11]))for(let j=0;j<row[11].length;j+=5)boundary(row[11][j]);
  }
 }
 function scene({s,t,team,side}){
  for(const z of s.tideAnchors||[]){
   const row=(b.tideAnchors||[]).find(r=>r[5]===z.handle&&r[0]===z.from&&r[0]<=t&&t<r[1]);
   assert.ok(row,d.id+' Tidehunter anchor without active entity at '+t);
   const track=row[11];let i=0;
   while(i+5<track.length&&track[i+5]<=t)i+=5;
   const ownCast=d.teams[row[3]]===team,ownTarget=d.teams[row[4]]===team;
   assert.ok(ownCast||visible(track[i+3],team),d.id+' hidden Tidehunter anchor at '+t);
   assert.deepEqual(Array.from(z.point),[track[i+1],track[i+2]],d.id+' Tidehunter anchor point mismatch');
   assert.equal(z.hp,track[i+4],d.id+' Tidehunter anchor hp mismatch');
   if(z.targetPoint){
    assert.ok(z.target===row[4]&&known(row[4],t,team)&&index.alive(row[4],t),d.id+' hidden anchor target at '+t);
    assert.deepEqual(Array.from(z.targetPoint),Array.from(index.hero(row[4],t,side)),d.id+' wrong anchor target point');
   }else assert.equal(z.target,-1,d.id+' target slot leaked without visible target');
   if(!ownCast&&!ownTarget&&!(visible(row[9],team)&&visible(row[10],team)))
    assert.equal(z.remaining,0,d.id+' hidden anchor timer at '+t);
  }
  for(const q of s.krakenPurges||[]){
   assert.ok(known(q.actor,t,team)&&index.alive(q.actor,t),d.id+' hidden/dead Kraken purge at '+t);
   assert.ok((b.links||[]).some(r=>b.names[r[2]]==='tidehunter_kraken_shell_purge'&&r[0]===q.at&&
    r[1]===q.actor&&r[0]<=t&&t<r[0]+900&&(d.teams[q.actor]===team||visible(r[12],team)&&known(q.actor,q.at,team))),
    d.id+' hidden or unsupported Kraken purge at '+t);
  }
 }
 function flight(f,{t,team,side}){
  if((f.key==='tidehunter_gush'||f.key==='tidehunter_dead_in_the_water')&&f.target>=0){
   assert.equal(d.teams[f.actor],team,d.id+' hidden Tidehunter tracking source');
   const row=b.flights.find(r=>r[5]===1&&b.names[r[2]]===f.key&&r[9]===f.handle&&r[3]===f.actor&&r[4]===f.target&&r[0]<=t&&t<r[1]);
   assert.ok(row&&b.casts[row[6]]?.[0]<=t&&visible(row[14],team)&&known(f.target,row[0],team)&&known(f.target,t,team)&&index.alive(f.target,t),
    d.id+' hidden Tidehunter tracking target at '+t);
   return true;
  }
  if(f.key==='tidehunter_gush'){
   const flight=b.flights.find(r=>r[5]===2&&r[9]===f.handle&&r[3]===f.actor&&r[0]<=t&&t<r[1]);
   const own=flight&&b.names[flight[2]]===f.key&&
     b.names[b.casts[flight[6]]?.[1]]===f.key&&b.casts[flight[6]][2]===f.actor&&
     b.casts[flight[6]][5]===flight[7]&&b.casts[flight[6]][0]<=t;
   assert.ok(own&&d.teams[f.actor]===team&&f.target===-1&&!f.targetHandle&&flight,
     d.id+' observer trajectory in '+side);
   return true;
  }
 }
 function area(z,{t,team}){
  return observedTideAuto(z,t,team);
 }
 return {scene,flight,area,observed:observedTideAuto};
}
module.exports={begin,
 fields:["tideAnchors","krakenPurges"],
 raw:["tideAnchors"]
};
module.exports.boundaries={
 cast:start=>start+760,
 hit:start=>start+360,
 action:start=>start+760,
 acceptsAction:(a,t)=>a.at<=t&&t<a.at+760
};
