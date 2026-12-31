register('lion',{
 colors:{'lion_voodoo':'#e7a6ff','lion_mana_drain':'#5cf2ff','lion_finger_of_death':'#ff5e7e'}
},({color,art,title,clamp,tau,switchText,switchName})=>{
 const finger='lion_finger_of_death';
 const drain='lion_mana_drain';
 const voodoo='lion_voodoo';
 function area({viewport:{px,unit,inView,zoom},paint:{circle,ctx,path,arrow,band,hatch},overlay:{label,unitGroups}},z){
  const k = z.key,
    [x, y] = px(z.point),
    r = z.radius * unit,
    tint = color(k);
  if (z.axis) {
    const end = px(z.axis);
    if (k === finger) {
      if (!inView([x, y], r + 16) && !inView(end, r + 16)) return;
      const beam = z.reflected && k === finger ? '#ff86a4' : tint;
      if (!z.secondary && r > 0) circle(...end, r, beam + '1f', beam, 1.4, [5, 3]);
      ctx.save();
      if (z.secondary) {
        path([[x, y], end], '#420d1c99', 3.8);
        path([[x, y], end], '#ff88a6', 1.6, [5, 2]);
        circle(...end, 2.8, '#ffe3eb', beam, 1.1);
      } else {
        ctx.shadowBlur = 8;
        ctx.shadowColor = beam;
        path([[x, y], end], beam + '55', 6.2);
        arrow([x, y], end, beam, 2.4);
        path([[x, y], end], '#ffe4ec', 1.1);
        circle(...end, 3.4, '#fff0f4', beam, 1.3);
        if (zoom >= 2) label(k, z.reflected ? [(x + end[0]) / 2, (y + end[1]) / 2] : end, 4, -.65, art(k), z.reflected ? '反弹 · ' + title(k) : title(k), beam, z.reflected ? null : z.cast);
      }
      ctx.restore();
      return;
    }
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
 function connection({scene,viewport:{px,inView,unit,size,zoom},paint:{path,arrow,circle},overlay:{guides,label}},c){
  const a = px(c.origin),
    b = px(c.dest),
    siphon = c.key === drain;
  if (!inView(a, 12) && !inView(b, 12)) return;
  const tint = siphon ? c.ally ? '#74ffb8' : '#5cf2ff' : '#ffbd64';
  const r = c.target < 0 ? clamp(unit * 58, 5, 8) : size / 2 + 3;
  const dx = b[0] - a[0],
    dy = b[1] - a[1],
    length = Math.hypot(dx, dy);
  if (length > r + size / 2) {
    const point = d => [a[0] + dx * d / length, a[1] + dy * d / length];
    const start = point(size / 2),
      end = point(length - r);
    path([start, end], '#081529a8', 3.5);
    if (siphon) {
      path([start, end], tint, 1.8);
      if (c.ally) arrow(start, end, tint, 1.6);else arrow(end, start, tint, 1.6);
    } else arrow(start, end, tint, 1.5, true);
  }
  circle(...b, r, null, tint, 1.6);
  guides.push({
    a,
    b,
    r
  });
  if (siphon || !scene.casts.some(z => z.cast === c.cast)) {
    const n = siphon ? scene.connections.filter(q => q.key === drain && q.cast === c.cast).length : 1;
    const text = siphon ? c.ally ? '法力吸取 · 传蓝' : n > 1 ? title(c.key) + ' ×' + n : title(c.key) : title(c.key);
    label(c.key, a, 6, -1.1, art(c.key), zoom >= 2 ? text : '', tint, c.cast);
  }
 }
 function control({scene,points,overlay:{claimed,label},viewport:{px,inView,size,w},paint:{path,circle,ctx}},m){
  if(m.purged)claimed.add(m.target);
  if (scene.itemControls.some(n => n.target === m.target && n.key === m.key && !n.ended && (m.ended || n.remaining > m.remaining))) return;
  const pin = points.find(p => p.i === m.target);
  const lionHex = m.key === voodoo,
    hex = lionHex;
  const a = pin && !m.ended ? [pin.u, pin.v] : px(m.point);
  const tint = m.purged ? '#b3ffe3' : lionHex ? '#e7a6ff' : hex ? '#f3c1ff' : '#90e6ff';
  for (const leg of m.trails) if (leg.length > 1) {
    const trail = leg.map(px);
    path(trail, '#113546cf', 4);
    path(trail, tint, 1.8);
    if (leg === m.trails[0]) circle(...trail[0], 3, '#113546', tint);
  }
  if (!inView(a, 24)) return;
  const effect = lionHex ? '妖术' : hex ? '变羊' : m.role === 'self' ? '自吹' : m.role === 'ally' ? '队友吹起' : '吹起';
  if (m.ended) {
    circle(...a, 7, null, tint, 1.5);
    label(m.key, a, 2, -1.4, art(m.key), m.purged ? '已驱散' : hex ? effect + '结束' : '落地', tint);
    return;
  }
  const r = size / 2 + 4;
  circle(...a, r, null, tint + '66', 2);
  if (m.normal > 0 && m.remaining > 0) {
    ctx.beginPath();
    ctx.arc(...a, r, -tau / 4, tau * (m.remaining / m.normal - .25));
    ctx.strokeStyle = tint;
    ctx.lineWidth = 2.3;
    ctx.stroke();
  }
  const tight = w < 260 && scene.itemControls.length > 1;
  const timer = m.remaining > 0 ? (tight ? '' : ' ') + Math.max(.1, m.remaining / 1000).toFixed(1) + '秒' : '';
  label(m.key, a, 2, -1.4, tight && hex ? '' : art(m.key), (m.role === 'reverse' ? '反弹' : '') + effect + timer, tint);
 }
 function cast({points,scene,time,viewport:{px,zoom},paint:{arrow},overlay:{label}},c){
  if (c.superseded) return;
  const pin = points.find(q => q.i === c.actor),
    k = c.key;
  const unit = scene.areas.find(z => z.replica && z.cast === c.cast);
  const a = pin && !c.spirit && !c.inFlight ? [pin.u, pin.v] : px(unit?.point ?? c.point);
  if (c.aim && c.origin[0] > 0 && time - c.at < 500) arrow(px(c.origin), px(c.aim), '#e1f7ffbb', 1.1, true);
  if (scene.flights.some(f => f.cast === c.cast && f.key === k)) return;
  if (k === drain && scene.connections.some(z => z.cast === c.cast)) return;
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
 return {area,connection,control,cast,action,flight,flightLabel,hit,channel};
});
