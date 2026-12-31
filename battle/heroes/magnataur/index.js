register('magnataur',{"drawOrder":70},()=>{

// The projectile, motion controller and stun have separate lifetimes. In
// particular damage ticks and the slow left by Skewer cannot start a carry.
 const overlay=(()=>{
 'use strict';
 const heroKey='magnataur',wave=heroKey+'_shockwave',skewer=heroKey+'_skewer',
  toss=heroKey+'_horn_toss',rp=heroKey+'_reverse_polarity';
 const skills=[wave,skewer,toss,rp],impact='modifier_'+skewer+'_impact',stun='modifier_stunned',
  gathered='modifier_'+rp+'_stun';
 const types=new Map([
  ['modifier_'+wave+'_pull',[wave,'pull']],['modifier_'+skewer+'_movement',[skewer,'dash']],
  [impact,[skewer,'carry']],['modifier_'+toss,[toss,'toss']],[stun,[toss,'stun']],[gathered,[rp,'gather']]
 ]);
 const handle=h=>Number.isInteger(h)&&h>0&&h<16777215;
 function create({data,b,statuses,cfg,castKey,Intervals,hero,own,visible,showCast,allowedKey,allowed,p,millis,
   paths,last,worldPoint,visibleDuring,immune}){
  const actor=data.heroNames.indexOf(heroKey);
  if(actor<0)return null;
  const index=new Intervals(),casts=new Map(),motions=new Map(),rings=new Map(),waves=new Map();
  for(const [i,c] of b.casts.entries())if(c[2]===actor&&!(c[10]&33)&&skills.includes(castKey(c))&&
      handle(c[5])&&handle(c[6]))casts.set(i,c);

  // A returning wave has its own launch, speed, heading and stop. Keep
  // the shared projectile clock, including its range limit and width switch.
  for(const f of b.flights){
   const c=casts.get(f[6]);
   if(castKey(c)!==wave||f[2]!==c[1]||f[3]!==actor||f[5]!==2||f[7]!==c[5]||
      !worldPoint(f.slice(10,12))||!(Math.hypot(f[12],f[13])>0))continue;
   if(!waves.has(f[6]))waves.set(f[6],[]);
   waves.get(f[6]).push(f);
  }
  for(const list of waves.values())list.sort((a,b)=>a[0]-b[0]);
  for(const z of b.regions){
   const c=casts.get(z[2]);
   if(castKey(c)!==rp||z[0]!==c[0]||z[3]!==c[5]||(z[9]&2056)!==2056||
      !worldPoint(z.slice(4,6))||!(z[6]>0&&z[6]<=4000)||rings.has(z[2]))continue;
   const ring={c,z,targets:[]};
   rings.set(z[2],ring);
   index.add('ring',ring,z[0],z[0]+600);
  }
  // A serial belongs to a particular cast, source, ability and real hero
  // handle. A matching display name alone cannot identify an illusion.
  const enemy=j=>data.heroNames[j]&&data.teams[j]!==data.teams[actor];
  function clip(j,from,to){
   const life=b.life[j];
   for(let i=Math.max(0,last(life,from));i<life.length&&life[i]<to;i+=2)if(!life[i+1])return life[i];
   return to;
  }
  const dash=new Map(),owned=new Set();
  for(const r of b.links){
   const c=casts.get(r[13]),target=r[1],kind=cfg(r[2]),type=types.get(kind);
   if(!c||!type||r[3]!==actor||!handle(r[6])||!(r[5]>0)||r[7]!==c[5]||r[11]!==c[6]||
      cfg(r[8])!==type[0]||castKey(c)!==type[0]||r[0]<c[0]||
      (type[1]==='dash'?target!==actor||r[6]!==c[5]:!enemy(target)||r[6]===c[5]))continue;
   const [key,role]=type,link={c,r,key,kind,target,role,cast:r[13]};
   const serial=r[13]+':'+r[5];
   if(motions.has(serial))continue;
   motions.set(serial,link);
   owned.add(key);
   if(role==='gather')rings.get(r[13])?.targets.push({target,from:r[0],mask:r[12]});
   if(role==='dash')dash.set(r[13],link);
   if((role==='stun'||role==='gather')&&r[10]>0){
    // A purge can precede deletion of the controller in the same packet.
    let end=r[9]<0?r[0]+r[10]:r[9];
    const log=statuses[target].find(s=>!s.stolen&&s.kind===kind&&s.skill===key&&
     Replay.key(s.actor)===heroKey&&millis(s.from)===r[0]);
    if(Number.isFinite(log?.removed))end=Math.min(end,millis(log.removed));
    index.add('stun',link,r[0],clip(target,r[0],end));
   }
  }
  const tracked=new Set(),seenGathers=new Set(),castMotions=new Map();
  function motion(link,from,end){
   if(from>=end)return;
   index.add(link.role,link,from,end);
   if(link.role==='dash'||link.role==='toss'){
    if(!castMotions.has(link.cast))castMotions.set(link.cast,[]);
    castMotions.get(link.cast).push(link);
   }
  }
  const loose=link=>link.role==='carry'&&!dash.has(link.cast);
  for(const m of b.moves){
   const cast=m[2],target=m[3],c=casts.get(cast);
   if(!c||!worldPoint(m.slice(4,6))||!worldPoint(m.slice(6,8)))continue;
   let link=motions.get(cast+':'+m[11]);
   // A zero serial denotes a verified instant pull and same-packet
   // dispel. Count the real target, but never fabricate a stun interval.
   if(m[11]===0&&castKey(c)===rp&&enemy(target)&&handle(m[9])&&m[9]!==c[5]&&
      m[0]===m[1]&&m[0]===c[0]){
    link={c,cast,target,role:'gather',mask:m[8]};
    rings.get(cast)?.targets.push({target,from:m[0],mask:m[8]});
    owned.add(rp);
   }else if(!link||tracked.has(link)||loose(link)||link.role==='stun'||link.target!==target||link.r[6]!==m[9]||
      !(link.role==='gather'?m[0]===m[1]&&m[0]===c[0]:m[1]>m[0]&&m[0]===link.r[0]&&
        (link.r[9]===-1||m[1]<=link.r[9])))continue;
   if(link.role==='gather'){
    const id=m[2]+':'+m[3];
    if(seenGathers.has(id))continue;
    seenGathers.add(id);
   }
   tracked.add(link);
   motion({...link,m},m[0],clip(m[3],m[0],m[1]+360));
  }
  // A death can cut off a live controller without leaving a valid end
  // coordinate. Show only the already observed path, up to that death.
  for(const link of motions.values()){
   const {r,target,role}=link;
   if(loose(link))index.add('touch',{...link,mask:r[12]},r[0],clip(target,r[0],r[0]+360));
   else if(!tracked.has(link)&&role!=='gather'&&role!=='stun'&&r[9]>r[0]&&
      clip(target,r[0],r[9]+1)===r[9]&&paths[target]?.length)
    motion(link,r[0],r[9]);
  }
  // When a victim immediately detaches, the log may list REMOVE before
  // ADD. There is no surviving impact controller and no carry duration.
  if(dash.size){
   const contacts=new Map();
   for(const e of data.events||[]){
    if(e[5]!==impact||e[9]!==skewer||e[11]||Replay.key(e[3])!==heroKey||
       e[2]!=='modifier_add'&&e[2]!=='modifier_remove')continue;
    const target=data.heroNames.indexOf(Replay.key(e[4])),from=millis(e[1]),id=e[0]+':'+target;
    if(!enemy(target))continue;
    const contact=contacts.get(id)||{from,target,mask:e[10]};
    if(from!==contact.from)continue;
    contact[e[2]]=true;contact.mask&=e[10];
    contacts.set(id,contact);
   }
   for(const row of contacts.values())if(row.modifier_add&&row.modifier_remove){
    const links=[...dash.values()].filter(({r})=>r[0]<=row.from&&row.from<=r[9]);
    // If a replacement serial actually carries this victim, don't replay
    // the same contact as a second hit after an early release.
    if(links.length!==1||[...tracked].some(v=>v.role==='carry'&&v.cast===links[0].cast&&
        v.target===row.target&&v.r[0]<=row.from&&row.from<v.r[9]))continue;
    index.add('touch',{...links[0],...row},row.from,clip(row.target,row.from,row.from+360));
   }
  }

  // Use the same track as the portrait. An interrupted, hidden or finished
  // motion never projects a future landing point onto the current frame.
  function trail({m,r,target,role},stop,point,side){
   const track=paths[target],startTime=m?.[0]??r[0];
   const from=role==='toss'?startTime:Math.max(startTime,stop-450);
   // Skewer can start at the preceding packet's position, up to two
   // ticks earlier. A newly visible target starts at its visible point.
   const prior=m&&from===m[0]&&visible(m[8],side)&&visibleDuring(target,Math.max(0,from-70),from,side);
   const start=prior?m.slice(4,6):hero(target,from,side);
   const line=start?[start]:[];
   if(track&&role!=='gather'){
    for(let i=last(track,from,4)+4;i<track.length&&track[i]<=stop;i+=4){
     if(track[i+3])line.length=0;
     if(track[i]<stop)line.push([track[i+1],track[i+2]]);
    }
   }
   line.push(point);
   return line;
  }

  function at(out,t,side){
   const cues=out.magnus=[],timers=new Map();
   for(const f of out.flights){
    const list=waves.get(f.cast);
    if(f.key!==wave||f.actor!==actor||!list)continue;
    const i=list.findIndex(r=>r[9]===f.handle&&r[0]===f.from);
    if(i<0)continue;
    const r=list[i];
    f.magnusWave=true;
    f.heading=r.slice(12,14);
    f.returning=i>0;
   }
   const observed=(j,from,mask)=>hero(j,from,side)&&
    (j===actor&&own(j,side)||visible(mask,side)&&visibleDuring(j,from,t,side))&&hero(j,t,side);
   for(const {kind,row,from,end} of index.at(t)){
    const {c,target,r,m}=row,key=castKey(c);
    if(!allowedKey(key)||!showCast(c,side,t)||!visibleDuring(actor,c[0],t,side))continue;
    if(kind==='ring'){
     const {z,targets}=row;
     if(!p.layers.areas||!own(actor,side)&&!visible(z[8],side))continue;
     const seen=new Set();
     for(const s of targets)if(t>=s.from&&(side==='all'||observed(s.target,s.from,s.mask)))seen.add(s.target);
     cues.push({kind,key,actor,cast:z[2],radius:z[6],point:z.slice(4,6),count:seen.size,
      partial:side!=='all',phase:(t-from)/(end-from)});
     continue;
    }
    const point=observed(target,from,row.mask??r?.[12]);
    if(!point)continue;
    const cue={kind,key,actor,target,cast:row.cast,from};
    if(kind==='carry')cue.portrait=data.heroNames[target];
    if(kind==='stun'){
     if(!p.layers.states||!allowed(p,'state',row.kind)||key===toss&&immune(target,t))continue;
     const id=key+':'+target;
     if((timers.get(id)?.from??-1)<from)timers.set(id,{...cue,remaining:Math.max(0,from+r[10]-t)});
    }else if(p.layers.flights){
     if(kind==='touch'){
      cues.push(cue);
      continue;
     }
     const ended=!!m&&t>=m[1];
     if(kind==='pull'&&(immune(target,from)||!ended&&immune(target,t)))continue;
     if(ended&&(!visible(m[8],side)||!hero(target,m[1],side)))continue;
     const dest=ended?m.slice(6,8):point;
     cues.push({...cue,ended,dest,trail:trail(row,ended?m[1]:t,dest,side),
      phase:ended?(t-m[1])/360:0});
    }
   }
   // Once the next controller has the victim, keep a single position and
   // the independent stun. Preserve the raw endpoints in the export.
   const carried=cues.filter(s=>s.kind==='carry');
   out.magnus=cues.filter(s=>{
    if(!(s.kind==='toss'&&s.ended||s.kind==='touch'))return true;
    // A short Skewer can finish before the old landing marker fades.
    // Its own endpoint replaces that marker even after release.
    const next=carried.find(v=>v.target===s.target&&(!v.ended||v.from>=s.from));
    if(next&&!next.ended&&s.kind==='toss')next.landing=s.dest;
    return !next;
   }).concat([...timers.values()]);
   for(const [j,marks] of out.badges)if(marks.some(s=>owned.has(s.skill))){
    out.badges.set(j,marks.filter(s=>!owned.has(s.skill)||types.get(s.key)?.[0]!==s.skill&&allowedKey(s.skill)||
     statuses[j].some(v=>v.kind===s.key&&v.skill===s.skill&&(v.stolen||Replay.key(v.actor)!==heroKey)&&
      v.from<=t/1000&&v.end>t/1000)));
   }
   out.moves=out.moves.filter(s=>!casts.has(s.cast));
   out.areas=out.areas.filter(s=>!rings.has(s.cast));
   // Decide from the start of the visible cast effect, so a short
   // animation cannot bring back the generic icon for its final frames.
   // A victim's pull or gathering line never replaces the caster's icon.
   out.casts=out.casts.filter(({cast})=>{
    const ring=rings.get(cast);
    if(ring&&p.layers.areas&&(own(actor,side)||visible(ring.z[8],side)))return false;
    if(!p.layers.flights)return true;
    if(own(actor,side)&&waves.get(cast)?.some(f=>f[0]<=t&&f[1]>f[0]))return false;
    return !castMotions.get(cast)?.some(({r,target,c})=>r[0]<=t&&visibleDuring(actor,c[0],r[0],side)&&
     (target===actor&&own(actor,side)||visible(r[12],side))&&hero(target,r[0],side));
   });
   // Interrupted dashes have no measured path to the clicked destination.
   for(const a of out.casts)if(casts.has(a.cast)&&a.key===skewer&&owned.has(skewer))a.aim=null;
   out.hits=out.hits.filter(h=>h.actor!==actor||!owned.has(h.key)||
    visibleDuring(actor,h.at,t,side)&&visibleDuring(h.target,h.at,t,side)&&
    !cues.some(s=>s.key===h.key&&s.target===h.target));
  }
  return {at};
 }

 function draw({scene,points,path,circle,px,unit,size,pinAnnotation,art,label,clamp,inView,arrow,zoom,reserve}){
  if(!scene.magnus)return;
  const pin=j=>points.find(p=>p.i===j&&!p.copy);
  const ice='#7ceaff',mint='#72ffd5',amber='#ffd285',violet='#e6b4ff';
  const marks=scene.magnus;
  // A clock on the left of a crowded portrait (e.g. Ghost Walk) can
  // otherwise cover the last digit of a new stun or pull annotation.
  for(const {i,u,v} of points)if(marks.some(m=>m.target===i)&&
      scene.badges.get(i)?.some(m=>m.detail&&(m.remaining||m.count)))
   reserve(u-size/2-32,v-size/2-6,34,38);
  for(const f of scene.flights)if(f.magnusWave){
   const head=px(f.head),tail=px(f.tail),ink=f.returning?violet:ice;
   const next=px([f.head[0]+f.heading[0],f.head[1]+f.heading[1]]);
   const angle=Math.atan2(next[1]-head[1],next[0]-head[0]),u=Math.cos(angle),v=Math.sin(angle);
   const width=f.cone?f.cone[3]*unit:0;
   const shift=([x,y],a,b)=>[x+u*a-v*b,y+v*a+u*b];
   if(width>0){
    for(const side of [-1,1])path([shift(tail,0,side*width),shift(head,0,side*width)],ink+'88',1.3,[3,3]);
    const edge=[shift(head,0,-width),shift(head,0,width)];
    path(edge,'#11293cd9',4.5);path(edge,ink,2.3);
    const bend=Math.min(11,width*.45);
    path([shift(head,-bend,-width*.68),head,shift(head,-bend,width*.68)],ink+'a8',1.5);
    // The centre of the front is often behind the victim's portrait.
    if(width>=22)for(const edge of [-.86,.86])
     arrow(shift(head,-8,edge*width),shift(head,0,edge*width),'#f4ffff',1.7);
   }
   path([tail,head],ink+'5e',7);
   const len=Math.hypot(head[0]-tail[0],head[1]-tail[1]);
   if(len>3)arrow(shift(head,-Math.min(25,len),0),head,'#f3ffff',2.6);
   circle(...head,2.4,'#fff',ink,1);
   label(wave,head,2,angle+.85,art(wave),f.returning?'回波':'震荡波',ink,f.cast);
  }
  for(const m of marks)if(m.kind==='ring'){
   const center=px(m.point),radius=m.radius*unit;
   if(!inView(center,radius))continue;
   const alpha=Math.round(248*clamp((1-m.phase)*3,0,1)).toString(16).padStart(2,'0');
   circle(...center,radius,m.phase<.72?'#ffb74c1f':null,amber+alpha,2.3);
   circle(...center,3,'#fff1bd',amber,1.4);
   const count=m.partial?m.count?' 可见'+m.count+'人':'':' '+m.count+'人';
   label(rp,center,1,-2.45,art(rp),'两极反转'+count,amber,m.cast);
  }
  const carriers=new Map();
  for(const m of marks){
   if(!m.trail)continue;
   const line=m.trail.map(px),a=line[0],b=line.at(-1);
   const arc=m.kind==='toss',gather=m.kind==='gather',dash=m.kind==='dash';
   const ink=gather?amber:arc?violet:m.kind==='pull'?ice:mint;
   const alpha=Math.round(255*clamp((1-m.phase)*2,0,1)).toString(16).padStart(2,'0');
   const len=Math.hypot(b[0]-a[0],b[1]-a[1]);
   if(arc&&len>1){
    // A raised ribbon distinguishes the toss. Both ends remain exact:
    // its leading end is the current hero position until landing.
    // Leave room for both portraits at the crossing. Keep the height
    // proportional to the observed displacement near launch.
    const height=Math.min(46,len*2.5,size*1.55),dx=(b[1]-a[1])/len,dy=(a[0]-b[0])/len;
    const tilt=dy>0?-1:1;
    line.length=0;
    for(let i=0;i<=12;i++){
     const t=i/12,bow=4*t*(1-t)*height*tilt;
     line.push([a[0]+(b[0]-a[0])*t+dx*bow,a[1]+(b[1]-a[1])*t+dy*bow]);
    }
   }
   if(line.length>1&&len>1){
    path(line,'#102331d0',dash?8:gather||arc?5:4);path(line,ink+alpha,dash?4:gather||arc?2.5:2);
    if(dash)path(line,'#edfff6',1.6,[5,5]);
    // Place the arrow on the measured polyline, including bends at
    // obstacles. The tip remains outside the portrait on longer moves.
    if(arc&&len>7){
     const [x,y]=line[6];
     arrow(line[5],line[7],'#fff9e6'+alpha,2.1);
     reserve(x-6,y-6,12,12);
     reserve(a[0]-4,a[1]-4,8,8);
    }else if(len>7){
     let back=Math.min(len*.4,size*.7);
     for(let i=line.length-1;i>0;i--){
      const [x,y]=line[i],dx=x-line[i-1][0],dy=y-line[i-1][1],span=Math.hypot(dx,dy);
      if(span<=back){back-=span;continue}
      const tip=[x-dx*back/span,y-dy*back/span];
      arrow([tip[0]-dx*3/span,tip[1]-dy*3/span],tip,'#fff9e6'+alpha,2.1);
      break;
     }
    }
    if(gather||arc||m.kind==='pull')circle(...a,2.7,'#192a35',ink+alpha,1.7);
   }
   if(m.landing)circle(...px(m.landing),7,null,violet,2);
   if(m.ended&&!gather)circle(...b,size*.6+m.phase*4,null,ink+alpha,2);
   const target=pin(m.target);
   if(!target||m.ended)continue;
   if(!dash)circle(target.u,target.v,size*.59,null,ink,2.1);
   if(dash||m.kind==='carry'){
    if(!carriers.has(m.cast))carriers.set(m.cast,{actor:m.actor,targets:new Map()});
    if(dash)carriers.get(m.cast).motion=m;
    else carriers.get(m.cast).targets.set(m.target,m.portrait);
   }
  }

  function badge(target,key,ink,caption,icon,width,cls,motion){
   if(!target)return;
   const at={...target,anchorColor:ink+'df'},style='--mark-color:'+ink+';';
   const mark=(extra='',w=width)=>pinAnnotation(at,w,21,'battleHeroMark battleStatusTimer '+cls,
    '<span aria-label="'+Replay.esc(caption)+'">'+icon+extra+'<b>'+Replay.esc(caption)+'</b></span>',style,true,true);
   // Even at 8× a short pull can fit under one portrait. Echo the actual
   // displacement so far beside the badge, never the future destination.
   if(motion&&zoom>=2){
    const [x,y]=px(motion.trail[0]),[u,v]=px(motion.dest);
    const angle=Math.round(Math.atan2(v-y,u-x)*180/Math.PI);
    if(Math.hypot(u-x,v-y)>=1&&mark('<svg viewBox="0 0 16 16" aria-hidden="true">'+
      '<path transform="rotate('+angle+' 8 8)" d="M2 8h12m-5-5 5 5-5 5"/></svg>',width+15))return;
   }
   if(!mark())label(key,[at.u,at.v],1,-1.5,icon,caption,ink);
  }
  for(const m of marks)if(m.kind==='stun'){
   const clock=(Math.max(100,m.remaining)/1000).toFixed(1)+'秒';
   const gather=marks.find(v=>v.kind==='gather'&&v.cast===m.cast&&v.target===m.target);
   badge(pin(m.target),m.key,m.key===rp?amber:violet,'晕 '+clock,art(m.key),62,'magnusTimer',gather);
  }
  for(const {actor,targets,motion} of carriers.values()){
   const faces=[...targets.values()].map(Replay.minimapIcon).join('');
   badge(pin(actor),skewer,mint,targets.size?'拱走 '+targets.size+'人':'巨角冲撞',art(skewer)+faces,
    70+targets.size*17,'magnusSkewer',motion);
  }
  for(const m of marks){
   const target=pin(m.target);
   if(m.kind==='touch')badge(target,skewer,mint,'碰撞',art(skewer),48,'magnusTouch');
   if(m.kind==='toss'&&!m.ended)badge(target,toss,violet,'挑起',art(toss),48,'magnusToss');
   if(m.kind==='pull'&&!m.ended&&zoom>=2)badge(target,wave,ice,'牵引',art(wave),48,'magnusPull',m);
  }
 }
 return {skills,create,draw};
 })();
 const recommended=new Set(["magnataur_horn_toss","magnataur_reverse_polarity","magnataur_shockwave","magnataur_skewer"]);
 function defaultSkill(k,mode,stolen){
  if(mode==='ultimate')return BattleCatalog.ultimates.has(k);
  if(stolen===true)return true;
  return recommended.has(k)||BattleCatalog.recommended.has(k);
 }
 function stateCategory(k,flags){
  if(flags&2)return 'root';
  if(flags&4)return 'silence';
  if(k==="modifier_magnataur_reverse_polarity_stun")return 'stun';
 }
 return {...overlay, defaultSkill, stateCategory};
});
