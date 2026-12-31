register('batrider',{
 colors:{'batrider_sticky_napalm':'#f5d56b','batrider_flamebreak':'#ff9350','batrider_firefly':'#ff6e3d','batrider_flaming_lasso':'#ffac42'}
},({color,art,title,clamp,switchText,switchName,tau})=>{
 const firefly='batrider_firefly';
 const napalm='batrider_sticky_napalm';
 const flame='batrider_flamebreak';
 const lasso='batrider_flaming_lasso';
 function area({viewport:{px,unit,zoom,inView},paint:{ctx,circle,band,hatch,path},overlay:{label,unitGroups}},z){
  const k = z.key,
    [x, y] = px(z.point),
    r = z.radius * unit,
    tint = color(k);
  if (k === firefly && z.trails) return;
  if ((k === napalm || k === flame) && z.impact && r > 0) {
    ctx.save();
    ctx.globalAlpha = 1 - z.phase * z.phase;
    circle(x, y, r, tint + (k === flame ? '4b' : '26'), tint, 1.8);
    if (k === flame) circle(x, y, r * (.32 + .68 * z.phase), null, '#ffe499', 1.3);else circle(x, y, 2.5, tint);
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
 function connection({points,scene,viewport:{px,inView,size,unit,zoom},paint:{path,circle,arrow},overlay:{guides,label}},c){
  const a = px(c.origin),
    b = px(c.dest);
  if (!inView(a, 12) && !inView(b, 12)) return;
  if (c.key === lasso) {
    const from = points.find(p => p.i === c.source),
      to = points.find(p => p.i === c.target);
    const start = from ? [from.u, from.v] : a,
      end = to ? [to.u, to.v] : b,
      tint = color(c.key);
    // Bend the rope around two touching portraits to keep it legible.
    const dx = end[0] - start[0],
      dy = end[1] - start[1],
      len = Math.hypot(dx, dy);
    const line = len > 0 && len < size + 10 ? Array.from({
      length: 9
    }, (_, i) => {
      const a = i / 8,
        b = size * .7 * Math.sin(a * Math.PI) / len;
      return [start[0] + dx * a - dy * b, start[1] + dy * a + dx * b];
    }) : [start, end];
    path(line, '#37150e', 4.4);
    path(line, tint, 2.7);
    path(line, '#fff3cc', 1.1, [3, 4]);
    const radius = size / 2 + 2;
    circle(...end, radius, null, tint, 1.8);
    guides.push({
      a: start,
      b: end,
      r: radius
    });
    return;
  }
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
 function move({points,viewport:{px,size},paint:{path,arrow,circle}},m){
  const a = px(m.origin),
    b = px(m.dest),
    dist = Math.hypot(a[0] - b[0], a[1] - b[1]);
  if (dist < 4) return;
  if (m.key === flame) {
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
  if (k === lasso && scene.connections.some(z => z.cast === c.cast)) return;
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
 function flight({viewport:{px,unit,zoom,inView},paint:{arrow,circle,path,band,ctx},overlay:{label,trails}},f){
  const a = px(f.tail),
    b = px(f.head),
    tint = f.attack ? '#f8e5c7' : color(f.key);
  if (f.reflected) {
    arrow(a, b, '#f2beff', 2.4);
    circle(...b, 4, '#f2beff', '#844bd1');
    label(f.key, b, 1, -.85, art(f.key), '反弹', '#f2beff');
    return;
  }
  if (f.key === flame) {
    path([a, b], '#ff653fa6', 3);
    circle(...b, 4.5, '#ffe273', tint, 2);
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
 function drawFirePath({scene,viewport:{unit,px},paint:{path}}){
  for(const z of scene.areas)if(z.key===firefly&&z.trails){
   // Draw the real burn width below the units. Never bridge two
   // segments separated by a blink or a discontinuity in the replay.
   const width=2*z.radius*unit;
   for(const track of z.trails){
    const line=track.map(px);
    if(line.length===1)line.push(line[0]);
    path(line,'#fe542840',width);
    path(line,'#ee442592',clamp(width*.22,2,8));
    path(line,'#ffc277d6',clamp(width*.08,1,2.8));
   }
  }
 }
 return {area,connection,move,cast,action,flight,flightLabel,hit,channel,layers:[
  {stage:'behindUnits',order:10,on:['areas'],draw:drawFirePath}
 ]};
});
