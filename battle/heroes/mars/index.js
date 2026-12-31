register('mars',{"drawOrder":80,"aliases":["modifier_special_mars_spear_burning_trail_burn"]},()=>{

// A spear has one projectile, but each passenger has a separate controller,
// landing and stun. Periodic Shard damage never establishes another contact.
 const overlay=(()=>{
 'use strict';
 const spear='mars_spear',rebuke='mars_gods_rebuke',shield='mars_bulwark',arena='mars_arena_of_blood';
 const impale='modifier_'+spear+'_impale',pin='modifier_'+spear+'_stun',active='modifier_'+shield+'_active';
 const knock='modifier_knockback',wall='modifier_'+arena+'_spear',burn='modifier_special_mars_spear_burning_trail_burn';
 const skills=[spear,rebuke,shield,arena],flash=230;
 const handle=h=>Number.isSafeInteger(h)&&h>0&&h<16777215;
 const specialState=s=>!s.stolen&&Replay.key(s.actor)==='mars'&&(s.kind===burn||
  s.kind.startsWith('modifier_mars_')||s.kind===knock&&skills.includes(s.skill));
 function create({data,b,statuses,cfg,castKey,Intervals,hero,own,visible,showCast,allowedKey,allowed,p,
  millis,worldPoint,paths,sample,last,visibleDuring,immune,priority,alive}){
  const actor=data.heroNames.indexOf('mars');
  if(actor<0)return null;
  const index=new Intervals(),casts=new Map(),shots=new Map(),circles=new Map(),fans=new Set(),impacts=new Map();
  const direct=b.diagnostics?.marsEvidence===1;
  const enemy=j=>!!data.heroNames[j]&&data.teams[j]!==data.teams[actor];
  const point=(r,i)=>r.slice(i,i+2);
  const valid=(r,i)=>i+1<r.length&&worldPoint(point(r,i));
  const untilDeath=(j,start,end)=>{
   const life=b.life[j];
   for(let i=Math.max(0,last(life,start));i<life.length&&life[i]<end;i+=2)if(life[i+1]===0)return Math.max(start,life[i]);
   return end;
  };
  for(const [id,c] of b.casts.entries())if(c[2]===actor&&!(c[10]&(1|32))&&skills.includes(castKey(c)))casts.set(id,c);
  for(const f of b.flights){
   const c=casts.get(f[6]);
   if(!c||castKey(c)!==spear||f[2]!==c[1]||f[3]!==actor||f[5]!==2||f[7]!==c[5]||
      !handle(f[7])||!valid(f,10)||!(Math.hypot(f[12],f[13])>0))continue;
   shots.set(f[6],f);
  }
  for(const z of b.regions){
   const id=z[2],c=casts.get(id);
   if(!c||!valid(z,4))continue;
   const key=castKey(c);
   if(key===spear){
    const f=shots.get(id);
    if(f&&z[3]===f[9]&&(z[9]&3074)===3074&&z[0]===f[1])impacts.set(id,z);
   }else if(key===rebuke&&z[13]===4&&(z[9]&2)&&valid(z,16)&&z[6]>0&&z[6]<=4000&&!fans.has(id)&&
            Math.hypot(z[16]-z[4],z[17]-z[5])>1){
    const start=Math.max(c[0],z[0]);
    fans.add(id);
    index.add('fan',{key,id,c,point:point(z,4),axis:point(z,16),radius:z[6],mask:z[8]},start,start+380);
   }else if(key===arena&&z[1]>z[0]&&z[6]>0&&z[6]<=4000)circles.set(id,z);
  }

  const raised=new Map(),pins=new Map(),controls=new Map(),passengers=new Map();
  for(const r of b.links){
   if(r[3]!==actor||![r[6],r[7],r[11]].every(handle))continue;
   const mod=cfg(r[2]),key=cfg(r[8]),j=r[1],id=r[13],c=casts.get(id);
   if(key===shield&&mod===active&&j===actor&&r[6]===r[7]){
    // Serial 0 can recur for several combat-log-only toggles in a match.
    if(!raised.has(r[5]))raised.set(r[5],[]);
    raised.get(r[5]).push(r);
    continue;
   }
   if(!enemy(j)||!c||castKey(c)!==key||r[7]!==c[5]||r[11]!==c[6]||!(r[5]>0))continue;
   const end=r[9]>=0?r[9]:mod===impale?(shots.get(id)?.[1]??r[0]):r[0]+Math.max(0,r[10]);
   const state={key,id,c,mod,target:j,mask:r[12],serial:r[5],victim:r[6],start:r[0],end:untilDeath(j,r[0],end)};
   if(key===spear&&mod===pin){
    // A kill or cleanse in the same packet can remove the stun before
    // the modifier table drops its serial. Match the exact application.
    const log=statuses[j]?.find(s=>s.kind===pin&&s.skill===spear&&specialState(s)&&millis(s.from)===r[0]);
    if(Number.isFinite(log?.removed))state.end=Math.min(state.end,millis(log.removed));
    const pair=id+':'+j;
    if(!pins.has(pair)||pins.get(pair).start>r[0])pins.set(pair,{...state,normal:r[10]});
   }else if(key===spear&&mod===impale||mod===knock&&(key===spear||key===rebuke)||key===arena&&mod===wall){
    controls.set(r[5],state);
   }
  }
  for(const state of pins.values())index.add('pin',state,state.start,state.end);
  // A facing sample is useful only for the matching active serial. Walking
  // backwards and a stationary turn must both retain the recorded angle.
  const turns=new Set();
  for(const q of b.phases||[]){
   if(q[2]!==actor||q[5]!==actor||cfg(q[3])!==shield||!Number.isInteger(q[12])||q[12]<0||q[12]>=360000||
      !valid(q,6)||!valid(q,8)||!(q[0]<q[1]))continue;
   const r=raised.get(q[11])?.find(s=>q[4]===s[6]&&q[0]>=s[0]&&(s[9]<0||q[0]<s[9]));
   if(!r||turns.has(q[0]))continue;
   const yaw=q[12]/180000*Math.PI;
   if(Math.hypot(q[8]-q[6]-1000*Math.cos(yaw),q[9]-q[7]-1000*Math.sin(yaw))>2)continue;
   const end=untilDeath(actor,r[0],Math.min(q[1],r[9]>=0?r[9]:q[1]));
   turns.add(q[0]);
   index.add('shield',{key:shield,target:actor,yaw,mask:q[10]&r[12],raised:r[0]},q[0],end);
  }
  // Old exports can prove the stun from paired public events, but not
  // its projectile binding or the recipient's intermediate movement.
  if(!direct&&!pins.size)for(const list of statuses)for(const s of list){
   if(s.kind!==pin||!specialState(s)||!enemy(s.target)||!Number.isFinite(s.end))continue;
   const start=millis(s.from),end=untilDeath(s.target,start,millis(s.end));
   index.add('pin',{key:spear,id:-1,target:s.target,mask:s.mask,normal:Number.isFinite(s.expectedEnd)?millis(s.expectedEnd)-start:0},start,end);
  }
  for(const m of [...controls.values()].sort((a,b)=>a.start-b.start)){
   if(m.mod!==impale)continue;
   const f=shots.get(m.id),limit=m.c[10]&4?2:1;
   if(!passengers.has(m.id))passengers.set(m.id,new Set());
   const group=passengers.get(m.id);
   if(!f||group.has(m.target)||group.size>=limit||m.start<f[0]-70||m.start>f[1]){
    controls.delete(m.serial);continue;
   }
   group.add(m.target);
   const stop=pins.get(m.id+':'+m.target)?.start;
   m.end=Math.min(f[1],stop??Infinity,m.end);
   index.add('carry',m,m.start,m.end);
  }
  const releases=new Map();
  for(const r of b.moves){
   const m=controls.get(r[11]);
   if(!m||m.id!==r[2]||m.target!==r[3]||m.victim!==r[9]||r[0]!==m.start||
      !valid(r,4)||!valid(r,6)||r[1]<=r[0]||r[1]>m.end||Math.hypot(r[6]-r[4],r[7]-r[5])<1)continue;
   // A Rebuke can detach a passenger before the same spear pins them.
   // Keep the handover visible, but never echo it over the pin itself.
   const carry=m.mod===impale,stop=carry?pins.get(m.id+':'+m.target)?.start:undefined;
   const end=untilDeath(m.target,r[0],Math.min(r[1]+flash,stop??Infinity));
   if(carry&&r[1]===m.end&&r[1]<end){
    // The generic push starts at the previous packet. Only bridge an
    // exact handover when this hero's path confirms the release point.
    const body=sample(paths[m.target],r[1]);
    if(body&&Math.hypot(body[0]-r[6],body[1]-r[7])<=1)
     releases.set(m.victim+':'+r[1],{...m,r});
   }
   index.add('move',{...m,r,carry},r[0],end);
  }
  // No inference from nearest cast or damage amount. In particular an
  // arena strike on a pinned hero need not have a knockback controller.
  const contacts=new Set();
  function contactAt(key,id,c,target,at,mask,location){
   const stamp=id+':'+target+':'+at;
   if(contacts.has(stamp))return;
   const contact={key,id,c,target,mask,point:location};
   // The fourth field identifies this one victim. Never copy a wall's
   // full particle list onto its publicly visible arena circle.
   const strikes=circles.get(id)?.[12];
   if(strikes)for(let i=0;i<strikes.length;i+=4)if(strikes[i]===at&&strikes[i+3]===target&&valid(strikes,i+1)){
    contact.wall=point(strikes,i+1);break;
   }
   if(!location&&!contact.wall)return;
   contacts.add(stamp);
   // A lethal hit has a real contact point even though the portrait,
   // motion controller and stun all disappear in that same instant.
   const life=b.life[target],i=last(life,at);
   contact.lethal=i>=0&&life[i]===at&&life[i+1]===0;
   index.add('contact',contact,at,contact.lethal?at+flash:untilDeath(target,at,at+flash));
  }
  for(const h of b.hits){
   const id=h[13],c=casts.get(id),key=cfg(h[1]),target=h[3];
   if(!c||key!==castKey(c)||h[2]!==actor||!enemy(target)||!handle(h[8])||!(h[9]>0)||!valid(h,5))continue;
   if(key===spear){
    const f=shots.get(id);
    if(!direct||!f||h[0]<f[0]-70||h[0]>f[1]+70)continue;
   }else if(key!==arena&&key!==rebuke)continue;
   contactAt(key,id,c,target,h[0],h[4],point(h,5));
  }
  // The particle and the matching displacement prove a collision even
  // without positive damage. Use the victim's position in this view.
  for(const m of controls.values())if(m.mod===wall)
   contactAt(arena,m.id,m.c,m.target,m.start,m.mask,null);

  function at(out,t,side){
   const cues=out.mars=[];
   // Keep detail records intact. Only these native map cues are replaced.
   const replaced=k=>k===shield||k==='mars_dauntless'||k===spear||direct&&(k===rebuke||k===arena);
   out.toggles=out.toggles.filter(m=>m.actor!==actor||!replaced(m.key));
   out.casts=out.casts.filter(m=>m.actor!==actor||!(m.key===shield||m.key==='mars_dauntless'||
    shots.has(m.cast)||fans.has(m.cast)||circles.has(m.cast)));
   out.hits=out.hits.filter(m=>m.actor!==actor||!replaced(m.key));
   out.moves=out.moves.filter(m=>!casts.has(m.cast));
   out.areas=out.areas.filter(z=>{
    if(z.actor!==actor||!skills.includes(z.key))return true;
    const r=circles.get(z.cast);
    if(!r||z.key!==arena||!own(actor,side)&&!visibleDuring(actor,r[0],t,side))return false;
    z.mars=true;
    z.remaining=Math.max(0,((r[9]&4096)?r[0]+r[7]:r[1])-t);
    return true;
   });
   for(const f of out.flights)if(f.key===spear&&f.actor===actor&&shots.get(f.cast)?.[9]===f.handle){
    f.mars=true;f.width=f.cone?.[2]||0;
   }
   const observed=(j,from,mask)=>hero(j,t,side)&&(own(j,side)||visible(mask,side)&&visibleDuring(j,from,t,side));
   const tips=new Set();
   for(const {kind,row:r,from,end} of index.at(t)){
    const {key,id,c,target,mask}=r;
    if(!allowedKey(key,actor,c))continue;
    const seen=(own(actor,side)||visible(mask,side))&&(!c||showCast(c,side,t))&&visibleDuring(actor,c?.[0]??from,t,side);
    if(kind==='fan'){
     if(p.layers.areas&&seen)
      cues.push({kind,key,actor,cast:id,point:r.point,axis:r.axis,radius:r.radius,phase:(t-from)/(end-from)});
     continue;
    }
    if(kind==='shield'){
     if(p.layers.states&&allowed(p,'state',active)&&observed(actor,r.raised,mask))
      cues.push({kind,key,actor,target,yaw:r.yaw});
     continue;
    }
    if(kind==='contact'){
     if(!p.layers.flights||!seen||!visible(mask,side)||!visibleDuring(target,from,t,side))continue;
     if(r.lethal?alive(target,t):!hero(target,t,side))continue;
     const location=r.point??hero(target,from,side);
     if(!location)continue;
     cues.push({kind,key,actor,cast:id,target,point:location,
      ...(r.wall&&out.areas.some(z=>z.mars&&z.cast===id)?{wall:r.wall}:{}),phase:(t-from)/flash});
     continue;
    }
    if(!observed(target,from,mask))continue;
    if(kind==='pin'){
     if(immune(target,t))continue;
     const show=p.layers.states&&allowed(p,'state',pin);
     if(!seen){
      // The affected team can still read its own control. Do not reveal a
      // hidden source, a landing, or which ability applied it.
      if(show&&own(target,side))out.badges.set(target,[...(out.badges.get(target)||[]),
       {key:null,skill:null,rank:priority(pin),benefit:false}]);
      continue;
     }
     if(show)cues.push({kind,key,actor,target,cast:id,remaining:Math.max(0,from+r.normal-t)});
     const z=impacts.get(id);
     if(z&&p.layers.flights&&!tips.has(id)&&Math.abs(z[0]-from)<=70&&t>=z[0]&&t-z[0]<260){
      tips.add(id);cues.push({kind:'impact',key,actor,cast:id,point:point(z,4),phase:(t-z[0])/260});
     }
     continue;
    }
    if(!seen)continue;
    if(kind==='carry'){
     if(p.layers.states&&allowed(p,'state',pin)&&!immune(target,t))cues.push({kind,key,actor,cast:id,target});
    }else if(kind==='move'&&p.layers.flights){
     const m=r.r,ended=t>=m[1];
     // The displacement origin can be the preceding packet's last body
     // sample. Seeing the new hit alone cannot expose that older position.
     if(!own(target,side)&&!visibleDuring(target,Math.max(0,m[0]-70),m[0],side))continue;
     if(ended&&(!visible(m[8],side)||!hero(target,m[1],side)))continue;
     const targetPath=paths[target],dest=ended?point(m,6):hero(target,t,side);
     // Sideways contact can pull a passenger onto the spear's axis before
     // the joint flight. Preserve that turn and break on a teleport.
     const handover=key===rebuke&&releases.get(r.victim+':'+m[0]);
     const join=handover&&handover.target===target&&allowedKey(spear,actor,handover.c)&&
      showCast(handover.c,side,t)&&visibleDuring(actor,handover.c[0],t,side)&&
      visible(handover.mask,side)&&visible(handover.r[8],side)&&observed(target,Math.max(0,handover.start-70),handover.mask);
     const origin=join?point(handover.r,6):visible(m[8],side)?point(m,4):hero(target,m[0],side);
     if(!origin)continue;
     const trail=[origin],until=Math.min(t,m[1]);
     if(r.carry&&targetPath)for(let n=last(targetPath,m[0],4)+4;n<targetPath.length&&targetPath[n]<=until;n+=4){
      if(targetPath[n+3])trail.length=0;
      if(targetPath[n]<until)trail.push([targetPath[n+1],targetPath[n+2]]);
     }
     trail.push(dest);
     cues.push({kind:r.carry?(ended?'release':'drag'):'push',key,actor,cast:id,target,
       origin:trail[0],dest,ended,...(r.carry?{trail}:{}),phase:ended?(t-m[1])/flash:0});
    }
   }
  }
  return {at};
 }

 function draw({scene,points,ctx,path,circle,px,unit,size,pinAnnotation,art,label,clamp,inView,band,zoom}){
  if(!scene.mars)return;
  const copper='#ffa878',gold='#ffda83',red='#ff846d',steel='#ffe5af';
  const ink=key=>key===arena?red:key===rebuke?gold:copper;
  const polar=(x,y,a,r)=>[x+r*Math.cos(a),y+r*Math.sin(a)];
  const arc=(x,y,r,start,end,color,width)=>{
   ctx.beginPath();ctx.arc(x,y,r,start,end);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
  };
  const seconds=ms=>(Math.max(100,ms)/1000).toFixed(1)+'秒';
  const dot=(x,y,color)=>circle(x,y,3.3,'#301710',color,1.7);

  const anchors=[];
  for(const z of scene.areas)if(z.mars){
   const [x,y]=px(z.point),r=z.radius*unit;
   if(r<=0||!inView([x,y],r))continue;
   circle(x,y,r,'#c13e1812','#501f19ca',4,z.warning?[5,4]:[]);
   circle(x,y,r,null,z.warning?steel:red,1.8,z.warning?[5,4]:[]);
   if(!z.warning&&r>9){
    circle(x,y,r-4,null,'#ff996f91',1);
    if(z.normal>0)arc(x,y,r-4,-Math.PI/2,Math.PI*(2*clamp(z.remaining/z.normal,0,1)-.5),gold,2);
   }
   // A timer belongs to its ring, even if a second Arena overlaps it.
   const angles=[-.83,-2.32,2.32,.83,0,Math.PI].filter(a=>inView(polar(x,y,a,r),-10));
   const a=angles.find(a=>{
    const [u,v]=polar(x,y,a,r);
    return anchors.every(([i,j])=>Math.hypot(u-i,v-j)>15);
   })??angles[0]??0;
   const anchor=polar(x,y,a,r);
   anchors.push(anchor);
   const caption=z.warning?'列阵':(zoom>=2?'竞技场 ':'')+seconds(z.remaining);
   label(arena,anchor,2,a,zoom>=2?art(arena):'',caption,steel,z.cast);
  }
  for(const m of scene.mars)if(m.kind==='fan'){
   const [x,y]=px(m.point),[u,v]=px(m.axis),r=m.radius*unit;
   if(!inView([x,y],r))continue;
   const a=Math.atan2(v-y,u-x),half=70*Math.PI/180;
   ctx.save();ctx.globalAlpha=clamp((1-m.phase)*2,.15,1);
   ctx.beginPath();ctx.moveTo(x,y);ctx.arc(x,y,r,a-half,a+half);ctx.closePath();
   ctx.fillStyle='#ffbd4936';ctx.fill();ctx.strokeStyle='#5c321dbb';ctx.lineWidth=3;ctx.stroke();
   ctx.strokeStyle=gold;ctx.lineWidth=1.4;ctx.stroke();
   if(r>8)arc(x,y,r-4,a-half,a+half,'#fff2c9',2.5);
   ctx.restore();
   if(zoom>=2)label(rebuke,polar(x,y,a,r),3,a,art(rebuke),'神之谴戒',gold,m.cast);
  }
  for(const f of scene.flights)if(f.mars){
   const a=px(f.tail),b=px(f.head),angle=Math.atan2(b[1]-a[1],b[0]-a[0]);
   const len=Math.hypot(a[0]-b[0],a[1]-b[1]),width=f.width*unit;
   if(len<2){dot(...b,gold);continue}
   if(width>3)band(a,b,width,width,copper);
   path([a,b],'#54241a',4.2);path([a,b],copper,2.2);
   const tip=Math.min(11,len),wing=s=>polar(...b,angle+Math.PI+s,tip);
   const head=[wing(-.44),b,wing(.44),polar(...b,angle+Math.PI,tip*.65),wing(-.44)];
   path(head,'#7c3a26',2);ctx.fillStyle='#fff1c2';ctx.fill();
  }
  const wallFlashes=new Set();
  for(const m of scene.mars){
   const color=ink(m.key);
   if(m.kind==='drag'||m.kind==='push'||m.kind==='release'){
    const a=px(m.origin),b=px(m.dest),len=Math.hypot(a[0]-b[0],a[1]-b[1]);
    if(len<1&&!m.ended)continue;
    ctx.save();ctx.globalAlpha=1-m.phase*.75;
    const target=points.find(p=>p.i===m.target),edge=size/2+2;
    const covered=target&&Math.hypot(b[0]-target.u,b[1]-target.v)<edge;
    if(m.kind==='push'&&len>=1){
     // At 8× a full Rebuke knockback spans only ~22 px. Keep the true
     // endpoint and put the arrowhead just outside the moving portrait.
     const angle=Math.atan2(b[1]-a[1],b[0]-a[0]);
     const gap=edge+(Math.sin(angle)<-.7?5:0);
     const tip=covered?polar(target.u,target.v,angle+Math.PI,gap):b;
     const wing=s=>polar(...tip,angle+Math.PI+s,5.5),head=[wing(-.65),tip,wing(.65)];
     path([a,b],'#48251e',4);path(head,'#48251e',4);
     path([a,b],color,2);path(head,color,2);
    }else if(m.trail?.length>1)path(m.trail.map(p=>px(p)),steel,1.5,[3,3]);
    if(m.ended){
     const ink=m.kind==='release'?steel:color;
     if(covered)circle(...b,edge,null,ink,1.4);
     dot(...b,ink);
    }
    ctx.restore();
   }else if(m.kind==='contact'||m.kind==='impact'){
    const [x,y]=px(m.point);
    ctx.save();ctx.globalAlpha=1-m.phase*.75;
    if(m.kind==='impact'){
     path([[x-5,y-5],[x+5,y+5]],steel,2);
     path([[x+5,y-5],[x-5,y+5]],steel,2);
    }else{
     circle(x,y,size*.56+m.phase*9,color+'21',color,1.8);
     if(m.key===arena){
      const z=scene.areas.find(z=>z.mars&&z.cast===m.cast);
      const stamp=m.cast+':'+(m.wall||m.point)+':'+m.phase;
      if(z&&!wallFlashes.has(stamp)){
       wallFlashes.add(stamp);
       const [u,v]=px(z.point),[sx,sy]=px(m.wall||m.point),a=Math.atan2(sy-v,sx-u),r=z.radius*unit;
       const spread=clamp(size/r,.2,.44);
       arc(u,v,r,a-spread,a+spread,'#b8441c',6);
       arc(u,v,r,a-spread,a+spread,steel,3.2);
       if(m.wall)dot(sx,sy,gold);
       for(const angle of [a-spread,a+spread])path([polar(u,v,angle,r-4),polar(u,v,angle,r+5)],steel,1.8);
      }
     }
    }
    ctx.restore();
   }
  }
  for(const m of scene.mars){
   if(!['pin','carry','shield'].includes(m.kind))continue;
   const target=points.find(p=>p.i===m.target);
   if(!target)continue;
   const {u,v}=target,r=size/2+4;
   if(m.kind==='shield'){
    // The map reverses the world Y axis. Use the displayed portrait as
    // centre so a shield stays attached when overlapping pins are spread.
    // Leave room for the health bar directly below a south-facing hero.
    const a=-m.yaw,radius=r+6*Math.max(0,Math.sin(a));
    arc(u,v,radius,a-.85,a+.85,'#4a2c24',6.5);
    arc(u,v,radius,a-.85,a+.85,gold,3.6);
    path([polar(u,v,a-.33,radius),polar(u,v,a,radius+3),polar(u,v,a+.33,radius)],steel,2.7);
    continue;
   }
   const pinned=m.kind==='pin',color=pinned?red:gold;
   circle(u,v,r-2,null,color,1.7,pinned?[]:[3,3]);
   const name=pinned?'钉住':'随矛',clock=pinned&&m.remaining>0?seconds(m.remaining):'';
   const mark=(caption,w)=>pinAnnotation({...target,anchorColor:color+'cc'},w,20,
    'battleHeroMark battleStatusTimer '+(pinned?'marsPin':'marsCarry'),
    '<span aria-label="'+name+clock+'">'+art(spear)+'<b>'+caption+'</b></span>',
    '--mark-color:'+color+';',true,true);
   if(!mark(name+(clock?' '+clock:''),clock?85:53)&&clock)mark(clock,55);
  }
 }
 return {skills,specialState,create,draw};
 })();
 const recommended=new Set(["mars_arena_of_blood","mars_bulwark","mars_gods_rebuke","mars_spear"]);
 function defaultSkill(k,mode,stolen){
  if(mode==='ultimate')return BattleCatalog.ultimates.has(k);
  if(stolen===true)return true;
  return recommended.has(k)||BattleCatalog.recommended.has(k);
 }
 function stateCategory(k,flags){
  if(k==="modifier_mars_bulwark_active")return 'buff';
  if(flags&2)return 'root';
  if(flags&4)return 'silence';
  if(k==="modifier_mars_spear_stun")return 'stun';
 }
 return {...overlay, defaultSkill, stateCategory};
});
