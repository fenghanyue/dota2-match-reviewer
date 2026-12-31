'use strict';
const assert=require('node:assert/strict');
function begin({d,b,index,records,visible,known,boundary,boundaries}){
 const summons=b.regions.filter(r=>(r[9]&16)&&b.names[b.casts[r[2]][1]]==='lone_druid_spirit_bear');
 function visibleBear(t,team){
  const life=b.spiritBears?.find(r=>r[0]<=t&&t<r[1]);
  if(!life)return null;
  const [from,,owner,handle,path,hp]=life;
  const z=path.length?null:summons.find(r=>r[0]===from&&r[3]===handle);
  const sample=(a,n)=>{
   let l=0,h=a.length/n;
   while(l<h){const m=(l+h)>>>1;if(a[m*n]<=t)l=m+1;else h=m;}
   return l?a.slice((l-1)*n+1,l*n):null;
  };
  const [x,y,mask]=z?sample(z[11],4)??[z[4],z[5],z[8]]:sample(path,4);
  if(d.teams[owner]!==team&&!visible(mask,team))return null;
  return {handle,owner,from,point:[x,y],hp:sample(hp,2)[0]};
 }
 if(boundaries){
  for(const [from,end,,,track,hp] of b.spiritBears||[]){
   boundary(from);boundary(end);
   for(let i=0;i<track.length;i+=4)boundary(track[i]);
   for(let i=0;i<hp.length;i+=2)boundary(hp[i]);
  }
 }
 function scene({all,s,t,team}){
  if(b.spiritBears){
   const observed=visibleBear(t,team);
   assert.equal(!!s.spiritBear,!!observed,d.id+' bear visibility '+t);
   if(observed){
    assert.equal(s.spiritBear.handle,observed.handle);
    assert.deepEqual(Array.from(s.spiritBear.point),observed.point);
    assert.equal(s.spiritBear.hp,observed.hp);
   }
  }
  for(const [id,m] of s.druidStates||[]){
   assert.ok(known(m.target,t,team)&&index.alive(m.target,t)&&all.druidStates.has(id),d.id+' hidden druid target');
   const rows=records[m.target].get(id.split(':')[1]);
   assert.ok(rows.some(r=>r.from===m.from&&t<r.end&&(d.teams[m.target]===team||
    visible(r.mask,team)&&known(m.target,r.from,team))),d.id+' missing druid status');
  }
 }
 function unitOrigin(item,c,{s,t,team}){
  const bearCast=c[2]===-1&&/^npc_dota_lone_druid_bear[1-4]?$/.test(b.names[c[23]]);
  if(bearCast){
   const before=visibleBear(c[0],team),now=visibleBear(t,team);
   assert.ok(before&&now&&before.handle===c[5]&&before.from===now.from&&before.owner===c[24],d.id+' hidden bear cast');
   if(s.casts.includes(item)||s.channels.includes(item)&&item.key==='lone_druid_spirit_bear_return')assert.deepEqual(Array.from(item.point),now.point);
   return {owner:c[24]};
  }
 }
 return {scene,unitOrigin};
}
module.exports={begin,
 fields:["spiritBear","druidStates"],
 raw:["spiritBears"]
};
module.exports.boundaries={
 cast:start=>start+760,
 hit:start=>start+360,
 action:start=>start+760,
 acceptsAction:(a,t)=>a.at<=t&&t<a.at+760
};
