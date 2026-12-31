'use strict';
const signatures={
 dark_seer_vacuum:'位置、粒子尺寸与实测时刻',
 dark_seer_wall_of_replica:'两端、直线与寿命'
};
function begin({d,b,cells,scene,fail,point}){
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
 function move(k,m,r){
  const i=m[2];
  // The first visible result must have both the log and packet.
  const arrival=Math.max(m[0],m[1],b.casts[i][0]);
  const actor=m[3];
  const x=scene(arrival).moves.find(v=>v.cast===i&&v.actor===actor&&point(v.origin,m[4],m[5])&&point(v.dest,m[6],m[7]));
  if(x)r.counts[8]++;
  else{fail(r,arrival,'位移终点');cells[i].errors.push('位移终点')}
 }
 function check(i,c,k){
  if(k==='dark_seer_vacuum'){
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
  if(k==='dark_seer_wall_of_replica'){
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
 return {area,move,check};
}
module.exports={signatures,begin};
