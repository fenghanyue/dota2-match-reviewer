register('spirit_breaker',{},({clamp,title,art,switchText,switchName,color,esc,tau})=>{
 const sbPocket='spirit_breaker_planar_pocket';
 const sbCharge='spirit_breaker_charge_of_darkness';
 function connection({scene,viewport:{px,inView,size,unit,zoom},paint:{arrow,circle,path},overlay:{guides,label}},c){
  const a = px(c.origin),
    b = px(c.dest);
  if (!inView(a, 12) && !inView(b, 12)) return;
  if (c.redirect && c.key === sbPocket) {
    arrow(a, b, '#bfa1ff', 2.4, true);
    circle(...a, 5, null, '#c3b2ff', 1.4);
    return;
  }
  if (c.pursuit && c.key === sbCharge) circle(...b, c.target >= 0 ? size / 2 + 3 : 6, null, '#ffd078', 1.5, [3, 3]);
  const tint = '#ffbd64';
  const r = c.target < 0 ? clamp(unit * 58, 5, 8) : size / 2 + 3;
  const dx = b[0] - a[0],
    dy = b[1] - a[1],
    length = Math.hypot(dx, dy);
  if (length > r + size / 2) {
    const point = d => [a[0] + dx * d / length, a[1] + dy * d / length];
    const start = point(size / 2),
      end = point(length - r);
    path([start, end], '#081529a8', 3.5);
    arrow(start, end, tint, 1.5, true);
  }
  circle(...b, r, null, tint, 1.6);
  guides.push({
    a,
    b,
    r
  });
  if (!scene.casts.some(z => z.cast === c.cast)) {
    const n = 1;
    const text = title(c.key);
    label(c.key, a, 6, -1.1, art(c.key), zoom >= 2 ? text : '', tint, c.cast);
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
  label(k, a, 6, -1.1, art(k), zoom >= 2 || c.interrupted ? caption : '', color(k), suffix || unit ? null : c.cast);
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
  } else circle(x, y, 5 + hit.phase * 15, null, tint, 1.4);
  ctx.restore();
 }
 function channel({points,overlay:{pinAnnotation,label},paint:{ctx,circle},viewport:{size,px}},c){
  function wardTimer(pin,c,label,tint,form=false){
   const remaining=c.remaining>0?(Math.max(100,c.remaining)/1000).toFixed(1):'';
   const percent=c.normal>0?Math.round(clamp((form?c.remaining:c.elapsed)/c.normal,0,1)*100):0;
   const caption=label+(remaining?' · '+remaining+'秒':'');
   const cls='battleWardTimer'+(form?' battleStatusTimer':'');
   const content='<span role="progressbar" aria-label="'+esc(caption)+'" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+percent+'">'+
    (remaining?'<b>'+remaining+'秒</b>':'')+'<i></i></span>';
   const ink='--mark-color:'+tint+';--channel-progress:'+percent+'%;';
   return pinAnnotation(pin,form?42:72,form?18:19,cls,content,ink,!form,true)||
    pinAnnotation(pin,form?34:49,18,cls,content,ink,!form,true);
  }
  const pin = points.find(q => q.i === c.actor);
  if (c.sbPrep) {
    if (pin) wardTimer(pin, c, '幽冥一击', '#cbb8ff');
    return;
  }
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
 function trail({viewport:{px},paint:{path,circle}},m){
  const trail = m.trail.map(px),
    tint = '#ffad53';
  if (m.handle) {
    path(trail, '#ffe7c6c4', 1.2, [3, 3]);
    return;
  }
  path(trail, '#211c26', 5);
  path(trail, tint, 2.6);
  circle(...trail[0], 2.5, tint);
 }
 return {connection,cast,action,hit,channel,timer,trail};
});
