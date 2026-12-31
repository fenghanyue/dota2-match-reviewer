'use strict';
const signatures={
 pangolier_swashbuckle:'位移与每次实测刺击方向、长度和宽度'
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
  const {areas,moves,errors}=cells[i];
  if(errors.length)return errors[0];
  if(!c[5]||!c[6])return '缺少行为实体';
  if(moves.length!==1||!areas.length)return '位移或刺击';
  for(const a of areas){
   if(a[13]!==3||!(a[9]&512)||(a[9]&256)||a[20]!==a[6]||a[21]!==a[6]||a[6]<155)return '方向或宽度';
   const span=Math.hypot(a[16]-a[4],a[17]-a[5]);
   if(![850,1050].some(n=>Math.abs(span-n)<2))return '刺击长度';
  }
  return;
 }
 return {area,move,check};
}
module.exports={signatures,begin};
