'use strict';
const assert=require('node:assert/strict');
const signatures={
 morphling_morph_str:'开关型施放、自身状态和持续图标的起止',
 morphling_morph_agi:'开关型施放、自身状态和持续图标的起止',
 morphling_waveform:'弹道来源、速度与行程'
};
function begin({d,b,index,run,cells,scene,fail,point,add}){
 const starts=new Map();
 for(const list of run('statuses'))for(const s of list)if(s.switchCast!=null)starts.set(s.switchCast,s);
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
  assert.ok(icon,d.id+' missing cast at launch '+i+' '+k);
  if(agrees)assert.ok(point(arrow,c[17],c[18]),d.id+' missing aim '+i);
  else{
   assert.equal(arrow,null,d.id+' disputed aim '+i);
   add('已隐去存疑指向');
  }
 }
 function check(i,c,k){
  if(k==='morphling_morph_str'||k==='morphling_morph_agi'){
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
  if(k==='morphling_waveform'){
   const {errors}=cells[i];
   const flights=cells[i].flights;
   if(errors.length)return errors[0];
   if(!c[5]||!c[6])return '缺少行为实体';
   if(!flights.length)return '缺关联发射';
   for(const f of flights){
    if(f[0]+100<c[0]||f[1]<f[0]||!f[10]||!f[11])return '发射时刻或位置';
    if(f[7]!==c[5])return '发射实体';
    const speed=1250;
    if(f[5]!==2||Math.abs(Math.hypot(f[12],f[13])-speed)>.5)return '直线速度';
    if(f[16]<=0)return '直线距离';
    if(f[20]&4096)return '弹道终局截断';
   }
   return;
  }
 }
 return {flight,move,target,check};
}
module.exports={signatures,begin};
