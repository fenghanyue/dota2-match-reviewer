function damageControls(data, resolve) {
  // List applications only. A modifier's nominal duration doesn't show how
  // long a refreshed, dispelled or overlapping disable actually lasted.
  function controls(victim, inside) {
    const out = [];
    for (const e of list(data.events)) {
      if (e?.[2] !== 'modifier_add' || !inside(e[1], e[0]) || resolve(e[4]) !== victim || e[8] === true) continue;
      const info = Object.hasOwn(effect, e[5]) ? effect[e[5]] : null;
      const skill = safe(e[9] || info?.[1]);
      const label = Replay.labels.recapDebuff(e[5]);
      if (e[8] !== false && info?.[2] !== false && !label) continue;
      const status = info?.[0] || label || '减益';
      const title = skill ? cause({skill}).title : '';
      out.push({
        tick: e[0],
        t: e[1],
        from: resolve(e[3]),
        unit: safe(e[3]),
        skill,
        control: esc(status) + (title && title !== esc(status) ? ' · ' + title : '')
      });
    }
    return out;
  }
  return {controls};
}
