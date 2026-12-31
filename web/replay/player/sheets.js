// Render sheets using only the labels and public metadata of a visible button.
function playerSheets(record, selection, cursor, world, panel, transport) {
  const {name, esc} = Replay;
  function showInfo(button) {
    transport.stop();
    const meta = button.dataset.status ? JSON.parse(button.dataset.status) : null;
    const label = button.dataset.label;
    const title = meta?.title || label.split(' · ')[0];
    const art = button.querySelector('.replay-art, svg')?.outerHTML ?? '';
    const custom = meta && panel.info(selection.who, meta);
    const info =
      custom?.fields ??
      (meta?.innate
        ? [
            ['当前英雄', name(record.data.heroNames[selection.who])],
            ['记录于', world.prettyTime(meta.from)],
            ['本人状态', meta.states + ' 项'],
            ...(meta.count > 0 ? [['状态计数', meta.count]] : [])
          ]
        : meta
          ? [
              ['施加者', meta.actor || '未记录'],
              ['来源', meta.skill || '未记录'],
              meta.opening ? ['比赛开始时', '已生效'] : ['开始于', world.prettyTime(meta.from)],
              ...(meta.remaining ? [['剩余时间', meta.remaining + ' 秒']] : []),
              ...(meta.count > 0 ? [['层数', meta.count]] : [])
            ]
          : [
              ['当前英雄', name(record.data.heroNames[selection.who])],
              ['比赛时间', world.prettyTime(cursor.time)]
            ]);
    const lead = meta
      ? name(record.data.heroNames[selection.who]) + ' · ' + world.prettyTime(cursor.time)
      : label.split(' · ').slice(1).join(' · ');
    const missing = button.querySelector('.missing-art') ? '<small>图标未收录</small>' : '';
    review.show(
      custom?.title ??
        (meta?.innate ? '先天技能' : meta ? '状态详情' : button.classList.contains('spell') ? '技能详情' : '装备详情'),
      '<div class="sheetplayer">' +
        (art ? '<div class="detailArt">' + art + '</div>' : '') +
        '<div><h2>' +
        esc(title) +
        '</h2><small>' +
        esc(lead) +
        '</small>' +
        missing +
        '</div></div>' +
        '<div class="grid2">' +
        info.map(([k, v]) => review.kv(k, esc(v))).join('') +
        '</div>' +
        (meta && valid(meta.from) && meta.from >= record.frames[0][1]
          ? review.btn(
              meta.opening ? '回到比赛开始' : (custom?.jump ?? (meta.innate ? '定位到这次记录' : '定位到效果开始')),
              'goto:' + meta.from,
              'history',
              'primary wide'
            )
          : '')
    );
  }
  function options() {
    transport.stop();
    const {row} = review;
    const layers = world.model?.hasCreeps ? '范围、弹道、物品、受控、兵线和野怪' : '技能范围、弹道、物品、受控和全局事件';
    review.show(
      '复盘选项',
      (world.map ? row('filter', '地图事件', layers, 'mapOptions') : '') +
        row('list', '查看全场事件', '击杀、阵亡、买活、推塔、不朽盾和出装', 'goEvents') +
        row('history', '从头复盘', '回到 00:00', 'first') +
        row('info', '操作与数据说明', '时间轴、地图和阵营视角', 'help')
    );
  }
  function help() {
    review.show(
      '复盘操作',
      '<p class="footnote">点地图头像或英雄行看技能、背包和状态，点地图空白处或「全局局势」返回。大招绿灯表示就绪或已学被动，蓝灯表示魔法不足，熄灭表示未学或冷却中。</p>' +
        '<p class="footnote">血蓝条右侧上方是神杖，下方是魔晶。物品上的数字是剩余冷却秒数。问号表示视角受限或缺少记录，旧录像可从录像库重新解析原始文件。</p>' +
        '<p class="footnote">点地图左上角切视角。敌人消失后只显示上次露头的已知装备、等级和时间。敌方冷却仅全图可见。地图头像靠近时，引线指向实际位置。双指捏合缩放，放大后单指拖动，点还原按钮回到全图。</p>' +
        '<p class="footnote">点地图右上角筛选按钮开关图层。虚线预警或范围边界、箭头弹道和头像受控角标分别取自录像。部分飞行路径按速度和目标位置估算，只有全图视角会显示观察者弹道。点「…」里的「地图事件」选择单个技能、物品和状态。</p>' +
        (world.model?.hasCreeps
          ? '<p class="footnote">三个视角都显示全场兵线和野怪，想只看英雄可以分别关闭。实心圆是近战兵，空心圆是远程兵，小旗是旗兵，方块是攻城车。金色菱形是野怪，双菱形是远古野怪。「肉」是肉山，「魔」是魔方。放大到 3 倍可看血条。白圈表示弹道正在追踪该单位。</p>'
          : '') +
        '<p class="footnote">时间轴标出阵亡，颜色对应阵亡方。查看英雄时仅标出其相关击杀和阵亡。点 ±15 秒放大当前片段并显示双方全部阵亡。增强录像逐帧按比赛时钟步进，旧录像按导出的状态步进。</p>'
    );
  }
  return {showInfo, options, help};
}
