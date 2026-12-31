'use strict';
const assert=require('node:assert/strict');
const signatures={
 invoker_quas:'每个元素的生效与替换，含终场保留',
 invoker_wex:'每个元素的生效与替换，含终场保留',
 invoker_exort:'每个元素的生效与替换，含终场保留',
 invoker_invoke:'按施放先后核对三个元素和祈唤结果',
 invoker_forge_spirit:'生成单位名、句柄、位置与独立区间',
 invoker_tornado:'弹道来源、速度与行程',
 invoker_deafening_blast:'弹道来源、速度与行程',
 invoker_ice_wall:'两端、直线与寿命'
};
const orbs=["invoker_quas","invoker_wex","invoker_exort"];
// Independent of the player's modifier queue: the third following orb
// cast displaces this one. A repeated Invoke still consumes a log entry.
function checkElements(d,run,scene){
 const {casts,names}=d.battle,j=d.heroNames.indexOf('invoker');
 const states=run('statuses')[j]?.filter(s=>s.orb)||[];
 const status=new Map(states.filter(s=>s.cast!=null).map(s=>[s.cast,s]));
 const sequence=states.filter(s=>s.from<0&&s.end>0).map(s=>s.skill);
 const spells=['cold_snap','ghost_walk','ice_wall','tornado','deafening_blast','forge_spirit','emp','alacrity','chaos_meteor','sun_strike'];
 const combinations=['000','001','002','011','012','022','111','112','122','222'];
 const times=casts.filter(c=>c[2]===j&&orbs.includes(names[c[1]])).map(c=>c[0]);
 let n=0;
 return (i,c,k)=>{
  if(c[2]!==j||j<0||(c[10]&33))return '非主英雄';
  if(k==='invoker_invoke'){
   const combo=sequence.slice(-3).map(s=>orbs.indexOf(s)).sort().join('');
   const result=spells[combinations.indexOf(combo)];
   if(!result||scene(c[0]).casts.find(v=>v.cast===i)?.invoked!=='invoker_'+result)return '祈唤结果';
   return;
  }
  sequence.push(k);
  const s=status.get(i),until=times[n+3];
  n++;
  if(!s||s.skill!==k||s.from!==c[0]/1000||s.kind!=='modifier_'+k+'_instance')return '元素施加';
  if(until==null?s.removed!=null||s.end<=d.duration:s.end!==until/1000||s.removed!==s.end)return '元素替换时刻';
 };
}
function begin({d,b,run,cells,scene,fail,point,add}){
 const checkOrbs=d.heroNames.includes('invoker')?checkElements(d,run,scene):null;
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
  // A rolling meteor is a circle at the head, not a cone along the path.
  if(k==='invoker_chaos_meteor'&&f[18]===f[19]){
   assert.equal(leg.meteorRadius,f[18],k+' rolling radius');
   assert.equal(leg.cone,undefined,k+' duplicate cone');
   return;
  }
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
  if(k==='invoker_quas'||k==='invoker_wex'||k==='invoker_exort'||k==='invoker_invoke'){
   const {errors}=cells[i];
   if(errors.length)return errors[0];
   if(!c[5]||!c[6])return '缺少行为实体';
   return checkOrbs?checkOrbs(i,c,k):'非主英雄';
  }
  if(k==='invoker_forge_spirit'){
   const {areas,errors}=cells[i],z=areas[0];
   if(errors.length)return errors[0];
   if(!c[5]||!c[6])return '缺少行为实体';
   const units=areas.filter(z=>z[9]&16);
   if(!units.length)return '召唤物数量';
   if(new Set(units.map(z=>z[3])).size!==units.length)return '重复召唤物句柄';
   let clipped=false;
   for(const u of units){
    const type=b.names[u[25]];
    if(!(u[9]&1)||!(u[3]>0)||!["invoker_forged_spirit"].some(v=>type==='npc_dota_'+v))return '单位类型或实体';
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
  if(k==='invoker_tornado'){
   const {errors}=cells[i];
   const flights=cells[i].flights;
   if(errors.length)return errors[0];
   if(!c[5]||!c[6])return '缺少行为实体';
   if(!flights.length)return '缺关联发射';
   for(const f of flights){
    if(f[0]+100<c[0]||f[1]<f[0]||!f[10]||!f[11])return '发射时刻或位置';
    if(f[7]!==c[5])return '发射实体';
    const speed=1000;
    if(f[5]!==2||Math.abs(Math.hypot(f[12],f[13])-speed)>.5)return '直线速度';
    if(f[16]<=0)return '直线距离';
    if(f[20]&4096)return '弹道终局截断';
   }
   return;
  }
  if(k==='invoker_deafening_blast'){
   const {errors}=cells[i];
   const flights=cells[i].flights;
   if(errors.length)return errors[0];
   if(!c[5]||!c[6])return '缺少行为实体';
   if(!flights.length)return '缺关联发射';
   for(const f of flights){
    if(f[0]+100<c[0]||f[1]<f[0]||!f[10]||!f[11])return '发射时刻或位置';
    if(f[7]!==c[5])return '发射实体';
    const speed=1100;
    if(f[5]!==2||Math.abs(Math.hypot(f[12],f[13])-speed)>.5)return '直线速度';
    if(f[16]<=0)return '直线距离';
    if(f[20]&4096)return '弹道终局截断';
   }
   return;
  }
  if(k==='invoker_ice_wall'){
   const {areas,errors}=cells[i],z=areas[0];
   if(errors.length)return errors[0];
   if(!c[5]||!c[6])return '缺少行为实体';
   if(areas.length!==1||!z)return '多区域或缺区域';
   if(z[9]&4096)return '区域终局截断';
   if(z[13]!==2||!z[16]||!z[17]||Math.hypot(z[16]-z[4],z[17]-z[5])<1)return '墙端点';
   const x=scene(z[14]).areas.find(v=>v.cast===i);
   if(!point(x?.axis,z[16],z[17])||!point(x?.point,z[4],z[5]))return '轴线';
   if(z[9]&8192){
    if(!(c[10]&2)||!(z[9]&64)||!x.warning||Math.abs(z[10]-z[0]-1300)>100||
       z[20]!==z[21]||z[6]!==z[20]||z[10]>=z[1])return '浮冰预警或尺寸';
    const active=scene(z[10]).areas.find(v=>v.cast===i&&!v.warning);
    if(!active||active.formation!==0)return '浮冰开始';
    if(z[1]-z[10]>500&&!scene(z[10]+500).areas.some(v=>v.cast===i&&v.formation===300))return '浮冰形成速度';
   }
   return;
  }
 }
 return {area,flight,move,channel,target,check};
}
module.exports={signatures,begin};
