register('gyrocopter',{
 colors:{'gyrocopter_call_down':'#ffba62','gyrocopter_homing_missile':'#9ce7f8'},
 names:{'gyrocopter_call_down':'召唤飞弹','gyrocopter_flak_cannon':'高射火炮','gyrocopter_homing_missile':'追踪导弹'}
},({color,clamp,art,title,switchText,switchName})=>{
 const callDown='gyrocopter_call_down';
 const flak='gyrocopter_flak_cannon';
 const gyroHoming='gyrocopter_homing_missile';
 function area({viewport:{px,unit,inView,zoom},paint:{ctx,circle,band,path},overlay:{label,unitGroups}},z){
  const k = z.key,
    [x, y] = px(z.point),
    r = z.radius * unit,
    tint = color(k);
  if (k === callDown && r > 0) {
    if (!inView([x, y], r + 4)) return;
    ctx.save();
    if (z.warning) {
      circle(x, y, r, '#ffab5315', '#ffbf77', 1.35, [5, 4]);
      if (r > 14) circle(x, y, 2, '#ffcf85');
    } else {
      const phase = clamp(z.phase / .48, 0, 1);
      ctx.globalAlpha = 1 - phase * .94;
      circle(x, y, r, '#ff95484e', '#ffd294', 2);
      circle(x, y, r * (.40 + .60 * phase), null, '#ffe9bf', 1.3);
    }
    ctx.restore();
    return;
  }
  if (z.axis) {
    const end = px(z.axis);
    if (r > 0) band([x, y], end, r, r, z.shape === 2 ? '#a0e8ff' : tint, z.shape === 2, z.warning, z.formation);else path([[x, y], end], '#ccacff', 2.5);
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
  label(k, a, 6, -1.1, art(k), zoom >= 2 || c.interrupted || k === callDown || k === flak || k === gyroHoming ? caption : '', color(k), suffix || unit ? null : c.cast);
 }
 function action({points,viewport:{px,zoom},overlay:{label}},action){
  const pin = points.find(q => q.i === action.actor),
    k = action.key;
  const a = pin ? [pin.u, pin.v] : px(action.point);
  const note = ['自动关', '自动开', '触发'][action.type];
  label(k, a, 7, -1.38, art(k), zoom >= 2 ? title(k) + ' · ' + note : note);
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
  } else if (hit.key === callDown) {
    // A target flash is keyed to an observed damage event, not to the
    // blast timer. The ground ring has its own, independent lifetime.
    circle(x, y, 8 + hit.phase * 13, null, '#ffcf85', 2);
  } else circle(x, y, 5 + hit.phase * 15, null, tint, 1.4);
  ctx.restore();
 }
 function drawMissiles({scene,viewport:{px,inView},paint:{path,circle},overlay:{label}}){
  for(const m of scene.missiles??[]){
   const a=px(m.point),ink=color(m.key);
   if(m.dest){
    const b=px(m.dest);
    if(Math.hypot(a[0]-b[0],a[1]-b[1])>=8)path([a,b],ink+'b8',1.5,[5,4]);
   }
   if(!inView(a,22))continue;
   if(m.moving&&m.tail){
    const past=px(m.tail);
    if(Math.hypot(a[0]-past[0],a[1]-past[1])>1)path([past,a],ink+'80',2.7);
   }
   circle(...a,6.5,'#0e242b',ink,1.7,m.moving?[]:[3,2]);
   circle(...a,2.7,m.moving?'#e6faff':'#78c6dd');
   if(!scene.casts.some(c=>c.cast===m.cast))label(m.key,a,2,-1.1,art(m.key),m.moving?'追踪中':'蓄势中',ink,m.cast);
  }
 }
 return {area,cast,action,hit,layers:[
  {stage:'beforeFlights',order:10,on:['missiles'],draw:drawMissiles}
 ]};
});
