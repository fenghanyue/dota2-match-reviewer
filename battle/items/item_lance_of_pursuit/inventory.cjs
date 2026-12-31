// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_lance_of_pursuit"));
  assert.equal(labels.itemChoice("item_lance_of_pursuit"), true);
  assert.equal(labels.equipmentPriority("lance_of_pursuit"), 2);
  assert.equal(labels.purchaseNote("lance_of_pursuit"), "");
  assert.equal(catalog.item("item_lance_of_pursuit"), "追击之矛");
  assert.equal(catalog.asset("item", "lance_of_pursuit"), "assets/catalog/item-lance_of_pursuit.webp");
  assert.equal(legacy.item("lance_of_pursuit"), "lance of pursuit");
  assert.equal(legacy.asset("item", "item_lance_of_pursuit"), "assets/item-lance_of_pursuit.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
