function readFinalRows(data, meta, duration) {
  const final =
    data.frames
      .slice()
      .reverse()
      .find(f => data.heroNames.every((_, i) => f?.[2]?.[i]))?.[2] ?? data.frames.at(-1)?.[2];
  const rate = value => (valid(value) && value >= 0 && duration > 0 ? Math.floor((value * 60) / duration) : null);
  return data.heroNames.map((hero, i) => {
    const team = data.teams?.[i] ?? (i < 5 ? 2 : 3);
    const f = list(final?.[i]),
      s = list(data.summary?.[i]);
    const m = list(meta.players).find(p => p?.team === team && key(p.hero) === key(hero)) ?? {};
    const gear = list(m.items?.length ? m.items : (s[12] ?? f[8]))
      .slice(0, 9)
      .map(itemKey);
    const [obs, sen, deward, supportGold, smokes] = list(data.support?.[i]);
    const purchases = Array.isArray(data.purchases)
      ? data.purchases
          .filter(e => Array.isArray(e) && e[2] === i && typeof e[3] === 'string' && valid(e[1]) && e[1] <= duration)
          .map(e => [e[1], itemKey(e[3])])
          .filter(e => e[1])
      : null;
    const nick = data.playerNames?.[i];
    const nickname = typeof nick === 'string' ? nick.slice(0, 128).trim() : '';
    return {
      hero,
      nickname,
      side: team === 3 ? 1 : 0,
      level: m.level ?? s[0] ?? f[6],
      k: m.k ?? s[1] ?? f[12],
      d: m.d ?? s[2] ?? f[13],
      a: m.a ?? s[3] ?? f[14],
      net: m.net ?? s[4] ?? f[10],
      lh: m.lh ?? s[5] ?? f[15],
      dn: m.dn ?? s[6] ?? f[16],
      damage: m.damage ?? s[9],
      towerDamage: m.towerDamage ?? s[10],
      healing: m.healing ?? s[11],
      gpm: m.gpm ?? rate(s[7]),
      xpm: m.xpm ?? rate(s[8]),
      derived: (!valid(m.gpm) && valid(rate(s[7]))) || (!valid(m.xpm) && valid(rate(s[8]))),
      items: gear,
      neutral: s[13] ?? f[19],
      obs,
      sen,
      deward,
      supportGold,
      smokes,
      purchases,
      counts: supplies.map(k => purchases?.filter(e => e[1] === k).length)
    };
  });
}
function build(data, meta, duration) {
  if (typeof ReplayProfile === 'undefined' || !ReplayProfile.enabled) return readFinalRows(data, meta, duration);
  const token = ReplayProfile.enter('report.roster', data.heroNames.length);
  try {
    return readFinalRows(data, meta, duration);
  } finally {
    ReplayProfile.leave(token);
  }
}
