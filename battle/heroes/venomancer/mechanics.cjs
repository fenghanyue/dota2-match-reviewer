'use strict';
const assert=require('node:assert/strict');
const signatures={
 venomancer_plague_ward:'生成单位名、句柄、位置与独立区间'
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
  if(k==='venomancer_venomous_gale')assert.equal(leg.width,f[18],k+' drawn half-width');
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
  if(k==='venomancer_noxious_plague'){
   assert.ok(icon,d.id+' missing cast at launch '+i+' '+k);
   assert.equal(arrow,null,d.id+' duplicate aim '+i);
   const frame=scene(ms);
   const same=x=>x.cast===i&&x.key===k&&x.actor===c[2];
   const first=direct.filter(f=>f[0]===t&&(!agrees||f[8]===c[7]));
   // Native infection can cut a point-blank projectile short before
   // the cast log arrives. Require its actual victim and impact time.
   const infected=f=>(b.venomancerStates||[]).some(s=>s[4]===c[2]&&s[5]===f[8]&&
    s[12]===c[6]&&t<=s[0]&&s[0]<=ms&&ms<s[1]&&s[0]>=f[1]-135&&s[0]<=f[1]+70&&
    frame.hits.some(h=>h.key===k&&h.actor===c[2]&&h.handle===s[5]&&h.at===s[0]));
   const found=first.some(f=>frame.flights.some(x=>same(x)&&x.handle===f[9]&&x.from===t&&
    (f[4]<0?x.targetHandle===f[8]:x.target===f[4]))||infected(f));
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
  const units=areas.filter(z=>z[9]&16);
  if(!units.length)return '召唤物数量';
  if(new Set(units.map(z=>z[3])).size!==units.length)return '重复召唤物句柄';
  let clipped=false;
  for(const u of units){
   const type=b.names[u[25]];
   if(!(u[9]&1)||!(u[3]>0)||!["venomancer_plague_ward"].some(v=>type==='npc_dota_'+v))return '单位类型或实体';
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
 return {area,flight,target,check};
}
module.exports={signatures,begin};
