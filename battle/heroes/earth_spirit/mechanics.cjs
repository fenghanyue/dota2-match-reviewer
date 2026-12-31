'use strict';
const signatures={
 earth_spirit_stone_caller:'生成单位名、句柄、位置与独立区间'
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
  const {areas,errors}=cells[i],z=areas[0];
  if(errors.length)return errors[0];
  if(!c[5]||!c[6])return '缺少行为实体';
  const units=areas.filter(z=>z[9]&16);
  if(!units.length||units.length!==1)return '召唤物数量';
  if(new Set(units.map(z=>z[3])).size!==units.length)return '重复召唤物句柄';
  let clipped=false;
  for(const u of units){
   const type=b.names[u[25]];
   if(!(u[9]&1)||!(u[3]>0)||!["earth_spirit_stone"].some(v=>type==='npc_dota_'+v))return '单位类型或实体';
   if(u[9]&4096)clipped=true;
   const t=Math.max(u[0],u[14]);
   const visible=ms=>scene(ms).areas.find(a=>a.cast===i&&a.owner===u[3]&&a.unitKey===type);
   if(!visible(t)||visible(t-1)||visible(u[1]))return '单位时段';
   const changes=u[11];
   if(changes.length){
    const j=changes.length-4,at=changes[j];
    if(at>=t&&at<u[1]&&!point(visible(at)?.point,changes[j+1],changes[j+2]))return '单位轨迹';
   }else if(!point(visible(t).point,u[4],u[5]))return '单位坐标';
  }
  if(clipped)return '单位终局截断';
  return;
 }
 return {area,move,check};
}
module.exports={signatures,begin};
