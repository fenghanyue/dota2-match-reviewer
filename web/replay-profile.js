// Each player document has its own measurements. Enable with ?profile=1
// before load, or ReplayProfile.start() from developer tools for a new span.
// Keep the disabled path free of samples, timer reads, and per-call wrappers.
const ReplayProfile = (() => {
  'use strict';
  const clock = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  const metrics = new Map(),
    active = new Set(),
    known = new Set(),
    registeredHeroes = new Set();
  let enabled = false,
    head = null,
    began = 0,
    ended = 0;
  function start() {
    if (head) throw Error('Cannot reset a running profile scope');
    metrics.clear();
    active.clear();
    began = clock();
    ended = began;
    enabled = true;
  }
  function enter(name, events = 1) {
    if (!enabled) return null;
    let stat = metrics.get(name);
    if (!stat) {
      stat = {name, calls: 0, events: 0, totalMs: 0, selfMs: 0};
      metrics.set(name, stat);
    }
    stat.calls++;
    stat.events += events;
    head = {stat, parent: head, children: 0, since: clock()};
    return head;
  }
  function leave(token) {
    if (!token) return;
    if (token !== head) throw Error('Unbalanced playback timing scope');
    const elapsed = clock() - token.since;
    token.stat.totalMs += elapsed;
    token.stat.selfMs += elapsed - token.children;
    head = token.parent;
    if (head) head.children += elapsed;
  }
  // Call only from the enabled branch of a synchronous operation. The
  // disabled hot path uses the original arguments directly, without a timer
  // read, a rest-argument array or a closure per frame.
  function measure(name, events, operation, ...args) {
    const token = enter(name, events);
    try {
      return operation(...args);
    } finally {
      leave(token);
    }
  }
  function owner(id, stage, events = 1) {
    if (!enabled) return null;
    active.add(id);
    const heroes = typeof BattleCatalog !== 'undefined' && BattleCatalog.heroes;
    const kind = id.startsWith('item_')
      ? 'item'
      : id.startsWith('events_')
        ? 'event'
        : registeredHeroes.has(id) || (heroes && Object.hasOwn(heroes, id))
          ? 'hero'
          : 'unit';
    return enter(kind + '.' + id + '.' + stage, events);
  }
  function snapshot() {
    const available = new Set(known);
    if (typeof BattleOwnership !== 'undefined') for (const id of Object.values(BattleOwnership)) available.add(id);
    const scopes = [...metrics.values()],
      self = scopes.reduce((n, s) => n + s.selfMs, 0);
    return {
      elapsedMs: (enabled ? clock() : ended) - began,
      profiledMs: self,
      modules: scopes.map(s => ({...s, share: self ? s.selfMs / self : 0})),
      active: [...active].sort(),
      inactive: [...available].filter(id => !active.has(id)).sort()
    };
  }
  function stop() {
    if (head) throw Error('A playback timing scope is still running');
    if (enabled) ended = clock();
    enabled = false;
    return snapshot();
  }
  if (
    typeof location !== 'undefined' &&
    typeof URLSearchParams !== 'undefined' &&
    new URLSearchParams(location.search).get('profile') === '1'
  )
    start();
  return {
    get enabled() {
      return enabled;
    },
    start,
    enter,
    leave,
    measure,
    owner,
    snapshot,
    stop,
    // Report and library documents don't load the combat index. Each bundle
    // can still identify the heroes that own its display rules.
    register(ids, heroes) {
      for (const id of ids) known.add(id);
      if (heroes) for (const id of heroes) registeredHeroes.add(id);
    },
    activate(id) {
      if (enabled) active.add(id);
    }
  };
})();
