'use strict';
const signatures={
 huskar_life_break:'自身状态、每段目标和连线起止'
};
function begin({d,b,cells,scene,fail,point}){
 const segments=new Map();
 for(const r of b.connections||[]){
  if(!segments.has(r[2]))segments.set(r[2],[]);
  segments.get(r[2]).push(r);
 }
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
  const {errors}=cells[i];
  if(errors.length)return errors[0];
  if(!c[5]||!c[6])return '缺少行为实体';
  const parts=segments.get(i);
  if(!parts)return '缺少持续连线';
  if(c[8]!==parts[0][7]||c[7]>0&&c[7]!==parts[0][3])return '首段目标或起始帧';
  for(const [j,a] of parts.entries()){
   if(a[9])return '终场截断';
   if(!a[5]||a[5]!==parts[0][5]||!a[6]&&!a[8])return '缺少连线依据';
   if(j&&parts[j-1][1]>a[0])return '目标重叠';
   const active=t=>scene(t).connections.filter(v=>v.cast===i&&v.from===a[0]);
   if(active(a[0]-1).length||active(a[1]).length)return '连线边界';
   const mid=active(Math.floor((a[0]+a[1]-1)/2));
   if(mid.length!==1||mid[0].handle!==a[3])return '连线目标不可见';
  }
  return;
 }
 return {area,move,check};
}
module.exports={signatures,begin};
