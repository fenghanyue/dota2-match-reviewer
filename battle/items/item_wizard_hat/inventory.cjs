// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_wizard_hat"));
  assert.equal(labels.itemChoice("item_wizard_hat"), true);
  assert.equal(labels.equipmentPriority("wizard_hat"), 2);
  assert.equal(labels.purchaseNote("wizard_hat"), "");
  assert.equal(catalog.item("item_wizard_hat"), "巫师帽");
  assert.equal(catalog.asset("item", "wizard_hat"), "assets/catalog/item-wizard_hat.webp");
  assert.equal(legacy.item("wizard_hat"), "wizard hat");
  assert.equal(legacy.asset("item", "item_wizard_hat"), "assets/item-wizard_hat.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
