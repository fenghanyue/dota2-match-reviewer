'use strict';
const assert=require('node:assert/strict');
function begin({d,b,index,cells,scene,fail,point,add}){
 function cast(i,c,k,r,start){
  return start.casts.some(x=>x.cast===i&&x.key===k&&x.actor===c[2])||
   start.magnus?.some(x=>x.cast===i&&x.key===k&&x.actor===c[2])||
   start.flights.some(x=>x.cast===i&&x.key===k&&x.magnusWave);
 }
 function area(k,z,r,cell){
  const [a,end,i]=z;
  if(z[9]&(1024|2048)){
   const ms=z[9]&2048?a:z[18];
   r.counts[11]++;
   const shown=x=>x.cast===i&&x.key===k&&point(x.point,z[4],z[5]);
   if(scene(ms).areas.some(x=>x.impact&&shown(x))||
      k==='magnataur_reverse_polarity'&&scene(ms).magnus?.some(x=>x.kind==='ring'&&shown(x)&&x.radius===z[6]))r.counts[12]++;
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
 function flight(k,f,leg){
  if(!(f[18]>0&&f[19]>0))return;
  const progress=Math.min(1,Math.hypot(leg.head[0]-f[10],leg.head[1]-f[11])/f[16]);
  assert.ok(point(leg.cone,f[10],f[11])&&leg.cone[2]===f[18]&&
   Math.abs(leg.cone[3]-((1-progress)*f[18]+progress*f[19]))<.01,k+' projected half-width');
 }
 function move(k,m,r){
  const i=m[2];
  // The first visible result must have both the log and packet.
  const arrival=Math.max(m[0],m[1],b.casts[i][0]);
  const actor=m[3];
  const x=scene(arrival).moves.find(v=>v.cast===i&&v.actor===actor&&point(v.origin,m[4],m[5])&&point(v.dest,m[6],m[7]));
  const stop=scene(arrival),ends=v=>v.cast===i&&v.target===actor&&v.ended&&point(v.dest,m[6],m[7]);
  // Death ends a carry or push at once. Check the actual destination
  // before death and that no movement survives it.
  const layer=k==='magnataur_skewer'?'magnus':null;
  const same=v=>v.cast===i&&v.target===actor&&v.key===k;
  const killed=layer&&arrival>m[0]&&index.alive(actor,arrival-1)&&!index.alive(actor,arrival)&&
   scene(arrival-1)[layer]?.some(v=>same(v)&&!v.ended&&point(v.dest,m[6],m[7]))&&
   !stop[layer]?.some(same);
  if(x||killed||stop.magnus?.some(ends)||
     k==='magnataur_horn_toss'&&stop.magnus?.some(v=>v.kind==='carry'&&v.target===actor&&point(v.landing,m[6],m[7])))r.counts[8]++;
  else{fail(r,arrival,'位移终点');cells[i].errors.push('位移终点')}
 }
 function target(i,c,k,r,add){
  const direct=cells[i].flights.filter(f=>f[5]===1&&f[2]===c[1]&&f[7]===c[5]&&f[16]===c[6]&&Math.abs(c[0]-f[0])<=70);
  if(!direct.length)return;
  const t=Math.min(...direct.map(f=>f[0]));
  const agrees=direct.some(f=>f[0]===t&&f[8]===c[7]);
  add('首发可比');
  if(!agrees){
   add('首发与候选不同');
   fail(r,c[0],'首发与候选不同');
  }
  if(c[16]!==3||c[3]>=0||c[2]<0||!c[17]||!c[18])return;
  const cue=ms=>scene(ms).casts.find(v=>v.cast===i);
  if(t>c[0])assert.equal(cue(t-1)?.aim??null,null,d.id+' premature aim '+i);
  const ms=Math.max(t,c[0]),icon=cue(ms),arrow=icon?.aim??null;
  assert.ok(icon,d.id+' missing cast at launch '+i+' '+k);
  if(agrees)assert.ok(point(arrow,c[17],c[18]),d.id+' missing aim '+i);
  else{
   assert.equal(arrow,null,d.id+' disputed aim '+i);
   add('已隐去存疑指向');
  }
 }
 return {cast,area,flight,move,target};
}
module.exports={begin};
