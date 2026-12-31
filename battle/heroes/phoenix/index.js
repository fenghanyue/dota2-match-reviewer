register('phoenix',{"drawOrder":40,"fields":["phoenixCues"]},()=>{

// Specialized 7.42 Phoenix cues. Geometry follows recorded packets; no
// forecast of the rest of a dive, egg break or Sun Ray target is painted.
 const overlay=(()=>{
 'use strict';
 const dive='phoenix_icarus_dive', ray='phoenix_sun_ray', egg='phoenix_supernova',
  fire='phoenix_fire_spirits', launch='phoenix_launch_fire_spirit', stun='modifier_stunned';
 const keys=[dive,ray,egg,fire,egg,egg],castKeys=[dive,ray,egg,launch,egg,egg];
 const quiet=new Set([fire,launch,ray,egg,dive,dive+'_stop',ray+'_stop',ray+'_toggle_move','phoenix_dying_light']);
 const skills=[dive,ray,egg,fire];
 const hiddenStates=new Set(['modifier_phoenix_sun','modifier_phoenix_sun_debuff',
  'modifier_phoenix_supernova_hiding','modifier_phoenix_dying_light_debuff',
  'modifier_phoenix_fire_spirit_count','modifier_phoenix_fire_spirit_burn','modifier_phoenix_icarus_dive_burn',
  'modifier_phoenix_sun_ray','modifier_phoenix_sun_ray_vision','modifier_phoenix_sun_ray_blind']);
 const pt=(x,y)=>Number.isInteger(x)&&Number.isInteger(y)&&x>0&&x<32768&&y>0&&y<32768;
 const specialState=s=>!s.stolen&&Replay.key(s.actor)==='phoenix'&&hiddenStates.has(s.kind);
 function validate(raw,players,duration,fail,track){
  const field='phoenixCues',rows=raw[field];
  if(rows===undefined)return;
  if(!Array.isArray(rows)||rows.length>20000)fail(field);
  const stamp=t=>Number.isInteger(t)&&t>=0&&t<=86500000, slot=j=>j>=0&&j<players;
  const maxEnd=Math.round(duration*1000)+1;
  for(const [i,r] of rows.entries()){
   if(!Array.isArray(r)||r.length!==11||!r.slice(0,10).every(Number.isSafeInteger))fail(field,i);
   const [from,end,kind,cast,actor,handle,normal,radius,other,result,samples]=r,c=raw.casts[cast];
   if(!stamp(from)||!stamp(end)||end<=from||end>maxEnd||kind<0||kind>5||!slot(actor)||
      !(handle>0&&handle<16777215)||normal<0||normal>15000||radius<0||radius>4000||
      other!==-1&&(!slot(other)||other===actor||kind<2||kind===3)||result<0||result>3||kind!==0&&result!==0||
      (cast===-1?kind!==1:c?.[2]!==actor||raw.names[c[1]]!==castKeys[kind]||c[0]>from)||
      ((kind===0||kind===2)!==(normal>0))||
      ((kind===2||kind===3||kind===4)&&radius===0)||
      !track(samples,6)||!samples.length)fail(field,i);
   let prev=from-1;
   for(let j=0;j<samples.length;j+=6){
    const [t,x,y,vis,a,b]=samples.slice(j,j+6);
    if(t<=prev||t>=end||!pt(x,y)||!Number.isInteger(vis)||vis<0||vis>15||
       !(kind===1?pt(a,b):kind===2?Number.isInteger(a)&&Number.isInteger(b)&&a>0&&b>=a&&b<=1000:a===0&&b===0))fail(field,i);
    prev=t;
   }
  }
 }
 function create({data,b,statuses,cfg,castKey,Intervals,hero,known,own,visible,showCast,allowedKey,allowed,p,
                  millis,last,stateAllowed,sourceKnown}){
  if(!Array.isArray(b.phoenixCues))return null;
  const phoenix=data.heroNames.indexOf('phoenix');
  if(phoenix<0)return null;
  const index=new Intervals(),stuns=new Intervals(),nativeStuns=new Map();
  for(const r of b.phoenixCues){
   const [from,end,kind,cast,actor]=r;
   if(actor!==phoenix||cast>=0&&castKey(b.casts[cast])!==castKeys[kind])continue;
   const fade=kind===0?430:kind>=3?480:0;
   index.add('phoenix',r,from,end+fade);
  }
  for(const r of b.links){
   const [from,target,modifier,actor,, , , ,skill,stop,normal]=r;
   if(actor!==phoenix||cfg(skill)!==egg||cfg(modifier)!==stun||normal<=0||
      !Number.isInteger(r[12])||r[12]<0||r[12]>15)continue;
   const end=stop===-1?from+normal:stop;
   if(end<=from)continue;
   if(!nativeStuns.has(target))nativeStuns.set(target,[]);
   nativeStuns.get(target).push(from);
   stuns.add('stun',{target,kind:stun,skill:egg,actor:'phoenix',from:from/1000,mask:r[12],normal},from,end);
  }
  for(const list of statuses)for(const s of list){
   if(s.stolen||Replay.key(s.actor)!=='phoenix'||s.skill!==egg||s.kind!==stun)continue;
   const from=millis(s.from),end=millis(s.end);
   if(end<=from||nativeStuns.get(s.target)?.some(t=>Math.abs(t-from)<=70))continue;
   stuns.add('stun',{...s,normal:Number.isFinite(s.expectedEnd)?millis(s.expectedEnd)-from:0},from,end);
  }
  function at(out,t,side){
   const native=k=>quiet.has(k);
   // The chosen variant has no floating cast/damage labels, and no
   // fire-spirit travel/trail, repeat burn ticks or grouped ground egg.
   out.casts=out.casts.filter(z=>z.actor!==phoenix||!native(z.key));
   out.areas=out.areas.filter(z=>z.actor!==phoenix||!native(z.key));
   out.flights=out.flights.filter(z=>z.actor!==phoenix||!native(z.key));
   out.moves=out.moves.filter(z=>z.actor!==phoenix||!native(z.key));
   out.hits=out.hits.filter(z=>z.actor!==phoenix||!native(z.key));
   out.channels=out.channels.filter(z=>z.actor!==phoenix||!native(z.key));
   out.phoenixCues=[];out.phoenixEggForms=new Map();
   const ownActor=own(phoenix,side);
   const active=index.at(t);
   const visibleEgg=active.some(({row:r})=>{
    if(r[2]!==2)return false;
    const i=last(r[10],t,6);
    return i>=0&&(ownActor||visible(r[10][i+3],side));
   });
   for(const {row:r,from,end:until} of active){
    const [,end,kind,cast,actor,handle,normal,radius,other,result,samples]=r,key=keys[kind],i=last(samples,t,6);
    if(i<0)continue;
    const see=ownActor||visible(samples[i+3],side);
    const point=samples.slice(i+1,i+3);
    const wanted=allowedKey(key,actor,kind===3?null:b.casts[cast]);
    const on=kind===0||kind===1?p.layers.flights:kind===2?p.layers.states||p.layers.areas:p.layers.areas;
    const reveal=other>=0&&(ownActor||visible(samples[i+3],side)&&known(other,from,side));
    if(kind===2){
     // Hiding the original pin must not depend on a visual filter.
     out.phoenixEggForms.set(actor,{point:see&&wanted&&on?point:null,enabled:see&&wanted&&on});
     if(other>=0)out.phoenixEggForms.set(other,{point:null,enabled:false});
    }
    if(!see||!wanted||!on||kind===3&&!ownActor)continue;
    if(kind===0&&!showCast(b.casts[cast],side,t))continue;
    if(kind===1&&!ownActor&&(!known(actor,t,side)&&!visibleEgg))continue;
    const cue={key,actor,point,kind,handle,cast,from,phase:until===end?0:Math.max(0,(t-end)/(until-end))};
    if(kind===0){
     cue.points=[];cue.result=t>=end?result:-1;
     for(let j=0;j<=i;j+=6){
      if(!ownActor&&!visible(samples[j+3],side)){cue.points.length=0;continue}
      const p=samples.slice(j+1,j+3),prior=cue.points.at(-1);
      if(!prior||p[0]!==prior[0]||p[1]!==prior[1])cue.points.push(p);
     }
    }else if(kind===1){
     cue.tip=samples.slice(i+4,i+6);
     cue.inEgg=!!visibleEgg;
    }else if(kind===2){
     cue.hp=samples[i+4];cue.max=samples[i+5];cue.remaining=Math.max(0,normal-(t-from));cue.normal=normal;
     cue.passenger=reveal?other:-1;
     cue.passengerIcon=reveal?Replay.minimapIcon(data.heroNames[other]):null;
     cue.radius=p.layers.areas?radius:0;
    }else cue.radius=radius;
    out.phoenixCues.push(cue);
   }
   if(p.layers.states&&allowedKey(egg,phoenix)&&allowed(p,'state',stun)){
    const timers=new Map();
    for(const {row:s,from} of stuns.at(t)){
     if(!stateAllowed(s,side,t)||!sourceKnown(s,side,t))continue;
     const point=hero(s.target,t,side);
     if(!point||timers.get(s.target)?.from>from)continue;
     timers.set(s.target,{key:egg,kind:6,point,target:s.target,from,remaining:Math.max(0,s.normal-(t-from))});
    }
    for(const cue of timers.values()){
     const marks=out.badges.get(cue.target);
     if(marks)out.badges.set(cue.target,marks.filter(m=>m.skill!==egg));
     out.phoenixCues.push(cue);
    }
   }
  }
  return {at};
 }
 function draw({scene,points,ctx,path,circle,px,unit,size,pinAnnotation,art,clamp,inView}){
  const amber='#ffb75e',ceiling='#ffd58a';
  for(const f of scene.phoenixCues??[]){
   const a=px(f.point),radius=f.radius*unit,kind=f.kind;
   if(kind===0){
    if(f.points.length>1){ctx.save();ctx.globalAlpha=1-.86*f.phase;path(f.points.map(px),amber,2.2);
     circle(...a,3.1,ceiling);ctx.restore()}
   }else if(kind===1){
    const end=px(f.tip);
    path([a,end],'#ff853875',9);
    path([a,end],'#ffb14d',4.3);
    path([a,end],'#fff1c3',1.55);
   }else if(kind===2){
    if(radius>0)circle(...a,radius,'#ff990d12','#ffb75ec9',1.5,[5,3]);
    if(!inView(a,24))continue;
    const pin=points.find(z=>z.i===f.actor)??{u:a[0],v:a[1]};
    const text=(Math.max(0,f.remaining)/1000).toFixed(1);
    const hp=(f.hp/4)+'/'+(f.max/4);
    const desc='超新星 · '+hp+' 格 · 剩余 '+text+'秒';
    const passenger=f.passengerIcon||'';
    const body='<span aria-label="'+desc+'">'+
     '<b>'+hp+' · '+text+'</b>'+(passenger?'<small class="phoenixPassenger" aria-label="神杖同行">'+passenger+'</small>':'')+'</span>';
    const ink='--mark-color:'+amber+';';
    pinAnnotation(pin,passenger?86:66,20,'battleHeroMark battleStatusTimer phoenixEggTimer',body,ink,true,true)||
     pinAnnotation(pin,42,19,'battleHeroMark battleStatusTimer phoenixEggTimer','<span aria-label="'+desc+'">'+art(egg)+'</span>',ink,true,true);
    if(f.normal>0) {
     ctx.beginPath();ctx.arc(pin.u,pin.v,size/2+2,-Math.PI/2,Math.PI*2*clamp(f.remaining/f.normal,0,1)-Math.PI/2);
     ctx.lineWidth=2;ctx.strokeStyle=ceiling;ctx.stroke();
    }
   }else if(kind===6){
    const pin=points.find(x=>x.i===f.target);
    if(!pin||!inView(a,20))continue;
    const text=f.remaining>0?(f.remaining/1000).toFixed(1):'';
    pinAnnotation(pin,text?38:19,18,'battleHeroMark battleStatusTimer phoenixStun',
     '<span aria-label="超新星 · 眩晕'+(text?' '+text+'秒':'')+'">'+art(egg)+(text?'<b>'+text+'</b>':'')+'</span>',
     '--mark-color:'+ceiling+';',false,true);
   }else{
    ctx.save();ctx.globalAlpha=1-clamp(f.phase,0,1)*.87;
    if(kind===5)circle(...a,10+13*f.phase,null,'#ff8455',2.7,[3,4]);
    else if(radius>0){circle(...a,radius,'#ff8f3e28',kind===4?ceiling:amber,2.1);
     circle(...a,radius*(.36+.64*f.phase),null,ceiling,1.35)}
    ctx.restore();
   }
  }
 }
 return {skills,validate,create,draw,specialState};
 })();
 const recommended=new Set(["phoenix_fire_spirits","phoenix_icarus_dive","phoenix_sun_ray","phoenix_supernova"]);
 function defaultSkill(k,mode,stolen){
  if(mode==='ultimate')return BattleCatalog.ultimates.has(k);
  if(stolen===true)return true;
  return recommended.has(k)||BattleCatalog.recommended.has(k);
 }
 return {...overlay, defaultSkill};
});
