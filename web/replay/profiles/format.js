const {img, neutralIcons, fmt, esc, item, spell, key, emptyArt} = Replay;
const {I, teamIcon, seg, btn, kv, show} = Review;
const list = a => (Array.isArray(a) ? a : []);
const valid = Number.isFinite;
const itemKey = x => Replay.safe(Array.isArray(x) ? x[0] : x).replace(/^item_/, '');
const supplies = Replay.labels.purchaseCounters;
const labels = ['装备', '经济', '战斗', '辅助', '加点', '天赋'];
const panels = ['概况', '出装', '加点', '交手'];
const metrics = [
  [],
  [
    ['net', '净资产'],
    ['gpm', 'GPM'],
    ['xpm', 'XPM'],
    ['lh', '正补']
  ],
  [
    ['damage', '英雄伤害'],
    ['towerDamage', '塔伤'],
    ['healing', '治疗']
  ],
  [
    ['supportGold', '辅助支出'],
    ['obs', '插假眼'],
    ['sen', '插真眼'],
    ['deward', '排眼']
  ],
  [],
  []
];
const attribute = 'special_bonus_attributes';
const isTalent = k => k.startsWith('special_bonus_') && k !== attribute;
const clock = t => (t < 0 ? '赛前' : fmt(t));
function point(i, t, icon, title, note, more = '') {
  const label = `<time>${clock(t)}</time>${icon}<span class="fill">${esc(title)}</span><small>${esc(note)}</small>`;
  const desc = more
    ? `<details><summary class="group">${label}${I('down')}</summary>${more}</details>`
    : `<div class="group">${label}</div>`;
  return `<div class="buildStep">${desc}${btn('看这波', 'at:' + i + ':' + Math.max(0, t), '', 'eqJump')}</div>`;
}
