function playerSkills(data, players, {upgrades, skillsRecorded}, {talentInfo, talentName, otherOption}, {heroName, face}) {
  function skill(i, [t, k, v]) {
    const b = talentInfo(i).branches.get(k);
    const talent = isTalent(k),
      attr = k === attribute;
    const title = talent ? talentName(k, b) : attr ? '属性提升' : spell(k);
    const note = talent ? (b?.later ? '后补' : '天赋') : v + ' 级';
    const icon = talent
      ? `<span class="talent">${b ? b.level + b.side : '天赋'}</span>`
      : attr
        ? '<span class="talent attr">＋</span>'
        : img('spell', k);
    return {t, k, v, b, title, note, icon, talent, attr};
  }
  function skillList(i) {
    const hint = skillsRecorded
      ? '按学习时间排列，点天赋查看另一侧。'
      : '旧录像只显示可确认的升级。重新解析原始录像可补齐天赋和属性点。';
    return (
      `<p class="footnote">${hint}</p>` +
      (upgrades(i)
        .map(event => {
          const s = skill(i, event);
          return point(i, s.t, s.icon, s.title, s.note, otherOption(i, s.b));
        })
        .join('') || '<p class="empty">没有可确认的升级记录</p>')
    );
  }
  function showSkills(i, rows) {
    if (!rows?.length) return;
    const body = rows
      .map(({t, title, icon, note, b}) => {
        const label = b ? `${b.level} 级天赋 · ${b.side}侧${b.later ? ' · 后补' : ' · 已选'}` : note;
        return `<section class="eqDetail learnDetail">
        <div class="group">${icon}<div><small>${label}</small><b>${esc(title)}</b></div></div>
        ${otherOption(i, b)}
        <div class="between eqWhen"><span>学习时间 <time>${clock(t)}</time></span>
        ${btn('看这波', 'watchSkill:' + i + ':' + Math.max(0, t), 'play', 'eqJump')}</div>
      </section>`;
      })
      .join('');
    show(heroName(i) + ' · ' + (rows.length === 1 && rows[0].talent ? '天赋选择' : '加点记录'), body);
  }
  // Use two lanes before stacking. Equal timestamps retain separate records,
  // including multiple attribute points and a talent learned in the same tick.
  let route;
  const clusters = [];
  function skillPoints(i, scale, pad) {
    const groups = (clusters[i] = []);
    for (const event of upgrades(i)) {
      const s = skill(i, event),
        x = Math.round(Math.max(0, s.t) * scale);
      const last = groups.at(-1);
      if (groups.length > 1 && x - groups.at(-2).x < 30) {
        last.items.push(s);
        if (s.talent && !last.cover.talent) {
          last.cover = s;
          last.x = x;
        }
      } else {
        const close = last && x - last.x < 30;
        if (close && !last.lane) last.lane = 1;
        groups.push({x, items: [s], cover: s, lane: close ? 3 - last.lane : 0});
      }
    }
    return groups
      .map(({x, items, cover: s, lane}, j) => {
        const many = items.length > 1;
        const hint = items.map(v => clock(v.t) + ' ' + v.title + ' ' + v.note).join('，');
        const art = s.talent ? s.icon : `<span class="routeIcon">${s.icon}<b>${s.v}</b></span>`;
        return `<button class="routePoint lane${lane}${many ? ' stacked' : ''}" style="left:${pad + x}px"
        data-a="skillGroup:${i}:${j}" aria-label="${heroName(i)} ${esc(hint)}">${art}</button>`;
      })
      .join('');
  }
  function skillBoard() {
    const note = skillsRecorded
      ? '点图标查看加点详情，黄加号为属性点。'
      : '旧录像仅显示可确认的技能升级。重新解析原始录像可补齐天赋和属性。';
    const heading = `<p class="routeHint">${note}</p>`;
    if (!players.some((_, i) => upgrades(i).length)) return heading + '<p class="empty">没有可确认的加点记录</p>';
    route ??= EquipmentTimeline.clock({
      players,
      duration: data.duration,
      face,
      heroName,
      skills: true,
      points: skillPoints
    });
    return heading + '<div class="equipment skillRoute">' + route.html() + '</div>';
  }
  function learn(i, index) {
    const event = upgrades(i)[index];
    if (event) showSkills(i, [skill(i, event)]);
  }
  function skillGroup(i, index) {
    const group = clusters[i]?.[index];
    if (group) showSkills(i, [group.cover, ...group.items.filter(s => s !== group.cover)]);
  }
  function bindSkills(root, position) {
    route?.bind(root, position);
  }
  const skillPosition = () => route?.position();
  return {skillBoard, learn, skillGroup, bindSkills, skillPosition, skillList};
}
