'use strict';
const assert=require('node:assert/strict');
const signatures={
 rattletrap_power_cogs:'生成单位名、句柄、位置与独立区间'
};
function begin({d,b,cells,scene,fail,point,add}){
 function cast(i,c,k,r,start){
  if(k==='rattletrap_jetpack_toggle'){
   const edge=b.links.find(l=>l[1]===c[2]&&b.names[l[2]]==='modifier_rattletrap_jetpack'&&
    [l[0],l[9]].some(t=>t>=c[0]&&t<=c[0]+70));
   const flying=ms=>[...scene(ms).clockStates.values()].some(x=>x.target===c[2]&&x.key==='rattletrap_jetpack');
   if(edge&&flying(c[0]-1)!==flying(c[0]+70))return true;
   fail(r,c[0],'飞行切换');
   return null;
  }
  return start.casts.some(x=>x.cast===i&&x.key===k&&x.actor===c[2])||
   k==='rattletrap_jetpack'&&[...start.clockStates.values()].some(x=>x.target===c[2]&&x.key===k&&x.from===c[0]);
 }
 function area(k,z,r,cell){
  const [a,end,i]=z;
  // Helper entities have no visible body. Cogs and flare illumination
  // are represented separately by summon and particle rows.
  if((k==='rattletrap_rocket_flare'||k==='rattletrap_power_cogs')&&!(z[9]&(8|16))&&z[6]===0){
   assert.ok(!scene(z[14]).areas.some(x=>x.cast===i&&x.owner===z[3]),k+' duplicate helper');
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
  const {areas,errors}=cells[i],z=areas[0];
  if(errors.length)return errors[0];
  if(!c[5]||!c[6])return '缺少行为实体';
  const units=areas.filter(z=>z[9]&16);
  if(!units.length)return '召唤物数量';
  if(new Set(units.map(z=>z[3])).size!==units.length)return '重复召唤物句柄';
  let clipped=false;
  for(const u of units){
   const type=b.names[u[25]];
   if(!(u[9]&1)||!(u[3]>0)||!["rattletrap_cog"].some(v=>type==='npc_dota_'+v))return '单位类型或实体';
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
 return {cast,area,flight,move,target,check};
}
module.exports={signatures,begin};
