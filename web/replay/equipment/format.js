const {esc, fmt, item, img, safe} = Replay;
const {I, btn, show} = Review;
const priority = Replay.labels.equipmentPriority;
const hidden = k => priority(k) === 0;
const time = t => (t < 0 ? '赛前' : fmt(t));
