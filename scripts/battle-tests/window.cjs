'use strict';
const assert=require('node:assert/strict');
function windowOf(d,start,end,key,rule,carry){
 const b=d.battle,occurs=ms=>ms>=start&&ms<=end,overlaps=r=>r[0]<=end&&r[1]>=start;
 const pick=b.casts.map((c,i)=>b.names[c[1]]===key&&occurs(c[0])?i:-1).filter(i=>i>=0);
 const selected=(b.actions||[]).filter(a=>occurs(a[0])&&b.names[a[1]]===key);
 const innate=rule.includeInnate?.(key)?(b.innates||[]).filter(x=>b.names[x[5]]===key&&overlaps(x)):[];
 assert.ok(pick.length||selected.length||innate.length,d.id+' missing cast, action or innate '+key);
 const names=[],remap=i=>{
  if(i==null||i<0)return i;
  assert.ok(b.names[i]);
  if(!names.includes(b.names[i]))names.push(b.names[i]);
  return names.indexOf(b.names[i]);
 };
 const row=(original,...pairs)=>{
  const copy=original.slice();
  for(const [index,value] of pairs)if(index<copy.length)copy[index]=value;
  return copy;
 };
 const casts=pick.map(i=>row(b.casts[i],[1,remap(b.casts[i][1])],[23,remap(b.casts[i][23])]));
 const actions=selected.map(a=>row(a,[1,remap(a[1])]));
 const children=kind=>b[kind].filter(r=>pick.includes(r[2])).map(r=>row(r,[2,pick.indexOf(r[2])],[25,remap(r[25])]));
 // A moving unit may outlive the small test. Keep only updates in
 // its observation window while preserving the real end time.
 const regions=children('regions');
 for(const z of regions)if(z[9]&16){
  const last=z[11].findIndex((t,j)=>j%4===0&&t>end);
  if(last>=0)z[11]=z[11].slice(0,last);
 }
 const flights=b.flights.filter(f=>pick.includes(f[6])&&overlaps(f)).map(f=>row(f,[2,remap(f[2])],[6,pick.indexOf(f[6])]));
 const hits=b.hits.filter(h=>occurs(h[0])&&b.names[h[1]]===key).map(h=>row(h,[1,remap(h[1])],[13,pick.indexOf(h[13])]));
 const links=b.links.filter(l=>occurs(l[0])&&b.names[l[8]]===key).map(l=>row(l,[2,remap(l[2])],[8,remap(l[8])]));
 const events=d.events.filter(e=>occurs(Math.round(e[1]*1000))&&e[2].startsWith('modifier_')&&
  (e[9]===key||carry.has(e[5])||rule.include?.(e,key)));
 const life=b.life.map(a=>{
  let i=0;
  while(i+2<a.length&&a[i+2]<=start)i+=2;
  let j=i;
  while(j<a.length&&a[j]<=end)j+=2;
  return a.slice(i,j);
 });
 const frames=[];
 let last=null;
 for(const [tick,t,units] of d.frames){
  if(t*1000>end)break;
  const f=[tick,t,units.map(a=>a?[...a.slice(0,8),[]]:null),[]];
  if(t*1000<=start)last=f;
  else if(!frames.length||f[2].some((r,j)=>r?.[7]!==frames.at(-1)[2][j]?.[7]))frames.push(f);
 }
 if(last)frames.unshift(last);
 return {id:d.id,mapBuild:d.mapBuild,teams:d.teams,heroNames:d.heroNames,duration:d.duration,scores:[0,0],
  events,frames,battle:{version:1,names,casts,actions,regions,channels:children('channels'),
   ...(innate.length?{innates:innate.map(a=>row(a,[5,remap(a[5])],[6,remap(a[6])]))}:{}),
   moves:children('moves'),flights,links,hits,life,paths:life.map(()=>[]),globals:[],shields:[]}};
}
module.exports={windowOf};
