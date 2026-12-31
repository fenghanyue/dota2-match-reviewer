register(
  'events_map',
  {
    kinds: ['death', 'buyback'],
    raw: ['death'],
    publicRows: [0],
    respawns: ['buyback'],
    filters: [
      {id: 'kill', order: 1, label: '击杀', hint: '击杀提前 10 秒', defaultHint: true, versus: true, credit: true},
      {id: 'death', order: 2, label: '阵亡', hint: '阵亡前 10 秒', versus: true},
      {id: 'buyback', order: 8, label: '买活', hint: '点事件看买活'}
    ]
  },
  ({I, milestone, slot, finite}) => {
    // Keep raw combat logs intact. The combat-log actor may be a summon or
    // the victim, while the scoreboard attributes the kill to another hero.
    function scoresFor(d) {
      const names = d.heroNames,
        scores = new Set(),
        awards = new Map();
      const frames = d.frames || [],
        scoreEvents = d.scoreEvents || [];
      for (let j = 1; j < scoreEvents.length; j++) {
        const [tick, , a, b] = scoreEvents[j],
          prev = scoreEvents[j - 1];
        if (a > prev[2] || b > prev[3]) scores.add(tick);
      }
      for (let j = 1; j < frames.length; j++) {
        const a = frames[j - 1][2],
          b = frames[j][2];
        for (let i = 0; i < names.length; i++) {
          const delta = b?.[i]?.[12] - a?.[i]?.[12];
          if (!Number.isInteger(delta) || delta <= 0 || delta > names.length) continue;
          if (!awards.has(j)) awards.set(j, []);
          for (let n = 0; n < delta; n++) awards.get(j).push(i);
        }
      }
      const sides = i => d.teams?.[i] ?? (i < 5 ? 2 : 3);
      return {scores, scoreEvents, awards, sides};
    }
    function raw(e, d, context) {
      const {actor, target} = e,
        [tick] = e;
      if (target < 0) return;
      const j = context.nextFrame(tick);
      context.applyFlags(e, j);
      if (!context.isDeath(e)) return e;
      const {scores, scoreEvents, awards, sides} = context.cache(scoresFor);
      if (scores.has(tick) || !scoreEvents.length) {
        // Resolve only unambiguous counter changes, preferentially at this tick.
        const list = awards.get(j) || [];
        const eligible = list.filter(i => sides(i) !== sides(target));
        if (eligible.includes(actor)) e.credit = actor;
        else if (eligible.length && eligible.every(i => i === eligible[0])) e.credit = eligible[0];
        else if (actor >= 0 && sides(actor) !== sides(target)) e.credit = actor;
        if (list.includes(e.credit)) list.splice(list.indexOf(e.credit), 1);
      }
      return e;
    }
    function respawn(d, [tick, t, h]) {
      if (!slot(d, h) || !finite(tick) || !finite(t) || t < 0 || t > d.duration) return;
      return milestone(d, tick, t, 'buyback', h, null);
    }
    function matches(e, filter, focus, isDeath) {
      const all = focus < 0;
      if (filter === 'kill') return e.credit >= 0 && (all || e.credit === focus);
      if (filter === 'death') return isDeath(e) && (all || e.target === focus);
      return e[2] === filter && (all || e.target === focus);
    }
    function nearbyTitle(e, names, heroIndex) {
      const {name} = Replay,
        j = e.credit >= 0 ? e.credit : heroIndex(e[3]);
      if (!e[3] || e[3] === e[4] || j === heroIndex(e[4])) return name(e[4]) + ' 阵亡';
      return (j >= 0 ? name(names[j]) : name(e[3])) + ' 击杀 ' + name(e[4]);
    }
    const death = {death: true, lead: 10, nearbyTitle};
    const buyback = {replayTitle: '重看买活', nearbyTitle: e => Replay.name(e[4]) + ' 买活'};
    function view(e) {
      return e[2] === 'buyback' ? buyback : death;
    }
    function report(e, {heroName, who, actorName}) {
      const {esc, name} = Replay,
        attacker = e[3],
        target = e[4],
        victim = e.target;
      const killer = e.credit >= 0 ? e.credit : e.actor;
      let content, label;
      if (e[2] === 'buyback') {
        label = heroName(victim) + '买活';
        content = who(victim, target) + '<span class="gold">' + I('history') + ' 买活</span>';
      } else if (e.credit < 0 && (!attacker || killer === victim)) {
        content = who(victim, target) + '<span class="muted">阵亡</span>';
        label = esc(name(target)) + '阵亡';
      } else {
        content = who(killer, attacker) + `<span class="vsicon">${I('cross')}</span>` + who(victim, target);
        label = (killer >= 0 ? heroName(killer) : actorName(attacker)) + '击杀' + esc(name(target));
      }
      return {label, content};
    }
    return {raw, respawn, matches, view, report};
  }
);
