'use strict';
const assert=require('node:assert/strict');
function begin({d,b,index,visible,known}){
 function scene({all,s,t,team}){
  for(const m of s.wolfForms??[]){
   if(m.point)assert.equal(d.teams[d.heroNames.indexOf('lycan')],team,d.id+' hidden bite recipient');
   else assert.ok(known(m.target,t,team)&&index.alive(m.target,t),d.id+' hidden wolf form');
   assert.ok(all.wolfForms.some(w=>w.key===m.key&&w.target===m.target&&w.prep===m.prep&&w.remaining===m.remaining));
  }
 }
 function area(z,{all,t,team}){
  if(z.key==='lycan_summon_wolves'&&z.unit){
   const row=b.regions.find(r=>r[3]===z.owner&&r[0]<=t&&t<r[1]&&(r[9]&17)===17&&
    b.names[b.casts[r[2]][1]]===z.key);
   assert.ok(row,d.id+' missing wolf life at '+t);
   const path=row[11],actor=b.casts[row[2]][2];
   let i=-4;while(i+4<path.length&&path[i+4]<=t)i+=4;
   assert.deepEqual(Array.from(z.point),i<0?row.slice(4,6):path.slice(i+1,i+3));
   if(d.teams[actor]!==team){
    assert.ok(visible(i<0?row[8]:path[i+3],team),d.id+' hidden wolf at '+t);
    assert.deepEqual([z.cast,z.actor,z.from],[null,-1,null]);
    assert.ok(all.areas.some(a=>a.cast===row[2]&&a.owner===z.owner&&a.hp===z.hp&&a.invisible===z.invisible));
    return true;
   }
  }
 }
 function standalone(item){
  return item.key==='lycan_summon_wolves'&&item.unit&&item.cast===null;
 }
 return {scene,area,standalone};
}
module.exports={begin,
 fields:["wolfForms"]
};
module.exports.boundaries={
 cast:start=>start+760,
 hit:start=>start+360,
 action:start=>start+760,
 acceptsAction:(a,t)=>a.at<=t&&t<a.at+760
};
