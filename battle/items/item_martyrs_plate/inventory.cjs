// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_martyrs_plate"));
  assert.equal(labels.itemChoice("item_martyrs_plate"), true);
  assert.equal(labels.equipmentPriority("martyrs_plate"), 2);
  assert.equal(labels.purchaseNote("martyrs_plate"), "");
  assert.equal(catalog.item("item_martyrs_plate"), "烈士鳞甲");
  assert.equal(catalog.asset("item", "martyrs_plate"), "assets/catalog/item-martyrs_plate.webp");
  assert.equal(legacy.item("martyrs_plate"), "martyrs plate");
  assert.equal(legacy.asset("item", "item_martyrs_plate"), "assets/item-martyrs_plate.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
