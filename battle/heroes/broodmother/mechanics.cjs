'use strict';
const assert=require('node:assert/strict');
const signatures={
 broodmother_spin_web:'生成单位名、句柄、位置与独立区间',
 broodmother_spawn_spiderlings:'各段目标、速度与终止依据',
 broodmother_sticky_snare:'两端、矢量、预警与生效粒子、独立寿命'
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
  if(k==='broodmother_spin_web'){
   const {areas,errors}=cells[i],z=areas[0];
   if(errors.length)return errors[0];
   if(!c[5]||!c[6])return '缺少行为实体';
   const units=areas.filter(z=>z[9]&16);
   if(!units.length||units.length!==1)return '召唤物数量';
   if(new Set(units.map(z=>z[3])).size!==units.length)return '重复召唤物句柄';
   let clipped=false;
   for(const u of units){
    const type=b.names[u[25]];
    if(!(u[9]&1)||!(u[3]>0)||!["broodmother_web"].some(v=>type==='npc_dota_'+v))return '单位类型或实体';
    if(u[9]&4096)clipped=true;
    const t=Math.max(u[0],u[14]);
    const visible=ms=>scene(ms).areas.find(a=>a.cast===i&&a.owner===u[3]&&a.unitKey===type);
    if(!visible(t)||visible(t-1)||visible(u[1]))return '单位时段';
    const changes=u[11];
    if(changes.length){
     const j=changes.length-4,at=changes[j];
     if(at>=t&&at<u[1]&&!point(visible(at)?.point,changes[j+1],changes[j+2]))return '单位轨迹';
    }else if(!point(visible(t).point,u[4],u[5]))return '单位坐标';
   }
   if(clipped)return '单位终局截断';
   return;
  }
  if(k==='broodmother_spawn_spiderlings'){
   const {errors}=cells[i];
   const flights=cells[i].flights;
   if(errors.length)return errors[0];
   if(!c[5]||!c[6])return '缺少行为实体';
   if(!flights.length)return '缺关联发射';
   for(const f of flights){
    if(f[0]+100<c[0]||f[1]<f[0]||!f[10]||!f[11])return '发射时刻或位置';
    if(f[5]!==1||!f[8]||!f[13]?.length)return '追踪目标或路径';
    if(f[12]!==1200)return '追踪速度';
    if(![1,2,4].includes(f[15]))return '追踪终点待查';
    if(f[7]&&f[7]!==c[5])return '弹道来自其他单位';
   }
   return;
  }
  if(k==='broodmother_sticky_snare'){
   const {areas,errors}=cells[i];
   if(errors.length)return errors[0];
   if(!c[5]||!c[6])return '缺少行为实体';
   const a=areas.find(v=>v[9]&512),b=areas.find(v=>v[9]&256);
   if(areas.length!==2||!a||!b||a[3]===b[3]||a[15]===b[15]||a[22]!==b[22])return '网线锚点';
   if(!(c[10]&2)||areas.some(v=>(v[9]&131075)!==131075||v[19]<0||v[19]>=1000||v[9]&4096)||
      Math.hypot(a[16]-b[4],a[17]-b[5])>=1||Math.hypot(a[16]-a[4],a[17]-a[5])>901)return '网线矢量';
   if(Math.abs(a[10]-a[22]-2000)>100||a[10]>=a[1])return '网线生效粒子';
   const line=ms=>scene(ms).areas.find(r=>r.cast===i&&r.thread&&!r.secondary&&point(r.axis,a[16],a[17]));
   if(line(a[14]-1)||!line(a[14])?.warning||!line(a[10]-1)?.warning||line(a[10])?.warning!==false||
      line(a[1]-1)?.warning!==false||line(a[1]))return '网线显示时段';
   return;
  }
 }
 return {area,flight,target,check};
}
module.exports={signatures,begin};
