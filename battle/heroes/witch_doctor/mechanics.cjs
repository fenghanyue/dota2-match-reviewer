'use strict';
const assert=require('node:assert/strict');
const signatures={
 witch_doctor_voodoo_restoration:'开关型施放、自身状态和持续图标的起止',
 witch_doctor_death_ward:'生成单位名、句柄、位置与独立区间',
 witch_doctor_maledict:'位置、粒子尺寸与实测时刻',
 witch_doctor_paralyzing_cask:'首目标、各段速度与终止依据'
};
function begin({d,b,index,run,cells,scene,fail,point,add}){
 const starts=new Map();
 for(const list of run('statuses'))for(const s of list)if(s.switchCast!=null)starts.set(s.switchCast,s);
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
  if(k==='witch_doctor_voodoo_restoration'){
   const {errors}=cells[i];
   if(errors.length)return errors[0];
   if(!c[5]||!c[6])return '缺少行为实体';
   if(c[2]<0||c[10]&32)return '非主英雄';
   const mode=c[10]&24;
   if(mode!==8&&mode!==16)return '普通施放形态另查';
   if(scene(c[0]).casts.find(x=>x.cast===i)?.toggle!==mode)return '开关方向';
   if(mode===16){
    if(scene(c[0]).toggles.some(x=>b.casts[x.cast]?.[6]===c[6]))return '关闭后持续图标残留';
    return;
   }
   const s=starts.get(i);
   if(!s||s.skill!==k||s.target!==c[2]||Math.round(s.from*1000)!==c[0])return '自身开关状态';
   const a=c[0]+760,end=Math.round(s.end*1000);
   const shown=t=>scene(t).toggles.some(x=>x.cast===i&&x.actor===c[2]&&x.key===k);
   if(end<c[0]||shown(a-1)||shown(end))return '持续图标越界';
   if(end>a&&index.alive(c[2],a)&&!shown(a))return '缺少持续图标';
   return;
  }
  if(k==='witch_doctor_death_ward'){
   const {areas,errors}=cells[i],z=areas[0];
   if(errors.length)return errors[0];
   if(!c[5]||!c[6])return '缺少行为实体';
   const units=areas.filter(z=>z[9]&16);
   if(!units.length||units.length!==1)return '召唤物数量';
   if(new Set(units.map(z=>z[3])).size!==units.length)return '重复召唤物句柄';
   let clipped=false;
   for(const u of units){
    const type=b.names[u[25]];
    if(!(u[9]&1)||!(u[3]>0)||!["witch_doctor_death_ward"].some(v=>type==='npc_dota_'+v))return '单位类型或实体';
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
  if(k==='witch_doctor_maledict'){
   const {areas,errors}=cells[i],z=areas[0];
   if(errors.length)return errors[0];
   if(!c[5]||!c[6])return '缺少行为实体';
   if(areas.length!==1||!z)return '多区域或缺区域';
   if(z[9]&4096)return '区域终局截断';
   if(!(z[19]>=0&&z[19]<1000||z[24]>=0&&z[24]<1000))return '中心缺少交叉证据';
   if(!(z[20]>0&&z[21]>0&&Math.abs(z[20]-z[21])<.05&&Math.abs(z[6]-z[20])<.05))return '尺寸交叉';
   const t=z[9]&2048?z[0]:z[18];
   if(!scene(t).areas.some(x=>x.cast===i&&point(x.point,z[4],z[5])&&x.radius===z[6]))return '位置或半径呈现';
   return;
  }
  if(k==='witch_doctor_paralyzing_cask'){
   const {errors}=cells[i];
   const flights=cells[i].flights;
   if(errors.length)return errors[0];
   if(!c[5]||!c[6])return '缺少行为实体';
   if(!flights.length)return '缺关联发射';
   const first=Math.min(...flights.map(f=>f[0]));
   if(!c[7]||c[16]<=0||!flights.some(f=>f[0]===first&&f[8]===c[7]))return '首目标';
   for(const f of flights){
    if(f[0]+100<c[0]||f[1]<f[0]||!f[10]||!f[11])return '发射时刻或位置';
    if(f[5]!==1||!f[8]||!f[13]?.length)return '追踪目标或路径';
    if(f[12]!==1200)return '追踪速度';
    if(![1,2,4].includes(f[15]))return '追踪终点待查';
    if(f[7]&&f[7]!==c[5])return '弹道来自其他单位';
   }
   return;
  }
 }
 return {area,flight,channel,target,check};
}
module.exports={signatures,begin};
