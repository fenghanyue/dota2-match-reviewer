register(
  'events_world',
  {
    kinds: ['roshan'],
    actorPrefixes: ['npc_dota_neutral_', 'npc_dota_creep_'],
    objectives: ['roshan'],
    filters: [{id: 'roshan', order: 5, label: '肉山', hint: '肉山被击杀', objective: true}]
  },
  ({I, milestone, slot, finite}) => {
    const view = {replayTitle: '重看肉山', nearbyArt: () => I('target')};
    function objective(d, [tick, t, kind, , detail], h) {
      const e = milestone(d, tick, t, kind, h, null);
      e.objective = true;
      e.actor = h;
      e.target = -1;
      e.team = [2, 3].includes(detail) ? detail : null;
      e.caption = h >= 0 || e.team ? '击杀肉山' : '肉山被击杀';
      return e;
    }
    function report(e, {side, heroName, person}) {
      const {esc} = Replay;
      const team = e.team === 2 ? '天辉' : e.team === 3 ? '夜魇' : '';
      const actor =
        e.actor >= 0
          ? person(e.actor, false, true)
          : team
            ? '<span class="' + side(e.team - 2) + '">' + team + '</span>'
            : '';
      const icon = I('target');
      const label = (e.actor >= 0 ? heroName(e.actor) : team) + e.caption;
      const content = actor + icon + '<span class="evText gold">' + esc(e.caption) + '</span>';
      return {label, content};
    }
    function matches(e, filter, focus) {
      return e[2] === filter && (focus < 0 || e.actor === focus);
    }
    const actorLabel = source => (source.startsWith('npc_dota_neutral_') ? '中立生物' : '小兵');
    return {objective, matches, report, actorLabel, view: () => view};
  }
);
