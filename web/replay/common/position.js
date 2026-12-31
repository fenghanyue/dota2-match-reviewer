function reviewPosition({read, write, idOf}, {resolve, me, keyAt}, filterOptions) {
  const viewLabel = v => (v === 'rad' ? '天辉视角' : v === 'dire' ? '夜魇视角' : '全图视角');
  function preferredView(d) {
    const previous = read(idOf(d) + 'position')?.v;
    if (['rad', 'dire', 'all'].includes(previous)) return previous;
    const mine = me(d);
    if (mine < 0) return 'all';
    const team = d.teams?.[mine] ?? (mine < 5 ? 2 : 3);
    return team === 3 ? 'dire' : team === 2 ? 'rad' : 'all';
  }
  function state(d, o) {
    const hero = resolve(d, o.h, o.hero);
    return {
      t: finite(o.t) ? Math.max(0, Math.min(o.t, finite(d.duration) ? d.duration : Infinity)) : 0,
      h: hero >= 0 ? hero : Math.max(0, me(d)),
      v: ['rad', 'dire', 'all'].includes(o.v) ? o.v : preferredView(d),
      from: o.from === 'library' ? 'library' : 'report',
      detail: o.detail === true,
      tick: finite(o.tick) ? o.tick : null,
      eventId: typeof o.eventId === 'string' ? o.eventId : null,
      filter: filterOptions.has(o.filter) ? o.filter : 'all',
      focus: resolve(d, o.focus, o.focusHero),
      opponent: resolve(d, o.opponent, o.opponentHero),
      windowAt: finite(o.windowAt) ? o.windowAt : null
    };
  }
  function save(d, o) {
    const p = state(d, o);
    globalThis.DotaAndroid?.saveReplayPosition?.(String(d.id), p.t);
    write(idOf(d) + 'position', {
      ...p,
      hero: keyAt(d, p.h),
      focusHero: keyAt(d, p.focus),
      opponentHero: keyAt(d, p.opponent),
      updatedAt: Date.now()
    });
  }
  function progress(d) {
    const p = read(idOf(d) + 'position');
    if (p && finite(p.t)) return {...state(d, p), updatedAt: p.updatedAt || 0};
    // Earlier versions kept only seconds in the Android library.
    let card = d;
    if (d.resume == null && globalThis.DotaAndroid?.replayLibrary) {
      try {
        card = JSON.parse(globalThis.DotaAndroid.replayLibrary()).matches.find(m => String(d.id) === m.id);
      } catch {}
    }
    return card?.resume > 0 ? {...state(d, {t: card.resume}), updatedAt: 0} : null;
  }
  return {viewLabel, state, save, progress};
}
