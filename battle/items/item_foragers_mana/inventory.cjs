// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_foragers_mana"));
  assert.equal(labels.itemChoice("item_foragers_mana"), true);
  assert.equal(labels.equipmentPriority("foragers_mana"), 2);
  assert.equal(labels.purchaseNote("foragers_mana"), "");
  assert.equal(catalog.item("item_foragers_mana"), "托莫干伞盖");
  assert.equal(catalog.asset("item", "foragers_mana"), "assets/catalog/item-foragers_mana.webp");
  assert.equal(legacy.item("foragers_mana"), "foragers mana");
  assert.equal(legacy.asset("item", "item_foragers_mana"), "assets/item-foragers_mana.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
