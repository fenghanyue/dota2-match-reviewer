function reportOptions(data, meta) {
  function options() {
    const actions =
      row('list', '查看全场事件', '击杀、推塔、兵营、肉山、拿盾、破盾等', 'resetEvents') +
      row('info', '战报数据说明', '赛后统计与事件来源', 'statsInfo') +
      row('back', '返回录像库', '查看、导入或管理录像', 'home');
    show('比赛选项', `<p class="footnote">比赛 #${esc(data.id)}</p>` + actions);
  }
  function statsInfo() {
    return show(
      '战报数据说明',
      `<p class="footnote">${meta.players ? '已补充对应比赛的结算数据。' : '数据来自本场录像。'}缺少的统计显示为 —。导入录像的治疗值来自录像结算字段，可能漏计治疗守卫等来源。GPM 和 XPM 分别指每分钟金币和经验。录像估算按累计值除以精确比赛分钟数向下取整。</p>
      <p class="footnote">团队曲线显示天辉减夜魇的差值。个人曲线按所选时刻的数值降序排列，同级时按累计经验排序。</p>
      <p class="footnote">事件按录像日志整理。部分召唤物或其他单位的击杀无法确认归属，英雄筛选结果可能与赛后计分板不同。</p>`
    );
  }
  return {options, statsInfo};
}
