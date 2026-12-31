'use strict';
const signatures={
 faceless_void_chronosphere:'区域、来源与存活受控者'
};
function begin({d,b,index,cells,scene,fail,point,add}){
 const links=new Map();
 for(const l of b.links){
  if(b.names[l[8]]==='faceless_void_chronosphere'&&b.names[l[2]]==='modifier_faceless_void_chronosphere_freeze')add(links,'faceless_void_chronosphere/'+l[4],l);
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
  const {areas,errors}=cells[i],z=areas[0];
  if(errors.length)return errors[0];
  if(!c[5]||!c[6])return '缺少行为实体';
  if(areas.length!==1||!z)return '多区域或缺区域';
  if(z[9]&4096)return '区域终局截断';
  const center=z[19]>=0&&z[19]<1000;
  if((z[9]&7)!==7||!center||z[20]<=0||Math.abs(z[20]-z[21])>.05)return '中心或尺寸交叉';
  const t=z[18],x=scene(t).areas.find(v=>v.cast===i&&v.owner===z[3]);
  if(!x||x.radius!==z[6]||!point(x.point,z[4],z[5]))return '实测尺寸生效点';
  const ls=(links.get(k+'/'+z[3])||[]).filter(l=>l[7]===c[5]&&l[0]+70>=z[0]&&l[0]<z[1]);
  for(const l of ls){
   if(l[9]<0)return '缺少独立移除';
   const t=Math.floor((Math.max(l[0],z[0])+Math.min(l[9],z[1]))/2);
   if(!index.alive(l[1],t)||t>=l[9])continue;
   if(!scene(t).badges.get(l[1])?.some(x=>x.key==='modifier_faceless_void_chronosphere_freeze'))return '存活受控配对';
  }
 }
 return {area,move,check};
}
module.exports={signatures,begin};
