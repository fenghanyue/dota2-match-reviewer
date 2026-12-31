'use strict';
const signatures={
 monkey_king_boundless_strike:'同帧落棍的两端、长度、半宽与显示起止'
};
function begin({d,cells,scene,fail,point}){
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
 function channel(h,r){
  const i=h[2];
  const instant=h[0]===h[1]&&h[7]===-1;
  if(scene(h[0]).channels.some(x=>x.cast===i&&!!x.interrupted===instant)&&
     !scene(h[1]).channels.some(x=>x.cast===i&&!x.interrupted))r.counts[10]++;
  else{fail(r,h[0],'引导边界');cells[i].errors.push('引导边界')}
 }
 function check(i,c,k){
  const {areas,errors}=cells[i],z=areas[0];
  if(errors.length)return errors[0];
  if(!c[5]||!c[6])return '缺少行为实体';
  if(areas.length!==1||!z)return '多区域或缺区域';
  if(z[0]!==z[1]||z[0]<c[0]||z[13]!==3||!(z[9]&2048)||!(z[9]&512))return '落棍时刻或形状';
  if(Math.abs(Math.hypot(z[16]-z[4],z[17]-z[5])-1100)>=1)return '棍长';
  if(!(z[9]&4)||z[6]<150||z[6]!==z[20]||z[6]!==z[21])return '半宽缺少交叉证据';
  const visible=t=>scene(t).areas.some(x=>x.cast===i&&x.impact&&x.radius===z[6]&&
   point(x.point,z[4],z[5])&&point(x.axis,z[16],z[17]));
  if(visible(z[0]-1)||!visible(z[0])||!visible(z[0]+274)||visible(z[0]+275))return '落棍显示边界';
  return;
 }
 return {area,channel,check};
}
module.exports={signatures,begin};
