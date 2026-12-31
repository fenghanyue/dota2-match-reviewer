register('enigma',{"drawOrder":22,"groupControl":{"modifier_enigma_black_hole_pull":"enigma_black_hole"}},()=>{

 const overlay=(()=>{
 'use strict';
 // The inner disable and the outer pull have separate clocks.
 const malefice='enigma_malefice',pulse='enigma_midnight_pulse',hole='enigma_black_hole';
 const skills=[malefice,pulse,hole];
 const stun='modifier_stunned',pull='modifier_enigma_black_hole_pull',outer=pull+'_scepter',curse='modifier_enigma_malefice';
 const recommendedStates=new Set([curse,outer]);
 const timers=new Map([
  [curse,[malefice,'憎恶']],[outer,[hole,'牵引']]
 ]);
 const handle=h=>Number.isInteger(h)&&h>0&&h<16777215;
 const native=(skill,name)=>skills.includes(skill)&&skill.startsWith(name+'_');
 const timer=(skill,kind)=>kind===stun?skill===malefice:timers.get(kind)?.[0]===skill;
 const specialState=s=>!s.stolen&&native(s.skill,Replay.key(s.actor))&&
  (timer(s.skill,s.kind)||[pulse].includes(s.skill));

 function create({data,b,statuses,cfg,castKey,Intervals,hero,known,own,visible,showCast,allowedKey,allowed,p,
                  millis,effects,last,worldPoint,stateAllowed,sourceKnown}){
  const names=data.heroNames;
  if(!names.includes('enigma'))return null;
  const index=new Intervals(),casts=new Map(),nativeLinks=new Map();
  const owned=c=>c&&!(c[10]&33)&&native(castKey(c),names[c[2]]);
  for(const [i,c] of b.casts.entries())if(owned(c))casts.set(i,c);
  for(const [kind,[key,label]] of timers)if(!effects.has(kind))
   effects.set(kind,[label,key,false]);

  const immunity=recordedDebuffImmunity(b);
  const addState=(s,start,stop,normal)=>{
   if(stop<=start)return;
   const life=b.life[s.target];
   for(let i=Math.max(0,last(life,start));i<life.length&&life[i]<stop;i+=2)
    if(!life[i+1]){stop=life[i];break}
   if(s.kind!==outer&&immunity[s.target]?.length)
    s={...s,nonPiercingImmunity:immunity[s.target]};
   index.add('timer',s,start,stop,normal);
  };
  // A new serial or a refresh of the same serial starts its own interval.
  // In particular, the final Malefice stun can outlive Malefice itself.
  for(const r of b.links){
   const kind=cfg(r[2]),skill=cfg(r[8]),actor=names[r[3]],target=r[1];
   if(!names[target]||!native(skill,actor)||!timer(skill,kind)||kind===outer||!Number.isInteger(r[12])||
      !(r[10]>0&&r[10]<=60000)||![r[6],r[7],r[11]].every(handle)||!(r[5]>0))continue;
   const start=r[0],stop=r[9]===-1?start+r[10]:r[9];
   if(stop<=start)continue;
   const id=[skill,kind,target].join(':');
   if(!nativeLinks.has(id))nativeLinks.set(id,[]);
   nativeLinks.get(id).push(start);
   addState({kind,skill,actor,target,from:start/1000,mask:r[12]},start,stop,r[10]);
  }
  for(const list of statuses)for(const s of list){
   if(!specialState(s)||!timer(s.skill,s.kind))continue;
   const start=millis(s.from),stop=millis(s.end);
   // A partial export can have a precise link for one stun and only
   // a combat log entry for the next one on the same hero.
   if(nativeLinks.get([s.skill,s.kind,s.target].join(':'))?.some(t=>Math.abs(t-start)<=70))continue;
   addState(s,start,stop,Number.isFinite(s.expectedEnd)?millis(s.expectedEnd)-start:0);
  }

  // A cast and an immediate interrupt can fit between adjacent entity
  // snapshots. Require a pull applied AND removed in the same combat tick
  // plus an observed disable on Enigma. Never manufacture a four-second pit.
  const held=new Set(b.channels.map(r=>r[2])),interrupted=new Set();
  for(const r of b.regions)if(castKey(casts.get(r[2]))===hole)held.add(r[2]);
  for(const [id,c] of casts)if(castKey(c)===hole&&!held.has(id)){
   const packet=(data.events||[]).filter(e=>e[0]===c[8]&&millis(e[1])===c[0]);
   const contact=packet.some(e=>e[2]==='modifier_add'&&e[3]==='enigma'&&e[5]===pull&&
    packet.some(q=>q[2]==='modifier_remove'&&q[3]===e[3]&&q[4]===e[4]&&q[5]===pull));
   if(contact&&packet.some(e=>e[2]==='modifier_add'&&e[4]==='enigma'&&
       (e[5]===stun||e[5]==='modifier_tidehunter_ravage'||(e[12]&4))))
    interrupted.add(id);
  }
  function at(out,t,side){
   for(const q of out.casts)if(interrupted.has(q.cast))q.interrupted=true;
   for(const ch of out.channels)if(ch.key===hole&&casts.has(ch.cast))ch.bar=true;
   for(const z of out.areas){
    const c=casts.get(z.cast);
    if(!c)continue;
    if(z.key===hole&&(c[10]&2))z.pullRadius=1000;
    if(z.key===pulse&&z.normal>0)z.remaining=Math.max(0,z.from+z.normal-t);
   }
   for(const {kind,row:r,from,end,extra} of index.at(t)){
    if(kind==='timer'){
     const {skill:key,target}=r;
     if(!p.layers.states||!allowedKey(key)||!allowed(p,'state',r.kind,r.flags)||!hero(target,t,side)||
        !stateAllowed(r,side,t))continue;
     const reveal=sourceKnown(r,side,t);
     if(!reveal&&(!own(target,side)||r.kind!==stun))continue;
     if(r.kind===outer){
      const point=hero(target,t,side);
      if(!out.areas.some(z=>z.pullRadius&&z.key===hole&&Math.hypot(point[0]-z.point[0],point[1]-z.point[1])>z.radius)||
         out.badges.get(target)?.some(m=>m.key===pull))continue;
     }
     const label=r.kind===stun?'眩晕':timers.get(r.kind)[1],id=target+':'+key+':'+r.kind;
     if(!(out.skillTimers.get(id)?.from>from))out.skillTimers.set(id,{key:reveal?key:null,target,from,label,caption:true,
      remaining:r.kind===outer||extra<=0?0:Math.max(1,extra-(t-from))});
    }
   }
  }
  return {at};
 }

 function draw({scene,circle,px,unit,art,label,inView,zoom}){
  for(const z of scene.areas){
   if(!z.pullRadius&&!(z.key===pulse&&z.remaining!=null))continue;
   const [x,y]=px(z.point),radius=(z.pullRadius||z.radius)*unit;
   if(!inView([x,y],radius+6))continue;
   if(z.pullRadius){
    circle(x,y,radius,'#af88ff0a','#c2a0f8bb',1.4,[5,5]);
    if(zoom>=2&&![...scene.skillTimers.values()].some(m=>m.key===hole&&m.label==='牵引'))
     label(hole,[x+radius*.77,y+radius*.64],5,.6,'','牵引','#ddc5ff');
   }else if(z.key===pulse){
    circle(x,y,radius,'#a779ff1a','#bb94ff',1.6,[7,4]);
    const clock=z.remaining>0?' '+(Math.max(100,z.remaining)/1000).toFixed(1)+'秒':'';
    label(pulse,[x+radius*.71,y-radius*.7],4,-.7,art(pulse),(zoom>=2?'午夜凋零':'')+clock,'#d5c0ff',z.cast);
   }
  }
 }
 return {skills,recommendedStates,specialState,create,draw};
 })();
 const recommended=new Set(["enigma_black_hole","enigma_malefice","enigma_midnight_pulse"]);
 function defaultSkill(k,mode,stolen){
  if(mode==='ultimate')return BattleCatalog.ultimates.has(k);
  if(stolen===true)return true;
  return recommended.has(k)||BattleCatalog.recommended.has(k);
 }
 function stateCategory(k,flags){
  if(k==="modifier_enigma_black_hole_pull")return 'control';
 }
 const defaultState=k=>["modifier_enigma_black_hole_pull_scepter","modifier_enigma_malefice"].includes(k);
 return {...overlay, defaultSkill, stateCategory, defaultState};
});
