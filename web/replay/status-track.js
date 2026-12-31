// Each module has a private store. The shared index only routes a later
// event with no skill name back to its original handler. A collision asks
// the previous handler to close its own row, without exposing the row.
function statusStore(id, route, track) {
  const own = new Map();
  return {
    get: key => own.get(key),
    set(key, value) {
      const prior = route.get(key);
      if (prior && prior !== id) track(prior).replace(key, value.from);
      route.set(key, id);
      own.set(key, value);
    },
    delete(key) {
      if (route.get(key) === id) route.delete(key);
      return own.delete(key);
    },
    [Symbol.iterator]: () => own.entries()
  };
}

function compileStatuses(data, frames, events, slots) {
  if (!ReplayProfile.enabled) return trackStatuses(data, frames, events, slots);
  const token = ReplayProfile.enter('player.statuses', events.length);
  try {
    return trackStatuses(data, frames, events, slots);
  } finally {
    ReplayProfile.leave(token);
  }
}

function trackStatuses(data, frames, events, slots) {
  const {key} = Replay;
  const {owner, resolve, use, source, attach} = catalog.mount();
  const {byOwner, byLink, rows, hasEvidence} = indexStatusInputs(data, resolve, owner);
  const tracks = new Map(),
    route = new Map(),
    steps = [],
    stores = [];
  const ordered = data.heroNames.map(() => []),
    deaths = data.heroNames.map(() => []);
  const facts = statusFacts(data.battle, ordered, byLink, source, use);
  const heroIndex = k => slots.get(key(k)) ?? -1;
  const hasStatus = (j, kind, time) => ordered[j]?.some(s => s.kind === kind && s.from <= time && time < s.end);
  const quietPurge = skill => {
    const id = owner(skill);
    return !!(id && registrations.get(id).metadata.purge && track(id).quietPurge(skill));
  };
  const panels = new Map();
  function track(id) {
    if (tracks.has(id)) return tracks.get(id);
    const module = use(id),
      privateRows = ordered.map(() => []),
      active = statusStore(id, route, track);
    const append = record => {
      privateRows[record.target].push(record);
      ordered[record.target].push(record);
      attach(record, module);
    };
    const input = {
      ...rows(id),
      data,
      frames,
      slots,
      deaths,
      active,
      statuses: privateRows,
      append,
      facts,
      hasEvidence,
      heroIndex,
      hasStatus,
      quietPurge
    };
    const rule = ReplayProfile.enabled ? openTrack(module, input) : module.track(input);
    stores.push(privateRows);
    tracks.set(id, rule);
    for (const step of rule.steps) steps.push({id, order: step.order, run: step.run});
    if (rule.panel) panels.set(id, Object.freeze(rule.panel));
    return rule;
  }
  function openTrack(module, input) {
    const token = ReplayProfile.owner(module.id, 'status', 0);
    try {
      return module.track(input);
    } finally {
      ReplayProfile.leave(token);
    }
  }
  function deliver(id, hook, e, j) {
    const rule = track(id);
    if (!rule[hook]) return;
    if (!ReplayProfile.enabled) return rule[hook](e, j);
    const token = ReplayProfile.owner(id, 'status');
    try {
      return rule[hook](e, j);
    } finally {
      ReplayProfile.leave(token);
    }
  }
  for (const id of byOwner.keys()) track(id);
  for (const e of events) {
    const type = e[2];
    if (type === 'ability') {
      const id = owner(e[5]);
      if (id && registrations.get(id).metadata.abilities) deliver(id, 'ability', e);
      continue;
    }
    if (type !== 'death' && !/^modifier_(add|remove|stack|stack_event)$/.test(type)) continue;
    const j = slots.get(key(e[4]));
    if (j === undefined) continue;
    if (type === 'death') {
      deaths[j].push(e[1]);
      const id = owner(key(e[4]));
      if (id && registrations.get(id).metadata.deaths) deliver(id, 'death', e, j);
      continue;
    }
    if (!e[5]) continue;
    const id = resolve(e[9], e[5]);
    if (type === 'modifier_add') {
      deliver(id || 'events_status', 'record', e, j);
      continue;
    }
    const previous = route.get(j + ':' + key(e[3]) + ':' + e[5]);
    // A composed item may supply a new name on removal while the
    // original application is still live. Serial-based handlers can
    // reserve their own events even when an ordinary row shares the key.
    const reserved = id && id !== previous && track(id).reserves?.(e);
    let target = reserved ? id : previous || id;
    if (!target && type === 'modifier_remove') {
      // Legacy events can omit both actor and source. Only a unique
      // subscription can receive such a row. The owner verifies the match.
      for (const [k, subscriber] of route) {
        if (!k.startsWith(j + ':') || !k.endsWith(':' + e[5])) continue;
        if (target && target !== subscriber) {
          target = null;
          break;
        }
        target = subscriber;
      }
    }
    deliver(target || 'events_status', 'record', e, j);
  }
  // Explicit precedence preserves the original order for same-time records.
  // The link pass remains interleaved across actors in native serial order.
  steps.push({
    order: 190,
    run() {
      for (const [link, id] of byLink) if (tracks.get(id)?.timed) deliver(id, 'timed', link);
    }
  });
  steps.sort((a, b) => a.order - b.order);
  for (const {id, run} of steps) {
    if (!ReplayProfile.enabled || !id) {
      run();
      continue;
    }
    const token = ReplayProfile.owner(id, 'status');
    try {
      run();
    } finally {
      ReplayProfile.leave(token);
    }
  }
  const keep = new Set();
  for (const table of stores) for (const list of table) for (const state of list) keep.add(state);
  const statuses = ordered.map(list => list.filter(state => keep.has(state)));
  // An unbounded unpaired interval cannot be used as a current status.
  for (const list of statuses) for (const v of list) if (!Number.isFinite(v.end) && !v.stackOnly) v.end = v.from;
  return panelOutput(statuses, panels, source, owner, use, data.heroNames);
}

// Retain only published rows, source identity, and presentation methods.
// Tracker maps, native link lists and transient event queues can be released.
function panelOutput(statuses, panels, source, owner, use, heroes) {
  const ability = k => use(owner(k) || 'events_status');
  const actor = j => owner(Replay.key(heroes[j]));
  const hero = j => use(actor(j));
  const supplement = id => panels.get(id)?.supplement;
  function legacy(key) {
    for (const panel of panels.values()) {
      if (panel.legacy && Object.hasOwn(panel.legacy, key)) return panel.legacy[key]();
    }
  }
  function projectSkills(j, rows, tick, time, own) {
    if (!panels.size) return rows;
    const id = actor(j),
      project = panels.get(id)?.skills;
    if (!project) return rows;
    if (!ReplayProfile.enabled) return project(j, rows, tick, time, own);
    const token = ReplayProfile.owner(id, 'status');
    try {
      return project(j, rows, tick, time, own);
    } finally {
      ReplayProfile.leave(token);
    }
  }
  function extra(j, time) {
    if (!panels.size) return;
    const id = actor(j),
      draw = panels.get(id)?.extra;
    if (!draw) return;
    if (!ReplayProfile.enabled) return draw(j, time);
    const token = ReplayProfile.owner(id, 'status');
    try {
      return draw(j, time);
    } finally {
      ReplayProfile.leave(token);
    }
  }
  const unknownSource = o => use('events_status').unknownSource(o);
  return {statuses, supplement, legacy, projectSkills, extra, source, ability, hero, unknownSource, at: createTimeWindow()};
}

function projectFacts(name, b, states) {
  const {resolve, source, use} = catalog.mount(),
    byLink = new Map();
  for (const l of b?.links ?? []) byLink.set(l, resolve(b.names[l[8]], b.names[l[2]]));
  return statusFacts(b, states, byLink, source, use)(name);
}
