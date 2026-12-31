register('tusk',{
 colors:{'tusk_snowball':'#87eaff','tusk_ice_shards':'#87eaff','tusk_walrus_punch':'#ffc371','tusk_walrus_kick':'#ffc371','tusk_drinking_buddies':'#85ffc3'}
},({color,clamp,art,title,switchText,switchName,tau,esc,img,name})=>{
 const iceShards='tusk_ice_shards';
 const kick='tusk_walrus_kick';
 const buddies='tusk_drinking_buddies';
 const walrusPunch='tusk_walrus_punch';
 const snow='tusk_snowball';
 function area({viewport:{px,unit,inView,zoom},paint:{path,ctx,circle,band,hatch},overlay:{reserve,label,unitGroups}},z){
  const k = z.key,
    [x, y] = px(z.point),
    r = z.radius * unit,
    tint = color(k);
  if (k === iceShards && z.stones) {
    const line = z.stones.map(px),
      d = clamp(unit * 40, 1.35, 6.5);
    if (!line.some(p => inView(p, 10))) return;
    path(line, '#092541', d * 1.6 + 3);
    path(line, '#71cdff', d * 1.6);
    path(line, '#dcfbff', 1.2);
    for (const [u, v] of line) {
      const gem = [[u - d, v], [u, v - d * 1.6], [u + d, v], [u, v + d], [u - d, v]];
      path(gem, '#0b4966', 1.8);
      ctx.fillStyle = '#b3f4ff';
      ctx.fill();
      path([[u - d, v], [u, v - d * 1.6], [u, v + d]], '#fff', 1.1);
      reserve(u - d - 1, v - d * 1.6 - 1, d * 2 + 2, d * 2.6 + 2);
    }
    label(k, line[3], 2, -1.3, art(k), '冰墙 ' + (Math.max(100, z.remaining) / 1000).toFixed(1) + '秒', tint, z.cast);
    return;
  }
  if (k === kick && z.impact) {
    circle(x, y, r, tint + '26', tint, 1.8);
    circle(x, y, r * (.6 + z.phase * .4), null, tint + 'ae', 1.1);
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
 function move({points,viewport:{px,size,zoom},paint:{path,circle,arrow},overlay:{label}},m){
  const a = px(m.origin),
    b = px(m.dest),
    dist = Math.hypot(a[0] - b[0], a[1] - b[1]);
  if (dist < 4) return;
  if (m.key === buddies) {
    // At the meeting point two overlapping portraits move apart in
    // screen space. Offset the short shaft, keeping both world anchors.
    const normal = (b[0] >= a[0] ? 1 : -1) * size * .91 / dist;
    const lift = p => [p[0] + (b[1] - a[1]) * normal, p[1] - (b[0] - a[0]) * normal];
    const tail = lift(a),
      tip = lift(b),
      ink = color(m.key);
    for (const p of [a, b]) path([p, lift(p)], ink, 1.2, [2, 2]);
    circle(...a, 2.5, '#0f1a24', ink, 1.5);
    if (m.ended) circle(...b, 3, '#0f1a24', ink, 1.5);
    arrow(tail, tip, '#07172a', 4.5);
    arrow(tail, tip, ink, 2.6);
    return;
  }
  if (m.key === kick) {
    const trim = points.some(p => p.i === m.actor && Math.hypot(p.u - b[0], p.v - b[1]) <= size * .55) ? Math.min(size / 2 + 3, dist * .55) : 0;
    const tip = b.map((v, i) => v + (a[i] - v) * trim / (dist || 1));
    circle(...a, 3, '#0f1a24', color(m.key), 1.6);
    if (dist > 4) {
      arrow(a, tip, '#07172a', 4.5);
      arrow(a, tip, color(m.key), 2.6);
    }
    if (m.ended) circle(...b, size * .56, null, color(m.key), 1.7);else if (m.airborne) {
      circle(...b, 5, '#1e2432', color(m.key), 2);
      if (zoom >= 3) label(kick, b, 3, -1, art(kick), '飞踢 ' + (Math.max(100, m.remaining) / 1000).toFixed(1));
    }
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
  if ((k === walrusPunch || k === kick) && [...scene.skillTimers.values()].some(m => m.key === k) || k === buddies && scene.moves.some(m => m.cast === c.cast)) return;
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
 function flight({viewport:{px,unit,zoom,inView},paint:{path,arrow,circle,band,ctx},overlay:{label,trails}},f){
  const a = px(f.tail),
    b = px(f.head),
    tint = f.attack ? '#f8e5c7' : color(f.key);
  if (f.key === iceShards) {
    path([a, b], '#103953', 4);
    arrow(a, b, tint, 2.3);
    circle(...b, 5, '#f2ffff', tint, 2);
    return;
  }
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
 function timerGround({points,viewport:{size},paint:{path}},m){
  if (m.key === walrusPunch || m.key === kick) {
    const pin = points.find(p => p.i === m.target);
    if (pin) {
      const x = pin.u,
        y = pin.v - size / 2 - 4;
      for (const dy of [0, -6]) {
        const up = [[x - 6, y + dy], [x, y - 4 + dy], [x + 6, y + dy]];
        path(up, '#1a1327', 4.3);
        path(up, color(m.key), 2.4);
      }
    }
    return;
  }
  return;
 }
 function drawSnowballs({scene,points,viewport:{size,px},paint:{path,circle,arrow},playback:{heroNames},overlay:{pinAnnotation}}){
  for(const m of scene.snowballs??[]){
   const pin=points.find(p=>p.i===m.actor),ink=color(snow);
   if(!pin)continue;
   const {u,v}=pin,rad=size/2+2;
   for(const trail of m.trails)if(trail.length>1){
    path(trail.map(px),'#70dfff4d',size*.7);
    path(trail.map(px),'#e6feffdd',2,[4,4]);
   }
   circle(u,v,rad,null,ink,2,m.rolling?[]:[4,3]);
   const target=points.find(p=>p.i===m.target);
   if(target){
    const d=Math.hypot(target.u-u,target.v-v);
    if(d>rad*2+5)arrow([u,v],[target.u-(target.u-u)*(rad+2)/d,target.v-(target.v-v)*(rad+2)/d],ink,1.6,true);
    circle(target.u,target.v,rad,null,'#ffe59b',1.5,[4,2]);
   }
   const passengers=m.passengers.map(x=>heroNames[x.target]);
   const faces=passengers.map(k=>img('hero',k)).join('');
   const phase=m.breaking?'出球':m.rolling?'滚动':'蓄球';
   const text=phase+(!m.breaking&&m.remaining?' '+(Math.max(100,m.remaining)/1000).toFixed(1):'');
   const body=t=>'<span aria-label="'+esc(text+' · '+passengers.map(name).join('、'))+'">'+faces+(t?'<b>'+text+'</b>':'')+'</span>';
   const cls='battleHeroMark battleStatusTimer',style='--mark-color:'+ink+';';
   const anchor={...pin,anchorColor:ink};
   if(!pinAnnotation(anchor,17*passengers.length+53,21,cls,body(true),style,true,true))
    pinAnnotation(anchor,17*passengers.length+4,21,cls,body(false),style,true,true);
  }
 }
 function drawRollingPortraits({scene,markers:{portrait}}){
  for(const m of scene.snowballs)portrait(m.actor,2,img('spell','tusk_snowball'));
 }
 function drawAirborne({scene,layers:{overUnit},paint:{circle},viewport:{zoom},overlay:{label}}){
  for(const air of scene.tuskCreeps)overUnit(air.handle,'uppercut',(x,y,r)=>{
   circle(x,y,r+3,null,color(air.key),1.4);
   if(zoom>=3&&air.key!==snow)label(air.key,[x,y],3,-1,art(air.key),air.label+' '+(air.remaining/1000).toFixed(1));
  });
 }
 return {area,move,cast,action,flight,flightLabel,hit,channel,timer,timerGround,layers:[
  {stage:'pins',order:60,on:['snowballs'],draw:drawSnowballs},
  {stage:'markers',order:30,on:['snowballs'],draw:drawRollingPortraits},
  {stage:'behindUnits',order:50,on:['tuskCreeps'],draw:drawAirborne}
 ]};
});
