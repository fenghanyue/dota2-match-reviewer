register('silencer', {permanent: ['int_stolen']}, ({img, asset}) => {
  function permanent(k, v, data, p) {
    const icon = asset('spell', 'silencer_brain_drain') ? img('spell', 'silencer_brain_drain') : img('hero', p.hero);
    return {icon, label: '窃取智力 +' + v};
  }
  return {permanent};
});
