function reportChartInput(players, point, setPoint, ranking) {
  function bindChart(model) {
    const {points, team, left, right, end} = model;
    if (points.length < 2) return;
    const container = $('#chartDetail'),
      trend = $('#trend'),
      list = $('#chartRanks');
    const nodes = team ? [] : players.map((_, id) => $('#rank' + id));
    // Keep the graph and portraits mounted throughout a drag. Only the cursor,
    // readouts and order change, even on long replays with thousands of frames.
    const set = sample => {
      if (!sample || point() === sample[0]) return;
      const [t, v] = sample;
      setPoint(t);
      trend.setAttribute('aria-valuenow', t);
      trend.setAttribute('aria-valuetext', fmt(t));
      $('#cursor').innerHTML = cursor(model, sample);
      $('#chartClock').textContent = fmt(t);
      if (team) {
        $('#teamLead').textContent = lead(v);
        $('#teamLead').className = v ? side(+(v < 0)) : 'muted';
        return;
      }
      for (const {id, rank, score} of ranking(model, sample)) {
        const row = nodes[id],
          before = list.children[rank - 1];
        if (row !== before) list.insertBefore(row, before);
        row.querySelector('.place').textContent = rank;
        row.querySelector('b').textContent = score;
      }
    };
    const move = e => {
      const box = trend.getBoundingClientRect();
      const t = ((((e.clientX - box.left) / box.width) * 340 - left) / (right - left)) * end;
      set(nearest(points, t));
    };
    container.onpointerdown = e => {
      if (!e.target.closest('#trend')) return;
      e.preventDefault();
      container.setPointerCapture(e.pointerId);
      move(e);
    };
    container.onpointermove = e => {
      if (container.hasPointerCapture(e.pointerId)) move(e);
    };
    container.onkeydown = e => {
      if (e.target.id !== 'trend' || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
      e.preventDefault();
      const i = points.findIndex(p => p[0] === point());
      set(points[i + (e.key === 'ArrowRight' ? 1 : -1)]);
    };
  }
  return {bindChart};
}
