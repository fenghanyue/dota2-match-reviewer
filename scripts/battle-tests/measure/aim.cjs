'use strict';
// A queued order is a candidate. Its point can differ from the final
// direction, and a point cast can subsequently acquire a unit in the log.
function recordAim(d,group,{aimRows,meta},rules){
 const b=d.battle,rows=new Map();
 for(const [i,c] of b.casts.entries()){
  const k=b.names[c[1]],dual=(Number(meta[k]?.[0])&24)===24;
  const owner=rules.forKey(k);
  if(!dual&&!owner?.measureAim?.(k))continue;
  if(!rows.has(k))rows.set(k,{dual,total:0,point:0,unit:0,hero:0,other:0,pointLog:0,single:0,triple:0,
   pointFan:0,unitFan:0,fan:0,deviation:0});
  const s=rows.get(k);
  s.total++;
  if(c[11]===5){
   s.point++;
   if(c[16]>0&&(c[16]&1))s.pointLog++;
  }else if(c[11]===6){
   s.unit++;
   if(c[16]>0&&(c[16]&3)===3&&c[7]>0)s[c[3]>=0?'hero':'other']++;
  }
  owner?.aim?.(k,i,c,s);
 }
 for(const [k,s] of [...rows].sort(([a],[b])=>a<b?-1:a>b?1:0)){
  aimRows.push([d.id,group,k,s.dual?'单位或点地':'点地',s.total,s.point,s.unit,s.total-s.point-s.unit,
   s.hero,s.other,s.unit-s.hero-s.other,s.pointLog,s.single,s.triple,s.pointFan,s.unitFan,s.fan,
   s.triple?s.deviation.toFixed(6):'']);
 }
}
module.exports={recordAim};
