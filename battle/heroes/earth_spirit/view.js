register('earth_spirit',{
 colors:{'earth_spirit_stone_caller':'#79e8b8','earth_spirit_boulder_smash':'#ffd07a','earth_spirit_rolling_boulder':'#4dffb8','earth_spirit_geomagnetic_grip':'#72e6ff','earth_spirit_magnetize':'#6bff9e','earth_spirit_petrify':'#9af5d4'}
},({color,clamp,art,title,switchText,switchName,tau,esc})=>{
 const esMag='earth_spirit_magnetize';
 const esPetrify='earth_spirit_petrify';
 const esStone='earth_spirit_stone_caller';
 const esSmash='earth_spirit_boulder_smash';
 const esGrip='earth_spirit_geomagnetic_grip';
 const esRoll='earth_spirit_rolling_boulder';
 function area({viewport:{px,unit,inView,zoom},paint:{ctx,circle,band,hatch,path},overlay:{label,unitGroups}},z){
  const k = z.key,
    [x, y] = px(z.point),
    r = z.radius * unit,
    tint = color(k);
  if ((k === esMag || k === esPetrify) && z.impact && r > 0) {
    if (!inView([x, y], r + 6)) return;
    const ph = clamp(z.phase, 0, 1);
    ctx.save();
    ctx.globalAlpha = 1 - ph * .90;
    if (k === esMag) {
      const spread = !!z.secondary,
        edge = spread ? '#4fffe0' : '#6bff9e';
      circle(x, y, r, spread ? '#4fffe01c' : '#6bff9e28', edge, spread ? 1.75 : 2.1, spread ? [6, 4] : []);
      circle(x, y, r * (.35 + .65 * ph), null, '#d9fff0', 1.25);
      if (spread) circle(x, y, 4.5, '#a8ffdf', '#0c241d', 1.3);
    } else {
      circle(x, y, r, '#8ef7d234', '#b9ffe6', 2.1);
      circle(x, y, r * (.30 + .70 * ph), null, '#ecfff7', 1.4);
      circle(x, y, 5, '#d9fff0', '#1b3b32', 1.3);
    }
    ctx.restore();
    return;
  }
  if (z.axis) {
    const end = px(z.axis);
    if (r > 0) {
      const start = [x, y], wall = z.shape === 2, ink = wall ? '#a0e8ff' : tint;
      band(start, end, r, r, ink, wall, z.warning);
      if (wall && !z.warning)
        hatch(start, end, r, ink, '#e1f9fece', z.formation == null ? null : z.formation * unit);
    } else path([[x, y], end], '#ccacff', 2.5);
    if (zoom >= 2.1) label(k, end, 5, -.65, art(k), title(k), tint, z.cast);
    return;
  }
  if (!inView([x, y], r + 3)) return;
  if (z.impact) {
    ctx.save();
    ctx.globalAlpha = 1 - z.phase * z.phase;
    if (r > 0) {
      circle(x, y, r, tint + '36', tint, 1.8, []);
      circle(x, y, r * (.45 + .55 * z.phase), null, tint, 1.2);
    } else {
      path([[x - 4, y], [x + 4, y]], tint, 2);
      path([[x, y - 4], [x, y + 4]], tint, 2);
    }
    ctx.restore();
    if (zoom >= 2.1) label(k, [x, y], 5, -.6, art(k), title(k), tint, z.cast);
    return;
  }
  if (z.unit) {
    if (k === esStone) {
      if (!inView([x, y], 14)) return;
      const sr = clamp(unit * 48, 5.4, 8.6),
        mag = !!z.magnetized;
      if (mag) circle(x, y, sr + 3.2, '#6bff9e28', '#6bff9ed8', 1.5);
      const pts = [[x, y - sr], [x + sr * .86, y - sr * .42], [x + sr * .72, y + sr * .76], [x - sr * .18, y + sr], [x - sr * .86, y + sr * .46], [x - sr * .72, y - sr * .58]];
      ctx.beginPath();
      ctx.moveTo(...pts[0]);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(...pts[i]);
      ctx.closePath();
      ctx.fillStyle = mag ? '#267c5c' : '#2e5c4e';
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = '#0a1714';
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(...pts[0]);
      ctx.lineTo(...pts[1]);
      ctx.lineTo(x + sr * .1, y + sr * .08);
      ctx.lineTo(...pts[5]);
      ctx.closePath();
      ctx.fillStyle = mag ? '#8dffcc' : '#7de0b7';
      ctx.fill();
      path([[x, y - sr], [x + sr * .1, y + sr * .08], [x - sr * .18, y + sr]], '#0e241d', .9);
      path([pts[5], [x + sr * .1, y + sr * .08], pts[2]], mag ? '#d9fff0' : '#b3f5d9', .85);
      return;
    }
    if (r > 0) circle(x, y, r, null, tint, 1.1, [4, 4]);
    circle(x, y, 4, '#111e29', tint, 1.3);
    path([[x - 2, y], [x + 2, y]], tint);
    path([[x, y - 2], [x, y + 2]], tint);
    if (zoom >= 2.5 && z.unitKey && inView([x, y], 8) && !unitGroups.has(z.cast)) {
      // Keep at most one secondary caption for a group such as ten wards.
      unitGroups.add(z.cast);
      label(k, [x, y], 8, -.6, art(k), title(k));
    }
    return;
  }
  if (!z.radius) {
    circle(x, y, 4, tint + '88', tint, 1.2);
    if (zoom >= 2.1) label(k, [x, y], 5, -.6, art(k), z.warning ? '预警' : title(k), tint, z.warning ? null : z.cast);
    return;
  }
  {
    const band = z.shape === 1;
    circle(x, y, r, band ? null : tint + (z.warning ? '0b' : '20'), tint, z.warning ? 1 : 1.4, z.warning ? [2, 5] : [6, 4]);
    if (band && r > 4) circle(x, y, r - 4, null, tint + 'aa', 1);
    const a = -.55;
    if (zoom >= 2.1) label(k, [x + Math.cos(a) * r * .94, y + Math.sin(a) * r * .94], 4, a, '', (z.warning ? '预警 · ' : '') + title(k), tint, z.cast);
  }
 }
 function move({points,viewport:{px,size,zoom},paint:{circle,path,arrow},overlay:{label}},m){
  const a = px(m.origin),
    b = px(m.dest),
    dist = Math.hypot(a[0] - b[0], a[1] - b[1]);
  if (dist < 4) return;
  if (m.key === esSmash || m.key === esGrip) {
    const tint = m.key === esGrip ? '#7bffc4' : m.ally ? '#78f5c8' : '#ffd07a';
    const occupied = points.some(p => p.i === m.actor && Math.hypot(p.u - b[0], p.v - b[1]) <= size * .6);
    const trim = occupied ? Math.min(size / 2 + 3, dist * .45) / dist : 0;
    const tip = [b[0] + (a[0] - b[0]) * trim, b[1] + (a[1] - b[1]) * trim];
    circle(...a, m.self && m.castType === 8 ? 5.5 : 3.8, '#0d1e1b', tint, 1.4);
    path([a, tip], '#101d21', 4.2);
    arrow(a, tip, tint, 2.15, m.key === esGrip);
    if (m.ended) circle(...b, occupied ? size / 2 + 3 : 4.5, tint + '24', tint, 1.5);
    if (m.key === esSmash && m.self && m.castType === 8 && zoom >= 2) label(esSmash, a, 5, -.9, art(esSmash), '自踢', tint, m.cast);
    return;
  }
  const stroke = '#ffda8a';
  circle(...a, 4, null, stroke, 1.2);
  arrow(a, b, '#ffd282ad', 1.3, true);
  circle(...b, 4, stroke + '55', stroke);
 }
 function cast({points,scene,time,viewport:{px,zoom},paint:{arrow},overlay:{label}},c){
  if (c.superseded) return;
  const pin = points.find(q => q.i === c.actor),
    k = c.key;
  if (k === esRoll && scene.earthSpiritFlows?.some(f => f.cast === c.cast)) return;
  if ((k === esSmash || k === esGrip) && (scene.earthSpiritFlows?.some(f => f.cast === c.cast) || scene.moves.some(m => m.cast === c.cast))) return;
  if (k === esMag && (scene.areas.some(z => z.cast === c.cast && z.key === esMag) || [...(scene.earthSpiritStates?.values() ?? [])].some(m => m.mode === 0 && m.actor === c.actor))) return;
  if (k === esPetrify && (scene.areas.some(z => z.cast === c.cast && z.key === esPetrify) || [...(scene.earthSpiritStates?.values() ?? [])].some(m => m.mode === 2 && m.actor === c.actor))) return;
  const unit = scene.areas.find(z => z.replica && z.cast === c.cast);
  const a = pin && !c.spirit && !c.inFlight ? [pin.u, pin.v] : px(unit?.point ?? c.point);
  if (c.aim && c.origin[0] > 0 && time - c.at < 500) arrow(px(c.origin), px(c.aim), '#e1f7ffbb', 1.1, true);
  if (scene.flights.some(f => f.cast === c.cast && f.key === k)) return;
  if (scene.channels.some(ch => ch.bar && !ch.interrupted && ch.cast === c.cast && ch.key === k)) return;
  const suffix = c.interrupted ? ' · 中断' : c.toggle === 8 || c.toggle === 16 ? ' · ' + switchText(k, c.toggle === 8) : c.trigger ? ' · 触发' : '';
  const caption = '' + (c.toggle ? switchName(k) : title(k)) + suffix;
  label(k, a, 6, -1.1, art(k), zoom >= 2 || c.interrupted ? caption : '', color(k), suffix || unit ? null : c.cast);
 }
 function action({points,viewport:{px,zoom},overlay:{label}},action){
  const pin = points.find(q => q.i === action.actor),
    k = action.key;
  const a = pin ? [pin.u, pin.v] : px(action.point);
  const note = ['自动关', '自动开', '触发'][action.type];
  label(k, a, 7, -1.38, art(k), zoom >= 2 ? title(k) + ' · ' + note : note);
 }
 function flight({viewport:{px,unit,zoom,inView},paint:{arrow,circle,band,path,ctx},overlay:{label,trails}},f){
  const a = px(f.tail),
    b = px(f.head),
    tint = f.attack ? '#f8e5c7' : color(f.key);
  if (f.reflected) {
    arrow(a, b, '#f2beff', 2.4);
    circle(...b, 4, '#f2beff', '#844bd1');
    label(f.key, b, 1, -.85, art(f.key), '反弹', '#f2beff');
    return;
  }
  if (f.cone) {
    const near = f.cone[2] * unit,
      far = f.cone[3] * unit;
    if (near !== far) band(px(f.cone.slice(0, 2)), b, near, far, tint);else if (zoom >= 2 && Math.hypot(b[0] - a[0], b[1] - a[1]) > .5) {
      // A narrow projectile only affects its moving front. Leave the
      // space it has already passed clear, even on a long-range shot.
      const d = Math.atan2(b[1] - a[1], b[0] - a[0]),
        x = Math.sin(d) * far,
        y = Math.cos(d) * far;
      path([[b[0] - x, b[1] + y], [b[0] + x, b[1] - y]], tint + '95', 1.2, [3, 3]);
    }
  }
  if (f.attack) {
    path([a, b], tint + '88', .95);
    circle(...b, 1.4, tint);
    return;
  }
  {
    ctx.save();
    ctx.shadowBlur = 6;
    ctx.shadowColor = tint;
    path([a, b], tint + '50', 6);
    arrow(a, b, tint, 2.1);
    circle(...b, 2.3, '#fff');
    ctx.restore();
  }
  if (zoom >= 2 && inView(b, 8)) {
    const group = trails.find(g => g.key === f.key && g.cast === f.cast && g.actor === f.actor && Math.hypot(g.point[0] - b[0], g.point[1] - b[1]) <= 64);
    if (group) group.count++;else trails.push({
      key: f.key,
      cast: f.cast,
      actor: f.actor,
      point: b,
      count: 1
    });
  }
 }
 function flightLabel({overlay:{label}},g){
  label(g.key,g.point,3,-.9,'',title(g.key)+(g.count>1?' ×'+g.count:''));
 }
 function hit({scene,viewport:{px,inView,size,zoom},paint:{ctx,circle},overlay:{label}},hit){
  const [x, y] = px(hit.point),
    tint = color(hit.key);
  if (!inView([x, y], 20)) return;
  ctx.save();
  ctx.globalAlpha = 1 - hit.phase * .9;
  if (hit.amount > 0 && hit.countered) {
    circle(x, y, size / 2 + 4 + hit.phase * 13, '#d072ff28', '#ffbcfb', 2.2);
    if (zoom >= 2 && !scene.reflections?.some(m => m.aim && m.target === hit.target && m.spell === hit.key && m.at === hit.at)) label(hit.key, [x, y], 2, 1.4, '', '−' + hit.amount, '#ffbacb');
  } else circle(x, y, 5 + hit.phase * 15, null, tint, 1.4);
  ctx.restore();
 }
 function channel({points,overlay:{label},paint:{ctx,circle},viewport:{size,px}},c){
  const pin = points.find(q => q.i === c.actor);
  if (c.interrupted) {
    if (pin) label(c.key, [pin.u, pin.v], 2, -1, art(c.key), '提前结束');
    return;
  }
  if (pin) {
    if (c.truncated) label(c.key, [pin.u, pin.v], 1, -1, art(c.key), '录像结束');
    const frac = c.normal > 0 ? Math.min(1, c.elapsed / c.normal) : .33;
    const a = c.normal > 0 ? -Math.PI / 2 : c.elapsed / 200;
    ctx.beginPath();
    ctx.arc(pin.u, pin.v, size / 2 + 3, a, a + tau * frac);
    ctx.strokeStyle = color(c.key);
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }
  if (c.dest) {
    const a = px(c.dest);
    circle(...a, 10, '#7de9fb26', '#9cf1ff', 1.4, [3, 3]);
    label(c.key, a, 5, -1, '', '传送');
  }
 }
 function drawStatuses({scene,points,viewport:{px,inView,size},paint:{circle,ctx},overlay:{pinAnnotation}}){
  const esMarks=[...(scene.earthSpiritStates?.values()??[])].sort((a,b)=>a.mode-b.mode);
  for(const m of esMarks){
   const tint=m.mode===0?(m.flags&2?'#b8ff9e':'#6bff9e'):m.mode===1?'#e2a6ff':m.mode===2?'#9af5d4':'#ffd97d';
   const pin=m.stone?(()=>{const [u,v]=px(m.point);return {u,v,anchorColor:tint+'b8'}})():points.find(p=>p.i===m.target);
   if(!pin||!inView([pin.u,pin.v],19))continue;
   const clock=m.remaining>0?(Math.max(100,m.remaining)/1000).toFixed(1):'';
   const desc=m.label+(clock?' '+clock+'秒':'');
   const glyph=m.mode===0?(m.flags&2?'自':''):m.mode===1?(m.flags&1?'磁':'×'):m.mode===2?(m.stone?'石':''):'✦';
   const markup=show=>'<span aria-label="'+esc(desc)+'">'+art(m.key)+(glyph?'<em aria-hidden="true">'+glyph+'</em>':'')+
    (show&&clock?'<b>'+clock+'</b>':'')+'</span>';
   const cls='battleHeroMark battleStatusTimer esTimer esTimer'+m.mode,ink='--mark-color:'+tint+';';
   if(m.stone)circle(pin.u,pin.v,8.5,'#7ef7c824',tint,1.8);
   if(m.mode===2&&!m.stone&&m.normal>0&&m.remaining>0){
    ctx.beginPath();ctx.arc(pin.u,pin.v,size/2+4,-tau/4,tau*(m.remaining/m.normal-.25));
    ctx.strokeStyle=tint;ctx.lineWidth=2;ctx.stroke();
   }else if(m.mode===3&&m.normal>0&&m.remaining>0){
    ctx.beginPath();ctx.arc(pin.u,pin.v,size/2+4,-tau/4,tau*(m.remaining/m.normal-.25));
    ctx.strokeStyle=tint;ctx.lineWidth=1.9;ctx.stroke();
   }
   if(!pinAnnotation(pin,clock?42:18,18,cls,markup(true),ink,true,true))
    pinAnnotation(pin,18,18,cls,markup(false),ink,true,true);
  }
 }
 function drawFlowOrigins({scene,points,viewport:{inView},overlay:{pinAnnotation}}){
  for(const f of scene.earthSpiritFlows??[]){
   if(f.mode!==0)continue;
   const pin=points.find(p=>p.i===f.actor);
   if(!pin||!inView([pin.u,pin.v],24))continue;
   if(f.phase==='prep'){
    const clock=(Math.max(100,f.prepRemaining)/1000).toFixed(1),tint='#9be0ff';
    const pct=Math.round(clamp(f.prepProgress,0,1)*100);
    const desc='巨石翻滚准备 '+clock+'秒';
    const markup='<span aria-label="'+esc(desc)+'">'+art(esRoll)+'<b>'+clock+'</b><i></i></span>';
    pinAnnotation(pin,46,20,'battleHeroMark battleEsPrep',markup,
     '--mark-color:'+tint+';--channel-progress:'+pct+'%;',true,true);
   }else if(f.phase==='done'&&(f.outcome===2||f.outcome===3)){
    const tint='#ff9d7e',text=f.outcome===2?'翻滚打断':'翻滚中断';
    pinAnnotation(pin,54,19,'battleChannelResult','<span aria-label="'+text+'">'+text+'</span>',
     '--channel-color:'+tint+';',true,true);
   }
  }
 }
 function drawFlows({scene,points,time,paint:{ctx,path,arrow,circle},viewport:{px,inView,unit,size}}){
  for(const f of scene.earthSpiritFlows??[]){
   ctx.save();
   ctx.globalAlpha=1-clamp(f.fade??0,0,1)*.88;
   if(f.mode===0){
    const pin=points.find(p=>p.i===f.actor);
    const pts=f.points.map(px);
    if(f.phase==='prep'&&f.aim){
     const origin=pin?[pin.u,pin.v]:pts[0],target=px(f.aim);
     const dx=target[0]-origin[0],dy=target[1]-origin[1],d=Math.hypot(dx,dy);
     if(d>2&&inView(origin,24)){
      const reach=Math.min(d,clamp(unit*380,28,48));
      const tip=[origin[0]+dx*reach/d,origin[1]+dy*reach/d];
      path([origin,tip],'#0d1e2b',4);
      arrow(origin,tip,'#9be0ff',2,true);
     }
    }
    if(pts.length>=2){
     const enh=!!f.enhanced;
     const head=pts.at(-1),prev=pts.at(-2),seg=Math.hypot(head[0]-prev[0],head[1]-prev[1]);
     if(enh){
      path(pts,'#0a2c22',6.8);
      path(pts,'#4dffb8',3.4);
      path(pts,'#e6fff5',1.2);
      if(seg>2)arrow(prev,head,'#4dffb8',2.4);
      if(f.phase==='roll'&&pin)circle(pin.u,pin.v,size/2+4,'#4dffb828','#8effd2',2.2);
     }else{
      path(pts,'#122333',4.4);
      path(pts,'#9be0ff',2.2);
      if(seg>2)arrow(prev,head,'#9be0ff',1.9);
     }
     circle(...pts[0],3.2,'#0d1c22',enh?'#4dffb8':'#9be0ff',1.2);
    }
    if(f.enhanced&&f.stonePoint&&f.stoneAt>=0&&time-f.stoneAt<=420){
     const sp=px(f.stonePoint),ph=clamp((time-f.stoneAt)/420,0,1);
     if(inView(sp,20)){
      ctx.globalAlpha=1-ph*.92;
      circle(sp[0],sp[1],5+ph*11,'#4dffb834','#bfffdf',1.8);
      for(let i=0;i<4;i++){
       const a=i*Math.PI/2+.4,r0=3+ph*4,r1=7+ph*12;
       path([[sp[0]+Math.cos(a)*r0,sp[1]+Math.sin(a)*r0],[sp[0]+Math.cos(a)*r1,sp[1]+Math.sin(a)*r1]],'#d9fff0',1.4);
      }
     }
    }
   }else{
    const pts=f.points.map(px),origin=px(f.origin),tint=f.mode===1?'#ffd07a':'#72e6ff';
    if(pts.length>=2){
     path(pts,'#0f1c22',4.4);
     path(pts,tint,2.2,f.mode===2?[5,3]:[]);
     const head=pts.at(-1),prev=pts.at(-2);
     if(Math.hypot(head[0]-prev[0],head[1]-prev[1])>2)arrow(prev,head,tint,2);
    }
    if(inView(origin,12))circle(...origin,3.5,'#111e24',tint,1.3);
   }
   ctx.restore();
  }
 }
 function drawStonePortraits({scene,markers:{decorate}}){
  for(const m of scene.earthSpiritStates.values())if(m.mode===2&&!m.stone)decorate(m.target,50,'battlePetrified');
 }
 return {area,move,cast,action,flight,flightLabel,hit,channel,layers:[
  {stage:'afterTimers',order:50,on:['earthSpiritStates'],draw:drawStatuses},
  {stage:'afterTimers',order:60,on:['earthSpiritFlows'],draw:drawFlowOrigins},
  {stage:'afterMoves',order:10,on:['earthSpiritFlows'],draw:drawFlows},
  {stage:'markers',order:70,on:['earthSpiritStates'],draw:drawStonePortraits}
 ]};
});
