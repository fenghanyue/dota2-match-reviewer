register('shredder',{
 colors:{'shredder_timber_chain':'#ffd483','shredder_whirling_death':'#f7f49d','shredder_chakram':'#ff965a'}
},({color,clamp,tau,art,title,switchText,switchName})=>{
 const chakram='shredder_chakram';
 const timber='shredder_timber_chain';
 const whirl='shredder_whirling_death';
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
 function area({time,viewport:{inView,px,unit,zoom},paint:{circle,path,ctx,band,hatch},overlay:{label,unitGroups}},z){
  // Animate from elapsed game time. Keep a small readable hub at low
  // zoom without inflating the hit radius in world space.
  function saw(point,r,retract=false){
   const [x,y]=point,ink=retract?'#ffcd72':color(chakram);
   if(!inView(point,r+10))return;
   if(r>0){
    circle(x,y,r,null,'#251611',3);
    circle(x,y,r,ink+'2d',ink,1.45);
   }
   const edge=clamp(r*.78,6,18),teeth=[];
   for(let j=0;j<10;j++){
    const angle=time*.005+j*tau/10;
    for(const [a,d] of [[angle,edge],[angle+.06,edge*.69],[angle+.46,edge*.72]])
     teeth.push([x+d*Math.cos(a),y+d*Math.sin(a)]);
   }
   path([...teeth,teeth[0]],'#211710',2.5);
   ctx.fillStyle=ink;ctx.fill();
   circle(x,y,edge*.53,'#4c2c1e','#ffedcc',1);
   circle(x,y,edge*.19,'#fff5d3');
  }
  const k = z.key,
    [x, y] = px(z.point),
    r = z.radius * unit,
    tint = color(k);
  if (k === chakram && r > 0) {
    saw([x, y], r);
    if (zoom >= 2) label(k, [x, y], 4, -1, art(k), title(k), tint, z.cast);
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
 function move({points,viewport:{px,zoom},overlay:{label},paint:{path,circle,arrow}},m){
  const a = px(m.origin),
    b = px(m.dest),
    dist = Math.hypot(a[0] - b[0], a[1] - b[1]);
  if (m.key === timber) {
    const pin = points.find(q => q.i === m.actor),
      anchor = pin ? [pin.u, pin.v] : b;
    if (m.ended) {
      const ink = m.missed ? '#d0d5dc' : '#ff9f86';
      label(m.key, anchor, 3, -1, art(m.key), m.missed ? '锯链放空' : '牵引中断', ink, m.cast);
      return;
    }
    const tip = px(m.tree),
      ink = color(timber);
    if (dist > 3) path([a, b], ink + 'a0', 2, [3, 2]);
    drawChain(path,anchor, tip, ink);
    circle(...tip, 6, '#26492c', '#b1fc94', 1.6);
    const [x, y] = tip;
    path([[x - 3, y + 1], [x, y - 3], [x + 3, y + 1], [x - 3, y + 1]], '#c6ffac', 1.4);
    path([[x, y + 1], [x, y + 4]], '#c6ffac', 1.4);
    if (zoom >= 1.8) label(m.key, tip, 4, -1, art(m.key), '挂树牵引', ink, m.cast);
    return;
  }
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
 function flight({time,points,viewport:{inView,px,zoom,unit},paint:{circle,path,ctx,arrow,band},overlay:{label,trails}},f){
  // Animate from elapsed game time. Keep a small readable hub at low
  // zoom without inflating the hit radius in world space.
  function saw(point,r,retract=false){
   const [x,y]=point,ink=retract?'#ffcd72':color(chakram);
   if(!inView(point,r+10))return;
   if(r>0){
    circle(x,y,r,null,'#251611',3);
    circle(x,y,r,ink+'2d',ink,1.45);
   }
   const edge=clamp(r*.78,6,18),teeth=[];
   for(let j=0;j<10;j++){
    const angle=time*.005+j*tau/10;
    for(const [a,d] of [[angle,edge],[angle+.06,edge*.69],[angle+.46,edge*.72]])
     teeth.push([x+d*Math.cos(a),y+d*Math.sin(a)]);
   }
   path([...teeth,teeth[0]],'#211710',2.5);
   ctx.fillStyle=ink;ctx.fill();
   circle(x,y,edge*.53,'#4c2c1e','#ffedcc',1);
   circle(x,y,edge*.19,'#fff5d3');
  }
  const a = px(f.tail),
    b = px(f.head),
    tint = f.attack ? '#f8e5c7' : color(f.key);
  if (f.key === timber) {
    const pin = points.find(q => q.i === f.actor),
      anchor = pin ? [pin.u, pin.v] : f.casterPoint ? px(f.casterPoint) : a;
    drawChain(path,anchor, b, tint);
    drawHookHead(path,circle,b, Math.atan2(b[1] - anchor[1], b[0] - anchor[0]), tint);
    if (zoom >= 1.8 && inView(b, 8)) label(f.key, b, 3, -.9, art(f.key), title(f.key), tint, f.cast);
    return;
  }
  if (f.key === chakram) {
    path([a, b], '#372519', 3);
    arrow(a, b, '#ffe29a', 1.6);
    saw(b, (f.radius || 0) * unit, f.retract);
    if (zoom >= 2 && inView(b, 8)) label(f.key, b, 3, -1, art(f.key), f.retract ? '收回飞轮' : '锯齿飞轮', tint, f.cast);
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
 function hit({points,scene,viewport:{px,inView,size,zoom},paint:{ctx,circle,path},overlay:{label}},hit){
  const pin = (hit.key === timber || hit.key === whirl || hit.key === chakram) && hit.target >= 0 ? points.find(q => q.i === hit.target) : null;
  const [x, y] = pin ? [pin.u, pin.v] : px(hit.point),
    tint = color(hit.key);
  if (!inView([x, y], 20)) return;
  ctx.save();
  ctx.globalAlpha = 1 - hit.phase * .9;
  if (hit.key === timber || hit.key === whirl || hit.key === chakram) {
    const r = Math.max(size / 2 + 3, 10) + hit.phase * 12;
    circle(x, y, r, null, '#30140d', 3);
    circle(x, y, r, null, '#fff186', 1.8);
    for (let j = 0; j < 4; j++) {
      const d = .75 + j * tau / 4,
        u = Math.cos(d),
        v = Math.sin(d);
      path([[x + r * u, y + r * v], [x + (r + 5) * u, y + (r + 5) * v]], tint, 2);
    }
  } else if (hit.amount > 0 && hit.countered) {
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
 return {area,move,cast,action,flight,flightLabel,hit,channel};
});
