// The index preserves native row references and ordering. Only subscribers
// that need the original cast index receive [index,row] pairs.
function indexStatusInputs(data, resolve, owner) {
  const b = data.battle,
    byOwner = new Map(),
    byLink = new Map(),
    evidence = new Set(),
    unattributed = [];
  function rows(id) {
    let bucket = byOwner.get(id);
    if (!bucket)
      byOwner.set(
        id,
        (bucket = {sourceLinks: id === 'events_status' ? unattributed : [], sourceCasts: [], sourceRegions: []})
      );
    return bucket;
  }
  for (const hero of data.heroNames) {
    const id = owner(Replay.key(hero));
    if (id) {
      rows(id);
      for (const key of registrations.get(id).metadata.provides ?? []) evidence.add(key);
    }
  }
  if (b?.names) {
    for (const field of Object.keys(b)) {
      const id = catalog.fields.get(field);
      if (id && b[field]?.length) rows(id);
    }
    for (const l of b.links ?? []) {
      if (!l) continue;
      const id = resolve(b.names[l[8]], b.names[l[2]]);
      if (!id) {
        unattributed.push(l);
        continue;
      }
      rows(id).sourceLinks.push(l);
      byLink.set(l, id);
    }
    for (let i = 0; i < b.casts?.length; i++) {
      const c = b.casts[i],
        id = owner(b.names[c?.[1]]);
      if (id && registrations.get(id).metadata.casts) rows(id).sourceCasts.push([i, c]);
    }
    for (const z of b.regions ?? []) {
      if (!z) continue;
      const c = b.casts?.[z[2]],
        id = owner(b.names[c?.[1]]);
      if (id && registrations.get(id).metadata.regions) rows(id).sourceRegions.push(z);
    }
  }
  return {byOwner, byLink, rows, hasEvidence: name => evidence.has(name)};
}

// A read-only question about other sources is answered by their own modules.
// Pass only raw links and published records in original order. No subscriber
// can edit another module's private active map or pending instances.
function statusFacts(b, states, byLink, source, use) {
  const cache = new Map();
  return function facts(name) {
    if (cache.has(name)) return cache.get(name);
    const output = states.map(() => []);
    for (const l of b?.links ?? []) {
      const rule = use(byLink.get(l));
      rule?.[name]?.(output, l, b);
    }
    for (const list of states)
      for (const state of list) {
        const rule = source(state);
        rule?.[name]?.(output, null, b, state);
      }
    for (const list of output) {
      for (const value of list) Object.freeze(value);
      Object.freeze(list);
    }
    Object.freeze(output);
    cache.set(name, output);
    return output;
  };
}
