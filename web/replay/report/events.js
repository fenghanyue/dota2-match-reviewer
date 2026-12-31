function reportEvents(data, players, duration, {person, face, heroName}, render) {
  const state = {opponent: -1, focus: -1, filter: 'all'};
  let currentEvents = [];
  let selectedEvent = null;
  function pickSheet() {
    const heroes = players.map((p, i) => {
      const on = state.focus === i;
      return `<button data-a="eventHero:${i}" aria-pressed="${on}" class="${on ? 'on' : ''}">
      ${face(i)}<span class="${side(p.side)}">${heroName(i)}</span></button>`;
    });
    show('选择英雄', `<div class="heroPicker">${heroes.join('')}</div>` + btn('全部英雄', 'eventHero:-1', '', 'wide'));
  }
  function actorName(raw) {
    const source = String(raw);
    return Review.actorLabel(source) ?? esc(name(source));
  }
  function eventRow(e, i) {
    const [, t] = e;
    const victim = e.target;
    const who = (idx, raw) => (idx >= 0 ? person(idx, false, true) : `<span class="evText muted">${actorName(raw)}</span>`);
    const {label, content} = Review.eventReport(e, {person, side, heroName, who, actorName});
    const selected = selectedEvent != null && e.eventId === selectedEvent;
    if (Review.eventView(e)?.explicitJump)
      return `<div class="eventLine"><div class="evt ${selected ? 'hlt' : ''}">
    <time>${fmt(t)}</time>${content}<span class="fill"></span>
    <button class="analyze" data-a="event:${i}" aria-label="看这波 ${fmt(t)} ${label}">看这波</button></div></div>`;
    const detail = Review.isDeath(e) && victim >= 0;
    return `<div class="eventLine"><button class="evt ${selected ? 'hlt' : ''}" data-a="event:${i}" aria-label="${fmt(t)} ${label}">
    <time>${fmt(t)}</time>${content}<span class="fill"></span>${I('next')}</button>
    ${detail ? '<button class="analyze" data-a="recap:' + i + '" aria-label="查看' + heroName(victim) + '的阵亡分析">分析</button>' : ''}</div>`;
  }

  function eventHeader() {
    const {filter, focus, opponent} = state;
    currentEvents = Review.filterEvents(data, {filter, focus, opponent});
    const summary =
      opponent >= 0
        ? `<button data-a="unpair" class="group sub gold">对 ${heroName(opponent)} ${I('close')}</button>`
        : `<span class="sub muted">共 ${currentEvents.length} 条${Review.filterInfo(filter).explicitJump ? '' : ' · 点事件回看'}</span>`;
    return `<div class="evtHead"><div class="sectionhead">
    <button class="group" data-a="pick:event">${focus < 0 ? I('filter') + '全部英雄' : person(focus)} ${I('down')}</button>${summary}</div>
    <div class="chipbar">${filters.map(([k, n]) => `<button class="chip ${filter === k ? 'on' : ''}" aria-pressed="${filter === k}" data-a="filter:${k}">${n}</button>`).join('')}</div>
  </div>`;
  }

  function eventContents() {
    if (!Array.isArray(data.objectives) && Review.filterInfo(state.filter).objective && !currentEvents.length)
      return empty('旧录像缺少这类事件，请在录像库点「…」重新解析原始录像。');
    if (!currentEvents.length) {
      return state.focus < 0 && state.filter === 'all'
        ? empty('本场暂无可回看的事件')
        : `<div class="empty">没有符合筛选条件的事件${btn('查看全部', 'resetEvents')}</div>`;
    }
    let group = -1;
    const hint = Review.filterInfo(state.filter).hint;
    return currentEvents
      .map((e, i) => {
        const n = Math.floor(e[1] / 600);
        const header =
          n === group
            ? ''
            : `<div class="evtTitle between"><time>${fmt(n * 600)} – ${fmt(Math.min(duration, n * 600 + 600))}</time>
      <span>${hint}</span></div>`;
        group = n;
        return header + eventRow(e, i);
      })
      .join('');
  }
  function enterEvent(e, play) {
    if (!e) return;
    const {filter, focus, opponent} = state;
    const h = focus >= 0 ? focus : Review.filterInfo(filter).credit ? e.credit : e.target >= 0 ? e.target : e.actor;
    selectedEvent = e.eventId;
    play({
      t: Math.max(0, e[1] - (Review.eventView(e)?.lead ?? 0)),
      h: h >= 0 ? h : undefined,
      tick: e[0],
      eventId: e.eventId,
      filter,
      focus,
      opponent
    });
  }
  function events(filter = 'all', focus = -1, opponent = -1) {
    Object.assign(state, {filter, focus, opponent});
    render(3);
  }
  const rowAt = index => currentEvents[index];
  const jump = (index, play) => enterEvent(currentEvents[index], play);
  const duel = (a, b) => events('all', a, b);
  const release = () => events('all', state.focus);
  const filterBy = value => events(value, state.focus, Review.filterInfo(value).versus ? state.opponent : -1);
  const focusOn = index => events(state.filter, index);
  const snapshot = () => ({...state, selectedEvent});
  function restore(saved, requested) {
    if (validIndex(saved.focus, players.length)) state.focus = saved.focus;
    if (state.focus >= 0 && validIndex(saved.opponent, players.length)) state.opponent = saved.opponent;
    if (filters.some(([key]) => key === saved.filter)) state.filter = saved.filter;
    selectedEvent = requested ?? saved.selectedEvent;
  }
  function openUrl(params) {
    const filter = filters.some(([key]) => key === params.get('filter')) ? params.get('filter') : 'all';
    const all = Review.filterEvents(data, {filter});
    const exact = all.find(e => e.eventId === params.get('eventId'));
    const t = Number(params.get('t'));
    if (exact) selectedEvent = exact.eventId;
    else if (params.has('t') && valid(t) && all.length) {
      const event = all.reduce((a, b) => (Math.abs(a[1] - t) <= Math.abs(b[1] - t) ? a : b));
      selectedEvent = event.eventId;
    }
    events(filter);
    $('.evt.hlt')?.scrollIntoView({block: 'center'});
  }
  return {
    eventHeader,
    eventContents,
    pickSheet,
    events,
    rowAt,
    jump,
    duel,
    release,
    filterBy,
    focusOn,
    snapshot,
    restore,
    openUrl
  };
}
