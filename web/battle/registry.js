// Private metadata and immutable definitions. Match-specific maps and
// intervals belong to each create() call and are never retained here.
function buildBattleSources(registrations, ownership) {
  'use strict';
  const profile = typeof ReplayProfile === 'undefined' ? null : ReplayProfile;
  const validKey = k => typeof k === 'string' && /^[a-z0-9_]{1,96}$/.test(k);
  // A definition owns no replay state. Its factory runs on first use, and
  // create() makes an isolated instance for each replay. The original
  // source key always wins over the roster slot of the actual caster.
  const owners = new Map(Object.entries(ownership)),
    streamOwners = new Map(),
    definitions = new Map();
  const presence = new Map(),
    objectiveFlags = new Map(),
    replicaKeys = new Map();
  const regionOwners = new Map(),
    globalOwners = new Map(),
    objectiveOwners = new Map();
  function route(map, key, id) {
    if (map.has(key) && map.get(key) !== id) throw Error('战斗模块重复注册 ' + key);
    map.set(key, id);
  }
  for (const [id, spec] of registrations) {
    // System IDs select lifecycle handlers, never raw ability names. Keep
    // explicit subscriptions below, including historical modifier aliases.
    if (!id.startsWith('events_')) route(owners, id, id);
    for (const [feature, field] of Object.entries(spec.capabilities || {})) {
      if (presence.has(feature)) throw Error('战斗模块重复注册 ' + feature);
      presence.set(feature, field);
    }
    if (spec.replicaKey) replicaKeys.set(id, spec.replicaKey);
    if (spec.objectiveFlag) route(objectiveFlags, spec.objectiveFlag, id);
    for (const key of spec.aliases || []) route(owners, key, id);
    for (const field of spec.fields || []) route(streamOwners, field, id);
    for (const n of spec.regionWidths || []) route(regionOwners, n, id);
    for (const g of spec.globals || []) route(globalOwners, g, id);
    for (const name of spec.objectives || []) route(objectiveOwners, name, id);
  }
  // An event source may have no manifest or other player layer. Include it
  // in the profile catalog even in replays that never instantiate it.
  profile?.register?.(registrations.keys());
  function owner(key) {
    const direct = owners.get(key);
    if (direct) return direct;
    if (!validKey(key)) return null;
    // Imported files can carry a generated suffix, a modifier prefix or
    // an ability learned after the original roster became known.
    let name = key.startsWith('modifier_') ? key.slice(9) : key;
    for (; name; ) {
      const id = owners.get(name);
      if (id) return id;
      const pivot = name.lastIndexOf('_');
      if (pivot < 0) break;
      name = name.slice(0, pivot);
    }
    return null;
  }
  function definition(id) {
    const spec = registrations.get(id);
    if (!spec) return null;
    if (!definitions.has(id))
      definitions.set(id, Object.freeze({id, ...spec.make({finite: Number.isFinite, validKey})}));
    return definitions.get(id);
  }
  // A query may run inside a different source's callback. Charge the work
  // to its provider, including when recording starts after the replay loads.
  // With timing off the accessor returns the original function directly.
  function callback(id, stage, read) {
    if (!profile) return {value: read};
    let measured;
    return {
      get() {
        if (!profile.enabled) return read;
        if (!measured)
          measured = function (...args) {
            const token = profile.owner(id, stage);
            try {
              return Reflect.apply(read, this, args);
            } finally {
              profile.leave(token);
            }
          };
        return measured;
      }
    };
  }
  function objective(row) {
    for (const [flag, id] of objectiveFlags) if (row[flag]) return id;
    return objectiveOwners.get(row[2]);
  }
  function capabilities(raw) {
    const values = {};
    for (const [feature, field] of presence) values[feature] = Array.isArray(raw?.[field]);
    return values;
  }
  function participants(data, publicEvents) {
    const result = new Set(),
      raw = data.battle;
    const seen = new Set();
    function use(k) {
      if (!k || seen.has(k)) return;
      seen.add(k);
      const id = owner(k);
      if (id) result.add(id);
    }
    function gear(k) {
      if (typeof k === 'string' && k) use(k.startsWith('item_') ? k : 'item_' + k);
    }
    for (const name of data.heroNames || []) use(Replay.key(name));
    for (const name of data.itemKeys || []) gear(name);
    for (const name of data.skillKeys || []) use(name);
    // A purchase can be combined or consumed between two inventory frames.
    // These rows establish participation only. They never presume a cast,
    // holder, target or permission to draw a hidden effect.
    if (Array.isArray(data.purchases)) for (const row of data.purchases) gear(row?.[3]);
    if (Array.isArray(data.skillUpgrades)) for (const row of data.skillUpgrades) use(row?.[3]);
    if (Array.isArray(data.extraDamage)) for (const row of data.extraDamage) use(row?.[4]);
    if (Array.isArray(raw?.names)) for (const key of raw.names) use(key);
    if (raw)
      for (const field of Object.keys(raw)) {
        const id = streamOwners.get(field);
        if (id && raw[field]?.length) result.add(id);
      }
    for (const row of raw?.globals || []) {
      const id = globalOwners.get(row[1]);
      if (id) result.add(id);
    }
    for (const rows of [data.objectives || [], publicEvents])
      for (const e of rows) {
        const id = objective(e);
        if (id) result.add(id);
      }
    for (const e of data.events || []) {
      use(e[5]);
      use(e[9]);
      use(e[13]);
    }
    // Some older replays have no dictionaries. Include gear held at frame 0,
    // temporary gear, neutral slots and ability replacements between casts.
    if (
      !Array.isArray(data.itemKeys) ||
      !data.itemKeys.length ||
      !Array.isArray(data.skillKeys) ||
      !data.skillKeys.length
    ) {
      const visited = new WeakSet();
      const inventory = keys => {
        if (Array.isArray(keys)) for (const key of keys) gear(Array.isArray(key) ? key[0] : key);
      };
      for (const f of data.frames || [])
        for (const row of f[2] || []) {
          if (!Array.isArray(row) || visited.has(row)) continue;
          visited.add(row);
          inventory(row[8]);
          for (const s of Array.isArray(row[9]) ? row[9] : []) use(Array.isArray(s) ? s[0] : s);
          if (Array.isArray(row[18]))
            for (const lastSeen of row[18]) {
              if (!Array.isArray(lastSeen)) continue;
              inventory(lastSeen[2]);
              inventory(lastSeen[3]);
            }
          inventory(row[19]);
          gear(row[20]?.[0]);
        }
    }
    return result;
  }
  function involved(data, publicEvents = []) {
    if (!profile?.enabled) return participants(data, publicEvents);
    const token = profile.enter('index.sources', data.events?.length || 0);
    try {
      return participants(data, publicEvents);
    } finally {
      profile.leave(token);
    }
  }
  return Object.freeze({
    profile,
    owner,
    validKey,
    definition,
    callback,
    involved,
    capabilities,
    objective,
    replicaKey: id => replicaKeys.get(id),
    registered: id => registrations.has(id),
    overlayOrder: id => registrations.get(id)?.drawOrder,
    namedStream: field => streamOwners.get(field),
    extendedRegion: width => regionOwners.get(width),
    descriptors: () => registrations.values()
  });
}
