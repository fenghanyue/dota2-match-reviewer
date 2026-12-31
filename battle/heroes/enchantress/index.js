register('enchantress',{"drawOrder":21},()=>{

 const overlay=(()=>{
 'use strict';
 // A Sproink arrow needs an attack flight and its own Impetus hit.
 const enchant='enchantress_enchant',hop='enchantress_bunny_hop',friends='enchantress_little_friends',impetus='enchantress_impetus';
 const skills=[enchant,hop,friends];
 const slow='modifier_enchantress_enchant_slow',swarm='modifier_enchantress_little_friends_aura';
 const recommendedStates=new Set([slow,swarm]);
 const timers=new Map([
  [slow,[enchant,'减速']],[swarm,[friends,'围攻']],['modifier_rooted_undispellable',[friends,'缠绕']],
 ]);
 const handle=h=>Number.isInteger(h)&&h>0&&h<16777215;
 const native=(skill,name)=>skills.includes(skill)&&skill.startsWith(name+'_');
 const timer=(skill,kind)=>timers.get(kind)?.[0]===skill;
 const specialState=s=>!s.stolen&&native(s.skill,Replay.key(s.actor))&&
  (timer(s.skill,s.kind)||[enchant,friends,hop].includes(s.skill));

 function create({data,b,statuses,cfg,castKey,Intervals,hero,known,own,visible,showCast,allowedKey,allowed,p,
                  millis,effects,last,worldPoint,stateAllowed,sourceKnown}){
  const names=data.heroNames;
  if(!names.includes('enchantress'))return null;
  const index=new Intervals(),casts=new Map(),nativeLinks=new Map();
  const motionCasts=new Set();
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
   if(immunity[s.target]?.length)
    s={...s,nonPiercingImmunity:immunity[s.target]};
   index.add('timer',s,start,stop,normal);
  };
  // A new serial or a refresh of the same serial starts its own interval.
  for(const r of b.links){
   const kind=cfg(r[2]),skill=cfg(r[8]),actor=names[r[3]],target=r[1];
   if(!names[target]||!native(skill,actor)||!timer(skill,kind)||!Number.isInteger(r[12])||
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

  for(const r of b.moves){
   const c=casts.get(r[2]);
   if(!c||castKey(c)!==hop||r[0]<c[0]||r[1]<=r[0]||r[1]-r[0]>3000||r[10]!==5||
      !worldPoint(r.slice(4,6))||!worldPoint(r.slice(6,8))||r[9]!==c[5]||!handle(r[9])||!(r[11]>0)||r[3]!==c[2]||r[3]<0)continue;
   motionCasts.add(r[2]);
   index.add('leg',r,r[0],r[1]+430);
  }
  // Only an actual Impetus damage packet associated with the airborne
  // attack is a Sproink hit. Geometric arrival alone can be a dodge.
  const arrows=new Map();
  for(const f of b.flights)if(f[5]===0&&f[15]===4&&cfg(f[2])===impetus&&castKey(casts.get(f[6]))===hop)
   arrows.set([f[6],f[8],f[1]].join(':'),f);
  for(const h of b.hits){
   const c=casts.get(h[13]);
   if(castKey(c)!==hop||cfg(h[1])!==impetus||h[2]!==c[2]||!names[h[3]]||!(h[9]>0)||h[12]&(1|32|128))continue;
   const f=arrows.get([h[13],h[8],h[0]].join(':'));
   if(f&&f[7]===c[5]&&f[3]===c[2]&&f[4]===h[3]&&f[0]>=c[0]&&f[0]<h[0]&&worldPoint(h.slice(5,7)))
    index.add('arrow',h,h[0],h[0]+420,f);
  }
  function at(out,t,side){
   out.casts=out.casts.filter(q=>{
    const c=casts.get(q.cast);
    if(!c)return true;
    if(q.key===enchant&&c[3]<0&&p.skillMode==='default'&&!p.overrides['skill:'+enchant])return false;
    if(motionCasts.has(q.cast))q.aim=null;
    return true;
   });
   for(const {kind,row:r,from,end,extra} of index.at(t)){
    if(kind==='timer'){
     const {skill:key,target}=r;
     if(!p.layers.states||!allowedKey(key)||!allowed(p,'state',r.kind,r.flags)||!hero(target,t,side)||
        !stateAllowed(r,side,t))continue;
     const reveal=sourceKnown(r,side,t);
     if(!reveal&&(!own(target,side)||![slow,'modifier_rooted_undispellable'].includes(r.kind)))continue;
     const label=timers.get(r.kind)[1],id=target+':'+key+':'+r.kind;
     if(!(out.skillTimers.get(id)?.from>from))out.skillTimers.set(id,{key:reveal?key:null,target,from,label,caption:true,
      remaining:extra<=0?0:Math.max(1,extra-(t-from))});
    }else if(kind==='leg'){
     const c=casts.get(r[2]),key=castKey(c),target=r[3],ended=t>=r[1];
     if(!p.layers.flights||!allowedKey(key)||!showCast(c,side,t)||!known(c[2],from,side))continue;
     if(!known(target,from,side)||!known(target,t,side)||
         ended&&(!known(target,r[1],side)||!own(target,side)&&!visible(r[8],side)))continue;
     const dest=ended?r.slice(6,8):hero(target,t,side);
     if(!dest||!worldPoint(dest))continue;
     out.moves.push({key,cast:r[2],actor:target,handle:r[9],origin:r.slice(4,6),dest,ended,arc:r[10],
      ally:data.teams[c[2]]===data.teams[target],fade:ended?(t-r[1])/(end-r[1]):0});
    }else if(kind==='arrow'){
     const c=casts.get(r[13]),target=r[3];
     if(!p.layers.flights||!allowedKey(hop)||!showCast(c,side,t)||!known(r[2],from,side)||
        !known(target,from,side)||!known(target,t,side)||!visible(r[4],side)||
        !own(target,side)&&(!visible(extra[14],side)||!known(target,extra[0],side)))continue;
     out.hits=out.hits.filter(h=>h.key!==impetus||h.at!==from||h.target!==target);
     out.hits.push({key:hop,actor:r[2],target,at:from,point:r.slice(5,7),phase:(t-from)/(end-from),amount:r[9]});
    }
   }
  }
  return {at};
 }

 function draw({scene,ctx,path,circle,px,size,arrow}){
  for(const m of scene.moves)if(m.arc===5){
   const a=px(m.origin),b=px(m.dest),dist=Math.hypot(b[0]-a[0],b[1]-a[1]);
   const ink='#90ffc0';
   ctx.save();ctx.globalAlpha=1-.75*m.fade;
   if(dist>2){
    const gap=Math.min(.42,(size*.53+2)/dist);
    const tip=b.map((v,i)=>v+(a[i]-v)*gap);
    path([a,b],'#191628cf',4.3);
    arrow(a,tip,ink,2.2,false);
    circle(...a,3,ink,'#191628',1.2);
   }
   if(m.ended)circle(...b,size/2+3,ink+'24',ink,1.7);
   ctx.restore();
  }
 }
 return {skills,recommendedStates,specialState,create,draw};
 })();
 const recommended=new Set(["enchantress_bunny_hop","enchantress_enchant","enchantress_little_friends"]);
 function defaultSkill(k,mode,stolen){
  if(mode==='ultimate')return BattleCatalog.ultimates.has(k);
  if(stolen===true)return true;
  return recommended.has(k)||BattleCatalog.recommended.has(k);
 }
 const defaultState=k=>["modifier_enchantress_enchant_slow","modifier_enchantress_little_friends_aura"].includes(k);
 return {...overlay, defaultSkill, defaultState};
});
