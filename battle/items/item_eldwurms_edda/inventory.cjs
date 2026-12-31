// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_eldwurms_edda"));
  assert.equal(labels.itemChoice("item_eldwurms_edda"), true);
  assert.equal(labels.equipmentPriority("eldwurms_edda"), 2);
  assert.equal(labels.purchaseNote("eldwurms_edda"), "");
  assert.equal(catalog.item("item_eldwurms_edda"), "古龙诗集");
  assert.equal(catalog.asset("item", "eldwurms_edda"), "assets/catalog/item-eldwurms_edda.webp");
  assert.equal(legacy.item("eldwurms_edda"), "eldwurms edda");
  assert.equal(legacy.asset("item", "item_eldwurms_edda"), "assets/item-eldwurms_edda.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
