register('storm_spirit',{
 colors:{'storm_spirit_ball_lightning':'#8fddff','storm_spirit_static_remnant':'#66f7fe','storm_spirit_electric_vortex':'#b9a5ff'},
 details:['storm-pull','storm-immune']
},({color,art,title,tau,switchText,switchName})=>{
 const ball='storm_spirit_ball_lightning';
 const vortex='storm_spirit_electric_vortex';
 const remnant='storm_spirit_static_remnant';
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
 function move({points,time,paint:{ctx,path,circle,arrow},viewport:{px,size}},m){
  // A short, deterministic arc. Each segment is taken from the current
  // flight, clipped to the playhead. Use the displaced pin for the halo
  // only; the start, trail and stop stay in world coordinates.
  function lightning(m,start,head){
   const ink=color(ball),pin=points.find(p=>p.i===m.actor);
   ctx.save();
   ctx.globalAlpha=1-m.fade;
   const arc=[];
   for(const point of m.trail){
    const q=px(point),prev=arc.at(-1);
    if(prev){
     const dx=q[0]-prev[0],dy=q[1]-prev[1],n=Math.hypot(dx,dy);
     if(n>5){
      const d=(arc.length%4===1?1:-1)*Math.min(3,n/4)/n;
      arc.push([prev[0]+dx*.48-dy*d,prev[1]+dy*.48+dx*d]);
     }
    }
    arc.push(q);
   }
   if(arc.length>1){
    path(arc,'#126fea97',6);path(arc,'#55bbff',3);path(arc,'#e2fbff',1.3);
   }
   if(m.elapsed<450)circle(...start,4,'#145fa3',ink,1.4);
   if(m.ended){
    circle(...head,6+m.fade*18,'#68beff30',ink,1.8);
   }else if(pin){
    const r=size/2+3,angle=time/140;
    circle(pin.u,pin.v,r+2,'#398dff54','#248fff',2.4);
    for(let j=0;j<3;j++){
     const a=angle+j*tau/3;
     const orbit=(t,d)=>[pin.u+Math.cos(t)*d,pin.v+Math.sin(t)*d];
     path([orbit(a,r),orbit(a+.42,r+4),orbit(a+.49,r),orbit(a+1.2,r+2)],'#c1f5ff',1.8);
    }
   }
   ctx.restore();
  }
  const a = px(m.origin),
    b = px(m.dest),
    dist = Math.hypot(a[0] - b[0], a[1] - b[1]);
  if (m.key === ball) {
    lightning(m, a, b);
    return;
  }
  if (m.key === vortex) {
    const ink = color(m.key),
      pin = points.find(p => p.i === m.actor);
    const occupied = pin && (m.key === vortex || Math.hypot(pin.u - b[0], pin.v - b[1]) <= size * .6);
    if (dist > .2) {
      const dx = (b[0] - a[0]) / dist,
        dy = (b[1] - a[1]) / dist;
      path([a, b], '#15374c', 3);
      const trim = occupied ? size / 2 + 3 : 0;
      if (dist > trim + 5) arrow(a, [b[0] - dx * trim, b[1] - dy * trim], ink, 1.7);else if (occupied) {
        // The real push can be smaller than a pin. Keep its world line
        // to scale and put only the directional chevron outside the pin.
        const x = pin.u + dx * (trim + 6),
          y = pin.v + dy * (trim + 6);
        const chevron = [[x - dy * 4, y + dx * 4], [x + dx * 5, y + dy * 5], [x + dy * 4, y - dx * 4]];
        path(chevron, '#0a1724', 4);
        path(chevron, ink, 2);
      }
    }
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
 function hit({points,scene,viewport:{px,inView,size,zoom},paint:{ctx,circle},overlay:{label}},hit){
  const pin = (hit.key === ball || hit.key === remnant) && hit.target >= 0 ? points.find(q => q.i === hit.target) : null;
  const [x, y] = pin ? [pin.u, pin.v] : px(hit.point),
    tint = color(hit.key);
  if (!inView([x, y], 20)) return;
  ctx.save();
  ctx.globalAlpha = 1 - hit.phase * .9;
  if (hit.key === ball || hit.key === remnant) {
    const r = size / 2 + 2 + hit.phase * 12;
    circle(x, y, r, tint + '20', '#0b5dd4', 3.8);
    circle(x, y, r, null, '#deffff', 1.9, [5, 2]);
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
 function drawMovingPortraits({scene,markers:{decorate}}){
  for(const m of scene.moves)if(m.key==='storm_spirit_ball_lightning'&&!m.ended)decorate(m.actor,30,'battleLightning');
 }
 function badge({},r){
  return {avoid:true};
 }
 return {area,move,cast,action,flight,flightLabel,hit,channel,badge,layers:[
  {stage:'markers',order:50,on:['moves'],draw:drawMovingPortraits}
 ]};
});
