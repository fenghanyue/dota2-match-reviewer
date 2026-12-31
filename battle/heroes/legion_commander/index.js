register('legion_commander',{"drawOrder":30},()=>{

// The caster, the two duel participants and the recipient of Duel damage
// have independent evidence. No cast, death or kill alone establishes a win.
 const overlay=(()=>{
 'use strict';
 const lc='legion_commander',odds=lc+'_overwhelming_odds',press=lc+'_press_the_attack',duel=lc+'_duel';
 const buff='modifier_'+press,fight='modifier_'+duel,boost=fight+'_damage_boost';
 const skills=[odds,press,duel];
 const handle=h=>Number.isInteger(h)&&h>0&&h<16777215;
 const specialState=s=>skills.includes(s.skill)&&!s.stolen&&Replay.key(s.actor)===lc;
 function create({data,b,statuses,cfg,castKey,Intervals,hero,known,own,visible,showCast,allowedKey,allowed,p,millis,last,worldPoint}){
  const actor=data.heroNames.indexOf(lc);
  if(actor<0)return null;
  const index=new Intervals(),states=[],native=new Set(),totals=new Map(),rewards=[];
  const slot=name=>data.heroNames.indexOf(Replay.key(name));
  const nativeCast=c=>c[2]===actor&&!(c[10]&(1|32));
  const casts=new Map();
  for(const [i,c] of b.casts.entries())if(nativeCast(c)&&skills.includes(castKey(c)))casts.set(i,c);

  // The parser preserves serials, including refreshes. Older exports still
  // have paired combat events in packState, but no raw area for ground casts.
  for(const r of b.links){
   const kind=cfg(r[2]),target=r[1];
   if(r[3]!==actor||!data.heroNames[target]||!(r[10]>0)||![r[6],r[7],r[11]].every(handle)||
      !(kind===fight&&cfg(r[8])===duel||kind===buff&&cfg(r[8])===press))continue;
   native.add(kind);
   states.push({kind,target,from:r[0],end:r[9]<0?r[0]+r[10]:r[9],until:r[0]+r[10],mask:r[12],link:r});
  }
  if(native.size<2)for(const list of statuses)for(const s of list){
   if((s.kind!==fight&&s.kind!==buff)||native.has(s.kind)||s.stolen||Replay.key(s.actor)!==lc||
      !Number.isFinite(s.expectedEnd))continue;
   states.push({kind:s.kind,target:s.target,from:millis(s.from),end:millis(s.end),until:millis(s.expectedEnd),mask:s.mask});
  }
  // A dead unit never resumes an old duel/buff on respawn. The displayed
  // clock uses the advertised duration, without predicting a future death.
  for(const s of states){
   const life=b.life[s.target];
   for(let i=Math.max(0,last(life,s.from));i<life.length&&life[i]<s.end;i+=2)
    if(life[i+1]===0){s.end=life[i];break}
   if(s.kind===buff)index.add('press',s,s.from,s.end);
  }

  // ADD often carries zero, followed by the actual cumulative STACK in
  // the same packet. Keep just one positive change for each recipient.
  for(const e of data.events||[]){
   if(e[5]!==boost||!['modifier_add','modifier_stack_event','modifier_stack'].includes(e[2])||
      !Number.isSafeInteger(e[6])||e[6]<=0)continue;
   const target=slot(e[4]),at=millis(e[1]);
   if(target<0)continue;
   const previous=totals.get(target)??0;
   if(e[6]<=previous)continue;
   totals.set(target,e[6]);
   const prior=rewards.at(-1);
   if(prior?.target===target&&prior.at===at)prior.bonus+=e[6]-previous;
   else rewards.push({at,target,bonus:e[6]-previous,mask:e[10]});
  }

  const fights=states.filter(s=>s.kind===fight),wins=new Set();
  for(const a of fights){
   if(a.target!==actor)continue;
   const partners=fights.filter(s=>s.target!==actor&&data.teams[s.target]!==data.teams[actor]&&
    Math.abs(s.from-a.from)<=70&&(!a.link||s.link[7]===a.link[7]&&s.link[11]===a.link[11]&&s.link[6]!==a.link[6]));
   if(partners.length!==1)continue;
   const d=partners[0],from=Math.max(a.from,d.from),end=Math.min(a.end,d.end);
   if(end<=from)continue;
   const c=[...casts.values()].find(c=>castKey(c)===duel&&c[3]===d.target&&Math.abs(c[0]-from)<=80&&
    (!a.link||c[5]===a.link[6]&&c[6]===a.link[11]&&c[7]===d.link[6]));
   index.add('duel',{a,d,c,until:Math.min(a.until,d.until)},from,end);
   const result=rewards.filter(r=>(r.target===actor||r.target===d.target)&&r.at>=from&&Math.abs(r.at-end)<=80);
   if(result.length!==1||wins.has(result[0]))continue;
   const win=result[0],at=Math.max(end,win.at);
   wins.add(win);
   index.add('winner',win,at,at+1300);
  }

  const seen=new Set();
  for(const r of b.regions){
   const c=casts.get(r[2]),key=castKey(c);
   if(!c||(r[9]&2056)!==2056||!worldPoint(r.slice(4,6))||!(r[6]>0&&r[6]<=4000))continue;
   const auto=key===duel&&(r[9]&256)&&cfg(r[25])===press;
   const id=auto?r[2]+':'+r[0]:r[2];
   if(key!==odds&&key!==press&&!auto||seen.has(id))continue;
   if(key!==odds&&!states.some(s=>s.kind===buff&&s.target===actor&&s.link?.[5]===r[15]&&s.from===r[0]))continue;
   if(auto&&![...wins].some(w=>w.target===actor&&Math.abs(w.at-r[0])<=80))continue;
   seen.add(id);
   index.add(key===odds?'odds':'pressArea',{c,radius:r[6],point:r.slice(4,6),mask:r[8],auto:!!auto},r[0],r[0]+500);
  }
  // The old cast row contains the actual caster position and upgrade flags.
  for(const [i,c] of casts)if(castKey(c)===odds&&!seen.has(i)&&worldPoint(c.slice(13,15)))
   index.add('odds',{c,radius:c[10]&4?700:600,point:c.slice(13,15),mask:c[4]},c[0],c[0]+500);

  function at(out,t,side){
   const cues=out.legion=[];
   // Keep the generic cast label for Duel (including blocked attempts).
   // Remove map duplicates only; the detail panel retains every status.
   out.areas=out.areas.filter(z=>z.actor!==actor||!skills.includes(z.key));
   out.hits=out.hits.filter(h=>h.actor!==actor||h.key!==odds);
   out.casts=out.casts.filter(c=>c.actor!==actor||c.key!==odds);
   const observed=s=>hero(s.target,t,side)&&(own(s.target,side)||visible(s.mask,side)&&known(s.target,s.from,side));
   for(const {kind,row:r,from,end} of index.at(t)){
    if(kind==='odds'||kind==='pressArea'){
     const key=kind==='odds'?odds:press;
     if(!p.layers.areas||!allowedKey(key)||!showCast(r.c,side,t)||
        !own(actor,side)&&(key===press||!visible(r.mask,side)))continue;
     cues.push({kind,key,actor,point:r.point,radius:r.radius,auto:r.auto,phase:(t-from)/(end-from)});
     continue;
    }
    if(!p.layers.states)continue;
    if(kind==='press'){
     if(!allowedKey(press)||!allowed(p,'state',buff)||!observed(r)||
        !known(actor,from,side)||!known(actor,t,side))continue;
     const prior=cues.find(c=>c.kind===kind&&c.target===r.target);
     if(prior&&prior.from>=from)continue;
     const mark={kind,key:press,actor,target:r.target,from,dispel:t-from<650,remaining:Math.max(0,r.until-t)};
     if(prior)Object.assign(prior,mark);else cues.push(mark);
     if(mark.dispel)out.purges.delete(r.target);
    }else if(kind==='duel'){
     if(!allowedKey(duel)||!allowed(p,'state',fight)||!observed(r.a)||!observed(r.d)||r.c&&!showCast(r.c,side,t))continue;
     for(const c of out.casts)if(c.actor===actor&&c.key===duel)c.aim=null;
     // Lotus Orb can reflect the very same pair. Keep the item's own
     // badge, but the shared clock already covers both participants.
     for(const j of [actor,r.d.target]){
      const badges=out.badges.get(j);
      if(badges)out.badges.set(j,badges.filter(m=>m.key!==fight||m.skill!==duel));
     }
     cues.push({kind,key:duel,actor,target:r.d.target,from,remaining:Math.max(0,r.until-t)});
    }else if(kind==='winner'&&allowedKey(duel)&&allowed(p,'state',fight)&&hero(r.target,t,side)&&
       (own(r.target,side)||visible(r.mask,side)&&known(r.target,r.at,side))){
     // Two separate duels can settle a few ticks apart on the same
     // winner. Replace the earlier caption when the next reward arrives.
     const prior=cues.find(c=>c.kind===kind&&c.target===r.target);
     if(!prior)cues.push({kind,key:duel,target:r.target,bonus:r.bonus,from});
     else if(from>prior.from)Object.assign(prior,{bonus:r.bonus,from});
    }
   }
   if(cues.some(c=>c.kind==='press'))out.casts=out.casts.filter(c=>c.actor!==actor||c.key!==press);
  }
  return {at};
 }

 const swords='<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 14 14 2v2M14 2h-2M2 10l4 4M14 14 2 2v2M2 2h2M14 10l-4 4"/></svg>';
 function draw({scene,points,path,circle,px,unit,size,pinAnnotation,art,clamp,inView}){
  if(!scene.legion?.length)return;
  const pin=j=>points.find(p=>p.i===j);
  const badge=(at,cls,icon,caption,value,ink,width,above=true)=>{
   const content=label=>'<span aria-label="'+caption+value+'">'+icon+'<b>'+label+'</b></span>';
   const style='--mark-color:'+ink+';',name='battleHeroMark battleStatusTimer '+cls;
   const anchor={...at,anchorColor:ink+'ad'};
   return pinAnnotation(anchor,width,20,name,content(caption+value),style,above,true)||
    pinAnnotation(anchor,50,19,name,content(value),style,!above,true);
  };
  for(const m of scene.legion)if(m.point){
   const [u,v]=px(m.point),radius=m.radius*unit;
   if(!inView([u,v],radius))continue;
   const ink=m.kind==='odds'?'#ffb655':'#62f5af';
   const alpha=Math.round(245*clamp((1-m.phase)*2,0,1)).toString(16).padStart(2,'0');
   circle(u,v,radius,m.phase<.65?ink+'16':null,ink+alpha,2);
  }
  for(const m of scene.legion){
   const target=pin(m.target);
   if(!target)continue;
   if(m.kind==='winner'){
    badge(target,'legionWin','','决斗胜利 ','+'+m.bonus+' 攻击力','#ffe37d',112);
   }else if(m.kind==='duel'){
    const a=pin(m.actor),b=target;
    if(!a)continue;
    const u=(a.u+b.u)/2,v=(a.v+b.v)/2;
    // Bend the link out from under adjacent portraits. The ends always
    // follow the displayed pins, even when they were spread for readability.
    const dx=b.u-a.u,dy=b.v-a.v,d=Math.hypot(dx,dy)||1;
    const bow=d<size*2?size*.85:0,mid=[u+dy/d*bow,v-dx/d*bow];
    const line=[[a.u,a.v],mid,[b.u,b.v]];
    path(line,'#3a1212',4);path(line,'#ffbf57',2);
    badge({u:mid[0],v:mid[1]},'legionDuel',swords,'',(Math.max(100,m.remaining)/1000).toFixed(1)+'秒','#ffd476',54);
   }
  }
  for(const m of scene.legion)if(m.kind==='press'){
   const target=pin(m.target);
   if(target)badge(target,'legionPress',art(press),m.dispel?'强驱散 ':'',
    (Math.max(100,m.remaining)/1000).toFixed(1)+'秒','#83ffbd',m.dispel?85:52,false);
  }
 }
 return {skills,specialState,create,draw};
 })();
 const recommended=new Set(["legion_commander_duel","legion_commander_overwhelming_odds","legion_commander_press_the_attack"]);
 function defaultSkill(k,mode,stolen){
  if(mode==='ultimate')return BattleCatalog.ultimates.has(k);
  if(stolen===true)return true;
  return recommended.has(k)||BattleCatalog.recommended.has(k);
 }
 function stateCategory(k,flags){
  if(k==="modifier_legion_commander_press_the_attack")return 'buff';
  if(flags&2)return 'root';
  if(flags&4)return 'silence';
  if(["modifier_legion_commander_duel","legion_commander_duel"].includes(k))return 'stun';
 }
 return {...overlay, defaultSkill, stateCategory};
});
