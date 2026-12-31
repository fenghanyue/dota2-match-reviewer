// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_defiant_shell"));
  assert.equal(labels.itemChoice("item_defiant_shell"), true);
  assert.equal(labels.equipmentPriority("defiant_shell"), 2);
  assert.equal(labels.purchaseNote("defiant_shell"), "");
  assert.equal(catalog.item("item_defiant_shell"), "不羁甲壳");
  assert.equal(catalog.asset("item", "defiant_shell"), "assets/catalog/item-defiant_shell.webp");
  assert.equal(legacy.item("defiant_shell"), "defiant shell");
  assert.equal(legacy.asset("item", "item_defiant_shell"), "assets/item-defiant_shell.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
