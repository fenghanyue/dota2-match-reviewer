register('item_wind_waker',{
 names:{'item_wind_waker':'大吹风'}
},({art,tau,switchText,switchName,title,color})=>{
 function control({scene,points,overlay:{claimed,label},viewport:{px,inView,size,w},paint:{path,circle,ctx}},m){
  if(m.purged)claimed.add(m.target);
  if (scene.itemControls.some(n => n.target === m.target && n.key === m.key && !n.ended && (m.ended || n.remaining > m.remaining))) return;
  const pin = points.find(p => p.i === m.target);
  const hex = false;
  const a = pin && !m.ended ? [pin.u, pin.v] : px(m.point);
  const tint = m.purged ? '#b3ffe3' : hex ? '#f3c1ff' : '#90e6ff';
  for (const leg of m.trails) if (leg.length > 1) {
    const trail = leg.map(px);
    path(trail, '#113546cf', 4);
    path(trail, tint, 1.8);
    if (leg === m.trails[0]) circle(...trail[0], 3, '#113546', tint);
  }
  if (!inView(a, 24)) return;
  const effect = hex ? '变羊' : m.role === 'self' ? '自吹' : m.role === 'ally' ? '队友吹起' : '吹起';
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
 function cast({points,scene,time,viewport:{px,size,zoom},paint:{arrow,circle},overlay:{label}},c){
  if (c.superseded) return;
  const pin = points.find(q => q.i === c.actor),
    k = c.key;
  const unit = scene.areas.find(z => z.replica && z.cast === c.cast);
  const a = pin && !c.spirit && !c.inFlight ? [pin.u, pin.v] : px(unit?.point ?? c.point);
  if (c.aim && c.origin[0] > 0 && time - c.at < 500) arrow(px(c.origin), px(c.aim), '#e1f7ffbb', 1.1, true);
  if (scene.itemControls.some(m => m.cast === c.cast && m.target === c.actor)) return;
  if (scene.flights.some(f => f.cast === c.cast && f.key === k)) return;
  if (scene.channels.some(ch => ch.bar && !ch.interrupted && ch.cast === c.cast && ch.key === k)) return;
  if (pin) {
    circle(...a, size / 2 + 3, '#e7be5720', '#ffdb79aa', 1.1);
  }
  const suffix = c.interrupted ? ' · 中断' : c.toggle === 8 || c.toggle === 16 ? ' · ' + switchText(k, c.toggle === 8) : c.trigger ? ' · 触发' : '';
  const caption = (c.bearer ? c.bearer + ' · ' : '') + (c.toggle ? switchName(k) : title(k)) + suffix;
  label(k, a, 2, 1.95, art(k), zoom >= 2 || c.interrupted ? caption : '', color(k), null);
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
 return {control,cast,hit};
});
