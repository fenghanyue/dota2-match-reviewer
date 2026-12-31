// Immutable page dependencies. Each factory below owns its mutable state.
const $ = s => document.querySelector(s),
  $$ = s => [...document.querySelectorAll(s)];
const teamside = t => (t === 2 ? 'rad' : 'dire');
const sideName = {rad: '天辉', dire: '夜魇', all: '全图'};
const review = typeof Review === 'undefined' ? null : Review,
  icon = (k, fill) => review?.I(k, fill) ?? '';
const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
const valid = Number.isFinite,
  integer = n => (valid(n) ? Math.round(n) : '—');
function setText(sel, v) {
  $(sel).textContent = v;
}
function setMarkup(selector, html) {
  // Keep touch targets and horizontal scroll positions stable between samples.
  const el = $(selector);
  if (el.renderedMarkup === html) return;
  el.innerHTML = html;
  el.renderedMarkup = html;
}
const {lastChangeIndex, lastChangeAt} = ReplayPanels;
