register(
  'item_aegis',
  {
    kinds: ['aegis'],
    flags: ['aegis'],
    objectives: ['aegis'],
    publicRows: [1],
    legacyItems: ['aegis', 'item_aegis'],
    beforeItems: ['aegis', 'item_aegis'],
    filters: [
      {id: 'aegis', order: 6, label: '拿盾', hint: '不朽盾归属', objective: true},
      {id: 'shield', order: 7, label: '破盾', hint: '破盾前 10 秒'}
    ]
  },
  ({I, milestone, slot, finite}) => {
    const pickup = {replayTitle: '重看拿盾', nearbyArt: () => Replay.img('item', 'aegis', 'evIcon')};
    const shield = {replayTitle: '重看破盾', nearbyTitle: e => Replay.name(e[4]) + ' 触发不朽盾', lead: 10};
    function view(e) {
      return e.aegis ? shield : pickup;
    }
    function matches(e, filter, focus) {
      if (filter === 'shield') return e.aegis && (focus < 0 || e.target === focus);
      return e[2] === filter && (focus < 0 || e.actor === focus);
    }
    function objective(d, [tick, t, kind, , detail], h) {
      if (h < 0) return;
      const e = milestone(d, tick, t, kind, h, null);
      e.objective = true;
      e.actor = h;
      e.target = -1;
      e.team = null;
      e.caption = detail === 'pickup' ? '拿到不朽盾' : '首次持有不朽盾';
      return e;
    }
    // For old exports a first inventory observation is all we can prove.
    // Never infer Roshan's death or a second pickup from a resurrection.
    function firstSeen([tick, t], h, held, append) {
      if (held.has(h)) return;
      held.add(h);
      if (t > 0) append([tick, t, 'aegis', h, 'held']);
    }
    const hasAegis = r => Array.isArray(r?.[8]) && r[8].some(x => x === 'aegis' || x === 'item_aegis');
    function publicFlag(e) {
      e.aegis = true;
    }
    function legacyFlag(e, d, j) {
      const t = e[1],
        target = e.target,
        frames = d.frames || [];
      const before = frames[j - 1]?.[2]?.[target],
        after = frames[j]?.[2]?.[target];
      if (hasAegis(before) && !hasAegis(after) && after?.[2] === 0) {
        e.aegis = (d.respawnEvents || []).some(r => r[2] === target && r[1] >= t && r[1] <= t + 5.5 && r[3] === 0);
        // Older exports have only the sampled HP and death counters.
        if (!e.aegis && finite(before[13])) {
          for (let k = j + 1; k < frames.length && frames[k][1] <= t + 6; k++) {
            const r = frames[k][2]?.[target];
            if (r?.[2] > 0) {
              e.aegis = frames[k][1] >= t + 4.5 && r[13] === before[13];
              break;
            }
          }
        }
      }
    }
    function report(e, {heroName, person, side, who}) {
      if (e.objective) {
        const {esc} = Replay;
        const team = e.team === 2 ? '天辉' : e.team === 3 ? '夜魇' : '';
        const actor =
          e.actor >= 0
            ? person(e.actor, false, true)
            : team
              ? '<span class="' + side(e.team - 2) + '">' + team + '</span>'
              : '';
        const icon = Replay.img('item', 'aegis', 'eventGear');
        const label = (e.actor >= 0 ? heroName(e.actor) : team) + e.caption;
        const content = actor + icon + '<span class="evText gold">' + esc(e.caption) + '</span>';
        return {label, content};
      }
      const {img, esc, name} = Replay,
        target = e[4],
        victim = e.target;
      let content, label;
      content = who(victim, target) + img('item', 'aegis', 'thumb') + '<span class="gold">触发不朽盾</span>';
      label = esc(name(target)) + '触发不朽盾';
      return {label, content};
    }
    return {view, matches, objective, firstSeen, publicFlag, legacyFlag, report};
  }
);
