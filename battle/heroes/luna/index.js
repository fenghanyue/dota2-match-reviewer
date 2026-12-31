register('luna',{"drawOrder":60},()=>{

// Moon Glaives keeps its own recorded flight path. The active spells
// use independent clocks, including a Lucent Beam fired during Eclipse.
 const overlay=(()=>{
 'use strict';
 const beam='luna_lucent_beam',orbit='luna_lunar_orbit',eclipse='luna_eclipse';
 const shield='modifier_luna_moon_glaive_shield',night='modifier_'+eclipse;
 const skills=[beam,orbit,eclipse];
 const specialState=s=>(s.kind===shield||s.kind===night)&&!s.stolen&&Replay.key(s.actor)==='luna';
 const handle=h=>Number.isInteger(h)&&h>0&&h<16777215;
 function create({data,b,statuses,cfg,castKey,Intervals,hero,known,own,visible,visibleDuring,showCast,
  allowedKey,p,millis,last,worldPoint,alive,immune}){
  const actor=data.heroNames.indexOf('luna');
  if(actor<0)return null;
  const direct=b.diagnostics?.lunaEvidence===1;
  const spells=new Map(),active=new Map(),areas=new Map(),flashes=new Map(),returns=new Set();
  const index=new Intervals(),valid=j=>!!data.heroNames[j];
  // A short replay extract can omit status rows for heroes on the roster.
  const actorStates=statuses[actor]??[];
  const carried=actorStates.filter(s=>s.kind==='modifier_primal_beast_pulverize'&&
   s.skill==='primal_beast_pulverize'&&s.end>s.from).map(s=>({
    host:data.heroNames.indexOf(Replay.key(s.actor)),from:millis(s.from),end:millis(s.end),mask:s.mask
   }));
  for(const [i,c] of b.casts.entries()){
   if(c[2]!==actor||c[10]&(1|32)||!skills.includes(castKey(c))||!handle(c[5]))continue;
   spells.set(i,c);
   if(castKey(c)===beam)active.set(c[0],i);
  }
  function area(cast,from,end,target,point,radius,normal,mask,row){
   const c=spells.get(cast),key=castKey(c);
   if(areas.has(cast)||!(end>from&&normal>0&&radius>0&&radius<=2000))return;
   // The real stop clips the interval. Never count down to a future
   // death, or start showing the same spell again on respawn.
   if(valid(target)){
    const life=b.life[target];
    for(let i=Math.max(0,last(life,from));i<life.length&&life[i]<end;i+=2)
     if(!life[i+1]){end=life[i];break}
   }
   const zone={c,cast,key,target,point,radius,normal,mask,row,from,end};
   areas.set(cast,zone);
   index.add('area',zone,from,end);
  }
  for(const r of b.regions){
   const cast=r[2],c=spells.get(cast);
   if(!c||r[0]!==c[0]||!(r[15]>0)||!handle(r[3])||(r[9]&7)!==7||
      !Array.isArray(r[11])||!Array.isArray(r[12])||
      !worldPoint(r.slice(4,6)))continue;
   const key=castKey(c),follow=r[9]&32,scepter=c[10]&2;
   if(key===beam||(!follow||r[3]!==c[5])&&(key===orbit||!scepter))continue;
   let target=null;
   if(follow){
    if(r[3]===c[5])target=actor;
    else if(r[3]===c[7]&&valid(c[3])&&data.teams[c[3]]===data.teams[actor])target=c[3];
    else if(!valid(c[3])&&(!handle(c[7])||r[3]===c[7]))target=-1;
    else continue;
   }
   area(cast,r[0],r[1],target,r.slice(4,6),r[6],r[7],r[8],r);
  }
  const delayed=new Set();
  if(!direct){
   // Prophet's Pendulum can log several deferred damage ticks under
   // the original spell key. Old exports lack per-impact particles.
   for(const e of data.events||[])if(e[2]==='modifier_stack_event'&&e[5]==='modifier_item_prophets_pendulum')
    delayed.add(e[0]+':'+data.heroNames.indexOf(Replay.key(e[4])));
   // Older exports retained the combat-log windows. A Scepter ground
   // point cannot be established from an order or a self modifier.
   const self=new Map(actorStates.filter(s=>specialState(s)&&s.end>s.from)
    .map(s=>[s.kind+':'+millis(s.from),s]));
   for(const [i,c] of spells){
    const key=castKey(c);
    if(key===beam||key===eclipse&&c[10]&2)continue;
    const s=self.get((key===orbit?shield:night)+':'+c[0]);
    if(!s||key===eclipse&&!(s.removed>s.from))continue;
    const normal=key===orbit?millis(s.expectedEnd)-c[0]:1875*(c[9]+1);
    area(i,c[0],millis(s.end),actor,null,key===orbit?225+200:675,normal,s.mask);
   }
  }

  // A stun without damage (e.g. a damage barrier) is also a confirmed
  // connection. Keep multiple actual targets separate, including returns.
  const id=(at,source,target)=>at+':'+source+':'+target;
  function flash(cast,at,source,target,mask,hit,candidates){
   const c=spells.get(cast);
   if(!c&&!candidates||!valid(target)||!valid(source)||source===target)return;
   const key=candidates?eclipse:castKey(c),back=source!==actor;
   if(back&&(key!==beam||target!==actor||c[3]!==source))return;
   if(key===orbit||key===beam&&at!==c[0]||key===eclipse&&c&&at<c[0])return;
   // Each unassigned Eclipse hit already consumed a distinct CP1 impact.
   // Two casts can strike the same victim on exactly the same tick.
   const contact=id(at,source,target),token=candidates?hit:contact+':'+cast;
   if(back)returns.add(contact);
   if(!flashes.get(token)?.hit)flashes.set(token,{cast,c,key,at,source,target,mask,hit,candidates});
  }
  for(const list of statuses)for(const s of list){
   if(s.kind!=='modifier_stunned'||s.skill!==beam||s.stolen||!(s.end>s.from))continue;
   const at=millis(s.from),source=data.heroNames.indexOf(Replay.key(s.actor));
   if(!active.has(at)||direct&&!s.serial||immune(s.target,at))continue;
   flash(active.get(at),at,source,s.target,s.mask);
  }
  for(const h of b.hits){
   if(cfg(h[1])!==beam||!(h[9]>0)||h[12]&(32|128)||!valid(h[3])||!handle(h[8])||
      !worldPoint(h.slice(5,7))||h[2]!==actor&&h[3]!==actor)continue;
   const at=h[0];
   let cast=h[13];
   // Simultaneous Eclipses share the caster and impact particles, with
   // no reference back to a specific cast. Keep that attribution unset.
   if(direct&&cast===-1&&h[12]&(1<<27)){
    const candidates=[...areas.values()].filter(a=>a.key===eclipse&&at>=a.from&&at<a.end);
    if(candidates.length>=2)flash(cast,at,h[2],h[3],h[4],h,candidates);
    continue;
   }
   if(!direct){
    const i=active.get(at),c=spells.get(i);
    if(c&&c[8]===h[7]&&(h[2]===actor&&c[7]===h[8]||h[3]===actor&&c[3]===h[2]||
       flashes.has(id(at,h[2],h[3])+':'+i)))cast=i;
    else{
     if(c||delayed.has(h[7]+':'+h[3]))continue;
     const candidates=[...areas.values()].filter(a=>a.key===eclipse&&at>=a.from&&at<a.end);
     if(candidates.length!==1)continue;
     cast=candidates[0].cast;
    }
   }
   flash(cast,at,h[2],h[3],h[4],h);
  }
  for(const r of flashes.values())index.add('flash',r,r.at,r.at+260);

  // Pulverize stores a local offset. Use only a world point near a
  // visible parent, including for the pointer on the pickup frame.
  function carriedPoint(point,t,side){
   const grab=carried.find(g=>g.from<=t&&t<g.end);
   if(!grab||!point)return point;
   const host=valid(grab.host)&&visible(grab.mask,side)&&hero(grab.host,t,side);
   return host&&Math.hypot(point[0]-host[0],point[1]-host[1])<=512?point:null;
  }
  function at(out,t,side){
   const cues=out.luna=[];
   // The generic flash uses the logged key, which would incorrectly put
   // Eclipse under the active beam filter. Leave copied spells untouched.
   out.hits=out.hits.filter(h=>!(h.actor===actor&&skills.includes(h.key)||
    h.key===beam&&h.target===actor&&returns.has(id(h.at,h.actor,h.target))));
   out.areas=out.areas.filter(z=>!spells.has(z.cast));
   for(const c of out.casts)if(spells.has(c.cast)){
    c.aim=null;
    if(areas.has(c.cast)&&p.layers.areas)c.superseded=true;
   }else if(c.aim&&c.key==='primal_beast_pulverize'&&b.casts[c.cast]?.[3]===actor&&
     carried.some(g=>g.from===c.at&&g.host===c.actor)){
    c.aim=carriedPoint(hero(actor,c.at,side),c.at,side);
   }
   if(!p.layers.areas)return;
   for(const {kind,row:r,from,end} of index.at(t)){
    const {c,key,cast,target,mask}=r;
    if(!allowedKey(key))continue;
    if(r.candidates?!r.candidates.every(a=>showCast(a.c,side,t)):!showCast(c,side,t))continue;
    if(kind==='flash'){
     const {source,hit}=r;
     if(!visible(mask,side)||!visibleDuring(source,from,t,side)||!visibleDuring(target,from,t,side))continue;
     if(last(b.life[target],from)!==last(b.life[target],t))continue;
     const point=hero(target,t,side)??(!alive(target,from)&&hit?.slice(5,7));
     if(!point)continue;
     const cue={luna:true,key,cast,actor:source,target,point,at:from,phase:(t-from)/(end-from),
      handle:hit?.[8],amount:hit?.[9]};
     out.hits.push(cue);
     cues.push(cue);
    }else{
     let {point,radius,row}=r;
     if(valid(target)){
      if(!own(target,side)&&(!visible(mask,side)||!known(target,from,side)))continue;
      point=hero(target,t,side);
      if(target===actor&&carried.length)point=carriedPoint(point,t,side);
     }else{
      // No independent vision mask on a fixed ground point. Never
      // disclose a hidden ally's destination through Luna's visibility.
      if(!own(actor,side))continue;
      if(target===-1){
       const path=row[11],i=last(path,t,4);
       if(i>=0)point=path.slice(i+1,i+3);
      }
     }
     if(!point||!worldPoint(point))continue;
     if(key===orbit&&row){
      const steps=row[12],i=last(steps,t,4);
      if(i>=0&&steps[i+3]>radius&&steps[i+3]<=radius+350)radius=steps[i+3];
     }
     const cue={luna:true,key,cast,actor,target,point,owner:row?.[3]??c[5],radius,from,
      shape:1,normal:r.normal,remaining:Math.max(0,from+r.normal-t)};
     if(key===eclipse&&(c[10]&2))
      cue.carrier=target===null?'定点':target<0?'友军':Replay.name(data.heroNames[target]);
     out.areas.push(cue);
     cues.push(cue);
    }
   }
  }
  return {at};
 }
 function draw({scene,points,ctx,px,unit,size,circle,path,pinAnnotation,art,inView,place,free,reserve}){
  if(!scene.luna?.length)return;
  const lunar='#aff5ff',purple='#cfacff';
  function timer(z,x,y,r,ink){
   const value=(Math.max(100,z.remaining)/1000).toFixed(1)+'秒';
   const name=z.key===orbit?'环月':'月蚀',extra=z.carrier?' · '+z.carrier:'';
   const text=Replay.esc(name+extra+' '+value);
   const caption=short=>'<span aria-label="'+text+'">'+art(z.key)+'<b>'+(short?value:text)+'</b></span>';
   const cls='battleHeroMark battleStatusTimer lunaTimer',style='--mark-color:'+ink+';';
   // Put clocks on opposite rims. Use the normal collision-aware pin
   // placement at low zoom or when the rim is occupied or off-screen.
   const sign=z.key===orbit?1:-1,w=78+(z.carrier?10+10*z.carrier.length:0),h=20;
   if(r>size/2+17)for(const a of [0,.48,-.48,.95,-.95,1.57,-1.57,Math.PI]){
    const left=x+Math.sin(a)*r-w/2,top=y+sign*Math.cos(a)*r-h/2;
    if(!free(left,top,w,h))continue;
    place(cls,left,top,caption(false),'width:'+w+'px;height:'+h+'px;'+style);
    reserve(left,top,w,h);
    return;
   }
   const anchor={u:x,v:y,anchorColor:ink+'b8'};
   pinAnnotation(anchor,w,h,cls,caption(false),style,sign<0,true)||
    pinAnnotation(anchor,52,19,cls,caption(true),style,sign>0,true);
  }
  function ray(hit){
   const pin=points.find(q=>q.i===hit.target);
   const [u,y]=pin?[pin.u,pin.v]:px(hit.point);
   const edge=pin?size/2+4:6;
   if(!inView([u,y],edge))return;
   // The previous ray may still be fading when another beam lands.
   const group=scene.luna.filter(h=>h.at!==undefined&&h.target===hit.target)
    .sort((a,b)=>a.at-b.at||Number(b.key===beam)-Number(a.key===beam));
   const n=group.length-1,j=group.indexOf(hit),spacing=n?Math.min(14,size/n):0;
   let x=u+(j-n/2)*spacing,tip=y-edge-4,height=25+size*.65;
   const ink=hit.key===beam?lunar:purple;
   // Additional targets may be stacked on one world point. Keep the
   // star over its own portrait and clear nearby timers where possible.
   if(pin&&!n&&scene.luna.some(h=>h.at===hit.at&&h.target!==hit.target)){
    const offset=Math.min(size*.46,14);
    const timers=points.filter(q=>q!==pin&&scene.badges.get(q.i)?.some(m=>m.detail==='luna-stun'));
    search:for(const length of [height,12])for(const lift of [0,12,24])for(const dx of [0,-offset,offset]){
     if(timers.some(q=>Math.abs(q.u-size/2-5-u-dx)<25&&Math.abs(q.v-size/2+4-tip+lift)<15))continue;
     if(!free(u+dx-7,tip-lift-length,14,length+1))continue;
     x=u+dx;tip-=lift;height=length;
     break search;
    }
   }
   reserve(x-8,tip-height,16,height+5);
   ctx.save();
   ctx.globalAlpha=1-hit.phase**2;
   // Keep the vertical shaft and its star above the health bar. The
   // expanding light rim stays on the portrait when icons are spread.
   const gradient=ctx.createLinearGradient(x,tip-height,x,tip);
   gradient.addColorStop(0,ink+'00');gradient.addColorStop(.55,ink+'90');gradient.addColorStop(1,'#ffffff');
   ctx.shadowColor=ink;ctx.shadowBlur=7;
   path([[x,tip-height],[x,tip]],gradient,8);
   path([[x,tip-height*.75],[x,tip+2]],'#ffffff',2);
   if(tip<y-edge-4)path([[x,tip],[x,y-edge-4]],ink+'b0',2);
   const a=7-3*hit.phase;
   ctx.beginPath();ctx.moveTo(x,tip-1.6*a);
   for(const [u,v] of [[.3,-.3],[1.5,0],[.3,.3],[0,.85],[-.3,.3],[-1.5,0],[-.3,-.3]])
    ctx.lineTo(x+u*a,tip+v*a);
   ctx.closePath();ctx.fillStyle='#fff';ctx.fill();
   circle(u,y,edge+7*hit.phase+3*j,null,ink,2.6);
   ctx.restore();
  }
  for(const z of scene.luna){
   if(z.at!==undefined)continue;
   const [x,y]=px(z.point),r=z.radius*unit;
   if(!inView([x,y],r))continue;
   const inner=z.key===orbit,ink=inner?lunar:purple,dash=inner?[6,4]:[];
   circle(x,y,r,inner?null:'#a271ff1e','#160f398c',inner?3.2:4.5,dash);
   circle(x,y,r,null,ink,inner?1.8:2.4,dash);
   if(z.target===null)circle(x,y,3.5,'#180e38',ink,1.5);
   if(z.target===-1)circle(x,y,8,null,ink,1.7);
  }
  for(const cue of scene.luna)if(cue.at!==undefined)ray(cue);
  for(const z of scene.luna)if(z.at===undefined){
   const [x,y]=px(z.point),r=z.radius*unit;
   if(inView([x,y],r))timer(z,x,y,r,z.key===orbit?lunar:purple);
  }
 }
 return {skills,specialState,create,draw};
 })();
 const recommended=new Set(["luna_eclipse","luna_lucent_beam","luna_lunar_orbit"]);
 function defaultSkill(k,mode,stolen){
  if(mode==='ultimate')return BattleCatalog.ultimates.has(k);
  if(stolen===true)return true;
  return recommended.has(k)||BattleCatalog.recommended.has(k);
 }
 const timersBySkill=new Map([["luna_lucent_beam",{"kind":"modifier_stunned","detail":"luna-stun","label":"月光 · 眩晕","stun":true}]]);
 function timedState(skill,kind){
  const spec=timersBySkill.get(skill);
  return spec?.kind===kind?spec:null;
 }
 return {...overlay, defaultSkill, timedState};
});
