const {fmt, key, safe, img, spell, item, esc, effect} = Replay;
const {btn, show, I, seg} = Review;
const list = a => (Array.isArray(a) ? a : []);
const total = rows => rows.reduce((sum, r) => sum + r.amount, 0);
const byTime = (a, b) => a.t - b.t || a.tick - b.tick;
const share = (n, d) => (d ? ((100 * n) / d).toFixed(1) + '%' : '—');
const tip = text => '<p class="bdNote">' + text + '</p>';
const empty = text => '<p class="empty">' + text + '</p>';
const clock = t => (t < 0 ? '−' : '') + fmt(Math.abs(t)) + '.' + (Math.floor(Math.abs(t) * 10 + 1e-6) % 10);
function unitLabel(unit, fallback = '未归属单位') {
  return Replay.labels.unitLabel(unit, fallback);
}

function cause(hit) {
  const {skill, unit, illusion} = hit;
  if (skill) {
    const isItem = skill.startsWith('item_');
    const title = esc(isItem ? item(skill) : spell(skill));
    return {icon: img(isItem ? 'item' : 'spell', skill, 'bdIcon'), title};
  }
  const title = illusion ? '幻象' : unit ? unitLabel(unit, '召唤单位') : hit.attack ? '普通攻击' : '未标明技能';
  return {icon: '<span class="bdIcon bdSymbol">' + I(unit ? 'target' : 'cross') + '</span>', title};
}
const reason = hit =>
  hit.skill || (hit.illusion ? '@illusion' : hit.unit ? '@' + hit.unit : hit.attack ? '@attack' : '@unknown');
function recordTime(name, fn, a) {
  if (typeof ReplayProfile === 'undefined' || !ReplayProfile.enabled) return fn(a);
  const token = ReplayProfile.enter('report.' + name);
  try {
    return fn(a);
  } finally {
    ReplayProfile.leave(token);
  }
}
