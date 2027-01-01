// Keep the current replay's reference timeline in the same player as its index.
// A historical replay may have the same match ID but a different set of statuses.
'use strict';
const assert = require('node:assert/strict');

function historicalScene(fresh, model, old, loadHistory) {
  const {run, index} = model;
  const statuses = run('statuses'), highlights = run('highlights');
  const previous = loadHistory(old);
  const scene = previous.at(221.25);
  assert.ok(run('fixture') === fresh, fresh.id + ' replaced current replay');
  assert.ok(run('battle') === index, fresh.id + ' replaced current battle');
  assert.ok(run('statuses') === statuses, fresh.id + ' replaced current statuses');
  assert.ok(run('highlights') === highlights, fresh.id + ' replaced current highlights');
  return scene;
}
module.exports = {historicalScene};
