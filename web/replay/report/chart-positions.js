function nearest(points, t) {
  let a = 0,
    b = points.length;
  while (a < b) {
    const m = (a + b) >> 1;
    if (points[m][0] < t) a = m + 1;
    else b = m;
  }
  return a > 0 && (a === points.length || t - points[a - 1][0] <= points[a][0] - t) ? points[a - 1] : points[a];
}
function cursor({x, y, bottom, slots, value}, sample) {
  const cx = x(sample[0]);
  return (
    `<path d="M${cx} 6V${bottom}" stroke="#f4ca8b" stroke-dasharray="4 3"/>` +
    slots
      .map(id => {
        const v = value(sample, id);
        return valid(v)
          ? `<circle cx="${cx}" cy="${y(v)}" r="3.8" fill="${colorAt(id)}" stroke="#151e28" stroke-width="1.4"/>`
          : '';
      })
      .join('')
  );
}
