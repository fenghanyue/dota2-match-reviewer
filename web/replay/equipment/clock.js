// Both timelines use the same fixed 14-minute window, including on
// short games. Keep the left edge in match seconds when width changes.
function clock({players, duration, face, heroName, skills = false, points}) {
  const end = Math.max(1, duration),
    pad = 22,
    gutter = 50;
  const order = players.map((_, i) => i).sort((a, b) => players[a].side - players[b].side);
  let rail,
    axis,
    observer,
    scale,
    seconds = 0;
  const title = skills ? '加点' : '出装';
  const html = () => `<div class="eqHead"><small>分钟</small><div class="eqAxis"></div></div>
   <div class="eqRail" tabindex="0" aria-label="十人${title}时间线"></div>`;
  function draw() {
    if (!rail?.clientWidth) return;
    scale = Math.max(1, rail.clientWidth - gutter - pad) / 840;
    const width = Math.max(1, Math.round(end * scale));
    let ticks = '';
    for (let t = 0; t * scale <= width - 38; t += 180) {
      ticks += `<span style="left:${pad + t * scale}px">${t / 60}′</span>`;
    }
    axis.innerHTML = `<div style="width:${width + 2 * pad}px">${ticks}<span style="left:${width + pad}px">${fmt(end)}</span></div>`;
    rail.innerHTML =
      `<div class="eqTracks" style="width:${width + 2 * pad + gutter}px;--tick:${180 * scale}px">` +
      order
        .map((h, i) => {
          const side = players[h].side;
          const nextTeam = i && side !== players[order[i - 1]].side;
          return `<div class="eqTrack side${side}${nextTeam ? ' newTeam' : ''}">
      <button class="eqHero" data-a="profile:${h}:${skills ? 2 : 1}" aria-label="${heroName(h)}${title}">${face(h)}</button>
      <div class="eqLine">${points(h, scale, pad)}</div></div>`;
        })
        .join('') +
      '</div>';
    rail.scrollLeft = seconds * scale;
    sync();
  }
  function sync() {
    axis.scrollLeft = rail.scrollLeft;
    seconds = rail.scrollLeft / scale;
  }
  function bind(root, position) {
    observer?.disconnect();
    rail = root.querySelector('.eqRail');
    if (!rail) return;
    axis = root.querySelector('.eqAxis');
    if (Number.isFinite(position)) seconds = position;
    const current = rail;
    current.onscroll = () => {
      if (rail === current && rail.isConnected && scale) sync();
    };
    draw();
    if (typeof ResizeObserver === 'function') {
      let width = current.clientWidth;
      observer = new ResizeObserver(() => {
        if (rail !== current) return;
        if (!current.isConnected) {
          observer.disconnect();
          return;
        }
        if (current.clientWidth && width !== current.clientWidth) {
          width = current.clientWidth;
          draw();
        }
      });
      observer.observe(current);
    }
  }
  return {html, bind, draw, position: () => (rail?.isConnected && scale ? rail.scrollLeft / scale : seconds)};
}
