// Each pass submits portrait decorations by slot. The placement algorithm
// can combine two simultaneous effects without sharing their internal state.
function markerStyles({stage, portrait}, playback, scene, viewport) {
  const forms = new Map(),
    icons = new Map(),
    classes = new Map(),
    copies = new Map();
  const shifts = [],
    blocks = [],
    background = [];
  function decorate(i, order, cls) {
    let values = classes.get(i);
    if (!values) classes.set(i, (values = new Map()));
    values.set(cls, order);
  }
  const markers = {
    form(i, {enabled, point}, order, label) {
      const old = forms.get(i);
      if (!old || order > old.order) forms.set(i, {order, label, point, enabled: enabled && old?.enabled !== false});
      else if (!enabled) old.enabled = false;
    },
    portrait(i, order, html) {
      if (!icons.has(i) || icons.get(i).order < order) icons.set(i, {order, html});
    },
    decorate,
    backdrop: html => background.push(html),
    nudge: fn => shifts.push(fn),
    avoid: fn => blocks.push(fn),
    replica: (copy, props) => copies.set(copy, {...copies.get(copy), ...props})
  };
  stage('markers', {scene, viewport, playback, markers});
  return {
    form: i => forms.get(i),
    portrait: i => icons.get(i)?.html,
    replica: r => copies.get(r),
    background: background.join(''),
    avoid: (x, y) => blocks.some(fn => fn(x, y)),
    offset(i, x, y) {
      for (const fn of shifts) {
        const dy = fn(i, x, y);
        if (dy) return dy;
      }
      return 0;
    },
    classes(i, marks) {
      if (marks)
        for (const m of marks) {
          const entry = portrait(m.detail);
          if (entry) decorate(i, ...entry);
        }
      const list = classes.get(i);
      return list
        ? [...list]
            .sort((a, b) => a[1] - b[1])
            .map(([key]) => key + ' ')
            .join('')
        : '';
    }
  };
}
