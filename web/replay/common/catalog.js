// Routes are static subscriptions. A factory runs only when a matching
// recording, filter or public event asks for it. Factories keep no match state.
function reviewCatalog(registrations, {I}) {
  const routes = {};
  for (const name of [
    'kinds',
    'flags',
    'raw',
    'objectives',
    'respawns',
    'publicRows',
    'legacyItems',
    'beforeItems',
    'actorPrefixes',
    'actorTags'
  ])
    routes[name] = new Map();
  const inventories = [],
    filterOptions = new Map(),
    instances = new Map();
  const all = {id: 'all', label: '关键', order: 0, versus: true, hint: ''};
  const profiler = typeof ReplayProfile === 'undefined' ? null : ReplayProfile;
  for (const [id, {metadata: meta}] of registrations) {
    for (const [name, route] of Object.entries(routes)) {
      for (const key of meta[name] || []) {
        if (route.has(key)) throw Error('Duplicate review subscription ' + name + ': ' + key);
        route.set(key, id);
      }
    }
    if (meta.inventory) inventories.push(id);
    for (const value of meta.filters || []) {
      if (value.defaultHint) all.hint = value.hint;
      if (filterOptions.has(value.id)) throw Error('Duplicate review filter ' + value.id);
      filterOptions.set(value.id, Object.freeze({...value, owner: id}));
    }
  }
  const filters = [all, ...filterOptions.values()].sort((a, b) => a.order - b.order).map(f => [f.id, f.label]);
  const filterInfo = key => filterOptions.get(key) || all;
  function resetFlags(e) {
    for (const key of routes.flags.keys()) e[key] = false;
    return e;
  }
  function milestone(d, tick, t, kind, h, gear) {
    const e = [tick, t, kind, null, d.heroNames[h], gear];
    e.eventId = [kind, tick, h].join('-') + (gear ? '-' + gear : '');
    e.actor = e.credit = -1;
    e.target = h;
    return resetFlags(e);
  }
  function instance(id) {
    if (instances.has(id)) return instances.get(id);
    const entry = registrations.get(id);
    if (!entry) return;
    const value = entry.make({I, milestone, slot, finite});
    instances.set(id, value);
    return value;
  }
  function call(id, action, a, b, c, d) {
    if (!id) return;
    if (!profiler?.enabled) return instance(id)?.[action]?.(a, b, c, d);
    const token = profiler.owner(id, 'review');
    try {
      return instance(id)?.[action]?.(a, b, c, d);
    } finally {
      profiler.leave(token);
    }
  }
  function flagOwner(e) {
    for (const [flag, id] of routes.flags) if (e[flag]) return id;
  }
  function owner(e) {
    return flagOwner(e) || routes.kinds.get(e[2]);
  }
  function eventView(e) {
    const id = owner(e);
    return id && call(id, 'view', e);
  }
  const isDeath = e => eventView(e)?.death === true;
  function actorLabel(raw) {
    for (const [prefix, id] of routes.actorPrefixes) if (raw.startsWith(prefix)) return call(id, 'actorLabel', raw);
    for (const [tag, id] of routes.actorTags) if (raw.includes(tag)) return call(id, 'actorLabel', raw);
  }
  const eventReport = (e, body) => call(owner(e), 'report', e, body);
  return {
    routes,
    flagOwner,
    inventories,
    filterOptions,
    filters,
    filterInfo,
    call,
    resetFlags,
    eventView,
    eventReport,
    actorLabel,
    isDeath
  };
}
