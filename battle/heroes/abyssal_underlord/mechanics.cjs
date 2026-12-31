'use strict';
const signatures={
 abyssal_underlord_pit_of_malice:'位置、粒子尺寸与实测时刻',
 abyssal_underlord_firestorm:'初始区域、逐波位置与半径'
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
  if(k==='abyssal_underlord_pit_of_malice'){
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
  if(k==='abyssal_underlord_firestorm'){
   const {areas,errors}=cells[i],z=areas[0];
   if(errors.length)return errors[0];
   if(!c[5]||!c[6])return '缺少行为实体';
   if(areas.length!==1||!z)return '多区域或缺区域';
   if(z[9]&4096)return '区域终局截断';
   if(!(z[9]&1)||!!(z[9]&32)!==!!c[7]||z[12].length<4)return '单位目标或波次';
   for(let j=0;j<z[12].length;j+=4){
    const [t,x,y,r]=z[12].slice(j,j+4);
    if(!scene(t).areas.some(a=>a.cast===i&&point(a.point,x,y)&&a.radius===r&&r>0))return '波次位置或尺寸';
   }
   return;
  }
 }
 return {area,channel,check};
}
module.exports={signatures,begin};
