register('mudgolem_cloak_aura', {}, ({validKey, finite}) => {
  function stateCategory(kind, flags) {
    if (flags & 2) return 'root';
    if (flags & 4) return 'silence';
    return 'other';
  }

  function open({data, enhanced, millis, index, p, allowed, stateAllowed, sourceKnown, priority, same}) {
    // The status producer has resolved refreshes for each aura serial.
    // Retain separate applications to the same target, even on one tick.
    function onStatuses(s) {
      if (!enhanced || !validKey(s.kind)) return;
      const from = Math.max(0, millis(s.from));
      const end = millis(finite(s.end) ? s.end : data.duration);
      index.add('state', s, from, end);
      if (s.purged && !s.quietPurge && finite(s.removed)) {
        const at = millis(s.removed);
        index.add('purge', s, at, at + 450);
      }
    }

    function paintState({kind, row}, {out, t, side}) {
      if (!p.layers.states || !stateAllowed(row, side, t) || !allowed(p, 'state', row.kind, row.flags)) return;
      if (kind === 'purge') {
        if (side === 'all' || same(row.target, side)) out.purges.add(row.target);
        return;
      }
      const reveal = sourceKnown(row, side, t);
      if (!out.badges.has(row.target)) out.badges.set(row.target, []);
      out.badges.get(row.target).push({
        key: reveal ? row.kind : null,
        skill: reveal ? row.skill : null,
        rank: priority(row.kind, row.flags),
        benefit: row.benefit
      });
    }
    return {on: {statuses: onStatuses}, paint: {state: paintState, purge: paintState}};
  }
  return {stateCategory, open};
});
