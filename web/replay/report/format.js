const {img, fmt, esc, name, item, source} = Replay;
const {I, ico, btn, seg, teamIcon, row, show, closeSheet, toast} = Review;
const $ = s => document.querySelector(s);
const page = $('#page');
const tabs = ['总览', '计分板', '图表', '事件', '明细'];
const modes = ['团队净资产差', '团队经验差', '个人净资产', '英雄等级', '装备时间线'];
const sides = ['天辉', '夜魇'];
const filters = Review.filters;
const valid = Number.isFinite;
const num = v => (valid(v) ? Math.round(v).toLocaleString('zh-CN') : '—');
const money = v => (valid(v) && v >= 1000 ? (v / 1000).toFixed(1) + 'k' : num(v));
const asArray = a => (Array.isArray(a) ? a : []);
const side = n => (n === 0 ? 'rad' : 'dire');
const kda = p => `<span class="kda">${num(p.k)}<i>/</i>${num(p.d)}<i>/</i>${num(p.a)}</span>`;
const empty = text => `<p class="empty">${text}</p>`;
const palette = [
  '#f4c479',
  '#7cc7ff',
  '#7be2b0',
  '#f58999',
  '#c29aff',
  '#e7f593',
  '#6de3ed',
  '#ff9762',
  '#b4befe',
  '#fc98e3'
];
const colorAt = j => palette[j % palette.length];
const lead = v => (v === 0 ? '双方持平' : sides[+(v < 0)] + '领先 ' + num(Math.abs(v)));
const validIndex = (n, max) => Number.isInteger(n) && n >= 0 && n < max;
function timeReport(metric, fn, a, b, c) {
  if (typeof ReplayProfile === 'undefined' || !ReplayProfile.enabled) return fn(a, b, c);
  const token = ReplayProfile.enter('report.' + metric);
  try {
    return fn(a, b, c);
  } finally {
    ReplayProfile.leave(token);
  }
}
