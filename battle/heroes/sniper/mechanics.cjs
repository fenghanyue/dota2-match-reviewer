'use strict';
const assert=require('node:assert/strict');
const signatures={
 sniper_shrapnel:'落点、粒子尺寸与预警时序'
};
function begin({d,b,cells,scene,fail,point,add}){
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
 function move(k,m,r){
  const i=m[2];
  // The first visible result must have both the log and packet.
  const arrival=Math.max(m[0],m[1],b.casts[i][0]);
  const actor=m[3];
  const x=scene(arrival).moves.find(v=>v.cast===i&&v.actor===actor&&point(v.origin,m[4],m[5])&&point(v.dest,m[6],m[7]));
  if(x)r.counts[8]++;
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
  // Compare the first volley by handle. A secondary bounce cannot satisfy this check.
  if(k==='sniper_assassinate'){
   assert.ok(icon,d.id+' missing cast at launch '+i+' '+k);
   assert.equal(arrow,null,d.id+' duplicate aim '+i);
   const frame=scene(ms);
   const same=x=>x.cast===i&&x.key===k&&x.actor===c[2];
   const first=direct.filter(f=>f[0]===t&&(!agrees||f[8]===c[7]));
   const found=first.some(f=>frame.flights.some(x=>same(x)&&x.handle===f[9]&&x.from===t&&
    (f[4]<0?x.targetHandle===f[8]:x.target===f[4])));
   assert.ok(found,d.id+' missing first shot '+i+' '+k);
   if(!agrees)add('已隐去存疑指向');
   return;
  }
  assert.ok(icon,d.id+' missing cast at launch '+i+' '+k);
  if(agrees)assert.ok(point(arrow,c[17],c[18]),d.id+' missing aim '+i);
  else{
   assert.equal(arrow,null,d.id+' disputed aim '+i);
   add('已隐去存疑指向');
  }
 }
 function check(i,c,k){
  const {areas,errors}=cells[i],z=areas[0];
  if(errors.length)return errors[0];
  if(!c[5]||!c[6])return '缺少行为实体';
  if(areas.length!==1||!z)return '多区域或缺区域';
  if(z[9]&4096)return '区域终局截断';
  // Shrapnel can use the launch particle's endpoint confirmed by the
  // order. Its activation particle then supplies the effective radius.
  const center=z[19]>=0&&z[19]<1000||z[24]>=0&&z[24]<1000;
  if((z[9]&7)!==7||!center||z[20]<=0||Math.abs(z[20]-z[21])>.05)return '中心或尺寸交叉';
  const t=z[18],x=scene(t).areas.find(v=>v.cast===i&&v.owner===z[3]);
  if(!x||x.radius!==z[6]||!point(x.point,z[4],z[5]))return '实测尺寸生效点';
  if(!(z[9]&64)||z[10]<=z[0])return '缺少预警';
  if(z[14]<z[10]&&!scene(z[14]).areas.some(v=>v.cast===i&&v.warning))return '预警开始';
  if(z[10]<z[1]&&!scene(z[10]).areas.some(v=>v.cast===i&&!v.warning))return '预警结束';
  return;
 }
 return {area,flight,move,target,check};
}
module.exports={signatures,begin};
