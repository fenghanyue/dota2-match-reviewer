register('item_moon_shard', {permanent: ['moon_shard']}, ({img}) => {
  function permanent(k) {
    return {icon: img('item', k), label: '已消耗银月之晶'};
  }
  return {permanent};
});
