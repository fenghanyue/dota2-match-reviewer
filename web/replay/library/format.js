const $ = id => document.getElementById(id),
  D = globalThis.DotaAndroid,
  R = Replay;
const {esc, fmt} = R,
  {I, ico, btn, row, show, closeSheet, toast, logo, teamIcon} = Review;
const sides = ['天辉', '夜魇'],
  sorts = ['最近导入', '最近复盘', '比赛时长'],
  clipSorts = ['最近收藏', '最早收藏'],
  filters = ['全部', '我的比赛', '赛事录像'];
const bytes = n =>
  n >= 1073741824 ? (n / 1073741824).toFixed(1) + ' GB' : n > 0 ? (n / 1048576).toFixed(1) + ' MB' : '0 MB';
const date = n =>
  Number.isFinite(n) && n > 0 ? new Date(n).toLocaleDateString('zh-CN', {month: 'numeric', day: 'numeric'}) : '';
const hero = (m, i) => esc(R.name(m.heroNames[i]));
const side = (m, i) => (m.teams?.[i] ?? (i < 5 ? 2 : 3)) - 2;
const team = (m, j) => esc(m.teamTags?.[j] || sides[j]);
const tone = i => (i ? 'dire' : 'rad');
const result = m => ([2, 3].includes(m.winner) ? sides[m.winner - 2] + '胜利' : '胜方未知');
const win = m =>
  [2, 3].includes(m.winner)
    ? side(m, m.mine) === m.winner - 2
      ? '<b class="rad verdict">胜利</b>'
      : '<b class="dire verdict">失利</b>'
    : '';
const score = m =>
  `<span class="score"><b class="rad">${esc(m.scores?.[0] ?? '—')}</b><i>:</i><b class="dire">${esc(m.scores?.[1] ?? '—')}</b></span>`;
const face = (m, i, cls = 'face') => R.img('hero', m.heroNames[i], cls);
function timeLibrary(name, fn, a, b) {
  if (typeof ReplayProfile === 'undefined' || !ReplayProfile.enabled) return fn(a, b);
  const token = ReplayProfile.enter('library.' + name);
  try {
    return fn(a, b);
  } finally {
    ReplayProfile.leave(token);
  }
}
