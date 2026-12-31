function mountLayerControls(model, data, review, render, clock, {title, art, lookup}) {
  const {esc, item, name, img, spell} = Replay;
  const {layers, unitLayers, groupKeys, categories, globalNames, chosen, select} = BattleIndex;
  const $ = s => document.querySelector(s);
  const quick = $('#quickLayers'),
    button = $('#mapLayers'),
    p = model.p;
  let activeGroup = 'global';
  const persist = () => {
    if (!BattleIndex.save(p)) review.toast('设置仅在本次查看生效');
    render();
  };
  function quickOptions() {
    button.setAttribute('aria-expanded', String(!quick.hidden));
    const options = model.hasCreeps ? {...layers, ...unitLayers} : layers;
    quick.innerHTML =
      Object.entries(options)
        .map(([k, t]) => '<button data-layer="' + k + '" aria-pressed="' + p.layers[k] + '">' + t + '</button>')
        .join('') +
      '<button aria-label="地图事件设置" data-a="mapOptions">' +
      review.I('settings') +
      '</button>';
  }
  button.onclick = () => {
    quick.hidden = !quick.hidden;
    quickOptions();
    render();
  };
  quick.onclick = e => {
    const key = e.target.closest('button')?.dataset.layer;
    if (!key) return;
    p.layers[key] = !p.layers[key];
    quickOptions();
    persist();
  };
  function settings(group = activeGroup, offset = 0) {
    if (!ReplayProfile.enabled) return showSettings(group, offset);
    return ReplayProfile.measure('view.layers', 1, showSettings, group, offset);
  }
  function showSettings(group, offset) {
    activeGroup = group;
    quick.hidden = true;
    quickOptions();
    const choices = group === 'global' ? null : model.choices(...clock());
    const check = (k, label, icon = '', owner) =>
      '<button class="mapCheck" data-choice="' +
      esc(k) +
      '" aria-pressed="' +
      chosen(p, group, k, choices?.flags.get(group === 'skill' ? owner + ':' + k : k)) +
      '">' +
      icon +
      '<span>' +
      esc(label) +
      '</span>' +
      review.I('check') +
      '</button>';
    let list = '';
    if (group === 'global')
      list = Object.entries(globalNames)
        .map(([k, v]) => check(k, v))
        .join('');
    if (group === 'skill') {
      for (const [i, keys] of choices.groups) {
        const hero = data.heroNames[i];
        list += '<h3>' + (hero ? img('hero', hero) + esc(name(hero)) : '其他单位') + '</h3>';
        list += [...keys].map(k => check(k, lookup(k, 'choiceTitles') ?? spell(k), art(k), i)).join('');
      }
    }
    if (group === 'item') {
      list =
        '<p class="battleHelp">完整版本目录 · 使用物品时显示，购买记录见战报。</p>' +
        '<input type="search" id="findItem" placeholder="搜索物品名称" aria-label="搜索物品名称">';
      const items = [...choices.items].filter(Replay.labels.itemChoice);
      items.sort((a, b) => item(a).localeCompare(item(b), 'zh-Hans'));
      list += items.map(k => check(k, item(k), art(k))).join('');
    }
    if (group === 'state') {
      const states = [...choices.states];
      for (const [cat, label] of Object.entries(categories)) {
        const rows = states.filter(([k]) => BattleIndex.category(k, choices.flags.get(k)) === cat);
        const enabled = rows.length > 0 && rows.every(([k]) => chosen(p, group, k, choices?.flags.get(k)));
        list +=
          '<button class="categoryCheck" data-category="' +
          cat +
          '" aria-pressed="' +
          enabled +
          '">' +
          label +
          '<span>' +
          (enabled ? '清空' : '全选') +
          '</span></button>';
        list += rows.map(([k, [t, s, b]]) => check(k, t || (s ? title(s) : k), Replay.statusArtwork(k, s, b))).join('');
      }
    }
    const toggle = (label, key, on) =>
      '<button class="battleToggle" data-switch="' + key + '" aria-pressed="' + on + '">' + label + '<i></i></button>';
    const tabs = Object.entries(groupKeys)
      .map(([k, t]) => '<button data-group="' + k + '" aria-pressed="' + (k === group) + '">' + t + '</button>')
      .join('');
    const controls = [
      ['all', '全选'],
      ['none', '清空'],
      ...(group === 'skill' ? [['ultimate', '仅大招']] : []),
      ['default', '恢复推荐']
    ];
    const note = model.hasCreeps
      ? ''
      : '<p class="battleHelp">重新解析原始录像，可查看' +
        (model.enhanced ? '' : '范围、弹道、位移、受控标记、') +
        '兵线和野怪。</p>';
    const units =
      group === 'global' && model.hasCreeps
        ? '<p class="battleHelp">三个视角共用兵线和野怪。圆点是小兵，方块是攻城车，金色菱形是野怪，双菱形是远古野怪。放大可看血量，白圈标出弹道追踪的目标。</p>' +
          Object.entries(unitLayers)
            .map(([key, label]) => toggle('显示' + label, key, p.layers[key]))
            .join('')
        : '';
    review.show(
      '地图事件',
      note +
        '<div class="mapPrefs"><div class="mapTabs">' +
        tabs +
        '</div>' +
        units +
        toggle('显示' + groupKeys[group], 'group', p[group]) +
        (group === 'skill' ? toggle('普通攻击弹道', 'attacks', p.layers.attacks) : '') +
        '<div class="mapModes">' +
        controls.map(([m, t]) => '<button data-mode="' + m + '">' + t + '</button>').join('') +
        '</div>' +
        '<div class="mapChoices">' +
        list +
        '</div></div>'
    );
    const root = $('.mapPrefs'),
      sheet = $('#sheet');
    const search = $('#findItem');
    if (search)
      search.oninput = () => {
        const term = search.value.toLowerCase().trim();
        for (const b of root.querySelectorAll('[data-choice]'))
          b.hidden =
            !!term &&
            !b.textContent.toLowerCase().includes(term) &&
            !b.dataset.choice.includes(term) &&
            !lookup(b.dataset.choice, 'names')?.includes(term);
      };
    sheet.scrollTop = offset;
    root.onclick = e => {
      const el = e.target.closest('button');
      if (!el) return;
      const d = el.dataset,
        on = el.getAttribute('aria-pressed') !== 'true';
      if (d.group) {
        settings(d.group);
        return;
      }
      if (d.choice) {
        p.overrides[group + ':' + d.choice] = on;
        // Manual overrides use the internal spell key for every caster.
        for (const row of root.querySelectorAll('[data-choice]'))
          if (row.dataset.choice === d.choice) row.setAttribute('aria-pressed', String(on));
        persist();
        if (group !== 'state') return;
      }
      if (d.mode) select(p, group, d.mode);
      if (d.switch === 'group') p[group] = on;
      if (d.switch === 'attacks') p.layers.attacks = on;
      if (Object.hasOwn(unitLayers, d.switch)) {
        p.layers[d.switch] = on;
        quickOptions();
      }
      if (d.category) {
        p.categories[d.category] = on;
        for (const key of Object.keys(p.overrides))
          if (
            key.startsWith('state:') &&
            BattleIndex.category(key.slice(6), choices.flags.get(key.slice(6))) === d.category
          )
            delete p.overrides[key];
      }
      if (!d.choice) persist();
      settings(group, sheet.scrollTop);
    };
  }
  return {settings, quick};
}
