register('legion_commander', {permanent: ['duel_damage']}, ({img}) => {
  function permanent(k, v) {
    return {icon: img('spell', 'legion_commander_duel'), label: '决斗攻击力 +' + v};
  }
  return {permanent};
});
