register('sniper',{
 colors:{'sniper_assassinate':'#ff8073','sniper_concussive_grenade':'#ffce77','sniper_shrapnel':'#ffb660'},
 names:{'sniper_shrapnel':'榴霰弹'}
},({color,art,title,clamp,switchText,switchName,tau,esc})=>{
 const shrapnel='sniper_shrapnel';
 const grenade='sniper_concussive_grenade';
 const assassinate='sniper_assassinate';
 const channelOutcomes={'interrupted':'蓄力打断'};
 // A redraw at the same clock is still a fresh paint. The per-frame
 // offset table is private to these labels, including when the caster
 // belongs to another hero.
 const rainByFrame = new WeakMap();
 function area(frame,z){
  const {viewport:{px,unit,zoom,inView,w,h},paint:{band,hatch,path,ctx,circle},overlay:{label,unitGroups}}=frame;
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
  if (k === shrapnel && z.remaining > 0) {
    // Consecutive charges can use the exact same centre. Give each
    // boundary a distinct label anchor, even at the minimum zoom.
    let rainCenters = rainByFrame.get(frame);
    if (!rainCenters) rainByFrame.set(frame, rainCenters = new Map());
    const token = Math.round(x / 20) + ':' + Math.round(y / 20),
      n = rainCenters.get(token) || 0;
    rainCenters.set(token, n + 1);
    const a = -.75 + n * 2.4,
      edge = Math.max(6, r);
    const tag = zoom >= 2 ? z.warning ? '预警 ' : '弹雨 ' : z.warning ? '! ' : '';
    label(k, [clamp(x + edge * Math.cos(a), 0, w), clamp(y + edge * Math.sin(a), 0, h)], 2, a, '', tag + (Math.max(100, z.remaining) / 1000).toFixed(1) + '秒', tint, z.cast);
  }
  if (!z.radius) {
    circle(x, y, 4, tint + '88', tint, 1.2);
    if (k !== shrapnel && zoom >= 2.1) label(k, [x, y], 5, -.6, art(k), z.warning ? '预警' : title(k), tint, z.warning ? null : z.cast);
    return;
  }
  {
    const band = z.shape === 1;
    circle(x, y, r, band ? null : tint + (z.warning ? '0b' : '20'), tint, z.warning ? 1 : 1.4, z.warning ? [2, 5] : [6, 4]);
    if (band && r > 4) circle(x, y, r - 4, null, tint + 'aa', 1);
    if (k === shrapnel && !z.warning) for (let j = 0; j < 18; j++) {
      const a = 2.4 * j,
        l = r * .84 * Math.sqrt(j / 18),
        t = (j * .37 + z.phase * 1.8) % 1;
      const bx = x + Math.sin(a) * l,
        by = y + Math.cos(a) * l;
      path([[bx + 2, by - 6 + t * 7], [bx, by + t * 7]], '#ffd28d77', .9);
      circle(bx, by + t * 7, .9, '#ffda97');
    }
    const a = -.55;
    if (k !== shrapnel && zoom >= 2.1) label(k, [x + Math.cos(a) * r * .94, y + Math.sin(a) * r * .94], 4, a, '', (z.warning ? '预警 · ' : '') + title(k), tint, z.cast);
  }
 }
 function move({points,viewport:{px,size},paint:{path,arrow,circle}},m){
  const a = px(m.origin),
    b = px(m.dest),
    dist = Math.hypot(a[0] - b[0], a[1] - b[1]);
  if (dist < 4) return;
  if (m.key === grenade) {
    const trim = points.some(p => p.i === m.actor && Math.hypot(p.u - b[0], p.v - b[1]) <= size * .55) ? Math.min(size / 2 + 3, dist * .45) / dist : 0;
    const tip = [b[0] + (a[0] - b[0]) * trim, b[1] + (a[1] - b[1]) * trim];
    path([a, tip], '#341614', 3.7);
    const tint = m.key === grenade && m.ally ? '#99f7ce' : color(m.key);
    arrow(a, tip, tint, 2);
    if (m.key === grenade && m.ended) circle(...b, trim ? size * .5 + 2 : 5, tint + '20', tint, 1.5);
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
 function flight({viewport:{px,zoom,unit,inView},paint:{path,circle,arrow,band,ctx},overlay:{label,trails}},f){
  const a = px(f.tail),
    b = px(f.head),
    tint = f.attack ? '#f8e5c7' : color(f.key);
  if (f.key === grenade || f.key === assassinate) {
    path([a, b], '#3d1914', 4);
    path([a, b], tint, 2);
    circle(...b, f.key === grenade ? 5 : 3, '#fff6d1', tint, 1.8);
    if (zoom >= 2) label(f.key, b, 3, -1, art(f.key), title(f.key), tint, f.cast);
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
 function timer({points,overlay:{copyAnchors,pinAnnotation},viewport:{px}},m){
  const copy = m.key === grenade && m.point;
  if (copy && !copyAnchors.has(m.handle)) return;
  const pin = copy ? {
    u: px(m.point)[0],
    v: px(m.point)[1],
    anchorColor: color(grenade) + 'a8'
  } : points.find(p => p.i === m.target);
  if (!pin) return;
  const tint = m.key ? color(m.key) : '#bec6dc';
  const clock = [m.remaining].filter(n => n > 0).map(n => (Math.max(100, n) / 1000).toFixed(1)).join(' / ');
  const markup = withTime => '<span aria-label="' + esc((copy ? '米波分身 · ' : '') + m.label + (clock ? ' ' + clock + '秒' : '')) + '">' + (m.key ? art(m.key) : '✦') + (withTime && (clock || m.caption) ? '<b>' + (m.caption ? esc(m.label) + ' ' : '') + clock + '</b>' : '') + '</span>';
  const cls = 'battleHeroMark battleStatusTimer clockTimer',
    ink = '--mark-color:' + tint + ';';
  if (!pinAnnotation(pin, m.caption ? clock ? 66 : 43 : clock ? 42 : 18, 18, cls, markup(true), ink, false, true)) pinAnnotation(pin, 18, 18, cls, markup(false), ink, false, true);
 }
 function drawAimBars({scene,points,overlay:{pinAnnotation},viewport:{size}}){
  function channelBar(pin,c){
   const state=c.outcome||(c.interrupted?'interrupted':null);
   const end=Object.hasOwn(channelOutcomes,state)?channelOutcomes[state]:c.truncated?'录像结束':'';
   if(end){
    const tint=state==='interrupted'?'#ffaaa4':color(c.key);
    return pinAnnotation(pin,65,17,'battleChannelResult','<span data-outcome="'+esc(state||'truncated')+'">'+end+'</span>',
     '--channel-color:'+tint+';',true);
   }
   const known=c.normal>0,percent=known?Math.round(clamp(c.elapsed/c.normal,0,1)*100):0;
   const value=known?' aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+percent+'"':'';
   return pinAnnotation(pin,Math.round(size*1.45),8,'battleChannelBar',
    '<span role="progressbar" aria-label="'+esc(title(c.key)+'蓄力')+'"'+value+'><i></i></span>',
    '--channel-color:'+color(c.key)+';--channel-progress:'+(known?percent:35)+'%;',true);
  }
  for(const c of scene.aimBars??[]){
   const pin=points.find(p=>p.i===c.actor);
   if(pin)channelBar(pin,c);
  }
 }
 function drawTarget({scene,points,viewport:{px,inView,size},paint:{circle},overlay:{pinAnnotation}}){
  for(const m of scene.crosshairs){
   const pin=points.find(p=>p.i===m.target),[x,y]=pin?[pin.u,pin.v]:px(m.point);
   if(!inView([x,y],8))continue;
   const radius=pin?size/2+3:10;
   circle(x,y,radius,null,'#281015',3);
   circle(x,y,radius,null,color(m.key),1.7);
   const caption='暗杀锁定';
   const reticle='<svg viewBox="0 0 24 24" role="img" aria-label="'+caption+'"><circle cx="12" cy="12" r="8" fill="#351718" stroke="#ff7361" stroke-width="2.5"/>'+
    '<path d="M12 1v7m0 8v7M1 12h7m8 0h7" stroke="#fff9d9" stroke-width="2"/><circle cx="12" cy="12" r="2.4" fill="#ff524d"/></svg>';
   pinAnnotation({u:x,v:y,reticle:radius},24,24,'battleFocusTarget',reticle,'',true,true);
  }
 }
 function drawDisarms({scene,viewport:{px,inView},overlay:{copyAnchors,reserve},paint:{circle}}){
  // Keep each displaced Meepo visible under the cluster of timers.
  for(const m of scene.copyDisarms??[]){
   const [x,y]=px(m.point);
   if(!inView([x,y],5))continue;
   copyAnchors.add(m.handle);
   circle(x,y,4,'#4b331a',color(grenade),1.5);
   reserve(x-5,y-5,10,10);
  }
 }
 return {area,move,cast,action,flight,flightLabel,hit,channel,timer,layers:[
  {stage:'pins',order:30,on:['aimBars'],draw:drawAimBars},
  {stage:'pins',order:50,on:['crosshairs'],draw:drawTarget},
  {stage:'pins',order:270,on:['copyDisarms'],draw:drawDisarms}
 ]};
});
