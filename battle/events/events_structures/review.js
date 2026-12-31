register(
  'events_structures',
  {
    actorTags: ['_tower'],
    kinds: ['tower', 'tower_death', 'barracks'],
    raw: ['tower', 'tower_death'],
    objectives: ['barracks'],
    filters: [
      {id: 'tower', order: 3, label: '推塔', hint: '点事件看推塔'},
      {id: 'barracks', order: 4, label: '兵营', hint: '兵营被摧毁', objective: true}
    ]
  },
  ({I, milestone, slot, finite}) => {
    function barracksName(key) {
      const match = /^npc_dota_(goodguys|badguys)_(melee|range)_rax_(top|mid|bot)$/.exec(key);
      if (!match) return null;
      return (
        (match[1] === 'goodguys' ? '天辉' : '夜魇') +
        {top: '上路', mid: '中路', bot: '下路'}[match[3]] +
        (match[2] === 'melee' ? '近战' : '远程') +
        '兵营'
      );
    }
    function towerLabel(target) {
      const m = String(target).match(/(goodguys|badguys)_tower([1-4])(?:_(top|mid|bot))?/);
      if (!m) return '防御塔';
      return (
        (m[1] === 'goodguys' ? '天辉' : '夜魇') +
        ({mid: '中路', top: '上路', bot: '下路'}[m[3]] || '') +
        ['', '一塔', '二塔', '三塔', '四塔'][m[2]]
      );
    }
    function objective(d, [tick, t, kind, , detail], h) {
      const rax = barracksName(detail);
      if (!rax) return;
      const e = milestone(d, tick, t, kind, h, null);
      e.eventId += '-' + detail;
      e.objective = true;
      e.actor = h;
      e.target = -1;
      e.team = null;
      e.caption = rax + '被摧毁';
      return e;
    }
    function raw(e) {
      e[2] = 'tower';
      return e;
    }
    function matches(e, filter, focus) {
      return e[2] === filter && (focus < 0 || e.actor === focus);
    }
    function nearbyTitle(e) {
      const match = /^npc_dota_(goodguys|badguys)_tower([1-4])(?:_(top|mid|bot))?$/.exec(e[4]);
      if (!match) return '防御塔被摧毁';
      return (
        (match[1] === 'goodguys' ? '天辉' : '夜魇') +
        ({mid: '中路', top: '上路', bot: '下路'}[match[3]] || '') +
        ['', '一塔', '二塔', '三塔', '四塔'][match[2]] +
        '被摧毁'
      );
    }
    const tower = {replayTitle: '重看推塔', towerLabel, nearbyTitle, nearbyArt: () => I('tower')};
    const barracks = {replayTitle: '重看兵营', nearbyArt: () => I('tower')};
    function view(e) {
      return e[2] === 'barracks' ? barracks : tower;
    }
    function report(e, {side, heroName, person}) {
      if (e.objective) {
        const {esc} = Replay;
        const team = e.team === 2 ? '天辉' : e.team === 3 ? '夜魇' : '';
        const actor =
          e.actor >= 0
            ? person(e.actor, false, true)
            : team
              ? '<span class="' + side(e.team - 2) + '">' + team + '</span>'
              : '';
        const icon = I('tower');
        const label = (e.actor >= 0 ? heroName(e.actor) : team) + e.caption;
        const content = actor + icon + '<span class="evText gold">' + esc(e.caption) + '</span>';
        return {label, content};
      }
      const target = e[4];
      let label, content;
      label = towerLabel(target);
      const tone = label.startsWith('天辉') ? 'rad' : label.startsWith('夜魇') ? 'dire' : '';
      content = `<span class="${tone}">${I('tower')} ${label}</span><span class="muted">被摧毁</span>`;
      label += '被摧毁';
      return {label, content};
    }
    return {raw, objective, matches, report, view, actorLabel: towerLabel};
  }
);
