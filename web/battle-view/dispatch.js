// One registry per mounted document. Only modules involved in this replay
// can subscribe to paint passes. A later event can still resolve a new owner.
function viewDispatch(registrations, active, catalog) {
  const actions = new Map(),
    passes = new Map(),
    portraits = new Map(),
    details = new Map(),
    globals = new Map();
  const keys = new Map(),
    anonymous = new Map();
  function use(id) {
    if (actions.has(id)) return actions.get(id);
    const spec = registrations.get(id);
    if (!spec) return;
    const rule = Object.freeze({id, ...spec.make(catalog)});
    actions.set(id, rule);
    for (const {stage, order, on, draw} of rule.layers ?? []) {
      let list = passes.get(stage);
      if (!list) passes.set(stage, (list = []));
      // Stage and order keep interleaved original paint order, independent
      // of the roster, discovery time, or filename sorting.
      const slot = list.findIndex(r => r.order > order);
      list.splice(slot < 0 ? list.length : slot, 0, {id, order, on, draw});
    }
    for (const [k, v] of Object.entries(spec.metadata.portraits ?? {})) portraits.set(k, v);
    for (const k of spec.metadata.details ?? []) details.set(k, rule);
    for (const k of spec.metadata.globals ?? []) globals.set(k, rule);
    for (const kind of spec.metadata.anonymous ?? []) anonymous.set(kind, rule);
    return rule;
  }
  const world = use('events_map');
  for (const id of active) use(id);
  function source(key) {
    if (keys.has(key)) return keys.get(key);
    const rule = use(BattleIndex.owner(key));
    keys.set(key, rule);
    return rule;
  }
  function stage(name, frame) {
    const list = passes.get(name);
    if (!list) return;
    for (const {id, on, draw} of list) {
      let count = 0;
      for (const key of on) {
        const records = frame.scene[key];
        if (records) count += records.length ?? records.size ?? 1;
      }
      if (!count && on.length) continue;
      if (!ReplayProfile.enabled) {
        draw(frame);
        continue;
      }
      const token = ReplayProfile.owner(id, 'view', count || 1);
      try {
        draw(frame);
      } finally {
        ReplayProfile.leave(token);
      }
    }
  }
  function send(kind, frame, record) {
    const rule =
      kind === 'announcement'
        ? (globals.get(record.g) ?? world)
        : ((record.key ? source(record.key) : anonymous.get(kind)) ?? use('events_legacy'));
    if (!rule?.[kind]) return;
    if (!ReplayProfile.enabled) return rule[kind](frame, record);
    const token = ReplayProfile.owner(rule.id, 'view');
    try {
      return rule[kind](frame, record);
    } finally {
      ReplayProfile.leave(token);
    }
  }
  function detail(frame, mark) {
    // Some hidden icons deliberately share their public style. The emitter
    // supplies the anonymous glyph so no skill ID is needed to render it.
    if (mark.presentation) return mark.presentation;
    const rule = source(mark.skill);
    const bound = registrations.get(rule?.id)?.metadata.boundDetails;
    const target = bound?.includes(mark.detail) ? rule : details.get(mark.detail);
    if (!target) return;
    if (!ReplayProfile.enabled) return target.badge(frame, mark);
    const token = ReplayProfile.owner(target.id, 'view');
    try {
      return target.badge(frame, mark);
    } finally {
      ReplayProfile.leave(token);
    }
  }
  return {stage, send, detail, portrait: k => portraits.get(k)};
}
