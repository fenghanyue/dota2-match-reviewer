register('lycan',{
 names:{'lycan_summon_wolves':'召狼','lycan_howl':'嗥叫','lycan_shapeshift':'变身','lycan_wolf_bite':'饿狼撕咬'},
 colors:{'lycan_howl':'#ffbd8c','lycan_shapeshift':'#ffbd8c','lycan_wolf_bite':'#ffbd8c'}
},({color,clamp,art,title,switchText,switchName,esc})=>{
 const wolves='lycan_summon_wolves';
 const howl='lycan_howl';
 const wolfBite='lycan_wolf_bite';
 const wolfShift='lycan_shapeshift';
 const channelOutcomes={'interrupted':'蓄力打断'};
 function area({viewport:{px,unit,inView,size,zoom},overlay:{free,reserve,place,pinAnnotation,label,unitGroups},paint:{circle,band,path,ctx}},z){
  const k = z.key,
    [x, y] = px(z.point),
    r = z.radius * unit,
    tint = color(k);
  if (k === wolves && z.unit) {
    if (!inView([x, y])) return;
    const d = Math.round(clamp(size * .65, 14, 22)),
      ink = z.team === 2 ? '#78edaa' : '#ff9288';
    const cls = 'spiritBearPortrait wolfPortrait' + (z.invisible ? ' concealed' : '');
    const hp = z.hp == null ? '' : '<i style="--hp:' + z.hp + '%"></i>';
    const mark = '<span aria-label="精灵狼' + (z.invisible ? ' · 隐身' : '') + (hp ? ' · 生命 ' + z.hp + '%' : '') + '">' + art(wolves) + hp + '</span>';
    const style = '--team:' + ink + ';';
    if (free(x - d / 2, y - d / 2 - 6, d, d + 6)) {
      reserve(x - d / 2, y - d / 2 - 6, d, d + 6);
      place(cls, x - d / 2, y - d / 2 - 6, mark, 'width:' + d + 'px;height:' + (d + 6) + 'px;' + style);
    } else {
      circle(x, y, 2.4, ink, '#10181e', 1);
      pinAnnotation({
        u: x,
        v: y,
        anchorColor: ink
      }, d, d + 6, cls, mark, style, false, true);
    }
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
 function cast({points,scene,time,viewport:{px,zoom},overlay:{label},paint:{arrow}},c){
  if (c.superseded) return;
  const pin = points.find(q => q.i === c.actor),
    k = c.key;
  const unit = scene.areas.find(z => z.replica && z.cast === c.cast);
  const a = pin && !c.spirit && !c.inFlight ? [pin.u, pin.v] : px(unit?.point ?? c.point);
  if (k === howl) {
    label(k, a, 1, -1, art(k), title(k) + (c.scope ? ' · ' + c.scope : ''));
    return;
  }
  if (k === wolves && scene.areas.some(z => z.unit && z.cast === c.cast) || (k === wolfBite || k === wolfShift) && scene.wolfForms?.some(m => m.key === k && m.prep)) return;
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
 function drawWolfForms({scene,points,overlay:{pinAnnotation},viewport:{size,px,inView}}){
  function channelBar(pin,c){
   const state=c.outcome||(c.interrupted?'interrupted':null);
   const end=Object.hasOwn(channelOutcomes,state)?channelOutcomes[state]:c.truncated?'录像结束':'';
   if(end){
    const tint=state==='interrupted'?'#ffaaa4':color(c.key);
    return pinAnnotation(pin,65,17,'battleChannelResult','<span data-outcome="'+esc(state||'truncated')+'">'+end+'</span>',
     '--channel-color:'+tint+';',true);
   }
   const known=c.normal>0,percent=known?Math.round(clamp(c.elapsed/c.normal,0,1)*100):0;
   const value=known?' aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+percent+'"':'';
   return pinAnnotation(pin,Math.round(size*1.45),8,'battleChannelBar',
    '<span role="progressbar" aria-label="'+esc(title(c.key)+'蓄力')+'"'+value+'><i></i></span>',
    '--channel-color:'+color(c.key)+';--channel-progress:'+(known?percent:35)+'%;',true);
  }
  for(const m of scene.wolfForms??[]){
   const [u,v]=m.point?px(m.point):[];
   const pin=m.point?(inView([u,v])?{u,v,anchorColor:color(m.key)}:null):points.find(p=>p.i===m.target);
   if(!pin)continue;
   if(m.prep){channelBar(pin,m);continue}
   const clock=m.remaining>0?Math.max(.1,m.remaining/1000).toFixed(1):'';
   const cls='battleHeroMark battleStatusTimer wolfTimer',ink='--mark-color:'+color(m.key)+';';
   const mark=show=>'<span aria-label="'+esc(title(m.key)+(clock?' '+clock+'秒':''))+'">'+art(wolfShift)+
     (show&&clock?'<b>'+clock+'</b>':'')+'</span>';
   if(!pinAnnotation(pin,clock?42:18,18,cls,mark(true),ink,true,true))
    pinAnnotation(pin,18,18,cls,mark(false),ink,false,true);
  }
 }
 return {area,cast,action,hit,layers:[
  {stage:'pins',order:120,on:['wolfForms'],draw:drawWolfForms}
 ]};
});
