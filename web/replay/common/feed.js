// Preserve raw event order while assigning identifiers. The cached result
// belongs to one recording. Per-match counter annotations stay in this call.
function reviewFeed(catalog) {
  const {routes, inventories, call, filterOptions, resetFlags, eventView, isDeath} = catalog;
  const eventCache = new WeakMap();
  function compile(d) {
    const names = d.heroNames.map(Replay.key),
      frames = d.frames || [],
      out = [];
    const publicRows = new Map(),
      local = new Map();
    if (d.battle?.version === 1 && Array.isArray(d.battle.globals)) {
      for (const row of d.battle.globals) {
        if (Array.isArray(row) && routes.publicRows.has(row[1])) publicRows.set(row[5] + '-' + row[2], row);
      }
    }
    function nextFrame(tick) {
      let lo = 0,
        hi = frames.length;
      while (lo < hi) {
        const m = (lo + hi) >> 1;
        if (frames[m][0] < tick) lo = m + 1;
        else hi = m;
      }
      return lo;
    }
    function cache(make) {
      if (!local.has(make)) local.set(make, make(d));
      return local.get(make);
    }
    function applyFlags(e, j) {
      const row = publicRows.get(e[0] + '-' + e.target);
      if (row) {
        const id = routes.publicRows.get(row[1]);
        call(id, 'publicFlag', e, row);
        return;
      }
      const slots = frames[j - 1]?.[2]?.[e.target]?.[8];
      if (!Array.isArray(slots)) return;
      let applied;
      for (const raw of slots) {
        const id = routes.beforeItems.get(Array.isArray(raw) ? raw[0] : raw);
        if (!id || applied?.has(id)) continue;
        (applied ??= new Set()).add(id);
        call(id, 'legacyFlag', e, d, j);
      }
    }
    const context = {nextFrame, cache, applyFlags, isDeath};
    for (const row of d.events || []) {
      if (!Array.isArray(row)) continue;
      const [tick, t, kind, a, b] = row,
        id = routes.raw.get(kind);
      if (!id || !finite(t) || t < 0 || t > d.duration) continue;
      const e = row.slice();
      e.eventId = tick + '-' + out.length;
      e.credit = -1;
      resetFlags(e);
      e.actor = names.indexOf(Replay.key(a));
      e.target = names.indexOf(Replay.key(b));
      const entry = call(id, 'raw', e, d, context);
      if (entry) out.push(entry);
    }
    // Append only after assigning legacy event IDs. Progress links into older
    // recordings must still pick the right event, including same-tick rows.
    const seen = new Set();
    function append(e) {
      if (!e || seen.has(e.eventId)) return;
      seen.add(e.eventId);
      out.push(e);
    }
    for (const row of d.respawnEvents || []) {
      if (!Array.isArray(row)) continue;
      const id = routes.respawns.get(row[4]);
      if (id) append(call(id, 'respawn', d, row));
    }
    for (const id of inventories) call(id, 'inventoryEvents', d, out);
    function objective(row) {
      if (!Array.isArray(row)) return;
      const [tick, t, kind, h] = row,
        id = routes.objectives.get(kind);
      if (!id || !Number.isInteger(tick) || !finite(t) || t < 0 || t > d.duration) return;
      append(call(id, 'objective', d, row, slot(d, h) ? h : -1));
    }
    if (Array.isArray(d.objectives)) {
      for (const row of d.objectives) objective(row);
    } else if (routes.legacyItems.size) {
      const first = new Map();
      for (const frame of frames) {
        const heroes = frame[2];
        for (let h = 0; h < names.length; h++) {
          const slots = heroes?.[h]?.[8];
          if (!Array.isArray(slots)) continue;
          for (const value of slots) {
            const id = routes.legacyItems.get(Array.isArray(value) ? value[0] : value);
            if (!id) continue;
            if (!first.has(id)) first.set(id, new Set());
            call(id, 'firstSeen', frame, h, first.get(id), objective);
          }
        }
      }
    }
    out.sort((a, b) => a[1] - b[1] || a[0] - b[0]);
    eventCache.set(d, out);
    return out;
  }
  function events(d) {
    if (eventCache.has(d)) return eventCache.get(d);
    if (typeof ReplayProfile === 'undefined' || !ReplayProfile.enabled) return compile(d);
    const token = ReplayProfile.enter('review.feed', d.events?.length || 0);
    try {
      return compile(d);
    } finally {
      ReplayProfile.leave(token);
    }
  }
  function filterEvents(d, {filter = 'all', focus = -1, opponent = -1, windowAt = null} = {}) {
    const rule = filterOptions.get(filter);
    return events(d).filter(e => {
      if (finite(windowAt) && Math.abs(e[1] - windowAt) > 60) return false;
      const all = focus < 0;
      if (
        !all &&
        opponent >= 0 &&
        !((e.credit === focus && e.target === opponent) || (e.credit === opponent && e.target === focus))
      )
        return false;
      if (rule) {
        if (!rule.owner || (rule.owner !== routes.kinds.get(e[2]) && rule.owner !== catalog.flagOwner(e))) return false;
        return call(rule.owner, 'matches', e, filter, focus, isDeath);
      }
      if (eventView(e)?.hiddenByDefault) return false;
      return all || e.target === focus || e.credit === focus || (e.credit < 0 && e.actor === focus);
    });
  }
  return {events, filterEvents};
}
