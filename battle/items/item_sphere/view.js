register('item_sphere',{},({switchText,switchName,title,art,color})=>{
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
 function action({points,viewport:{px,zoom},overlay:{label}},action){
  const pin = points.find(q => q.i === action.actor),
    k = action.key;
  const a = pin ? [pin.u, pin.v] : px(action.point);
  const block = action.type === 2;
  const note = block ? '抵挡' : ['自动关', '自动开', '触发'][action.type];
  label(k, a, block ? 2 : 7, block ? 1.95 : -1.38, art(k), zoom >= 2 ? title(k) + ' · ' + note : note);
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
 return {cast,action,hit};
});
