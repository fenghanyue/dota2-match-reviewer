// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_headdress"));
  assert.equal(labels.itemChoice("item_headdress"), true);
  assert.equal(labels.equipmentPriority("headdress"), 2);
  assert.equal(labels.purchaseNote("headdress"), "");
  assert.equal(catalog.item("item_headdress"), "恢复头巾");
  assert.equal(catalog.asset("item", "headdress"), "assets/catalog/item-headdress.webp");
  assert.equal(legacy.item("headdress"), "headdress");
  assert.equal(legacy.asset("item", "item_headdress"), "assets/item-headdress.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
