// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_miniboss_minion_summoner"));
  assert.equal(labels.itemChoice("item_miniboss_minion_summoner"), true);
  assert.equal(labels.equipmentPriority("miniboss_minion_summoner"), 2);
  assert.equal(labels.purchaseNote("miniboss_minion_summoner"), "");
  assert.equal(catalog.item("item_miniboss_minion_summoner"), "miniboss minion summoner");
  assert.equal(catalog.asset("item", "miniboss_minion_summoner"), null);
  assert.equal(legacy.item("miniboss_minion_summoner"), "miniboss minion summoner");
  assert.equal(legacy.asset("item", "item_miniboss_minion_summoner"), "assets/item-miniboss_minion_summoner.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, item: () => ''}};
}

module.exports = {verify, invalid};
