'use strict';
const assert=require('node:assert/strict');
const signatures={
 hoodwink_bushwhack:'发射方向、销毁时刻、落地粒子与尺寸'
};
function begin({d,cells,scene,fail,point,add}){
 function area(k,z,r,cell){
  const [a,end,i]=z;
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
 function flight(k,f,leg){
  if(!(f[18]>0&&f[19]>0))return;
  const progress=Math.min(1,Math.hypot(leg.head[0]-f[10],leg.head[1]-f[11])/f[16]);
  assert.ok(point(leg.cone,f[10],f[11])&&leg.cone[2]===f[18]&&
   Math.abs(leg.cone[3]-((1-progress)*f[18]+progress*f[19]))<.01,k+' projected half-width');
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
 function check(i,c,k){
  const {areas,errors}=cells[i],z=areas[0];
  const flights=cells[i].flights;
  if(errors.length)return errors[0];
  if(!c[5]||!c[6])return '缺少行为实体';
  if(flights.length!==1||areas.length!==1)return '发射或落地数';
  const f=flights[0],speed=Math.hypot(f[12],f[13]);
  if(f[5]!==2||f[7]!==c[5]||f[1]!==z[0]||!(z[9]&65536)||Math.abs(speed-1200)>.1)return '飞网发射';
  const dx=z[4]-f[10],dy=z[5]-f[11];
  if(Math.abs(dx*f[13]-dy*f[12])/speed>=1||Math.abs(Math.hypot(dx,dy)-f[16])>41)return '飞网方向或距离';
  if(!z[6]||z[6]!==z[20]||z[6]!==z[21]||!scene(z[0]).areas.some(x=>x.cast===i&&x.impact&&x.radius===z[6]))
   return '飞网尺寸或落地';
  return;
 }
 return {area,flight,target,check};
}
module.exports={signatures,begin};
