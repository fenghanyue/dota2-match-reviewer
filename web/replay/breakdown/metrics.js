function damageLabels(heroName, num) {
  const name = i => '<span class="bdName">' + heroName(i) + '</span>';
  function measure(icon, label, amount, sum, tail) {
    const value = share(amount, sum);
    return (
      icon +
      '<span class="bdMetric"><span class="bdName">' +
      label +
      '</span>' +
      '<span class="bdTrack"><span style="width:' +
      (sum ? value : '0%') +
      '"></span></span></span>' +
      '<b class="num">' +
      num(amount) +
      '</b><small class="num">' +
      value +
      '</small>' +
      tail
    );
  }
  function heading(label, aside) {
    return '<div class="sectionhead bdHeading"><h3>' + label + '</h3>' + aside + '</div>';
  }
  return {name, measure, heading};
}
