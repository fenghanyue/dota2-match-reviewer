'use strict';
const signatures={
 item_meteor_hammer:'引导边界、打断或落点和尺寸'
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
  const {areas,channels,errors}=cells[i],z=areas[0];
  if(errors.length)return errors[0];
  if(!c[5]||!c[6])return '缺少行为实体';
  if(channels.length!==1||channels[0][4]!==c[6])return '引导句柄';
  const h=channels[0];
  if(h[3]<=0||h[1]<=h[0])return '引导时长';
  if(h[1]-h[0]<h[3]-80){
   if(areas.length||!scene(h[1]).channels.some(x=>x.cast===i&&x.interrupted))return '提前结束';
   return;
  }
  if(areas.length!==1||!h[7]||z[6]!==h[7]||z[20]!==z[21]||Math.abs(z[0]-h[1])>70||
     Math.hypot(z[4]-h[5],z[5]-h[6])>1)return '预警与落地';
  if(!scene(h[8]).areas.some(x=>x.cast===i&&x.warning&&x.radius===h[7]))return '引导预警';
  return;
 }
 return {area,channel,check};
}
module.exports={signatures,begin};
