register('night_stalker', {}, ({validKey, finite}) => {
  const nightVoid = 'night_stalker_void';
  const nightFear = 'night_stalker_crippling_fear';
  const nightDark = 'night_stalker_darkness';
  const nightFeast = 'night_stalker_midnight_feast';
  const nightAura = 'modifier_' + nightFear + '_aura';
  const nightSilence = 'modifier_' + nightFear;
  const nightBuff = 'modifier_' + nightDark;
  const nightHunter = 'night_stalker_hunter_in_the_night';
  const nightVoidSlow = k => k === 'modifier_' + nightVoid || k === 'modifier_' + nightVoid + '_slow';
  const nightMapHiddenState = s =>
    s.kind === nightAura || nightVoidSlow(s.kind) || s.skill === nightFeast || s.skill === nightHunter;
  const recommended = new Set([
    'night_stalker_crippling_fear',
    'night_stalker_darkness',
    'night_stalker_midnight_feast',
    'night_stalker_void'
  ]);
  function defaultSkill(k, mode, stolen) {
    if (mode === 'ultimate') return BattleCatalog.ultimates.has(k);
    if (stolen === true) return true;
    return recommended.has(k) || BattleCatalog.recommended.has(k);
  }
  function stateCategory(k, flags) {
    if (k === 'modifier_night_stalker_crippling_fear') return 'silence';
    if (
      [
        'modifier_night_stalker_crippling_fear_aura',
        'modifier_night_stalker_void',
        'modifier_night_stalker_void_slow'
      ].includes(k)
    )
      return 'other';
    if (k === 'modifier_night_stalker_darkness') return 'buff';
    if (flags & 2) return 'root';
    if (flags & 4) return 'silence';
    if (k === 'night_stalker_crippling_fear') return 'stun';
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
  const permit = k => !(k === nightHunter);
  function panel(keys) {
    for (const k of keys) if (k === nightHunter) keys.delete(k);
  }
  const hideButton = k => k === nightHunter;
  const hideOption = s => nightMapHiddenState(s);
  function open({
    policy,
    millis,
    enhanced,
    data,
    index,
    castKey,
    allowedKey,
    stateAllowed,
    showCast,
    b,
    hero,
    p,
    allowed,
    same,
    sourceKnown,
    priority,
    facts,
    worldPoint,
    own,
    slot,
    known,
    cfg,
    visible,
    last,
    bearer
  }) {
    policy.status((s, side, t) => !s.nonPiercingImmunity?.some(([from, end]) => from <= t && t < end));
    const castDuration = () => 760;
    const switchEnds = new Map();
    function onStatuses(s) {
      const from = millis(s.from);
      if (enhanced && validKey(s.kind)) {
        const end = millis(finite(s.end) ? s.end : data.duration);
        index.add('state', s, Math.max(0, from), end, 0);
        if (s.switchCast != null) {
          switchEnds.set(s.switchCast, end);
          index.add('toggle', s, from + castDuration(s.skill), end, s.switchCast);
        } else if (s.openingSwitch) index.add('toggle', s, 0, end, null);
        if (s.purged && !s.quietPurge && finite(s.removed))
          index.add('purge', s, millis(s.removed), millis(s.removed) + 450);
      }
    }
    function onCasts(c, i) {
      if (!Array.isArray(c) || !castKey(c)) return;
      const at = c[0];
      index.add('cast', c, at, at + castDuration(castKey(c)), i);
    }
    function onRegions(r) {
      if (!Array.isArray(r[11]) || !Array.isArray(r[12])) return;
      index.add('regions', r, r[0], r[1]);
      // A terminal particle proves an effect at a point; it does not
      // prolong the warning or identify any particular victim.
      if (r[9] & 2048) {
        index.add('impact', r, r[0], r[0] + 275);
      } else if (r[9] & 1024 && r[6] > 0 && r[18] >= r[0]) index.add('impact', r, r[18], r[18] + 275);
    }
    function onHits(r) {
      index.add('hits', r, r[0], r[0] + 360);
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
      if (nightMapHiddenState(r)) return;
      if (!p.layers.states || !stateAllowed(r, side, t) || !allowed(p, 'state', r.kind, r.flags)) return;
      if (kind === 'purge') {
        if (side === 'all' || same(r.target, side)) out.purges.add(r.target);
        return;
      }
      const reveal = sourceKnown(r, side, t);
      if (reveal && r.kind === 'modifier_stunned' && r.skill === nightVoid && !allowedKey(nightVoid)) return;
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
      if (r.kind === nightSilence || r.kind === nightBuff) {
        const skill = r.kind === nightBuff ? nightDark : nightFear;
        if ((reveal && !allowedKey(skill)) || (!reveal && skill === nightDark)) return;
        mark.family = r.kind;
        if (reveal) {
          mark.skill = skill;
          mark.detail = skill === nightDark ? 'night-darkness' : 'night-silence';
          if (skill === nightDark && finite(r.expectedEnd) && millis(r.expectedEnd) > t)
            mark.remaining = Math.max(0.1, (millis(r.expectedEnd) - t) / 1000).toFixed(1);
        }
        const previous = holder.findIndex(m => m.family === r.kind);
        if (previous < 0) holder.push(mark);
        else if (mark.detail || !holder[previous].detail) holder[previous] = mark;
      } else holder.push(mark);
    }
    function paintCast(ev, frame) {
      const {row: r, from, extra} = ev;
      const {out, t, side} = frame;
      const c = r,
        k = castKey(c);
      const spiritCast = facts.projectedCast?.(c, from, t, side);
      if (spiritCast === false) return;
      if (!spiritCast && !showCast(c, side, t)) return;
      if (!allowedKey(k, c[2], c)) return;
      const actor = c[2],
        target = c[3];
      const carrier = facts.isCompanionCast?.(c) ? facts.observedCompanion(c, t, side) : null;
      {
        const projectionPoint = spiritCast && worldPoint(c.slice(13, 15)) ? c.slice(13, 15) : null;
        const inFlight = facts.castsInFlight?.(c, actor, from, side, t);
        const duringFist = facts.duringDash?.(actor, from);
        const point =
          carrier?.point ??
          projectionPoint ??
          (duringFist && own(actor, side) && worldPoint(c.slice(13, 15)) ? c.slice(13, 15) : null) ??
          (inFlight ? c.slice(13, 15) : hero(actor, t, side)) ??
          (side === 'all' && c[13] > 0 ? c.slice(13, 15) : null);
        if (!point) return;
        const aimAt = c[19] ?? from;
        let aim = null;
        if (k !== nightFeast && k !== nightDark && k !== nightFear && t >= aimAt && actor !== target) {
          if (slot(target) && known(target, aimAt, side) && known(target, t, side))
            aim = c[17] > 0 && c[18] > 0 ? c.slice(17, 19) : hero(target, aimAt, side);
          else if (side === 'all' && c[16] > 0 && c[17] > 0 && c[18] > 0) {
            aim = c.slice(17, 19);
          }
        }
        const stat = c[20];
        out.casts.push({
          key: k,
          item: false,
          actor,
          point,
          aim,
          origin: c.slice(13, 15),
          at: from,
          cast: extra,
          ...(inFlight
            ? {
                inFlight: true
              }
            : {}),
          ...(projectionPoint
            ? {
                spirit: true
              }
            : {}),
          bearer: '',
          toggle: c[10] & 24,
          stat,
          charges: c[21],
          trigger: !!(c[10] & 256),
          switchWard: false
        });
        if (t >= switchEnds.get(extra)) out.casts.at(-1).superseded = true;
        if (c[10] & 24 && c[5] > 0 && c[6] > 0) {
          if (!frame.shownSwitches) frame.shownSwitches = new Map();
          const id = c[5] + ':' + c[6],
            current = out.casts.at(-1),
            prev = frame.shownSwitches.get(id);
          if (prev && (prev.at > from || (prev.at === from && prev.cast > extra))) current.superseded = true;
          else {
            if (prev) prev.superseded = true;
            frame.shownSwitches.set(id, current);
          }
        }
      }
    }
    function paintHits(ev, frame) {
      const {row: r, from, end} = ev;
      const {out, t, side} = frame;
      const named = cfg(r[1]),
        k = named;
      const reflected = facts.reflectedHit?.(r, k, side, t, from, end, out.hits);
      if (reflected !== undefined) {
        if (reflected) out.hits.push(reflected);
        return;
      }
      if (k === nightFear || k === nightFeast || k === nightDark) return;
      if (!allowedKey(k) || !visible(r[4], side) || !known(r[3], from, side) || !known(r[3], t, side)) return;
      if (side !== 'all' && (!known(r[2], from, side) || !known(r[2], t, side))) return;
      out.hits.push({
        key: k,
        actor: r[2],
        at: from,
        target: r[3],
        point: r.slice(5, 7),
        phase: (t - from) / (end - from)
      });
    }
    function paintRegions(ev, frame) {
      const {row: r, from} = ev;
      const {out, t, side} = frame;
      const c = b.casts[r[2]],
        k = castKey(c);
      const replica = r[9] & 32768 ? cfg(r[25]) : null;
      if (!showCast(c, side, t)) return;
      if (replica) {
        if (!p.layers.states || side !== 'all' || !allowed(p, 'state', replica)) return;
      } else if (!allowedKey(k, c[2], c)) return;
      const actor = c[2],
        target = c[3];
      if (k === nightFeast || k === nightDark) return;
      if (k === nightVoid || k === nightFear) {
        if (!(r[9] & 8) || k === nightVoid) return;
        if (
          k === nightVoid &&
          (!(r[9] & 2048) || !r.slice(4, 6).every(x => finite(x) && x > 0 && x < 32768) || r[6] !== 400)
        )
          return;
      }
      {
        if ((!replica && !p.layers.areas) || t < r[14]) return;
        const unitKey = r[9] & 16 ? cfg(r[25]) : null;
        const change = last(r[11], t, 4);
        const mask = change < 0 ? r[8] : r[11][change + 3];
        if (side !== 'all' && !same(actor, side) && (!visible(mask, side) || !visible(r[8], side))) return;
        if (side !== 'all' && r[9] & 32 && (!known(target, from, side) || !known(target, t, side))) return;
        const wave = last(r[12], t, 4);
        const freshWave = wave >= 0 && (change < 0 || r[12][wave] >= r[11][change]);
        const point =
          k === nightFear
            ? hero(actor, t, side)
            : freshWave
              ? r[12].slice(wave + 1, wave + 3)
              : change >= 0
                ? r[11].slice(change + 1, change + 3)
                : r.slice(4, 6);
        if (r[9] & 1024 && t >= r[18]) return;
        const radius = wave >= 0 ? r[12][wave + 3] : t < (r[18] ?? from) ? 0 : r[6];
        if (!point?.every(finite) || !finite(radius) || radius < 0 || radius > 4000) return;
        out.areas.push({
          key: k,
          actor,
          cast: r[2],
          owner: r[3],
          point,
          radius: radius,
          replica,
          bearer: replica ? bearer(c) : null,
          warning: t < r[10],
          shape: r[13],
          unit: !!(r[9] & 16),
          unitKey,
          axis: r[16] > 0 && r[17] > 0 ? r.slice(16, 18) : null,
          secondary: !!(r[9] & 256),
          thread: !!(r[9] & 131072),
          reflected: false,
          formation: r[9] & 8192 ? Math.max(0, t - r[10]) * 0.6 : null,
          phase: wave >= 0 ? (t - r[12][wave]) / 1000 : (t - from) / 1000,
          normal: r[7],
          from
        });
      }
    }
    function paintImpact(ev, frame) {
      const {row: r, from, end} = ev;
      const {out, t, side} = frame;
      const c = b.casts[r[2]],
        k = castKey(c);
      if (!showCast(c, side, t)) return;
      if (!allowedKey(k, c[2], c)) return;
      const actor = c[2],
        target = c[3];
      if (k === nightFeast || k === nightDark) return;
      if (k === nightVoid || k === nightFear) {
        if (!(r[9] & 8) || k === nightFear) return;
        if (
          k === nightVoid &&
          (!(r[9] & 2048) || !r.slice(4, 6).every(x => finite(x) && x > 0 && x < 32768) || r[6] !== 400)
        )
          return;
      }
      {
        if (!p.layers.areas) return;
        if (side !== 'all' && !same(actor, side)) {
          if (k !== nightVoid || !visible(r[8], side) || !known(target, from, side) || !known(target, t, side)) return;
        }
        const mark = {
          key: k,
          actor,
          cast: r[2],
          owner: r[3],
          point: r.slice(4, 6),
          radius: r[6],
          impact: true,
          phase: (t - from) / (end - from)
        };
        if (k === nightVoid) mark.from = from;
        if (r[9] & 512 && r[9] & 2048) {
          if (
            r[13] !== 3 ||
            ![r[4], r[5], r[16], r[17]].every(x => finite(x) && x > 0 && x < 32768) ||
            !finite(r[6]) ||
            r[6] < 0 ||
            r[6] > 4000
          )
            return;
          mark.axis = r.slice(16, 18);
          mark.shape = r[13];
        }
        out.areas.push(mark);
      }
    }
    return {
      on: {
        statuses: onStatuses,
        casts: onCasts,
        regions: onRegions,
        hits: onHits
      },
      paint: {
        toggle: paintToggle,
        state: paintState,
        purge: paintState,
        cast: paintCast,
        hits: paintHits,
        regions: paintRegions,
        impact: paintImpact
      }
    };
  }
  return {
    defaultSkill,
    stateCategory,
    permit,
    panel,
    hideButton,
    hideOption,
    open
  };
});
