'use strict';
const signatures={
 enigma_demonic_conversion:'生成单位名、句柄、位置与独立区间',
 enigma_black_hole:'区域、来源与存活受控者'
};
function begin({d,b,index,cells,scene,fail,point,add}){
 const links=new Map();
 for(const l of b.links){
  if(b.names[l[8]]==='enigma_black_hole'&&b.names[l[2]]==='modifier_enigma_black_hole_pull')add(links,'enigma_black_hole/'+l[4],l);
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
 function channel(h,r){
  const i=h[2];
  const instant=h[0]===h[1]&&h[7]===-1;
  if(scene(h[0]).channels.some(x=>x.cast===i&&!!x.interrupted===instant)&&
     !scene(h[1]).channels.some(x=>x.cast===i&&!x.interrupted))r.counts[10]++;
  else{fail(r,h[0],'引导边界');cells[i].errors.push('引导边界')}
 }
 function check(i,c,k){
  if(k==='enigma_demonic_conversion'){
   const {areas,errors}=cells[i],z=areas[0];
   if(errors.length)return errors[0];
   if(!c[5]||!c[6])return '缺少行为实体';
   const units=areas.filter(z=>z[9]&16);
   if(!units.length)return '召唤物数量';
   if(new Set(units.map(z=>z[3])).size!==units.length)return '重复召唤物句柄';
   let clipped=false;
   for(const u of units){
    const type=b.names[u[25]];
    if(!(u[9]&1)||!(u[3]>0)||!["lesser_eidolon","eidolon","greater_eidolon","dire_eidolon","dire_eidolon2"].some(v=>type==='npc_dota_'+v))return '单位类型或实体';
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
  if(k==='enigma_black_hole'){
   const {areas,channels,errors}=cells[i],z=areas[0];
   if(errors.length)return errors[0];
   if(!c[5]||!c[6])return '缺少行为实体';
   if(areas.length!==1||!z)return '多区域或缺区域';
   if(z[9]&4096)return '区域终局截断';
   if(channels.length!==1||channels[0][1]!==z[1]||z[6]<=0)return '引导或半径';
   const ls=(links.get(k+'/'+z[3])||[]).filter(l=>l[7]===c[5]&&l[0]+70>=z[0]&&l[0]<z[1]);
   for(const l of ls){
    if(l[9]<0)return '缺少独立移除';
    const t=Math.floor((Math.max(l[0],z[0])+Math.min(l[9],z[1]))/2);
    if(!index.alive(l[1],t)||t>=l[9])continue;
    if(!scene(t).badges.get(l[1])?.some(x=>x.key==='modifier_enigma_black_hole_pull'))return '存活受控配对';
   }
  }
 }
 return {area,channel,check};
}
module.exports={signatures,begin};
