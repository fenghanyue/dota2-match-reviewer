'use strict';
const assert=require('node:assert/strict');
const signatures={
 snapfire_firesnap_cookie:'本人起跳与落地，其他目标追踪段及英雄位移',
 snapfire_scatterblast:'弹道来源、速度与行程'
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
  // Two Kisses from one cast can land on the same tick at different centres.
  const same=v=>v.cast===i&&v.owner===z[3]&&!v.impact&&v.from===a&&
   (k!=='snapfire_mortimer_kisses'||point(v.point,z[4],z[5]))&&
   (!(z[9]&512)||point(v.axis,z[16],z[17])&&point(v.point,z[4],z[5]));
  const x=scene(t).areas.find(same);
  if(k==='snapfire_mortimer_kisses'){
   for(const ms of [t,end-1]){
    const pools=scene(ms).areas.filter(same);
    assert.equal(pools.length,1,d.id+' pool count '+i+' '+ms);
    assert.equal(pools[0].key,k);assert.equal(pools[0].shape,z[13]);
    assert.equal(pools[0].radius,z[6]);assert.equal(pools[0].actor,b.casts[i][2]);
   }
   assert.ok(!scene(t-1).areas.some(same),d.id+' premature pool '+i);
  }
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
  if(k==='snapfire_firesnap_cookie'){
   const {areas,channels,moves,errors}=cells[i];
   // Shard launches an extra linear fireball, independently of the cookie delivery.
   const flights=cells[i].flights.filter(f=>f[5]!==2);
   if(errors.length)return errors[0];
   if(!c[5]||!c[6])return '缺少行为实体';
   const self=c[5]===c[7]&&c[2]>=0&&c[2]===c[3];
   if(self&&flights.length)return '自身额外弹道';
   if(c[3]>=0){
    const delivery=flights.find(f=>f[5]===1&&f[8]===c[7]&&f[7]===c[5]);
    if(!moves.length&&delivery&&!areas.length){
     const died=b.globals.some(g=>g[1]===0&&g[2]===c[3]&&g[0]>=c[0]&&g[0]<delivery[1]);
     const channel=b.channels.some(h=>b.casts[h[2]][5]===c[7]&&h[0]<=delivery[1]&&delivery[1]<h[1]);
     if(!died&&!channel)return '饼干位移';
    }else{
     const m=moves[0];
     if(moves.length!==1||m[3]!==c[3]||m[0]<c[0]||m[0]>=m[1]||
        m.slice(4,8).some(x=>x<=0)||Math.hypot(m[6]-m[4],m[7]-m[5])<1)return '饼干位移';
     if(self)return;
    }
   }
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
  if(k==='snapfire_scatterblast'){
   const {errors}=cells[i];
   const flights=cells[i].flights;
   if(errors.length)return errors[0];
   if(!c[5]||!c[6])return '缺少行为实体';
   if(!flights.length)return '缺关联发射';
   for(const f of flights){
    if(f[0]+100<c[0]||f[1]<f[0]||!f[10]||!f[11])return '发射时刻或位置';
    if(f[7]!==c[5])return '发射实体';
    const speed=3000,range=0,near=250,far=400;
    if(f[5]!==2||Math.abs(Math.hypot(f[12],f[13])-speed)>.5)return '直线速度';
    if(f[16]<=0)return '直线距离';
    if(f[18]<near||f[18]-near!==f[19]-far)return '宽度或变体';
    if(f[20]&4096)return '弹道终局截断';
   }
   return;
  }
 }
 return {area,flight,move,channel,target,check};
}
module.exports={signatures,begin};
