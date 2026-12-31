// Resolve mechanism ownership independently of the actor. Old compact
// fixtures omit BattleIndex, so the panel also accepts exact modifier aliases.
function statusCatalog(registry) {
  const aliases = new Map(),
    fields = new Map(),
    auras = new Set();
  for (const [id, {metadata}] of registry) {
    for (const kind of metadata.aliases ?? []) aliases.set(kind, id);
    for (const name of metadata.fields ?? []) fields.set(name, id);
    for (const kind of metadata.auras ?? []) auras.add(kind);
  }
  function identify(value) {
    if (!value || typeof value !== 'string') return;
    if (aliases.has(value)) return aliases.get(value);
    let name = value.startsWith('modifier_') ? value.slice(9) : value;
    // Internal event IDs are reachable only through explicit aliases.
    if (name.startsWith('events_')) return;
    if (typeof BattleIndex !== 'undefined') {
      const id = BattleIndex.owner?.(value);
      if (registry.has(id)) return id;
    }
    while (name) {
      if (registry.has(name)) return name;
      const split = name.lastIndexOf('_');
      if (split < 0) return;
      name = name.slice(0, split);
    }
  }
  function mount() {
    const cache = new Map(),
      rules = new Map(),
      sources = new WeakMap();
    const {key, spell, item, name, esc, asset, img, effect} = Replay;
    const valid = Number.isFinite,
      integer = n => (valid(n) ? Math.round(n) : '—');
    const entityHandle = n => Number.isInteger(n) && n > 0 && n < 16777215;
    const helpers = {
      Replay,
      key,
      spell,
      item,
      name,
      esc,
      asset,
      img,
      effect,
      valid,
      integer,
      entityHandle,
      lastChangeIndex,
      lastChangeAt
    };
    function owner(value) {
      if (!value) return;
      if (cache.has(value)) return cache.get(value);
      const id = identify(value);
      cache.set(value, id);
      return id;
    }
    function resolve(skill, kind) {
      const direct = owner(skill);
      if (direct && registry.get(direct).metadata.variants?.[kind]?.includes(skill)) return direct;
      return owner(effect?.[kind]?.[1]) || direct || owner(kind);
    }
    function use(id) {
      if (!id) return;
      if (rules.has(id)) return rules.get(id);
      const spec = registry.get(id);
      if (!spec) return;
      const module = Object.freeze({id, ...spec.make(helpers)});
      rules.set(id, module);
      return module;
    }
    function source(state) {
      let module = sources.get(state);
      if (!module) {
        module = use(resolve(state.sourceKey ?? state.skill, state.kind) || 'events_status');
        sources.set(state, module);
      }
      return module;
    }
    return {owner, resolve, use, source, attach: (record, module) => sources.set(record, module)};
  }
  return {mount, auras, fields};
}
