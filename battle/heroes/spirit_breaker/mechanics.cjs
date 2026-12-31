'use strict';
const signatures={
 spirit_breaker_charge_of_darkness:'自身状态、每段目标和连线起止'
};
function begin({b,cells,scene}){
 const segments=new Map();
 for(const r of b.connections||[]){
  if(!segments.has(r[2]))segments.set(r[2],[]);
  segments.get(r[2]).push(r);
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
 return {check};
}
module.exports={signatures,begin};
