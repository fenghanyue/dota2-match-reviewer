register('rattletrap',{
 colors:{'rattletrap_hookshot':'#ffb85e','rattletrap_power_cogs':'#67f5ff','rattletrap_rocket_flare':'#ffd574'}
},({color,name,art,clamp,tau,title,switchText,switchName,esc})=>{
 const cgCogs='rattletrap_power_cogs';
 const cgHook='rattletrap_hookshot';
 const cgFlare='rattletrap_rocket_flare';
 function drawChain(path,a,b,tint){
  const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy);
  if(len<1)return;
  path([a,b],'#130d0ecc',3.4);
  path([a,b],tint+'c4',1.25);
  const step=7,n=Math.floor(len/step),ux=dx/len,uy=dy/len,pxv=-uy,pyv=ux;
  for(let i=1;i<n;i++){
   const cx=a[0]+ux*i*step,cy=a[1]+uy*i*step,lw=i%2?2.1:1.3;
   path([[cx-pxv*lw,cy-pyv*lw],[cx+pxv*lw,cy+pyv*lw]],i%2?'#ffe6d2d8':tint,i%2?1.25:1.05);
  }
 }
 function drawHookHead(path,circle,tip,angle,tint){
  const c=Math.cos(angle),s=Math.sin(angle);
  const pt=(x,y)=>[tip[0]+x*c-y*s,tip[1]+x*s+y*c];
  const spine=[pt(-7,0),pt(3.5,0)];
  const sickle=[pt(3.5,0),pt(1,5.2),pt(-4.8,6.2),pt(-6.2,3.1)];
  const barb=[pt(1.2,0),pt(-2.8,-3.8)];
  for(const [stroke,lw] of [['#140d0e',3.6],[tint,1.85]]){
   path(spine,stroke,lw);path(sickle,stroke,lw);path(barb,stroke,lw*.9);
  }
  circle(...pt(3.5,0),1.5,'#fff4eb');
 }
 function area({points,time,viewport:{px,unit,inView,size,zoom},playback:{heroNames},paint:{circle,path,band,hatch,ctx},overlay:{label,unitGroups}},z){
  const k = z.key,
    [x, y] = px(z.point),
    r = z.radius * unit,
    tint = color(k);
  if (k === cgCogs || k === cgHook && (!z.impact || z.latch)) {
    if (!inView([x, y], 20)) return;
    if (z.latch) {
      const pin = points.find(p => p.i === z.target),
        tip = pin ? [pin.u, pin.v] : [x, y];
      const ink = z.ally ? '#67ffc1' : z.owner ? tint : '#c4cbd3';
      const text = !z.owner ? '钩空' : z.target >= 0 ? (z.ally ? '友军 · ' : '钩中 ') + name(heroNames[z.target]) : /neutral/.test(z.unitKey) ? '钩中野怪' : /creep/.test(z.unitKey) ? '钩中小兵' : '钩中单位';
      circle(...tip, pin ? size / 2 + 4 : 8, null, ink, 2.1);
      if (zoom >= 1.8) label(k, tip, 3, -.7, art(k), text, ink, z.cast);
      return;
    }
    if (z.trail) path([px(z.trail), [x, y]], tint, 2.8);
    if (!z.unit) {
      circle(x, y, 6, null, tint, 1.6);
      if (zoom >= 3) circle(x, y - 8, 2, tint);
      return;
    }
    const d = clamp(unit * 54, 2.8, 8),
      ink = z.charged === false ? '#97a1aa' : z.charged ? z.enhanced ? '#ff9a4e' : tint : '#d2d8e5';
    circle(x, y, d + 1, '#101b24', ink, 1.3);
    if (d >= 4) for (let i = 0; i < 8; i++) {
      const u = Math.cos(i * tau / 8),
        v = Math.sin(i * tau / 8);
      path([[x + u * d, y + v * d], [x + u * (d + 2), y + v * (d + 2)]], ink, 2);
    }
    if (z.charged) circle(x, y, d * .58, '#fff474');else if (z.charged === false) path([[x - d * .6, y + d * .6], [x + d * .6, y - d * .6]], ink, 1.6);
    return;
  }
  if (k === cgFlare) {
    if (!inView([x, y], r + 5)) return;
    const ink = z.normal > 6000 ? '#ff9c4f' : tint;
    circle(x, y, r, ink + '1c', ink, 1.6, [6, 3]);
    if (z.phase < .4) circle(x, y, r * (.25 + 1.8 * z.phase), ink + '48', '#fff0ad', 2);
    circle(x, y, 3, '#fffad5', ink, 1.7);
    if (zoom >= 2) label(k, [x, y], 5, .85, art(k), (Math.max(100, z.normal - time + z.from) / 1000).toFixed(1) + '秒', ink);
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
    if (k === cgHook) {
      circle(x, y, r, tint + '3b', tint, 2.25);
      ctx.restore();
      return;
    }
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
 function move({scene,points,viewport:{px,size},paint:{path,arrow,circle}},m){
  const a = px(m.origin),
    b = px(m.dest),
    dist = Math.hypot(a[0] - b[0], a[1] - b[1]);
  if (dist < 4) return;
  if (m.key === cgHook && !m.ended) {
    const z = scene.areas.find(z => z.cast === m.cast && z.latch);
    if (z) {
      const pin = points.find(p => p.i === z.target);
      drawChain(path,b, pin ? [pin.u, pin.v] : px(z.point), z.ally ? '#67ffc1' : color(m.key));
    }
  }
  if (m.key === cgCogs || m.key === cgHook) {
    const trim = points.some(p => p.i === m.actor && Math.hypot(p.u - b[0], p.v - b[1]) <= size * .55) ? Math.min(size / 2 + 3, dist * .45) / dist : 0;
    const tip = [b[0] + (a[0] - b[0]) * trim, b[1] + (a[1] - b[1]) * trim];
    path([a, tip], '#341614', 3.7);
    const tint = color(m.key);
    arrow(a, tip, tint, 2);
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
  if ((k === cgHook || k === cgFlare) && scene.areas.some(z => z.cast === c.cast) || k.startsWith('rattletrap_') && [...(scene.clockStates?.values() ?? [])].some(m => m.target === c.actor && m.key === k)) return;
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
 function flight({points,viewport:{px,zoom,size,unit,inView},paint:{arrow,circle,path,band,ctx},overlay:{label,reserve,trails}},f){
  const a = px(f.tail),
    b = px(f.head),
    tint = f.attack ? '#f8e5c7' : color(f.key);
  if (f.reflected) {
    arrow(a, b, '#f2beff', 2.4);
    circle(...b, 4, '#f2beff', '#844bd1');
    label(f.key, b, 1, -.85, art(f.key), '反弹', '#f2beff');
    return;
  }
  if (f.key === cgHook) {
    const origin = px(f.origin);
    reserve(b[0] - 10, b[1] - 10, 20, 20);
    drawChain(path,origin, b, tint);
    drawHookHead(path,circle,b, Math.atan2(b[1] - origin[1], b[0] - origin[0]), tint);
    if (zoom >= 2) label(f.key, b, 3, -1, art(f.key));
    return;
  }
  if (f.key === cgFlare) {
    path([px(f.origin), b], '#fcab6377', 1.4, [4, 4]);
    path([a, b], '#fa8b4b', 3);
    arrow(a, b, tint, 1.5);
    circle(...b, 3.7, '#fffde7', '#ff8846', 1.8);
    if (points.some(p => Math.hypot(p.u - b[0], p.v - b[1]) < size / 2 + 4)) {
      circle(...b, size / 2 + 3, tint + '22', tint, 1.8);
      if (zoom >= 2) label(f.key, b, 3, -1, art(f.key));
    }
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
  } else if (hit.key === cgHook) {
    circle(x, y, 8 + hit.phase * 15, null, tint, 2.3);
    if (zoom >= 2) label(hit.key, [x, y], 2, .9, '', (hit.collision ? '途中 ' : hit.arrival ? '到达 ' : '命中 ') + hit.amount, tint);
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
  const tint = m.hot ? '#ff7459' : m.key ? color(m.key) : '#bec6dc';
  const clock = [m.remaining].filter(n => n > 0).map(n => (Math.max(100, n) / 1000).toFixed(1)).join(' / ');
  const markup = withTime => '<span aria-label="' + esc('' + m.label + (clock ? ' ' + clock + '秒' : '')) + '">' + (m.key ? art(m.key) : '✦') + (withTime && (clock || m.hot || m.caption) ? '<b>' + (m.hot ? '过热 ' : m.caption ? esc(m.label) + ' ' : '') + clock + '</b>' : '') + '</span>';
  const cls = 'battleHeroMark battleStatusTimer clockTimer',
    ink = '--mark-color:' + tint + ';';
  if (!pinAnnotation(pin, m.caption ? clock ? 66 : 43 : m.hot ? 63 : clock ? 42 : 18, 18, cls, markup(true), ink, false, true)) pinAnnotation(pin, 18, 18, cls, markup(false), ink, false, true);
 }
 function drawReserveCogs({scene,viewport:{px,unit,inView},overlay:{reserve}}){
  for(const z of scene.areas)if(z.key===cgCogs&&z.unit){
   const [x,y]=px(z.point),r=clamp(unit*54,2.8,8)+2;
   if(inView([x,y],r))reserve(x-r,y-r,2*r,2*r);
  }
 }
 return {area,move,cast,action,flight,flightLabel,hit,channel,timer,layers:[
  {stage:'reserve',order:30,on:['areas'],draw:drawReserveCogs}
 ]};
});
