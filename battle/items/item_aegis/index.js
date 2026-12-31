register(
  'item_aegis',
  {
    fields: ['shields'],
    globals: [1, 5],
    globalLabels: [
      [1, 'shield', '破盾', 2, 'id'],
      [5, 'aegis', '拿盾', 2, 'id']
    ],
    objectives: ['shield', 'aegis'],
    objectiveFlag: 'aegis',
    outputs: [[13, 'ground', 'list']],
    aliases: ['modifier_aegis_regen']
  },
  ({validKey, finite}) => {
    function validateEvidence({raw, fail, records, stamp}) {
      if (raw.shields !== undefined) {
        const field = 'shields',
          rows = raw[field];
        if (!records(rows)) fail(field);
        for (const [i, r] of rows.entries()) {
          if (!Array.isArray(r) || r.length !== 8 || !stamp(r[0])) fail(field, i);
        }
      }
    }
    function stateCategory(k, flags) {
      if (flags & 2) return 'root';
      if (flags & 4) return 'silence';
      if (/_counter$|_cast_illusion$|_precastroot$/.test(k)) return 'other';
      if (
        /stun|bashed|shackle|freeze|hexed|sheepstick|cyclone|duel$|tornado$|nightmare$|sleep$|taunt|fear$|knockback/.test(
          k
        )
      )
        return 'stun';
      if (/_silence($|_)|disarm/.test(k)) return 'silence';
      if (/root|ensnare|overgrowth|frostbite|entangle/.test(k)) return 'root';
      return /enrage$|_rage$/.test(k) ? 'buff' : 'other';
    }
    function open({
      b,
      index,
      globalNames,
      millis,
      where,
      enhanced,
      data,
      allowed,
      p,
      visible,
      allowedKey,
      stateAllowed,
      showCast,
      hero,
      same,
      sourceKnown,
      priority
    }) {
      for (const r of b?.shields || []) {
        if (!Array.isArray(r) || r[1] !== 0 || !r[4] || !r[5]) continue;
        const pickup = b.shields.find(q => q[1] === 1 && q[0] >= r[0]);
        index.before('casts', 20, 'ground', r, r[0], Math.min(r[0] + 1700, pickup?.[0] ?? Infinity));
      }
      function onPublicEvents(e) {
        const g = e.aegis ? 'shield' : e[2];
        if (!Object.hasOwn(globalNames, g)) return;
        const at = millis(e[1]),
          h = g === 'aegis' ? e.actor : e.target;
        const ref = where.get(e[0] + ':' + g + ':' + h);
        const point = ref?.[3] > 0 && ref?.[4] > 0 ? [ref[3], ref[4]] : null;
        const title = g === 'aegis' && e.caption?.includes('首次') ? '首次持有' : globalNames[g];
        index.add('global', e, at, at + 2100, {
          g,
          h,
          title,
          point,
          eventId: e.eventId
        });
      }
      function onStatuses(s) {
        const from = millis(s.from);
        if (enhanced && validKey(s.kind)) {
          const end = millis(finite(s.end) ? s.end : data.duration);
          index.add('state', s, Math.max(0, from), end, 0);
          if (s.openingSwitch) index.add('toggle', s, 0, end, null);
          if (s.purged && !s.quietPurge && finite(s.removed))
            index.add('purge', s, millis(s.removed), millis(s.removed) + 450);
        }
      }
      function paintGlobal(ev, frame) {
        const {from, extra} = ev;
        const {out} = frame;
        if (allowed(p, 'global', extra.g))
          out.globals.push({
            ...extra,
            at: from
          });
      }
      function paintGround(ev, frame) {
        const {row: r} = ev;
        const {out, side} = frame;
        if (visible(r[6], side) && allowed(p, 'global', 'aegis')) out.ground.push(r.slice(4, 6));
      }
      function paintToggle(ev, frame) {
        const {row: r, extra} = ev;
        const {out, t, side, items} = frame;
        const key = r.skill,
          actor = r.target,
          item = key.startsWith('item_');
        if (!allowedKey(key) || !stateAllowed(r, side, t) || (!r.openingSwitch && !showCast(b.casts[extra], side, t)))
          return;
        const point = hero(actor, t, side);
        if (!point) return;
        if (item) items.add(actor + ':' + key);
        out.toggles.push({
          key,
          actor,
          point,
          item,
          cast: extra
        });
      }
      function paintState(ev, frame) {
        const {kind, row: r} = ev;
        const {out, t, side} = frame;
        if (!p.layers.states || !stateAllowed(r, side, t) || !allowed(p, 'state', r.kind, r.flags)) return;
        if (kind === 'purge') {
          if (side === 'all' || same(r.target, side)) out.purges.add(r.target);
          return;
        }
        const reveal = sourceKnown(r, side, t);
        const pr = priority(r.kind, r.flags);
        let holder = out.badges.get(r.target);
        if (!holder) {
          holder = [];
          out.badges.set(r.target, holder);
        }
        const mark = {
          key: reveal ? r.kind : null,
          skill: reveal ? r.skill : null,
          rank: pr,
          benefit: r.benefit
        };
        holder.push(mark);
      }
      return {
        on: {
          publicEvents: onPublicEvents,
          statuses: onStatuses
        },
        paint: {
          global: paintGlobal,
          ground: paintGround,
          toggle: paintToggle,
          state: paintState,
          purge: paintState
        }
      };
    }
    return {
      validateEvidence,
      stateCategory,
      open
    };
  }
);
