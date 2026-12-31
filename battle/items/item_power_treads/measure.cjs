'use strict';
const statNames=['力量','智力','敏捷'];
function begin({d,b,inc,get,group,id,switches}){
 function observations(){
  // One row per switch, including clones, rapid repeats, inventory
  // changes, level-ups and deaths. Never search for a frame with a
  // convenient delta: choose both neighbours by packet tick alone.
  const treadCasts=b.casts.filter(c=>b.names[c[1]]==='item_power_treads');
  const repeated=new Map(),lastSwitch=new Map();
  for(const c of treadCasts){
   const old=lastSwitch.get(c[6]);
   if(old&&c[6]>0&&c[8]-old[8]<20){
    repeated.set(old,true);repeated.set(c,true);
   }
   lastSwitch.set(c[6],c);
  }
  const beforeTick=t=>{
   let lo=0,hi=d.frames.length;
   while(lo<hi){
    const m=(lo+hi)>>>1;
    if(d.frames[m][0]<t)lo=m+1;
    else hi=m;
   }
   return lo-1;
  };
  lastSwitch.clear();
  for(const c of treadCasts){
   const j=c[2],tick=c[8],t=c[0]/1000,s=get('item_power_treads',t);
   const x=d.frames[beforeTick(tick)],y=d.frames[beforeTick(tick+2)+1];
   const before=x?.[2]?.[j],after=y?.[2]?.[j];
   const prev=lastSwitch.get(c[6]);
   const rotation=prev&&c[6]>0?((prev[20]+1)%3===c[20]?'顺序一致':'顺序待查'):'首次';
   lastSwitch.set(c[6],c);
   let reason='',hp='',mp='';
   if(j<0)reason='非选中主体';
   else if(repeated.has(c))reason='相邻切换不足20帧';
   else if(!before||!after)reason='缺相邻帧';
   else if(before[2]<=0||after[2]<=0)reason='经过死亡';
   else if(before[6]!==after[6])reason='等级变化';
   else if([8,19].some(field=>String(before[field])!==String(after[field])))reason='装备变化';
   else{
    hp=after[3]-before[3];mp=Math.round(after[5]-before[5]);
    const expected=[[200,0],[-200,120],[0,-120]][c[20]];
    const match=!!expected&&hp===expected[0]&&mp===expected[1];
    if(match)inc(s,'statCheck'+c[20]);
    else inc(s,'statDrift');
    reason=match?'一致':'待查';
   }
   if(rotation==='顺序待查')inc(s,'rotationDrift');
   switches.push([id,group,d.heroNames[j]||b.names[c[23]],c[0],statNames[c[20]]||'未知',hp,mp,reason,rotation,
    x?.[0],tick,y?.[0],c[6]]);
  }
 }
 return {observations,attribute:value=>statNames[value]||value};
}
function assessment(s){
 if(s.paired>0&&s.instances===s.locatedCasts&&s.instances===s.attribute&&s.instances===s.abilityEntity&&
    !s.unknownActor&&s.statCheck0&&s.statCheck1&&s.statCheck2&&!s.statDrift&&!s.rotationDrift)
  return [0,'逐次读取物品实体，三种属性均有独立血蓝上限对照'];
}
function drift(s,follow){
  if(s.statDrift)follow.push('血蓝变化待查');
  if(s.rotationDrift)follow.push('属性切换次序待查');
}
module.exports={begin,assessment,drift};
