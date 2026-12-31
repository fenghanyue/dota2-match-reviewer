'use strict';
function begin({b}){
 const lion='lion_impale',lines=new Map();
 for(const f of b.flights)if(f[5]===2&&b.names[f[2]]===lion&&f[6]>=0){
  if(!lines.has(f[6]))lines.set(f[6],[]);
  lines.get(f[6]).push(f);
 }
 function aim(k,i,c,s){
  if(k!==lion)return;
  const paths=lines.get(i)||[];
  if(paths.length===1)s.single++;
  if(paths.length!==3)return;
  s.triple++;
  if(c[11]===5)s.pointFan++;
  if(c[11]===6)s.unitFan++;
  const [p]=paths;
  if(new Set(paths.map(f=>f[9])).size!==3||
     !paths.every(f=>f[7]===c[5]&&f[0]===p[0]&&f[1]===p[1]&&f[10]===p[10]&&f[11]===p[11]&&
     f[16]>0&&f[16]===p[16]&&Math.abs(Math.hypot(f[12],f[13])-2800)<.5))return;
  // Include the gap across -180/180 degrees, then discard the largest gap.
  const [a,x,z]=paths.map(f=>Math.atan2(f[13],f[12])*180/Math.PI).sort((a,b)=>a-b);
  const gaps=[x-a,z-x,360+a-z].sort((a,b)=>a-b);
  const error=Math.max(Math.abs(gaps[0]-15),Math.abs(gaps[1]-15));
  s.deviation=Math.max(s.deviation,error);
  if(error<.01)s.fan++;
 }
 return {aim};
}
module.exports={begin};
