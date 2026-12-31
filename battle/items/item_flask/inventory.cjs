// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_flask"));
  assert.equal(labels.itemChoice("item_flask"), true);
  assert.equal(labels.equipmentPriority("flask"), 0);
  assert.equal(labels.purchaseNote("flask"), "");
  assert.equal(catalog.item("item_flask"), "治疗药膏");
  assert.equal(catalog.asset("item", "flask"), "assets/catalog/item-flask.webp");
  assert.equal(legacy.item("flask"), "flask");
  assert.equal(legacy.asset("item", "item_flask"), "assets/item-flask.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
