// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_iron_talon"));
  assert.equal(labels.itemChoice("item_iron_talon"), true);
  assert.equal(labels.equipmentPriority("iron_talon"), 2);
  assert.equal(labels.purchaseNote("iron_talon"), "");
  assert.equal(catalog.item("item_iron_talon"), "寒铁钢爪");
  assert.equal(catalog.asset("item", "iron_talon"), "assets/catalog/item-iron_talon.webp");
  assert.equal(legacy.item("iron_talon"), "iron talon");
  assert.equal(legacy.asset("item", "item_iron_talon"), "assets/item-iron_talon.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
