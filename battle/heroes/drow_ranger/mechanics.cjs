'use strict';
const assert=require('node:assert/strict');
const signatures={
 drow_ranger_multishot:'弹道来源、速度与行程',
 drow_ranger_wave_of_silence:'弹道来源、速度与行程'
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
 function channel(h,r){
  const i=h[2];
  const instant=h[0]===h[1]&&h[7]===-1;
  if(scene(h[0]).channels.some(x=>x.cast===i&&!!x.interrupted===instant)&&
     !scene(h[1]).channels.some(x=>x.cast===i&&!x.interrupted))r.counts[10]++;
  else{fail(r,h[0],'引导边界');cells[i].errors.push('引导边界')}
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
  if(k==='drow_ranger_multishot'){
   const {channels,errors}=cells[i];
   const flights=cells[i].flights;
   if(errors.length)return errors[0];
   if(!c[5]||!c[6])return '缺少行为实体';
   if(channels.length!==1)return '连射引导';
   if(!flights.length){
    if(k==='drow_ranger_multishot'&&channels.length===1&&channels[0][7]===-1&&
       channels[0][1]===channels[0][0]&&scene(channels[0][0]).channels.some(x=>x.cast===i&&x.interrupted))return;
    return '缺关联发射';
   }
   for(const f of flights){
    if(f[0]+100<c[0]||f[1]<f[0]||!f[10]||!f[11])return '发射时刻或位置';
    if(f[7]!==c[5])return '发射实体';
    const speed=1300;
    if(f[5]!==2||Math.abs(Math.hypot(f[12],f[13])-speed)>.5)return '直线速度';
    if(f[16]<=0)return '直线距离';
    if(f[20]&4096)return '弹道终局截断';
   }
   return;
  }
  if(k==='drow_ranger_wave_of_silence'){
   const {errors}=cells[i];
   const flights=cells[i].flights;
   if(errors.length)return errors[0];
   if(!c[5]||!c[6])return '缺少行为实体';
   if(!flights.length)return '缺关联发射';
   for(const f of flights){
    if(f[0]+100<c[0]||f[1]<f[0]||!f[10]||!f[11])return '发射时刻或位置';
    if(f[7]!==c[5])return '发射实体';
    const speed=2000,range=900;
    if(f[5]!==2||Math.abs(Math.hypot(f[12],f[13])-speed)>.5)return '直线速度';
    if(f[16]<=0||Math.abs(f[16]-range)>.5)return '直线距离';
    if(f[20]&4096)return '弹道终局截断';
   }
   return;
  }
 }
 return {area,flight,channel,target,check};
}
module.exports={signatures,begin};
