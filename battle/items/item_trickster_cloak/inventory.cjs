// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_trickster_cloak"));
  assert.equal(labels.itemChoice("item_trickster_cloak"), true);
  assert.equal(labels.equipmentPriority("trickster_cloak"), 2);
  assert.equal(labels.purchaseNote("trickster_cloak"), "");
  assert.equal(catalog.item("item_trickster_cloak"), "欺诈师斗篷");
  assert.equal(catalog.asset("item", "trickster_cloak"), "assets/catalog/item-trickster_cloak.webp");
  assert.equal(legacy.item("trickster_cloak"), "trickster cloak");
  assert.equal(legacy.asset("item", "item_trickster_cloak"), "assets/item-trickster_cloak.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
