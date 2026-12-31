register('clinkz',{"drawOrder":10},()=>{

// Skeleton Walk starts before native invisibility. Both kinds of archers
// have their own visibility history, independent of the summoner's.
 const overlay=(()=>{
 'use strict';
 const walk='clinkz_wind_walk',army='clinkz_burning_army',strafe='clinkz_strafe',
  barrage='clinkz_burning_barrage',archer='npc_dota_clinkz_skeleton_archer',state='modifier_'+walk;
 const skills=[walk,army,strafe,barrage];
 const handle=h=>Number.isInteger(h)&&h>0&&h<16777215;
 function create({data,b,cfg,castKey,Intervals,own,visible,showCast,allowedKey,allowed,p,millis,alive,effects,last,worldPoint}){
  const actor=data.heroNames.indexOf('clinkz');
  if(actor<0)return null;
  const index=new Intervals(),channels=new Map(),shots=new Map();
  const validPoint=a=>a.length===2&&worldPoint(a);
  const mine=r=>r.actor===actor&&r.key?.startsWith('clinkz_');
  effects.set(state,['骨隐步',walk,true]);
  const walks=new Map();
  for(const r of b.links){
   if(cfg(r[2])!==state||cfg(r[8])!==walk||r[1]!==actor||r[3]!==actor||r[6]!==r[7]||
      !handle(r[6])||!handle(r[11])||!Number.isInteger(r[13])||!(r[5]>0))continue;
   const end=r[9]<0?millis(data.duration)+1:r[9];
   if(end<=r[0]||r[13]<-2||r[13]>=0&&(r[13]<r[0]||r[13]>end))continue;
   const id=r[6]+':'+r[5];
   if(!walks.has(id))walks.set(id,new Map());
   walks.get(id).set(r[0],r);
   index.add('walk',r,r[0],end);
  }
  // Do not mark the end of a suppression segment as a new break.
  for(const parts of walks.values())for(const r of parts.values()){
   const end=r[9];
   if(end>=0&&!parts.has(end)&&(r[13]===-2||r[13]>=0&&r[13]<end))index.add('reveal',r,end,end+430);
  }
  // The short army thinker and old Strafe associations do not establish births.
  for(const r of b.regions){
   const c=b.casts[r[2]],key=castKey(c);
   if(c[2]!==actor||key!==walk&&key!==army||cfg(r[25])!==archer||(r[9]&25)!==25||
      !handle(r[3])||!(r[15]>0)||!validPoint(r.slice(4,6)))continue;
   // A summon can enter the world one packet before the ability log.
   // Respect its own clock and gate the spell identity separately.
   index.add('archer',r,Math.max(r[0],r[14]),r[1],key);
  }
  for(const r of b.channels){
   const c=b.casts[r[2]];
   if(c[2]===actor&&castKey(c)===barrage)channels.set(r[2],r);
  }
  for(const r of b.flights){
   if(r[3]!==actor||r[5]!==2||cfg(r[2])!==barrage)continue;
   const c=b.casts[r[6]];
   if(c?.[2]!==actor||c[5]!==r[7]||c[1]!==r[2]||!validPoint(r.slice(10,12))||
      !(r[16]>0&&r[16]<=32768)||!(Math.hypot(r[12],r[13])>0))continue;
   if(!shots.has(r[6]))shots.set(r[6],[]);
   shots.get(r[6]).push(r);
  }
  for(const group of shots.values())group.sort((a,b)=>a[0]-b[0]);
  const creeps=new Map();
  for(const r of b.hits){
   if(r[2]!==actor||cfg(r[1])!==barrage||r[3]!==-1||!handle(r[8])||!(r[12]&512)||
      !validPoint(r.slice(5,7)))continue;
   creeps.set(r[8],null);
   index.add('unitHit',r,r[0],r[0]+310);
  }
  if(creeps.size)for(const r of data.creeps?.tracks||[])if(creeps.has(r[0])){
   if(!creeps.get(r[0]))creeps.set(r[0],[]);
   creeps.get(r[0]).push(r);
  }
  // Use the ground order only until the first native shot is observed.
  // Never forecast the next release, including after a very short cancel.
  function aim(id,t){
   const shot=shots.get(id)?.findLast(r=>r[0]<=t);
   if(shot){
    const a=shot.slice(10,12),f=shot[16]/Math.hypot(shot[12],shot[13]);
    return {origin:a,end:[a[0]+shot[12]*f,a[1]+shot[13]*f],width:p.layers.areas?shot[18]:0};
   }
   const a=b.casts[id].slice(13,15),q=channels.get(id)?.slice(8,10);
   if(q&&validPoint(a)&&validPoint(q)){
    const d=Math.hypot(q[0]-a[0],q[1]-a[1]);
    if(d>1)return {origin:a,end:a.map((x,i)=>x+(q[i]-x)*380/d),width:0};
   }
  }
  function at(out,t,side){
   const friendly=own(actor,side);
   out.clinkzArchers=[];
   out.clinkzUnitHits=[];
   const seen=new Set();
   for(const {kind,row:r,from,extra:key} of index.at(t)){
    if(kind==='archer'){
     if(!p.layers.areas||seen.has(r[3]))continue;
     const i=last(r[11],t,4),mask=i<0?r[8]:r[11][i+3];
     if(!friendly&&!visible(mask,side))continue;
     const point=i<0?r.slice(4,6):r[11].slice(i+1,i+3);
     const reveal=friendly||visible(r[8],side)&&showCast(b.casts[r[2]],side,t);
     // A seen archer does not expose its owner's hidden cast or location.
     if(!validPoint(point)||!(reveal?allowedKey(key):allowedKey(walk)||allowedKey(army)))continue;
     seen.add(r[3]);
     out.clinkzArchers.push({handle:r[3],point,...(reveal?{key,cast:r[2],from}:{})});
    }else if(kind==='unitHit'){
     if(!p.layers.flights||!friendly||!allowedKey(barrage)||!visible(r[4],side))continue;
     const u=creeps.get(r[8])?.find(u=>u[5]<=from&&from<=u[4]);
     if(!u||!(u[2]<4?p.layers.lanes:p.layers.neutrals))continue;
     out.clinkzUnitHits.push({handle:r[8],point:r.slice(5,7),phase:(t-from)/310});
    }else if(friendly&&alive(actor,t)&&p.layers.states&&allowedKey(walk)&&allowed(p,'state',state)){
     const label=kind==='reveal'?'破隐':r[13]===-2?'显形':r[13]<0||t<r[13]?'渐隐':'隐身';
     const timer=out.skillTimers.get(state);
     if(!timer||timer.from<=from)out.skillTimers.set(state,{key:walk,target:actor,from,label,caption:true,
      remaining:label==='隐身'?Math.max(0,r[0]+r[10]-t):0});
    }
   }
   // The generic observer stream still drives all flights, hits and
   // channels. A real arrow keeps its own lifetime after its channel ends.
   out.channels=out.channels.filter(c=>{
    if(c.actor!==actor||c.key!==barrage)return true;
    // At cancellation the remaining shots are the only map cue. The
    // generic interruption caption would cover a short, single shot.
    if(c.interrupted||!p.layers.states||!alive(actor,t))return false;
    c.bar=true;
    if(friendly&&p.layers.flights)c.aim=aim(c.cast,t);
    return true;
   });
   out.flights=out.flights.filter(f=>{
    if(f.actor!==actor||f.key!==barrage||f.attack)return true;
    const r=shots.get(f.cast)?.find(s=>s[9]===f.handle&&s[0]===f.from);
    if(!r)return side==='all';
    f.barrage=true;
    return friendly;
   });
   out.areas=out.areas.filter(r=>!mine(r));
   out.hits=out.hits.filter(h=>!mine(h)||h.key===barrage&&p.layers.flights&&h.target>=0);
   out.casts=out.casts.filter(c=>!mine(c)||c.key===strafe||
    c.key===walk&&!out.skillTimers.has(state)||c.key===barrage&&!channels.has(c.cast));
   out.actions=out.actions.filter(a=>!mine(a));
  }
  return {at};
 }
 function draw({scene,points,size,ctx,path,circle,px,unit,clamp,inView,arrow,band,reserve}){
  if(!scene.clinkzArchers)return;
  for(const c of scene.channels)if(c.key===barrage&&c.aim){
   const {origin,end,width}=c.aim,a=px(origin),b=px(end);
   if(width>0&&width<4000)band(a,b,width*unit,width*unit,'#ffad50',false,true);
   arrow(a,b,'#ffce8f',1.35,true);
  }
  for(const f of scene.flights)if(f.barrage){
   const a=px(f.tail),b=px(f.head);
   if(f.cone&&!scene.channels.some(c=>c.cast===f.cast)){
    const [x,y,near,far]=f.cone;
    band(px([x,y]),b,near*unit,far*unit,'#ffad50',false,true);
   }
   reserve(Math.min(a[0],b[0])-3,Math.min(a[1],b[1])-3,Math.abs(b[0]-a[0])+6,Math.abs(b[1]-a[1])+6);
   path([a,b],'#802b16',4.5);
   if(Math.hypot(b[0]-a[0],b[1]-a[1])>1)arrow(a,b,'#ffb130',2.4);
   path([a,b],'#fff7c7',1.15);
   circle(...b,2.2,'#fff4a6','#ff732d',1.1);
   // An interrupted, point-blank launch can spend its whole visible life
   // behind the portrait. Mark the bearing on its rim without moving the tip.
   const pin=points.find(p=>p.i===f.actor),dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy);
   if(pin&&len>0&&Math.hypot(pin.u-b[0],pin.v-b[1])<size/2+6){
    const edge=(d,offset)=>[pin.u+(dx*d-dy*offset)/len,pin.v+(dy*d+dx*offset)/len];
    const rim=size/2+(dy>Math.abs(dx)?8:3); // clear the health bar below
    const chevron=[edge(rim,-4),edge(rim+6,0),edge(rim,4)];
    path(chevron,'#8a3912',4);path(chevron,'#ffde85',2);
    const [x,y]=chevron[1];reserve(x-6,y-6,12,12);
   }
  }
  for(const h of scene.clinkzUnitHits){
   const [x,y]=px(h.point);
   ctx.save();ctx.globalAlpha=1-h.phase;
   circle(x,y,4+10*h.phase,'#ff923537','#ffe9a3',1.65);
   ctx.restore();
  }
  for(const a of scene.clinkzArchers){
   const [x,y]=px(a.point),r=clamp(unit*44,4.1,8.5);
   if(!inView([x,y],r+2))continue;
   // A skull in a copper rim stays distinct from round lane markers.
   circle(x,y,r+1,'#341a1a','#161321',1.1);
   circle(x,y,r,'#6b2519','#ffaf59',1.35);
   circle(x,y-r*.12,r*.68,'#ffe2a4');
   ctx.fillStyle='#ffe2a4';ctx.fillRect(x-r*.39,y,r*.78,r*.71);
   for(const i of [-1,1])circle(x+i*r*.28,y-r*.1,r*.177,'#41141a');
   path([[x,y+r*.36],[x,y+r*.8]],'#67231e',1);
   reserve(x-r-2,y-r-2,2*r+4,2*r+4);
  }
 }
 const specialState=s=>s.kind.startsWith('modifier_clinkz_')&&!s.stolen&&Replay.key(s.actor)==='clinkz';
 return {skills,create,draw,specialState};
 })();
 const recommended=new Set(["clinkz_burning_army","clinkz_burning_barrage","clinkz_strafe","clinkz_wind_walk"]);
 function defaultSkill(k,mode,stolen){
  if(mode==='ultimate')return BattleCatalog.ultimates.has(k);
  if(stolen===true)return true;
  return recommended.has(k)||BattleCatalog.recommended.has(k);
 }
 function stateCategory(k,flags){
  if(k==="modifier_clinkz_wind_walk")return 'buff';
 }
 return {...overlay, defaultSkill, stateCategory};
});
