function create({data, players, mine, face, heroName, num, play}) {
  const slots = damageSlots(data, players),
    {validSlot, enemy} = slots;
  const state = {hero: validSlot(mine) ? mine : 0, mode: 0, target: -1, period: 0};
  const periods = damagePeriods(slots.duration, () => state.period),
    {dates, maxPeriod} = periods;
  const {damage} = damageEvents(data, players, slots);
  const labels = damageLabels(heroName, num),
    {name} = labels;
  const display = {face, heroName, num};
  const {overview, skillSheet} = damageSources(data, players, damage, enemy, periods, labels, display);
  const deaths = damageDeaths(data, players, damage, slots, periods.inPeriod, labels, display),
    {death, deathList} = deaths;
  function render() {
    return (
      '<div class="between bdSelect"><button class="group" data-a="bd:pick">' +
      face(state.hero) +
      name(state.hero) +
      I('down') +
      '</button><button class="group" data-a="bd:time">' +
      I('clock') +
      '<time>' +
      dates(state.period) +
      '</time>' +
      I('down') +
      '</button></div>' +
      seg(['造成伤害', '承受伤害', '阵亡分析'], state.mode, 'bd:mode') +
      (state.mode === 2 ? deathList(state.hero) : overview(state))
    );
  }
  function select(i) {
    if (validSlot(i)) Object.assign(state, {hero: i, target: -1, mode: 0, period: 0});
  }
  function restore(saved) {
    if (!validSlot(saved?.hero)) return;
    select(saved.hero);
    if ([0, 1, 2].includes(saved.mode)) state.mode = saved.mode;
    if (Number.isInteger(saved.period) && saved.period >= 0 && saved.period <= maxPeriod) state.period = saved.period;
    if (enemy(state.hero, saved.target)) state.target = saved.target;
  }
  function action(_, cmd, param, button) {
    const n = Number(param);
    switch (cmd) {
      case 'pick':
        return show(
          '选择英雄',
          '<div class="heroPicker">' +
            players
              .map(
                (p, i) =>
                  '<button class="' +
                  (state.hero === i ? 'on' : '') +
                  '" data-a="bd:hero:' +
                  i +
                  '">' +
                  face(i) +
                  '<span class="' +
                  (p.side ? 'dire' : 'rad') +
                  '">' +
                  heroName(i) +
                  '</span></button>'
              )
              .join('') +
            '</div>'
        );
      case 'time':
        return show(
          '选择时段',
          '<div class="grid2 bdTimes">' +
            Array.from({length: maxPeriod + 1}, (_, i) =>
              btn(dates(i), 'bd:period:' + i, '', state.period === i ? 'primary' : '')
            ).join('') +
            '</div>'
        );
      case 'hero':
        state.hero = n;
        state.target = -1;
        break;
      case 'period':
        state.period = n;
        state.target = -1;
        break;
      case 'mode':
        state.mode = n;
        state.target = -1;
        break;
      case 'target':
        state.target = n === state.target ? -1 : n;
        break;
      case 'skill':
        return skillSheet(state, n, Number(button?.dataset.a.split(':')[3]) || 0);
      case 'death':
        return death(deaths.at(n));
      case 'seek':
        return play({t: n, h: state.hero});
      case 'moment':
        return play({t: n, h: deaths.selected.target});
      case 'replay':
        return play({
          t: Math.max(0, deaths.selected[1] - 10),
          h: deaths.selected.target,
          tick: deaths.selected[0],
          eventId: deaths.selected.eventId,
          filter: 'death',
          focus: deaths.selected.target
        });
      default:
        return;
    }
    document.getElementById('breakdown').innerHTML = render();
  }
  return {render, action, select, death, restore, snapshot: () => ({...state})};
}
