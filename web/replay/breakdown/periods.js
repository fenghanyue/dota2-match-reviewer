function damagePeriods(duration, current) {
  // Bound the picker even for imported files with anomalous durations.
  const bucketSize = 600 * Math.max(1, Math.ceil(duration / 36000));
  const maxPeriod = Math.max(1, Math.ceil(duration / bucketSize));
  const dates = n => (!n ? '全场' : fmt((n - 1) * bucketSize) + ' – ' + fmt(Math.min(n * bucketSize, duration)));
  const inPeriod = t => !current() || (t >= 0 && Math.min(maxPeriod, Math.floor(t / bucketSize) + 1) === current());
  return {dates, maxPeriod, inPeriod};
}
