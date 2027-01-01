// Resolve mechanism keys once. The caster, controlled body and victim stay
// on the unmodified rows. Array positions remain the original file offsets.
const BattleDispatch = (() => {
  'use strict';
  const {owner, registered, definition, involved, profile, overlayOrder} = BattleSources;
  const order = [
    'phases',
    'statuses',
    'publicEvents',
    'casts',
    'actions',
    'connections',
    'regions',
    'channels',
    'flights',
    'moves',
    'hits'
  ];
  function createRoutes({data, b, publicEvents, statuses, cfg, castKey, timeline}) {
    const active = involved(data, publicEvents),
      modules = new Set(),
      instances = new Map();
    const facts = Object.create(null),
      later = new Map(),
      routes = Object.create(null);
    const begin = [],
      overlays = [],
      inputs = Object.create(null),
      replicaSources = new WeakMap();
    const requests = {after: Symbol(), finish: Symbol(), summary: Symbol()};
    function instance(id) {
      let entry = instances.get(id);
      if (!entry) {
        if (!registered(id)) throw Error('未找到战斗模块 ' + id);
        const rows = {castEntries: [], links: [], linkEntries: [], replicas: []};
        for (const key of order) rows[key] = [];
        entry = {id, rows, api: null};
        instances.set(id, entry);
        modules.add(id);
        active.add(id);
      }
      return entry;
    }
    function keyed(k, alternative) {
      const id = owner(k);
      return registered(id) ? id : alternative || 'events_legacy';
    }
    for (const id of active) if (registered(id)) instance(id);
    const source = {
      phases: r => keyed(cfg(r[3])),
      casts: r => keyed(castKey(r)),
      actions: r => keyed(cfg(r[1])),
      connections: r => keyed(castKey(b.casts[r[2]])),
      regions: r => keyed(castKey(b.casts[r[2]])),
      channels: r => keyed(castKey(b.casts[r[2]])),
      flights: r => keyed(cfg(r[2]), r[5] === 0 ? 'events_attack' : null),
      moves: r => keyed(castKey(b.casts[r[2]])),
      hits: r => keyed(cfg(r[1])),
      links: r => {
        const skill = owner(cfg(r[8])),
          state = owner(cfg(r[2]));
        return registered(skill) ? skill : registered(state) ? state : null;
      },
      // A missing skill selects its owner's declared wire default. A
      // historical row with neither value keeps its own compatibility path.
      replicas: r => {
        const key = cfg(r[7]) || BattleSources.replicaKey(data.heroNames[r[3]]);
        return keyed(key, 'events_replicas');
      },
      publicEvents: r => BattleSources.objective(r) || 'events_world'
    };
    function group(name, rows) {
      const key = source[name],
        bindings = (routes[name] = order.includes(name) ? new Array(rows.length) : null);
      inputs[name] = rows;
      for (let i = 0; i < rows.length; i++) {
        const row = rows[i],
          id = key(row);
        // Unclaimed links stay accessible by raw serial in the correspondence
        // table. They do not need a synthetic display instance.
        if (id === null) continue;
        const entry = instance(id);
        if (bindings) bindings[i] = entry;
        entry.rows[name].push(row);
        if (name === 'casts') entry.rows.castEntries.push([i, row]);
        if (name === 'links') entry.rows.linkEntries.push([i, row]);
        if (name === 'replicas') replicaSources.set(row, entry);
      }
    }
    for (const name of Object.keys(source))
      group(name, name === 'publicEvents' ? publicEvents : b?.[name] || []);
    const replicas = !!inputs.replicas.length;
    function stateId(s) {
      // A legacy icon can differ from the observed mechanism that applied it.
      const actual = owner(s.sourceKey);
      if (registered(actual)) return actual;
      const bySkill = owner(s.skill);
      if (registered(bySkill)) return bySkill;
      return keyed(s.kind);
    }
    for (const list of statuses) for (const s of list) instance(stateId(s)).rows.statuses.push(s);
    // A source can publish queries returning observations, never writable
    // maps. The surface closes before any of the raw streams are delivered.
    function connect(entry, tools) {
      const {id, rows} = entry;
      function add(kind, row, from, end, extra) {
        const cue = entry.api.paint[kind];
        if (!cue) throw Error(id + ' 缺少场景处理 ' + kind);
        timeline.add(kind, row, from, end, extra, cue, id, entry.api.missed?.[kind]);
      }
      // Independent owners may publish into one ordered batch. They must
      // agree on its input stream and identify the original row, even when
      // several rows share a timestamp or more than one cue uses a row.
      function before(table, priority, kind, row, from, end, extra, stream, offset) {
        if (stream !== undefined &&
            (!Number.isSafeInteger(offset) || offset < 0 || inputs[stream]?.[offset] !== row))
          throw Error(id + ' 数据来源或行号不一致 ' + stream);
        if (!later.has(table)) later.set(table, new Map());
        const layers = later.get(table);
        if (!layers.has(priority)) layers.set(priority, {stream, events: []});
        const layer = layers.get(priority);
        if (stream !== layer.stream || (stream === undefined && layer.events.length && layer.events[0].add !== add))
          throw Error('跨来源事件缺少统一的原始顺序 ' + table + '.' + priority);
        layer.events.push({add, kind, row, from, end, extra, offset});
      }
      const token = profile?.enabled ? profile.owner(id, 'index', 0) : null;
      try {
        const module = definition(id);
        // A request is local to this source and frame. A second event merely
        // supplies more evidence before the single requested callback.
        function request(frame, phase) {
          if (!Object.hasOwn(requests, phase) || typeof entry.api[phase] !== 'function')
            throw Error('未注册场景阶段 ' + id + '.' + phase);
          (frame[requests[phase]] ??= new Set()).add(entry);
        }
        const index = Object.freeze({add, before, request});
        const registerEffect = (order, key, value) => {
          if (owner(value[1]) !== id) throw Error('战斗选项归属不一致 ' + value[1]);
          tools.registerEffect(order, key, value);
        };
        for (const list of Object.values(rows)) Object.freeze(list);
        Object.freeze(rows);
        const policy = tools.policy(id);
        const refine = Object.freeze({
          select(j, keep) {
            statuses[j] = statuses[j].filter(s => stateId(s) !== id || keep(s));
          },
          append(j, s) {
            if (stateId(s) !== id) throw Error('战斗状态归属不一致 ' + id);
            statuses[j].push(s);
          }
        });
        entry.api =
          module.open?.(Object.freeze({...tools, rows, index, facts, policy, refine, registerEffect})) ||
          {};
        for (const [name, read] of Object.entries(entry.api.queries || {})) {
          if (Object.hasOwn(facts, name) || typeof read !== 'function')
            throw Error('战斗查询接口冲突 ' + name);
          Object.defineProperty(facts, name, BattleSources.callback(id, 'query', read));
        }
        if (entry.api.begin) begin.push(entry);
        if (overlayOrder(id) != null) overlays.push(entry);
      } finally {
        if (token) profile.leave(token);
      }
    }
    function deliver(entry, name, row, i, tracing) {
      const fn = entry.api.on?.[name];
      if (!fn) {
        // Optional phase rows may be consumed during open() as evidence.
        // The other streams used to have an always-present reader.
        if (tracing && name !== 'phases') profile.leave(profile.owner(entry.id, 'unhandled.' + name));
        return;
      }
      if (!tracing) return fn(row, i);
      const token = profile.owner(entry.id, 'index');
      try {
        fn(row, i);
      } finally {
        profile.leave(token);
      }
    }
    function deliverAll(tools) {
      const tracing = profile?.enabled;
      for (const entry of instances.values()) connect(entry, tools);
      if (replicas)
        for (const row of inputs.replicas) {
          if (replicaSources.get(row)?.api.replica) continue;
          const fallback = instance('events_replicas');
          if (!fallback.api) connect(fallback, tools);
          replicaSources.set(row, fallback);
        }
      Object.freeze(facts);
      for (const name of order) {
        const layers = later.get(name);
        if (layers)
          for (const priority of [...layers.keys()].sort((a, b) => a - b)) {
            const {stream, events} = layers.get(priority);
            // Stable sort preserves each row's own cue order. Leave the raw
            // tables untouched and do no sorting in the frame loop.
            if (stream !== undefined) events.sort((a, b) => a.offset - b.offset);
            for (const e of events) e.add(e.kind, e.row, e.from, e.end, e.extra);
          }
        if (name === 'statuses') {
          // A more precise native packet can refine a log's duration and serial
          // before the final status list is dispatched to its own source.
          for (const list of statuses)
            for (const s of list) deliver(instances.get(stateId(s)), name, s, 0, tracing);
        } else {
          const rows = inputs[name],
            map = routes[name];
          for (let i = 0; i < rows.length; i++) deliver(map[i], name, rows[i], i, tracing);
        }
      }
      later.clear();
      for (const name of Object.keys(routes)) {
        delete routes[name];
        delete inputs[name];
      }
    }
    function run(tools) {
      if (!profile?.enabled) return deliverAll(tools);
      const token = profile.enter('index.dispatch');
      try {
        return deliverAll(tools);
      } finally {
        profile.leave(token);
      }
    }
    function attach(tools, effects) {
      const tracing = profile?.enabled;
      overlays.sort((a, b) => overlayOrder(a.id) - overlayOrder(b.id));
      if (b)
        for (const entry of overlays) {
          const token = tracing ? profile.owner(entry.id, 'index', 0) : null;
          try {
            const menu = Object.freeze({
              has: key => effects.has(key),
              set(key, value) {
                if (owner(value[1]) !== entry.id) throw Error('战斗选项归属不一致 ' + value[1]);
                effects.set(key, value);
              }
            });
            entry.overlay = definition(entry.id).create(
              Object.freeze({
                ...tools,
                policy: undefined,
                registerEffect: undefined,
                rows: entry.rows,
                effects: menu
              })
            );
          } finally {
            if (token) profile.leave(token);
          }
        }
    }
    function invoke(entry, fn, frame) {
      if (!profile?.enabled) return fn(frame);
      const token = profile.owner(entry.id, 'scene');
      try {
        fn(frame);
      } finally {
        profile.leave(token);
      }
    }
    function first(frame) {
      for (const entry of begin) invoke(entry, entry.api.begin, frame);
    }
    function last(frame) {
      const requested = frame[requests.finish];
      if (requested) for (const entry of requested) invoke(entry, entry.api.finish, frame);
    }
    function after(frame) {
      const requested = frame[requests.after];
      if (requested) for (const entry of requested) invoke(entry, entry.api.after, frame);
    }
    function summarize(frame) {
      const requested = frame[requests.summary];
      if (!requested) return;
      for (const area of frame.out.areas) {
        const entry = instances.get(owner(area.key));
        if (!requested.has(entry)) continue;
        if (!profile?.enabled) {
          entry.api.summary(area, frame);
          continue;
        }
        const token = profile.owner(entry.id, 'scene');
        try {
          entry.api.summary(area, frame);
        } finally {
          profile.leave(token);
        }
      }
    }
    function replica(r, from, value, out, t, side) {
      const entry = replicaSources.get(r);
      if (!profile?.enabled) return entry.api.replica(r, from, value, out, t, side);
      const token = profile.owner(entry.id, 'scene');
      try {
        entry.api.replica(r, from, value, out, t, side);
      } finally {
        profile.leave(token);
      }
    }
    function overlay(out, t, side) {
      for (const entry of overlays)
        if (entry.overlay) {
          if (!profile?.enabled) {
            entry.overlay.at(out, t, side);
            continue;
          }
          const token = profile.owner(entry.id, 'scene');
          try {
            entry.overlay.at(out, t, side);
          } finally {
            profile.leave(token);
          }
        }
    }
    function scene(frame) {
      const tracing = profile?.enabled;
      if (!tracing) {
        for (const e of timeline.at(frame.t)) e.paint(e, frame);
        return;
      }
      const token = profile.enter('index.timeline');
      let current;
      try {
        current = timeline.at(frame.t);
      } finally {
        profile.leave(token);
      }
      for (const e of current) {
        const part = profile.owner(e.source, 'scene');
        try {
          e.paint(e, frame);
        } finally {
          profile.leave(part);
        }
      }
    }
    // Menu rules can depend on a source's own record associations. Keep
    // those associations private and expose just the per-cast decision.
    function hideButton(key, c) {
      const entry = instances.get(owner(key));
      if (!entry?.api.hideButton) return false;
      if (!profile?.enabled) return !!entry.api.hideButton(key, c);
      const token = profile.owner(entry.id, 'query');
      try {
        return !!entry.api.hideButton(key, c);
      } finally {
        profile.leave(token);
      }
    }
    return Object.freeze({
      active,
      modules,
      hideButton,
      run,
      attach,
      first,
      last,
      after,
      scene,
      overlay,
      summarize,
      replica,
      replicas,
      heroRules: () => overlays.map(e => definition(e.id))
    });
  }
  function open(inputs) {
    if (!profile?.enabled) return createRoutes(inputs);
    const token = profile.enter('index.routing');
    try {
      return createRoutes(inputs);
    } finally {
      profile.leave(token);
    }
  }
  return Object.freeze({open});
})();
