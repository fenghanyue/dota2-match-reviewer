// Jump legs and ground impacts have independent clocks. For controls, the
// advertised duration drives the clock and the actual removal ends the cue.
const BattleMarciEnchantressEnigma=(()=>{
 'use strict';
 const dispose='marci_grapple',rebound='marci_companion_run',guard='marci_bodyguard',unleash='marci_unleash',
  enchant='enchantress_enchant',hop='enchantress_bunny_hop',friends='enchantress_little_friends',impetus='enchantress_impetus',
  malefice='enigma_malefice',pulse='enigma_midnight_pulse',hole='enigma_black_hole';
 const skills=[dispose,rebound,guard,unleash,enchant,hop,friends,malefice,pulse,hole];
 const stun='modifier_stunned',pull='modifier_enigma_black_hole_pull',outer=pull+'_scepter',
  slow='modifier_enchantress_enchant_slow',swarm='modifier_enchantress_little_friends_aura',curse='modifier_enigma_malefice';
 const recommendedStates=new Set([slow,swarm,curse,outer]);
 const timers=new Map([
  ['modifier_marci_unleash',[unleash,'怒拳破']],
  ['modifier_marci_unleash_pulse_silence',[unleash,'沉默']],
  [slow,[enchant,'减速']],[swarm,[friends,'围攻']],['modifier_rooted_undispellable',[friends,'缠绕']],
  [curse,[malefice,'憎恶']],[outer,[hole,'牵引']]
 ]);
 const handle=h=>Number.isInteger(h)&&h>0&&h<16777215;
 const native=(skill,name)=>skills.includes(skill)&&skill.startsWith(name+'_');
 const timer=(skill,kind)=>kind===stun?skill===rebound||skill===malefice:timers.get(kind)?.[0]===skill;
 const specialState=s=>!s.stolen&&native(s.skill,Replay.key(s.actor))&&
  (timer(s.skill,s.kind)||[dispose,rebound,guard,unleash,enchant,friends,hop,pulse].includes(s.skill));

 function create({data,b,statuses,cfg,castKey,Intervals,hero,known,own,visible,showCast,allowedKey,allowed,p,
                  millis,effects,last,worldPoint,stateAllowed,sourceKnown}){
  const names=data.heroNames;
  if(!names.some(n=>['marci','enchantress','enigma'].includes(n)))return null;
  const index=new Intervals(),casts=new Map(),tracks=new Map(),nativeLinks=new Map(),motionCasts=new Set();
  const owned=c=>c&&!(c[10]&33)&&native(castKey(c),names[c[2]]);
  for(const [i,c] of b.casts.entries())if(owned(c))casts.set(i,c);
  for(const [kind,[key,label]] of timers)if(names.includes(key.split('_')[0])&&!effects.has(kind))
   effects.set(kind,[label,key,kind==='modifier_marci_unleash']);

  const immunity=recordedDebuffImmunity(b);
  const addState=(s,start,stop,normal)=>{
   if(stop<=start)return;
   const life=b.life[s.target];
   for(let i=Math.max(0,last(life,start));i<life.length&&life[i]<stop;i+=2)
    if(!life[i+1]){stop=life[i];break}
   if(s.kind!==outer&&s.kind!=='modifier_marci_unleash'&&immunity[s.target]?.length)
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

  for(const r of b.regions){
   const key=castKey(casts.get(r[2]));
   if((key===dispose||key===rebound)&&r[13]===3&&r[6]===0&&(r[9]&9)===9)
    tracks.set(r[15],r);
  }
  for(const r of b.moves){
   const c=casts.get(r[2]),key=castKey(c),stage=r[10],target=r[3];
   if(!c||![dispose,rebound,hop].includes(key)||r[0]<c[0]||r[1]<=r[0]||r[1]-r[0]>3000||
      !worldPoint(r.slice(4,6))||!worldPoint(r.slice(6,8))||!handle(r[9])||!(r[11]>0))continue;
   if(!(key===dispose?stage===1:key===hop?stage===5:[2,3,4].includes(stage)))continue;
   const other=stage===1||stage===4;
   if(other?(r[9]===c[5]||handle(c[7])&&r[9]!==c[7]||c[3]!==target):target!==c[2]||r[9]!==c[5])continue;
   const track=tracks.get(r[11]);
   if(target<0&&(!track||track[3]!==r[9]||track[2]!==r[2]||track[0]!==r[0]||track[1]!==r[1]))continue;
   motionCasts.add(r[2]);
   index.add('leg',r,r[0],r[1]+(stage===2?580:430),track);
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
   // Keep ordinary attacks in their existing optional layer. The jump's
   // two legs replace only the native Rebound tracking projectile.
   out.flights=out.flights.filter(f=>f.key!==rebound||!motionCasts.has(f.cast));
   out.areas=out.areas.filter(z=>!casts.has(z.cast)||z.key!==dispose&&z.key!==rebound||z.impact);
   out.casts=out.casts.filter(q=>{
    const c=casts.get(q.cast);
    if(!c)return true;
    if(q.key===enchant&&c[3]<0&&p.skillMode==='default'&&!p.overrides['skill:'+enchant])return false;
    if(q.key===guard&&q.aim&&names[c[3]]&&hero(c[3],t,side))q.guardTarget=c[3];
    if(interrupted.has(q.cast))q.interrupted=true;
    if(motionCasts.has(q.cast))q.aim=null;
    return true;
   });
   for(const ch of out.channels)if(ch.key===hole&&casts.has(ch.cast))ch.bar=true;
   for(const z of out.areas){
    const c=casts.get(z.cast);
    if(!c)continue;
    if(z.impact&&[dispose,rebound,unleash].includes(z.key))z.marciImpact=true;
    if(z.key===hole&&(c[10]&2))z.pullRadius=1000;
    if(z.key===pulse&&z.normal>0)z.remaining=Math.max(0,z.from+z.normal-t);
   }
   for(const {kind,row:r,from,end,extra} of index.at(t)){
    if(kind==='timer'){
     const {skill:key,target}=r;
     if(!p.layers.states||!allowedKey(key)||!allowed(p,'state',r.kind,r.flags)||!hero(target,t,side)||
        !stateAllowed(r,side,t))continue;
     const reveal=sourceKnown(r,side,t);
     if(!reveal&&(!own(target,side)||![stun,slow,'modifier_rooted_undispellable','modifier_marci_unleash_pulse_silence'].includes(r.kind)))continue;
     if(r.kind===outer){
      const point=hero(target,t,side);
      if(!out.areas.some(z=>z.pullRadius&&z.key===hole&&Math.hypot(point[0]-z.point[0],point[1]-z.point[1])>z.radius)||
         out.badges.get(target)?.some(m=>m.key===pull))continue;
     }
     const label=r.kind===stun?'眩晕':timers.get(r.kind)[1],id=target+':'+key+':'+r.kind;
     if(!(out.skillTimers.get(id)?.from>from))out.skillTimers.set(id,{key:reveal?key:null,target,from,label,caption:true,
      remaining:r.kind===outer||extra<=0?0:Math.max(1,extra-(t-from))});
    }else if(kind==='leg'){
     const c=casts.get(r[2]),key=castKey(c),target=r[3],ended=t>=r[1];
     if(!p.layers.flights||!allowedKey(key)||!showCast(c,side,t)||!known(c[2],from,side))continue;
     let dest;
     if(target>=0){
      if(!known(target,from,side)||!known(target,t,side)||
         ended&&(!known(target,r[1],side)||!own(target,side)&&!visible(r[8],side)))continue;
      dest=ended?r.slice(6,8):hero(target,t,side);
     }else{
      if(!own(c[2],side))continue;
      const j=last(extra[11],t,4);
      dest=ended?r.slice(6,8):j<0?r.slice(4,6):extra[11].slice(j+1,j+3);
     }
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

 function draw({scene,points,ctx,path,circle,px,unit,size,art,label,inView,arrow,zoom}){
  for(const c of scene.casts)if(c.guardTarget!=null){
   const pin=points.find(p=>p.i===c.guardTarget);
   if(pin)circle(pin.u,pin.v,size/2+4,'#72ffd720','#72ffd7',2.4);
  }
  for(const z of scene.areas){
   if(!z.marciImpact&&!z.pullRadius&&!(z.key===pulse&&z.remaining!=null))continue;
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
   }else{
    const ink=z.key===unleash?'#ff9960':z.key===dispose?'#ffc66e':'#76ecff';
    ctx.save();ctx.globalAlpha=1-z.phase*.78;
    circle(x,y,radius,ink+'20',ink,2);
    circle(x,y,radius*(.42+.58*z.phase),null,ink,1.4);
    ctx.restore();
    if(zoom>=2&&z.key===unleash)label(z.key,[x-radius*.75,y-radius*.66],4,-2.4,art(z.key),'脉冲',ink);
   }
  }
  for(const m of scene.moves)if(m.arc){
   const a=px(m.origin),b=px(m.dest),dist=Math.hypot(b[0]-a[0],b[1]-a[1]);
   const ink=m.arc===5?'#90ffc0':m.arc===4||m.arc===1&&m.ally?'#9cffd5':m.arc===1?'#ffc66e':m.arc===2?'#f8eeb6':'#76ecff';
   ctx.save();ctx.globalAlpha=1-.75*m.fade;
   if(dist>2){
    const gap=m.actor<0?0:Math.min(.42,(size*.53+2)/dist);
    const tip=b.map((v,i)=>v+(a[i]-v)*gap);
    path([a,b],'#191628cf',4.3);
    arrow(a,tip,ink,2.2,m.arc===2||m.arc===4);
    circle(...a,3,ink,'#191628',1.2);
   }
   if(m.actor<0||m.arc===5&&m.ended)circle(...b,m.actor<0?4:size/2+3,ink+'24',ink,1.7);
   if(m.arc===1&&m.actor>=0&&!m.ended){
    // The renderer separates overlapping portraits. Mark the actual
    // portrait as well as the world-space path under the throw.
    const pin=points.find(p=>p.i===m.actor);
    if(pin){
     const r=size/2+4;
     circle(pin.u,pin.v,r,null,ink,2.3);
     path([[pin.u-5,pin.v-r-2],[pin.u,pin.v-r-6],[pin.u+5,pin.v-r-2]],ink,2.2);
    }
   }
   ctx.restore();
   if(zoom>=2&&m.arc===4)label(rebound,b,2,1.15,'','同行',ink);
   if(zoom>=2&&m.arc===2&&m.ended&&scene.moves.some(v=>v.cast===m.cast&&v.arc===3))
    label(rebound,b,3,-1.9,'','借力',ink);
  }
 }
 return {skills,recommendedStates,specialState,create,draw};
})();
