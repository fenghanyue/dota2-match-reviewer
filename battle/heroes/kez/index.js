register('kez',{"drawOrder":50},()=>{

// Kez uses both sets of buttons in one fight. Build independent timelines
// for weapon, modifier, particle and motion evidence once per replay.
 const overlay=(()=>{
 'use strict';
 const swap='kez_switch_weapons',echo='kez_echo_slash',claw='kez_grappling_claw',rush='kez_falcon_rush',
  dance='kez_raptor_dance',veil='kez_ravens_veil',blade='kez_kazurai_katana',sai='kez_shodo_sai',
  cancel='kez_shodo_sai_parry_cancel',toss='kez_talon_toss';
 const skills=[swap,echo,claw,rush,dance,veil,blade,sai,toss];
 const guard='modifier_'+sai+'_parry',mark='modifier_'+sai+'_mark',pull='modifier_'+claw+'_movement',
  immune='modifier_'+dance+'_immune',smoke='modifier_'+veil+'_buff',blind='modifier_'+veil+'_blind',
  rushing='modifier_'+rush,stab='modifier_kez_katana_shard_debuff',flutter='modifier_'+swap+'_flutter_';
 const active=new Map([[guard,sai],[mark,sai],[pull,claw],[immune,dance],[smoke,veil],[blind,veil],[rushing,rush],[stab,blade]]);
 const stun=k=>k==='modifier_bashed'||k==='modifier_stunned';
 function replaces(s){
  return s.actor==='kez'&&!s.stolen&&s.skill!==toss&&
   (s.kind.startsWith('modifier_kez_')||stun(s.kind)&&[blade,sai,veil].includes(s.skill));
 }
 const valid=h=>Number.isInteger(h)&&h>0&&h<16777215;
 const pt=xy=>xy.length===2&&xy.every(x=>Number.isFinite(x)&&x>0&&x<32768);
 function create({data,b,statuses,cfg,castKey,Intervals,hero,known,own,visible,showCast,allowedKey,allowed,p,millis,last}){
  const actor=data.heroNames.indexOf('kez');
  if(actor<0)return;
  const cues=new Intervals(),changes=[],end=millis(data.duration)+1,states=new Map();
  const live=c=>c?.[2]===actor&&!(c[10]&(1|32|256));
  // Sample the exposed ability set, never cooldowns or switch parity.
  // Flutter is an instantaneous switch signal, not the weapon lifetime.
  let prior;
  for(const frame of data.frames){
   const buttons=frame[2]?.[actor]?.[9];
   if(!Array.isArray(buttons))continue;
   const sword=buttons.some(r=>r?.[0]===echo),fork=buttons.some(r=>r?.[0]===rush);
   if(sword===fork)continue;
   const weapon=sword?'katana':'sai';
   if(prior!==weapon)changes.push([Math.max(0,millis(frame[1])),weapon]);
   prior=weapon;
  }
  const family=(j,k)=>j+':'+k;
  function state(target,kind,key,from,to,normal,mask,handle){
   if(kind===flutter+'sai'||kind===flutter+'katana'){
    if(target===actor&&key===swap)changes.push([from,kind.slice(flutter.length)]);
    return;
   }
   if(active.get(kind)!==key&&!(stun(kind)&&(key===sai||key===blade||key===veil)))return;
   if((target===actor)!==[guard,pull,immune,smoke,rushing].includes(kind))return;
   if(!key||!(to>from)||![from,to].every(Number.isSafeInteger))return;
   const life=b.life[target]||[],i=last(life,from);
   if(i>=0&&life[i+3]===0)to=Math.min(to,life[i+2]);
   const s={target,kind,key,from,to,normal,mask,handle},id=family(target,kind);
   if(!states.has(id))states.set(id,[]);
   states.get(id).push(s);
  }
  for(const r of b.links){
   const key=cfg(r[8]),kind=cfg(r[2]);
   if(r[3]!==actor||!key?.startsWith('kez_')||!data.heroNames[r[1]]||
      ![r[6],r[7],r[11]].every(valid)||(r[1]===actor)!==(r[6]===r[7]))continue;
   const stop=r[9]===-1?(r[10]>0?Math.min(end,r[0]+r[10]):end):r[9];
   state(r[1],kind,key,r[0],stop,r[10],r[12],r[6]);
  }
  // A legacy export can keep the actual log transitions even when the
  // private movement modifier or control-point geometry is unavailable.
  for(const list of statuses)for(const s of list){
   if(s.actor!=='kez'||s.stolen||!s.skill?.startsWith('kez_'))continue;
   const from=Math.max(0,millis(s.from)),to=Number.isFinite(s.end)?millis(s.end):end;
   if(states.get(family(s.target,s.kind))?.some(r=>r.handle&&Math.abs(r.from-from)<=70))continue;
   state(s.target,s.kind,s.skill,from,to,Number.isFinite(s.expectedEnd)?millis(s.expectedEnd)-from:0,s.mask);
  }
  changes.sort((a,b)=>a[0]-b[0]);
  const weapons=changes.flat(),self=k=>states.get(family(actor,k))||[];
  const guards=self(guard),pulls=self(pull),overlap=(s,t)=>s.from<=t&&t<s.to;
  const releases=[],special=new Map(),travel=new Set(),rounds=new Map();
  for(const c of b.casts)if(live(c)){
   const key=castKey(c);
   if(key===cancel){
    for(const s of guards)if(overlap(s,c[0]))s.to=c[0];
   }else if(key===dance)releases.push(c[0]);
  }
  for(const rows of states.values())for(const s of rows){
   const {target,kind,key,from,to}=s;
   if(kind===mark||kind===guard||kind===pull)continue;
   if(kind===immune&&target===actor){
    // The channel starts on immunity, before the ability log. Its disappearance
    // can pre-empt the channel. A missed cast never schedules strikes.
    const release=releases.find(t=>from<=t&&t<=from+1100);
    cues.add('prep',s,from,Math.min(to,release??from+1000));
    continue;
   }
   if(stun(kind)&&key===sai){
    const marked=states.get(family(target,mark))?.some(m=>m.from===from&&(!m.handle||!s.handle||m.handle===s.handle));
    s.parry=!!marked&&guards.some(g=>overlap(g,from));
   }
   cues.add('state',s,from,kind===blind?Math.min(to,from+430):to);
  }
  for(const z of b.regions){
   const c=b.casts[z[2]],key=castKey(c),origin=z.slice(4,6),axis=z.slice(16,18);
   if(!live(c)||!(z[9]&8)||!pt(origin)||z[0]<c[0])continue;
   const from=z[0],radius=z[6];
   if(key===claw&&(z[9]&512)&&pt(axis)&&z[1]>from&&z[20]>0&&z[20]<8000){
    const grip=pulls.find(s=>s.from>=from&&s.from<z[1]+70&&s.from-from<1500);
    // Combat and network clocks can differ by a packet. An earlier
    // particle destruction beyond that tolerance breaks the tether.
    const until=grip&&grip.to<=z[1]+70?grip.to:z[1];
    if(until<=from||until-from>4000)continue;
    const target=z[3]===c[7]?c[3]:-1;
    cues.add('hook',{key,c,origin,axis,target,grip,z},from,until);
    if(grip&&until===grip.to&&!z[3])cues.add('land',{key,c},until,until+340);
    travel.add(z[2]);special.set(z[2],from);
    continue;
   }
   if(z[3]!==c[5]||!(radius>0&&radius<5000)||!(z[9]&2048))continue;
   if(key===echo||key===dance){
    if(key===echo&&(!pt(axis)||!(z[9]&512)))continue;
    const n=rounds.get(z[2])||0;
    rounds.set(z[2],n+1);
    cues.add('wave',{key,c,origin,axis,radius,n},from,from+(key===echo?285:205));
   }else if(key===veil&&z[20]>0&&z[20]<5000){
    cues.add('veil',{key,c,origin,radius,speed:z[20]},from,from+Math.ceil(radius*1000/z[20]));
   }else if(key===sai&&pt(axis)){
    const s=guards.find(x=>Math.abs(x.from-from)<=70);
    if(!s)continue;
    cues.add('guard',{key,c,radius,vector:axis.map((q,i)=>q-origin[i])},Math.max(from,s.from),s.to);
   }else continue;
   if(!special.has(z[2]))special.set(z[2],from);
  }
  for(const r of b.moves){
   const c=b.casts[r[2]];
   if(!live(c)||castKey(c)!==rush||r[3]!==actor||r[0]<c[0]||r[1]<=r[0]||!valid(r[10])||
      !pt(r.slice(4,6))||!pt(r.slice(6,8)))continue;
   if(!self(rushing).some(s=>overlap(s,r[0])))continue;
   cues.add('dash',{key:rush,c,r},r[0],r[1]+250);
  }
  function at(out,t,side){
   const draw=out.kez=[],where=hero(actor,t,side);
   // Keep original log details, Talon Toss and tracked Falcon echoes. Only
   // replace generic drawings whose actual geometry was recovered.
   out.areas=out.areas.filter(a=>!special.has(a.cast));
   out.flights=out.flights.filter(a=>!travel.has(a.cast));
   out.moves=out.moves.filter(a=>a.key!==rush||a.actor!==actor);
   out.channels=out.channels.filter(a=>a.key!==dance||a.actor!==actor||!self(immune).length);
   out.casts=out.casts.filter(a=>a.actor!==actor||
    a.key!==cancel&&a.key!==swap&&!(special.get(a.cast)<=t)&&!(a.key===rush&&self(rushing).some(s=>overlap(s,t))));
   out.hits=out.hits.filter(h=>h.actor!==actor||h.key!==blade&&h.key!==sai&&h.key!==veil&&
    (h.key!==echo&&h.key!==dance||p.layers.areas&&t-h.at<(h.key===echo?285:205))&&(h.key!==claw||p.layers.flights));
   for(const h of out.hits)if(h.actor===actor&&(h.key===echo||h.key===claw))h.flash=h.kezFlash=true;
   if(where&&allowedKey(swap)){
    const i=last(weapons,t);
    if(i>=0)draw.push({kind:'weapon',actor,key:swap,weapon:weapons[i+1]});
   }
   for(const {kind,row:s,from,end:stop} of cues.at(t)){
    const {key,c}=s;
    if(!allowedKey(key))continue;
    if(kind==='state'){
     const {target,mask}=s,point=hero(target,t,side);
     if(!p.layers.states||!allowed(p,'state',s.kind)||!point||s.kind===smoke&&!own(actor,side)||
        !own(target,side)&&(!visible(mask,side)||!known(target,from,side)))continue;
     const reveal=own(actor,side)||visible(mask,side)&&known(actor,from,side)&&known(actor,t,side);
     if(!reveal&&!own(target,side))continue;
     const text=s.kind===blind?'致盲':s.kind===smoke?'隐身':s.kind===rushing?'天隼冲击':
      s.kind===stab?'锁定':!reveal?'眩晕':s.parry?'招架眩晕':key===blade?'背刺眩晕':'攻击眩晕';
     const remaining=s.normal>0&&s.kind!==blind?Math.max(0,s.normal+from-t):0;
     draw.push({kind,key:reveal?key:null,target,text,remaining,from});
     continue;
    }
    if(kind==='prep'){
     if(p.layers.states&&where&&(own(actor,side)||visible(s.mask,side)&&known(actor,from,side)))
      out.channels.push({key,actor,bar:true,normal:1000,elapsed:t-from});
     continue;
    }
    if(!showCast(c,side,t)||!own(actor,side))continue;
    const phase=(t-from)/(stop-from);
    if(kind==='hook'){
     if(!where||!p.layers.flights)continue;
     const {z,grip,target}=s,i=last(z[11],t,4);
     if(z[3]&&side!=='all'&&(!visible(z[8],side)||i<0||!visible(z[11][i+3],side)))continue;
     const anchor=target>=0?hero(target,t,side):i>=0?z[11].slice(i+1,i+3):s.axis;
     if(!anchor||target>=0&&!known(target,from,side))continue;
     const latched=!!grip&&t>=grip.from;
     const distance=Math.hypot(anchor[0]-s.origin[0],anchor[1]-s.origin[1]);
     const progress=latched?1:Math.min(1,(t-from)*z[20]/1000/Math.max(1,distance));
     const tip=anchor.map((q,j)=>s.origin[j]+(q-s.origin[j])*progress);
     draw.push({kind,key,actor,cast:z[2],where,tip,latched,tree:!z[3],target,
      trail:latched?hero(actor,Math.max(grip.from,t-150),side):null});
    }else if(kind==='land'){
     const dest=hero(actor,from,side);
     if(where&&dest&&p.layers.flights)draw.push({kind,key,actor,dest,phase});
    }else if(kind==='dash'){
     const {r}=s,target=r[9];
     if(!where||!p.layers.flights||side!=='all'&&(!visible(r[8],side)||target<0||
       !known(target,from,side)||!known(target,t,side)))continue;
     const dest=t>=r[1]?r.slice(6,8):where;
     draw.push({kind,key,actor,target,origin:r.slice(4,6),dest,phase});
    }else if(p.layers.areas){
     if(kind==='guard'){
      if(where)draw.push({kind,key,actor,origin:where,axis:where.map((q,i)=>q+s.vector[i]),radius:s.radius});
     }else if(kind==='wave'){
      draw.push({kind,key,origin:s.origin,axis:s.axis,radius:s.radius,phase,number:s.n+1});
     }else if(kind==='veil')draw.push({kind,key,origin:s.origin,radius:(t-from)*s.speed/1000,phase});
    }
   }
  }
  return {at};
 }
 function draw({scene,points,ctx,px,unit,size,art,place,reserve,free,w,h,pinAnnotation,arrow,path,band,circle,drawHookHead,drawChain,label,zoom}){
  for(const s of scene.kez||[]){
   const pin=points.find(q=>q.i===(s.target??s.actor));
   if(s.kind==='weapon'){
    if(!pin||pin.x<0||pin.y<0||pin.x>w||pin.y>h)continue;
    const sword=s.weapon==='katana',ink=sword?'#ffcf7b':'#92f4f7',e=size/2;
    const options=[[-e-20,-e-3],[-e-20,e-12],[e+8,e-12]];
    const spot=options.find(([x,y])=>free(pin.u+x,pin.v+y,16,16));
    const shape=sword?'M3 14L6 11M4 9L8 13M6 10Q13 4 14 2Q14 7 8 11':
     'M3 14L10 2M4 6L6 9L10 9M13 14L6 2M12 6L10 9L6 9';
    const html='<svg viewBox="0 0 16 16" role="img" aria-label="'+(sword?'影武长刀':'翔影之钗')+
     '"><path d="'+shape+'"/></svg>';
    if(spot){
     const x=pin.u+spot[0],y=pin.v+spot[1];
     place('kezWeapon',x,y,html,'color:'+ink);
     reserve(x,y,16,16);
    }else pinAnnotation(pin,16,16,'kezWeapon',html,'color:'+ink,false,true);
   }else if(s.kind==='state'&&pin){
    const value=s.remaining?' '+Math.max(.1,s.remaining/1000).toFixed(1)+'秒':'';
    const ink=s.key===rush?'#8af5fc':s.key===veil?'#d9b8ff':'#ffcf86';
    const caption=s.text+value,icon=s.key?art(s.key):'';
    const html=icon+'<b>'+caption+'</b>';
    const width=12+(icon?20:0)+s.text.length*11+value.length*7;
    if(!pinAnnotation({...pin,anchorColor:ink},width,21,'battleLabel kezState',html,'--accent:'+ink,false,true))
     label(s.key||veil,[pin.u,pin.v],1,-1,icon,caption,ink);
   }else if(s.kind==='wave'){
    const start=px(s.origin),r=s.radius*unit;
    ctx.save();ctx.globalAlpha=1-s.phase*.65;
    if(s.key===echo){
     const tip=px(s.axis);
     band(start,tip,r,r,s.number===1?'#ffd585':'#8df7ff');
     if(zoom>=2)label(echo,tip,4,1,'',s.number===1?'首刀':'回音 '+(s.number-1),'#fff3cb');
    }else{
     circle(...start,r,'#ffae4924','#ffdc86',2);
     circle(...start,r*(.6+.37*s.phase),null,'#fff1c7',1.2,[5,4]);
     if(zoom>=2)label(dance,start,3,-1.1,art(dance),'猛禽之舞 '+s.number,'#ffdd9c');
    }
    ctx.restore();
   }else if(s.kind==='veil'){
    const start=px(s.origin),r=s.radius*unit;
    ctx.save();ctx.globalAlpha=Math.min(1,(1-s.phase)*7);
    circle(...start,r,'#9584e013','#bfa6ffad',2.2);
    circle(...start,r*.91,null,'#aa98ee72',2.4,[4,5]);
    ctx.restore();
   }else if(s.kind==='guard'){
    const a=px(s.origin),b=px(s.axis),angle=Math.atan2(b[1]-a[1],b[0]-a[0]);
    const r=Math.max(size/2+8,s.radius*unit);
    ctx.beginPath();ctx.moveTo(...a);ctx.arc(...a,r,angle-Math.PI/2,angle+Math.PI/2);ctx.closePath();
    ctx.fillStyle='#80f1ff3d';ctx.fill();ctx.strokeStyle='#84f5ff';ctx.lineWidth=1.6;ctx.stroke();
    arrow(a,[a[0]+r*Math.cos(angle),a[1]+r*Math.sin(angle)],'#c0fcff',1.7);
   }else if(s.kind==='hook'){
    // On contact, stop at the visible rim of a displaced portrait. The
    // underlying hook and travel samples retain their world coordinates.
    const attached=s.latched&&pin,body=points.find(q=>q.i===s.actor);
    const a=attached&&body?[body.u,body.v]:px(s.where),tip=attached?[pin.u,pin.v]:px(s.tip);
    const ink=s.latched?'#ffe797':'#daf7ff',angle=Math.atan2(tip[1]-a[1],tip[0]-a[0]);
    const edge=size/2+3,head=attached?[tip[0]-edge*Math.cos(angle),tip[1]-edge*Math.sin(angle)]:tip;
    if(s.trail)arrow(px(s.trail),a,'#ffcc76',2.2);
    drawChain(a,head,ink);
    drawHookHead(head,angle,ink);
    if(s.latched){
     circle(...tip,attached?edge:6,attached?null:'#1d160b63',ink,1.6);
     if(zoom>=2)label(claw,tip,3,-.9,art(claw),s.tree?'挂树':'抓住',ink);
    }
   }else if(s.kind==='land'){
    circle(...px(s.dest),size/2+4+s.phase*8,null,'#ffe797',1.8,[5,3]);
   }else if(s.kind==='dash'){
    const a=px(s.origin),b=px(s.dest);
    const length=Math.hypot(b[0]-a[0],b[1]-a[1]);
    const f=length>size/2+8?1-(size/2+2)/length:1;
    path([a,b],'#07383f',4);path([a,b],'#85fcff',2);
    arrow(a,a.map((x,i)=>x+(b[i]-x)*f),'#85fcff',2);
    if(pin)circle(pin.u,pin.v,size/2+3,null,'#85fcff',1.4,[4,3]);
   }
  }
 }
 return {skills,create,draw,replaces};
 })();
 const recommended=new Set(["kez_echo_slash","kez_falcon_rush","kez_grappling_claw","kez_kazurai_katana","kez_raptor_dance","kez_ravens_veil","kez_shodo_sai","kez_switch_weapons","kez_talon_toss"]);
 function defaultSkill(k,mode,stolen){
  if(mode==='ultimate')return BattleCatalog.ultimates.has(k);
  if(stolen===true)return true;
  return recommended.has(k)||BattleCatalog.recommended.has(k);
 }
 function stateCategory(k,flags){
  if(["modifier_kez_falcon_rush","modifier_kez_ravens_veil_buff"].includes(k))return 'buff';
  if(k==="modifier_kez_katana_shard_debuff")return 'stun';
  if(flags&2)return 'root';
  if(flags&4)return 'silence';
  if(k==="modifier_kez_talon_toss_silence")return 'silence';
 }
 const defaultState=k=>k==="modifier_kez_ravens_veil_blind";
 return {...overlay, defaultSkill, stateCategory, defaultState};
});
