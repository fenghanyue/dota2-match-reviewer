function reportChart(data, meta, players, duration, mine, {face, heroName, person}) {
  const state = {mode: 0, point: duration, chosen: mine};
  const {curve, plot} = reportCurves(data, meta, players, duration);
  const {graph} = reportSvg(() => state.chosen);
  const {ranking, rankRow} = reportRanking(players, () => state.chosen, person);
  const {bindChart} = reportChartInput(
    players,
    () => state.point,
    t => {
      state.point = t;
    },
    ranking
  );
  let equipment, model;
  function chartDetails(model) {
    const {mode, points, team} = model;
    if (points.length < 2) return empty('暂无' + modes[mode] + '数据');
    const sample = nearest(points, state.point);
    const [t, v] = sample;
    state.point = t;
    const heading = `<div class="between chart-ctrl"><h3>${modes[mode]}</h3><time id="chartClock">${fmt(t)}</time>
    ${btn('看录像', 'goto', 'play', 'primary')}</div>`;
    const below = team
      ? `<div class="between teamLead"><small><span class="rad">天辉</span> − <span class="dire">夜魇</span></small>
    <strong id="teamLead" class="${v ? side(+(v < 0)) : 'muted'}">${lead(v)}</strong></div>`
      : `<div class="rankHead"><span>排名 · 英雄</span><span>${mode === 2 ? '净资产' : '等级'}</span></div>
    <div id="chartRanks" class="chartSeries">${ranking(model, sample).map(rankRow).join('')}</div>`;
    return `<div class="panel curvePanel">${heading}<p class="chartnote">${team ? '左右滑动查看对应时刻' : '左右滑动查看排名，点英雄高亮曲线'}</p>
    ${graph(model, sample)}${below}</div>`;
  }
  function content() {
    const items = state.mode === 4;
    if (items) equipment ??= EquipmentTimeline.create({data, players, duration, face, heroName});
    model = items ? null : plot(state.mode);
    return (
      seg(['团队经济', '团队经验', '个人经济', '个人等级', '装备'], state.mode, 'mode') +
      '<div id="chartDetail">' +
      (items ? equipment.html() : chartDetails(model)) +
      '</div>'
    );
  }
  function bind(saved) {
    if (state.mode === 4) equipment.bind($('#chartDetail'), saved?.equipment);
    if (model) bindChart(model);
  }
  function changeMode(mode) {
    state.mode = mode;
  }
  function choose(index) {
    state.chosen = index;
    state.mode = 2;
  }
  function track(index) {
    state.chosen = state.chosen === index ? -1 : index;
  }
  function target() {
    return {t: state.point, h: state.mode >= 2 && state.chosen >= 0 ? state.chosen : undefined};
  }
  function restore(saved) {
    if (validIndex(saved.mode, modes.length)) state.mode = saved.mode;
    if (saved.chosen === -1 || validIndex(saved.chosen, players.length)) state.chosen = saved.chosen;
  }
  const snapshot = () => ({mode: state.mode, chosen: state.chosen});
  const equipmentSnapshot = () => equipment?.snapshot();
  const changeEquipment = p => equipment.change(p);
  const openEquipment = (i, j) => equipment.open(i, j);
  return {
    curve,
    graph,
    plot,
    content,
    bind,
    changeMode,
    choose,
    track,
    target,
    restore,
    snapshot,
    equipmentSnapshot,
    changeEquipment,
    openEquipment
  };
}
