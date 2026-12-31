'use strict';
const assert=require('node:assert/strict');
function begin({d,scene,fail,point}){
 function area(k,z,r,cell){
  const [a,end,i]=z;
  // Zeus spawns several observer effects. Only independent positive
  // damage produces a lightning flash. None of these are lasting areas.
  if(k==='zuus_thundergods_wrath'){
   r.counts[15]++;
   assert.ok(!scene(z[14]).areas.some(a=>a.key===k));
   return;
  }
  if(z[9]&(1024|2048)){
   const ms=z[9]&2048?a:z[18];
   r.counts[11]++;
   const shown=x=>x.cast===i&&x.key===k&&point(x.point,z[4],z[5]);
   if(scene(ms).areas.some(x=>x.impact&&shown(x)))r.counts[12]++;
   else fail(r,ms,'瞬发落点');
  }
  if(z[9]&2048)return;
  const t=Math.max(a,z[14]);
  r.counts[2]++;
  const same=v=>v.cast===i&&v.owner===z[3]&&!v.impact&&v.from===a&&
   (!(z[9]&512)||point(v.axis,z[16],z[17])&&point(v.point,z[4],z[5]));
  const x=scene(t).areas.find(same);
  if(x&&t<end&&x.shape===z[13])r.counts[3]++;
  else{fail(r,t,'区域起点');cell.errors.push('区域起点')}
  if(scene(end).areas.some(same))
   throw Error(d.id+' '+k+' region survives its end '+end);
 }
 return {area};
}
module.exports={begin};
