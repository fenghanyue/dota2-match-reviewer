register('faceless_void',{
 colors:{'faceless_void_chronosphere':'#ccb1ff'}
},({color,art,title,tau,switchText,switchName,esc,clamp})=>{
 const chrono='faceless_void_chronosphere';
 const reverse='faceless_void_time_walk_reverse';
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
  if (k === chrono) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, '#623ee899');
    g.addColorStop(.8, '#8050e883');
    g.addColorStop(1, '#b685ffbd');
    ctx.save();
    ctx.shadowBlur = 12;
    ctx.shadowColor = '#b182ff';
    circle(x, y, r, null, '#e0bdff', 2.6);
    ctx.shadowBlur = 0;
    circle(x, y, r, g, '#f3dfff', 1.8);
    ctx.restore();
    if (r > 12) {
      circle(x, y, r - 4, null, '#d0adff', 1);
      circle(x, y, r + 4, null, '#b283ff99', .9);
      for (let j = 0; j < 60; j++) {
        const a = tau * j / 60,
          c = Math.cos(a),
          s = Math.sin(a),
          d = r - (j % 5 ? 4 : 7);
        path([[x + r * c, y + r * s], [x + d * c, y + d * s]], j % 5 ? '#ddbaff9e' : '#ffecff', j % 5 ? .7 : 1.4);
      }
      for (let j = 1; j <= 27; j++) {
        const a = j * 2.4 + z.phase * .12,
          l = r * .8 * Math.sqrt(j / 27);
        const cx = x + l * Math.sin(a),
          cy = y + l * Math.cos(a);
        circle(cx, cy, .5 + Math.sin(4 * z.phase + j) * .33, '#ffffffd9');
        if (j % 6 === 0) {
          path([[cx - 2, cy], [cx + 2, cy]], '#fff9');
          path([[cx, cy - 2], [cx, cy + 2]], '#fff9');
        }
      }
    }
  } else {
    const band = z.shape === 1;
    circle(x, y, r, band ? null : tint + (z.warning ? '0b' : '20'), tint, z.warning ? 1 : 1.4, z.warning ? [2, 5] : [6, 4]);
    if (band && r > 4) circle(x, y, r - 4, null, tint + 'aa', 1);
    const a = -.55;
    if (zoom >= 2.1) label(k, [x + Math.cos(a) * r * .94, y + Math.sin(a) * r * .94], 4, a, '', (z.warning ? '预警 · ' : '') + title(k), tint, z.cast);
  }
 }
 function move({points,viewport:{px,size},paint:{circle,path,arrow}},m){
  const a = px(m.origin),
    b = px(m.dest),
    dist = Math.hypot(a[0] - b[0], a[1] - b[1]);
  if (dist < 4) return;
  const retreat = m.key === reverse,
    stroke = retreat ? '#dfbdfb' : '#ffda8a';
  circle(...a, 4, null, stroke, 1.2);
  if (retreat) {
    const length = Math.hypot(a[0] - b[0], a[1] - b[1]);
    const occupied = points.some(p => p.i === m.actor && Math.hypot(p.u - b[0], p.v - b[1]) <= size * .6);
    const trim = occupied ? Math.min(size / 2 + 4, length * .45) : 0;
    const tip = [b[0] + (a[0] - b[0]) * trim / length, b[1] + (a[1] - b[1]) * trim / length];
    path([a, tip], '#161928', 3.4);
    arrow(a, tip, '#e0bdfb', 1.65, true);
  } else arrow(a, b, '#ffd282ad', 1.3, true);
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
 function card({viewport:{px,inView,w,h},overlay:{layout,free,label,place,reserve}},card){
  const anchor = px(card.point);
  if (!inView(anchor, 120)) return;
  const bw = Math.min(w - 14, 358),
    bh = h < 240 ? 36 : 44;
  let y = layout.floor - bh - 7;
  if (!free((w - bw) / 2, y, bw, bh)) {
    const narrow = Math.min(bw, 194);
    const at = [7, w - narrow - 7].find(x => free(x, y, narrow, bh));
    if (at === undefined) {
      label(card.key, anchor, 0, 1.35, art(card.key), card.count + ' 人受控');
      return;
    }
    place('battleCard compact', at, y, art(card.key) + '<b>' + esc(title(card.key)) + '</b><strong>' + card.count + ' 人受控</strong>', 'width:' + narrow + 'px;height:' + bh + 'px');
    reserve(at, y, narrow, bh);
  } else {
    const timer = card.remaining > 0 ? '<small>剩余 ' + (card.remaining / 1000).toFixed(1) + ' 秒</small>' + '<i style="width:' + clamp(card.remaining / card.normal * 100, 0, 100) + '%"></i>' : '';
    place('battleCard', (w - bw) / 2, y, art(card.key) + '<b>' + esc(title(card.key)) + '</b><strong>' + card.count + ' 人受控</strong>' + timer, 'width:' + bw + 'px;height:' + bh + 'px');
    reserve((w - bw) / 2, y, bw, bh);
  }
  layout.floor = y;
 }
 return {area,move,cast,action,flight,flightLabel,hit,channel,card};
});
