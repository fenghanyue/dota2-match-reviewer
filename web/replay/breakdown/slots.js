function damageSlots(data, players) {
  const duration = Number.isFinite(data.duration) ? data.duration : data.frames?.at(-1)?.[1];
  const validSlot = i => Number.isInteger(i) && i >= 0 && i < players.length;
  const enemy = (a, b) => validSlot(a) && validSlot(b) && players[a].side !== players[b].side;
  const validTime = t => Number.isFinite(t) && t >= 0 && t <= duration;
  const slots = new Map();
  players.forEach(({hero}, i) => {
    const h = key(hero);
    if (h) slots.set(h, slots.has(h) ? -1 : i);
  });
  const resolve = h => slots.get(key(h)) ?? -1;
  return {duration, validSlot, enemy, validTime, resolve};
}
