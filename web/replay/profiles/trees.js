function playerTalents(data, players, {upgrades, skillsRecorded}, {person, heroName, face}) {
  // One level can have a normal upgrade and a talent. Order the actions
  // independently, and match talent branches by key, never by pick index.
  const catalog = typeof TalentData === 'undefined' ? null : TalentData;
  const trees = new Map();
  function talentInfo(i) {
    if (trees.has(i)) return trees.get(i);
    const picks = upgrades(i).filter(([, k]) => isTalent(k));
    const tree = /^dota_v705[3-7]$/.test(data.mapBuild) ? catalog?.tree(key(players[i].hero)) || [] : [];
    const branches = new Map();
    for (const [level, left, right] of tree) {
      const pair = [left, right];
      pair.forEach((choice, j) => {
        if (!choice?.key) return;
        const index = picks.findIndex(([, k]) => k === choice.key);
        const other = picks.findIndex(([, k]) => k === pair[1 - j]?.key);
        branches.set(choice.key, {
          ...choice,
          level,
          other: pair[1 - j],
          side: j ? '右' : '左',
          t: picks[index]?.[0],
          later: other >= 0 && other < index
        });
      });
    }
    const extra = picks.filter(([, k]) => !branches.has(k));
    const result = {tree, branches, extra, picks};
    trees.set(i, result);
    return result;
  }
  function talentName(k, branch) {
    if (branch?.name) return branch.name;
    const text = spell(k)
      .replace(/[+-]?\{[^}]*\}[%秒s]?/g, '')
      .trim();
    return (text || '天赋') + '（数值未知）';
  }
  function otherOption(i, b) {
    if (!b?.other) return '';
    const other = talentInfo(i).branches.get(b.other.key);
    if (!other) return '';
    const status = valid(other.t) ? (other.later ? '后补 ' : '已选 ') + clock(other.t) : '未选';
    return `<p class="otherTalent">${other.side}侧 · ${esc(other.name)} <small>${status}</small></p>`;
  }
  function talentCard(p, i) {
    const {tree, branches, extra, picks} = talentInfo(i);
    function option(choice) {
      const b = branches.get(choice?.key);
      if (!b) return '<span class="talentOption">资料缺失</span>';
      const label = esc(talentName(b.key, b));
      if (!valid(b.t)) return `<span class="talentOption">${label}</span>`;
      const index = upgrades(i).findIndex(([, k]) => k === b.key);
      return `<button class="talentOption talentPick${b.later ? ' later' : ''}" data-a="learn:${i}:${index}">
        ${label}<time>${b.later ? '后补 ' : '已选 '}${clock(b.t)}</time></button>`;
    }
    const rows = tree
      .slice()
      .reverse()
      .map(
        ([tier, left, right]) => `<div class="talentTier">${option(left)}<b class="num">${tier}</b>${option(right)}</div>`
      )
      .join('');
    return `<section id="talents-${i}" class="talentTree panel side${p.side}">
      <button class="treeHead between" data-a="profile:${i}:2">${person(i, true)}<small class="group">${picks.length} 次选择 ${I('next')}</small></button>
      ${rows}
      ${
        extra.length
          ? '<p class="chartnote">以下天赋未确认左右分支</p>' +
            extra
              .map(
                event =>
                  `<button class="treeExtra between" data-a="learn:${i}:${upgrades(i).indexOf(event)}">${esc(talentName(event[1]))}<time>${clock(event[0])}</time></button>`
              )
              .join('')
          : ''
      }
      ${!picks.length ? '<p class="chartnote">未记录天赋选择</p>' : ''}</section>`;
  }
  function talentBoard() {
    if (!skillsRecorded) return '<p class="empty">此录像缺少天赋记录，请重新解析原始录像。</p>';
    const source = players.some((_, i) => talentInfo(i).tree.length)
      ? `天赋资料 ${esc(catalog.patch)}`
      : '此版本暂无天赋树资料';
    const picker = players
      .map(
        (p, i) => `<button class="side${p.side}" data-a="tree:${i}" aria-label="定位${heroName(i)}天赋">${face(i)}</button>`
      )
      .join('');
    return (
      `<p class="routeHint">${source} · 点头像定位，点已选天赋查看效果。</p><div class="treePicker">${picker}</div>` +
      players.map(talentCard).join('')
    );
  }
  function jumpTree(i) {
    const card = document.getElementById('talents-' + i);
    if (!card) return;
    const body = card.closest('.reportBody'),
      picker = body.querySelector('.treePicker');
    body.scrollTop += card.getBoundingClientRect().top - body.getBoundingClientRect().top - picker.offsetHeight;
  }
  return {talentInfo, talentName, otherOption, talentBoard, jumpTree};
}
