function create({data, players, duration, face, heroName}) {
  const rows = collect(data, players);
  const hasLog = players.some(p => p.purchases?.length);
  let all = false,
    toggle;
  const {points, open} = equipmentPoints(rows, heroName, () => all);
  const track = clock({players, duration, face, heroName, points});
  function html() {
    return `<div class="equipment">
    <div class="between eqHeader"><h3>装备时间线</h3>
     <button class="group eqAll" data-a="eq:all" aria-pressed="${all}">${I('check')}含消耗品与配方</button>
    </div>
    <p class="routeHint">${hasLog ? '按购买或合成时间排列' : '旧录像仅显示首次进主栏'}，点叠放图标查看该时段的所有装备。</p>
    ${track.html()}
    ${hasLog ? '' : '<p class="routeHint">重新解析原始录像可补齐购买记录。</p>'}
   </div>`;
  }
  function bind(root, snapshot) {
    toggle = root.querySelector('.eqAll');
    if (snapshot) all = snapshot.all === true;
    toggle.setAttribute('aria-pressed', String(all));
    track.bind(root, snapshot?.position);
  }
  function change() {
    all = !all;
    toggle.setAttribute('aria-pressed', String(all));
    track.draw();
  }
  return {html, bind, change, open, snapshot: () => ({position: track.position(), all})};
}
