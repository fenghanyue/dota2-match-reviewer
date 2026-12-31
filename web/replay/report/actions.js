function reportActions(data, players, profiles, chart, feed, breakdown, screen, clips, {home, play}, {options, statsInfo}) {
  const {render} = screen;
  function click(event) {
    const neutral = event.target.closest('.itemlist [data-label]');
    if (neutral) return toast(neutral.dataset.label);
    const button = event.target.closest('button[data-a]');
    if (!button || button.disabled) return;
    const [action, p, slot] = button.dataset.a.split(':');
    const n = Number(p);
    if (action === 'close') return;
    if (action === 'item') return toast(item(players[n].items[Number(slot)]));
    const profile = action === 'at' ? {...profiles.snapshot(), scroll: $('#sheet').scrollTop} : null;
    if (button.closest('#sheet')) closeSheet();
    switch (action) {
      case 'home':
        return home();
      case 'retry':
        return location.reload();
      case 'manage':
        return options();
      case 'statsInfo':
        return statsInfo();
      case 'tab':
        return render(n);
      case 'board':
        return screen.openBoard(n);
      case 'metric':
        return screen.chooseMetric(n);
      case 'sortStats':
        return screen.sortStats();
      case 'mode':
        chart.changeMode(n);
        return render(2);
      case 'economy':
        chart.changeMode(0);
        return render(2);
      case 'eq':
        return chart.changeEquipment(p);
      case 'gearPoint':
        return chart.openEquipment(n, Number(slot));
      case 'tree':
        return profiles.jumpTree(n);
      case 'learn':
        return profiles.learn(n, Number(slot));
      case 'skillGroup':
        return profiles.skillGroup(n, Number(slot));
      case 'watchSkill':
      case 'watchItem':
        return play({h: n, t: Number(slot)});
      case 'player':
        return profiles.openPlayer(n);
      case 'profile':
        return profiles.openPlayer(n, Number(slot));
      case 'historyMode':
        return profiles.openPlayer(n, 1, Number(slot));
      case 'at':
        return play({h: n, t: Number(slot)}, profile);
      case 'duel':
        return feed.duel(n, Number(slot));
      case 'unpair':
        return feed.release();
      case 'damage':
        breakdown.select(n);
        return render(4);
      case 'bd':
        return breakdown.action(action, p, slot, button);
      case 'recap':
        return breakdown.death(feed.rowAt(n));
      case 'personal':
        chart.choose(n);
        return render(2);
      case 'pick':
        return feed.pickSheet();
      case 'track':
        chart.track(n);
        return render(2, $('.reportBody').scrollTop);
      case 'death':
      case 'kill':
        return feed.events(action, n);
      case 'filter':
        return feed.filterBy(p);
      case 'eventHero':
        return feed.focusOn(n);
      case 'resetEvents':
        return feed.events();
      case 'event':
        return feed.jump(n, play);
      case 'goto':
        return play(chart.target());
      case 'replay':
        return play(Review.progress(data) ?? {t: 0});
      case 'clip':
        return play(clips.rows[n]);
    }
  }
  return {click};
}
