register('rubick',{
 colors:{'rubick_telekinesis':'#baff77','rubick_fade_bolt':'#5aff86','rubick_spell_steal':'#c3ff91'}
},({color,art,title,switchText,switchName,tau,esc,Replay,lookup})=>{
 const steal='rubick_spell_steal';
 const lift='rubick_telekinesis';
 const bolt='rubick_fade_bolt';
 function displacement(path,arrow,circle,a,b,ink){
  if(Math.hypot(a[0]-b[0],a[1]-b[1])<1)return;
  path([a,b],'#16142f',4);arrow(a,b,ink,2.4);circle(...a,2.3,ink,'#16142f',1);
 }
 function area({viewport:{px,unit,zoom,inView},paint:{band,hatch,path,ctx,circle},overlay:{label,unitGroups}},z){
  const k = z.key,
    [x, y] = px(z.point),
    r = z.radius * unit,
    tint = color(k);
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
 function move({viewport:{px},paint:{circle,arrow}},m){
  const a = px(m.origin),
    b = px(m.dest),
    dist = Math.hypot(a[0] - b[0], a[1] - b[1]);
  if (dist < 4) return;
  const stroke = '#ffda8a';
  circle(...a, 4, null, stroke, 1.2);
  arrow(a, b, '#ffd282ad', 1.3, true);
  circle(...b, 4, stroke + '55', stroke);
 }
 function cast({points,scene,time,viewport:{px,zoom},paint:{arrow},overlay:{label}},c){
  if (c.superseded) return;
  const pin = points.find(q => q.i === c.actor),
    k = c.key;
  const unit = scene.areas.find(z => z.replica && z.cast === c.cast);
  const a = pin && !c.spirit && !c.inFlight ? [pin.u, pin.v] : px(unit?.point ?? c.point);
  if (c.aim && c.origin[0] > 0 && time - c.at < 500 && !(k === steal && scene.flights.some(f => f.cast === c.cast))) arrow(px(c.origin), px(c.aim), '#e1f7ffbb', 1.1, true);
  if (k !== steal && scene.flights.some(f => f.cast === c.cast && f.key === k)) return;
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
 function flight({scene,viewport:{px,unit,zoom,inView},paint:{arrow,circle,band,path,ctx},overlay:{label,trails}},f){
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
  if (zoom >= 2 && inView(b, 8) && !(f.key === steal && scene.casts.some(c => c.cast === f.cast))) {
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
 function timer({points,overlay:{pinAnnotation}},m){
  const pin = points.find(p => p.i === m.target);
  if (!pin) return;
  const tint = m.key ? color(m.key) : '#bec6dc';
  const clock = [m.remaining].filter(n => n > 0).map(n => (Math.max(100, n) / 1000).toFixed(1)).join(' / ');
  const markup = withTime => '<span aria-label="' + esc('' + m.label + (clock ? ' ' + clock + '秒' : '')) + '">' + (m.key ? art(m.key) : '✦') + (withTime && (clock || m.caption) ? '<b>' + (m.caption ? esc(m.label) + ' ' : '') + clock + '</b>' : '') + '</span>';
  const cls = 'battleHeroMark battleStatusTimer clockTimer',
    ink = '--mark-color:' + tint + ';';
  if (!pinAnnotation(pin, m.caption ? clock ? 66 : 43 : clock ? 42 : 18, 18, cls, markup(true), ink, false, true)) pinAnnotation(pin, 18, 18, cls, markup(false), ink, false, true);
 }
 function drawAcquired({scene,points,overlay:{pinAnnotation,label}}){
  for(const m of scene.spellSteals||[]){
   const hero=points.find(p=>p.i===m.actor);
   if(!hero)continue;
   const name=title(m.key),tint=color(steal),pin={u:hero.u,v:hero.v,anchorColor:tint+'a8'};
   const status=lookup(m.key,'acquiredIcons');
   const icon=status?Replay.statusArtwork(status,m.key):art(m.key);
   const text='<span>'+icon+'<b>'+esc(name)+'</b></span>';
   if(!pinAnnotation(pin,Math.min(148,27+name.length*11),22,'battleHeroMark battleStatusTimer spellAcquired',
    text,'--mark-color:'+tint+';',true,true))label(m.key,[pin.u,pin.v],1,-1.57,icon,name,tint);
  }
 }
 function drawLifts({scene,viewport:{px,unit,inView},paint:{path,circle,arrow},overlay:{pinAnnotation}}){
  for(const m of scene.lifts||[]){
   const at=px(m.point),[x,y]=at,tint=color(lift);
   if(m.radius){
    const r=m.radius*unit;
    circle(x,y,r,'#7bff4d25',tint,1.65);
    circle(x,y,r*(.35+.65*m.phase),null,'#dfffcba0',1);
   }
   if(m.origin)displacement(path,arrow,circle,px(m.origin),at,tint);
   if(m.aim){
    const [u,v]=px(m.aim),length=Math.hypot(u-x,v-y),ratio=Math.min(1,54/length);
    if(length>5)arrow(at,[x+(u-x)*ratio,y+(v-y)*ratio],tint,2,true);
   }
   if(m.remaining&&inView(at,10)){
    circle(x,y,7,'#99ff5026',tint,1.5);
    const mark='<span>'+art(lift)+'<b>升空 '+(Math.max(100,m.remaining)/1000).toFixed(1)+'</b></span>';
    pinAnnotation({u:x,v:y,anchorColor:tint},66,18,'battleHeroMark battleStatusTimer',mark,'--mark-color:'+tint+';',true,true);
   }
  }
 }
 function drawFadeBolts({scene,points,viewport:{px,size,inView},overlay:{free,reserve,guides},paint:{path,ctx,circle}}){
  if(scene.fadeBolts?.length){
   const anchors=new Map(),tint=color(bolt);
   // Follow the same visual separation as the hero pins. A neutral
   // killed by a bolt may already be gone, or hidden under a portrait.
   function endpoint(handle,slot,wild,point){
    const at=px(point);
    if(slot>=0){
     const pin=points.find(p=>p.i===slot&&Math.hypot(p.x-at[0],p.y-at[1])<size);
     return pin?[pin.u,pin.v]:at;
    }
    if(anchors.has(handle))return anchors.get(handle);
    let [x,y]=at;
    if(inView(at,8)&&!free(x-7,y-7,14,14)){
     search:for(let r=14;r<=42;r+=7)for(let i=0;i<12;i++){
      const u=x+r*Math.cos(i*tau/12),v=y+r*Math.sin(i*tau/12);
      if(free(u-7,v-7,14,14)){x=u;y=v;break search}
     }
     path([at,[x,y]],tint+'a0',1,[2,2]);
    }
    reserve(x-7,y-7,14,14);
    anchors.set(handle,[x,y]);
    if(wild)path([[x,y-5],[x+5,y],[x,y+5],[x-5,y],[x,y-5]],'#ffca60',2);
    return [x,y];
   }
   for(const hop of scene.fadeBolts){
    ctx.save();ctx.globalAlpha=Math.min(1,(1-hop.phase)*2);
    const a=endpoint(hop.source,hop.sourceSlot,hop.sourceWild,hop.origin);
    const b=endpoint(hop.target,hop.targetSlot,hop.targetWild,hop.dest);
    const radius=hop.targetSlot>=0?size/2+2:7;
    // Touching portraits would cover the complete segment. Bend
    // the pulse through the nearest clear shoulder of the two pins.
    const dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy)||1;
    const mid=shift=>[(a[0]+b[0])/2-shift*dy/d,(a[1]+b[1])/2+shift*dx/d];
    const via=[0,size,-size,size*1.5,-size*1.5].map(mid).find(q=>inView(q)&&
     points.every(p=>Math.hypot(p.u-q[0],p.v-q[1])>size*.75))??mid(0);
    guides.push({a,b:via,r:4},{a:via,b,r:radius});
    const line=[a,via,b];
    path(line,'#0a2114dc',4.6);
    path(line,tint,2.5);
    path(line,'#eeffd2',.85);
    const step=Math.min(2,hop.phase*6),i=step<1?0:1;
    const pulse=line[i].map((v,j)=>v+(line[i+1][j]-v)*(step-i));
    circle(...pulse,3,'#eaffba',tint,1.5);
    circle(...b,radius,null,tint,1.6);
    ctx.restore();
   }
  }
 }
 return {area,move,cast,action,flight,flightLabel,hit,channel,timer,layers:[
  {stage:'pins',order:260,on:['spellSteals'],draw:drawAcquired},
  {stage:'ground',order:40,on:['lifts'],draw:drawLifts},
  {stage:'ground',order:50,on:['fadeBolts'],draw:drawFadeBolts}
 ]};
});
