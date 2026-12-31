'use strict';
const assert=require('node:assert/strict');
function begin({d,b,index,visible,known,boundary,boundaries}){
 if(boundaries){
  for(const row of b.earthSpiritStates||[]){
   boundary(row[0]);boundary(row[1]);
   for(let j=0;j<row[11].length;j+=4)boundary(row[11][j]);
  }
  for(const row of b.earthSpiritFlows||[]){
   boundary(row[0]);boundary(row[1]);
   if(row[3]===0){boundary(row[6]);if(row[7]>=0)boundary(row[7]);}
   for(let j=0;j<row[14].length;j+=4)boundary(row[14][j]);
  }
 }
 function scene({all,s,t,team}){
  for(const m of s.earthSpiritStates?.values()||[]){
   const row=(b.earthSpiritStates||[]).find(r=>r[0]===m.from&&r[0]<=t&&t<r[1]&&r[2]===m.mode&&r[5]===m.handle);
   assert.ok(row&&all.earthSpiritStates.has((m.stone?'stone:'+m.handle:'hero:'+m.target)+':'+m.mode),d.id+' unsupported ES state');
   if(m.stone){
    let j=-4;for(let q=0;q<row[11].length&&row[11][q]<=t;q+=4)j=q;
    assert.ok(j>=0&&(d.teams[m.actor]===team||visible(row[8],team)&&visible(row[11][j+3],team)&&
     known(m.actor,m.from,team)&&known(m.actor,t,team)),d.id+' hidden petrified stone');
    assert.deepEqual(Array.from(m.point),row[11].slice(j+1,j+3));
   }else{
    assert.ok(known(m.target,t,team)&&index.alive(m.target,t)&&
     (d.teams[m.target]===team||visible(row[8],team)&&known(m.target,m.from,team)),d.id+' hidden ES state');
   }
  }
  for(const f of s.earthSpiritFlows||[]){
   const c=b.casts[f.cast];
   const row=(b.earthSpiritFlows||[]).find(r=>r[2]===f.cast&&r[3]===f.mode&&r[0]===f.from&&r[5]===f.handle);
   assert.ok(row&&c&&c[0]<=t&&known(c[2],c[0],team)&&known(c[2],t,team),d.id+' hidden ES flow');
   if(d.teams[f.actor]!==team)assert.ok(visible(c[4],team)&&visible(row[9],team),d.id+' hidden ES flow mask');
   if(f.mode===0){
    assert.equal(f.enhanced,row[7]>=0&&t>=row[7],d.id+' future stone enhancement leaked');
    assert.equal(f.outcome,t>=row[1]?row[8]:-1,d.id+' future roll outcome leaked');
   }else assert.equal(f.outcome,t>=row[1]?row[8]:-1,d.id+' future stone flow outcome leaked');
  }
 }
 function area(z,{t,team}){
  if(z.key==='earth_spirit_magnetize'||z.key==='earth_spirit_petrify'){
   const row=b.regions.find(r=>r[2]===z.cast&&r[0]===z.from&&r[6]===z.radius&&(r[9]&2048));
   assert.ok(row&&z.impact&&z.from<=t&&t<z.from+420,d.id+' unconfirmed Earth Spirit ring');
   if(d.teams[z.actor]!==team){
    assert.ok(visible(row[8],team)&&known(z.actor,z.from,team)&&known(z.actor,t,team),d.id+' hidden ES ring');
    if(z.key==='earth_spirit_petrify'&&b.casts[z.cast][3]>=0)
     assert.ok(known(b.casts[z.cast][3],z.from,team)&&known(b.casts[z.cast][3],t,team),d.id+' hidden Petrify target');
   }
  }
 }
 function move(m,{t,team}){
  if(m.key==='earth_spirit_boulder_smash'){
   const r=b.moves.find(r=>r[2]===m.cast&&r[3]===m.actor&&r[0]<=t&&t<r[1]+1450&&
     r[4]===m.origin[0]&&r[5]===m.origin[1]);
   assert.ok(r&&visible(r[8],team)&&known(m.actor,r[0],team)&&known(m.actor,t,team)&&
     (t<r[1]||known(m.actor,r[1],team)),d.id+' unknown knockback path');
   return true;
  }
  if(m.key==='earth_spirit_geomagnetic_grip'){
   const r=b.moves.find(r=>r[2]===m.cast&&r[3]===m.actor&&r[0]<=t&&t<r[1]+1450&&
     r[4]===m.origin[0]&&r[5]===m.origin[1]);
   assert.ok(r&&visible(r[8],team)&&known(m.actor,r[0],team)&&known(m.actor,t,team)&&
     (t<r[1]||known(m.actor,r[1],team)),d.id+' unknown knockback path');
   return true;
  }
 }
 return {scene,area,move};
}
module.exports={begin,
 fields:["earthSpiritStates","earthSpiritFlows"],
 raw:["earthSpiritFlows","earthSpiritStates"]
};
module.exports.boundaries={
 cast:start=>start+760,
 hit:start=>start+360,
 action:start=>start+760,
 acceptsAction:(a,t)=>a.at<=t&&t<a.at+760
};
