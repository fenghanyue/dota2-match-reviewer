register('pudge', {permanent: ['flesh_heap']}, ({img, key}) => {
  function permanent(k, v, data, p, i, upgrades) {
    const list = x => (Array.isArray(x) ? x : []);
    let icon, label;
    icon = img('spell', 'pudge_innate_graft_flesh');
    label = '腐肉堆积 ' + v + ' 层';
    // The 7.42 feed gives 2 strength per stack and a ×1.5 talent.
    if (
      key(p.hero) === 'pudge' &&
      /^dota_v705[3-7]$/.test(data.mapBuild) &&
      list(data.skillUpgrades).some(e => e?.[2] === i)
    ) {
      const bonus = upgrades(i).some(([, id]) => id === 'special_bonus_unique_pudge_1');
      label += ' · 力量 +' + v * (bonus ? 3 : 2);
    }
    return {icon, label};
  }
  return {permanent};
});
