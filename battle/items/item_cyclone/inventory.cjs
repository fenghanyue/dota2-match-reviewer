// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_cyclone"));
  assert.equal(labels.itemChoice("item_cyclone"), true);
  assert.equal(labels.equipmentPriority("cyclone"), 2);
  assert.equal(labels.purchaseNote("cyclone"), "");
  assert.equal(catalog.item("item_cyclone"), "Eul的神圣法杖");
  assert.equal(catalog.asset("item", "cyclone"), "assets/catalog/item-cyclone.webp");
  assert.equal(legacy.item("cyclone"), "cyclone");
  assert.equal(legacy.asset("item", "item_cyclone"), "assets/item-cyclone.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
