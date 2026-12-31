'use strict';
const assert=require('node:assert/strict');
function begin({d,b,index,visible,known,boundary,boundaries}){
 const eclipses=[];
 for(const z of b.regions){
  const c=b.casts[z[2]];
  if(b.names[c?.[1]]==='luna_eclipse'&&d.heroNames[c[2]]==='luna'&&!(c[10]&33))eclipses.push(z);
 }
 if(boundaries){
  for(const r of b.links)if(/^luna_/.test(b.names[r[8]])){boundary(r[0]);boundary(r[9]);}
  for(const h of b.hits)if(b.names[h[1]]==='luna_lucent_beam')boundary(h[0]+260);
 }
 function includeSample(table,r){
  if(table==='links')return b.names[r[8]]?.startsWith('luna_');
 }
 function scene({s,t,team}){
  const hero='luna';
  for(const cue of s[hero]||[]){
   const c=b.casts[cue.cast];
   assert.ok(known(cue.actor,t,team),d.id+' hidden '+hero+' source at '+t);
   if(c)assert.ok(c[0]<=t&&known(c[2],c[0],team),d.id+' hidden '+hero+' cast at '+t);
   if(cue.target!=null&&cue.target>=0)
    assert.ok(known(cue.target,t,team),d.id+' hidden '+hero+' target at '+t);
   if(cue.luna&&cue.cast===-1){
    const candidates=eclipses.filter(z=>z[0]<=cue.at&&cue.at<z[1]);
    assert.ok(candidates.length>=2&&candidates.every(z=>{
     const spell=b.casts[z[2]];
     return spell[2]===cue.actor&&(d.teams[spell[2]]===team||visible(spell[4],team)&&known(spell[2],spell[0],team));
    }),d.id+' hidden overlapping Eclipse at '+t);
   }
   if(cue.luna&&cue.radius&&!(cue.target!=null&&cue.target>=0))
    assert.equal(d.teams[cue.actor],team,d.id+' hidden Eclipse centre');
  }
 }
 function area(z,{all,s,t,team,side}){
  assert.ok(!z.replica,d.id+' clone in team view');
  // A following circle must use the carrier's position in this view.
  // The observer can interpolate toward a sample hidden from this team.
  const follows=z.luna&&Number.isInteger(z.target)&&z.target>=0;
  const carrier=follows&&index.hero(z.target,t,side);
  assert.ok(all.areas.some(a=>a.cast===z.cast&&a.owner===z.owner&&a.from===z.from&&a.radius===z.radius&&
   (follows?a.luna&&a.key===z.key&&a.actor===z.actor&&a.target===z.target&&carrier&&
    carrier[0]===z.point[0]&&carrier[1]===z.point[1]:a.point[0]===z.point[0]&&a.point[1]===z.point[1])),
   d.id+' unknown area at '+t);
  return true;
 }
 return {includeSample,scene,area};
}
module.exports={begin,
 sampling:{"pool":"channel-boundaries","rows":["links"]},
 fields:["luna"]
};
module.exports.boundaries={
 cast:start=>start+760,
 hit:start=>start+360,
 action:start=>start+760,
 acceptsAction:(a,t)=>a.at<=t&&t<a.at+760
};
