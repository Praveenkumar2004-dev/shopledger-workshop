var assert = require('node:assert/strict');
var test = require('node:test');
var inventory = require('../lib/inventory');
var orders = require('../lib/orders');

function product(stock, reserved) {
  return { id: 7, sku: 'RICE-1', name: 'Rice', hsn: '1006', price: 100, stock: stock, reserved: reserved };
}

function lineItem(p, qty) {
  return { id: p.id, sku: p.sku, name: p.name, hsn: p.hsn, price: p.price, qty: qty };
}

function stockLevels(p) {
  return { stock: p.stock, reserved: p.reserved };
}

function pendingOrder(p, qty) {
  return { id: 1001, status: 'pending', paymentMode: 'cash', items: [lineItem(p, qty)] };
}

test('CURRENT BEHAVIOUR: one requested unit is accepted when one is sellable', function () {
  var p = product(1, 0);
  assert.equal(inventory.getSellableStock(p), 1);
  assert.deepEqual(inventory.check([p], [lineItem(p, 1)]), { ok: true });
});

test('CURRENT BEHAVIOUR: two requested units are rejected when one is sellable', function () {
  var p = product(1, 0);
  assert.deepEqual(inventory.check([p], [lineItem(p, 2)]), {
    ok: false, msg: 'Rice is out of stock (1 sellable available)'
  });
});

test('CURRENT BEHAVIOUR: a direct stock check accepts zero when one is sellable', function () {
  var p = product(1, 0);
  assert.deepEqual(inventory.check([p], [lineItem(p, 0)]), { ok: true });
});

test('CURRENT BEHAVIOUR: stock 4 with 3 reserved allows only the one sellable unit', function () {
  var p = product(4, 3);
  assert.equal(inventory.getSellableStock(p), 1);
  assert.equal(inventory.check([p], [lineItem(p, 1)]).ok, true);
  assert.equal(inventory.check([p], [lineItem(p, 2)]).ok, false);
});

test('CURRENT BEHAVIOUR: cancelling a pending order restores stock and preserves reservations', function () {
  var p = product(4, 1);
  var order = pendingOrder(p, 2);
  var db = { products: [p], orders: [order] };

  assert.deepEqual(stockLevels(p), { stock: 4, reserved: 1 });
  inventory.reserve(db.products, order.items);
  assert.deepEqual(stockLevels(p), { stock: 2, reserved: 1 });

  assert.equal(orders.cancel(db, order.id, 'Customer request').ok, true);
  assert.equal(order.status, 'cancelled');
  assert.deepEqual(stockLevels(p), { stock: 4, reserved: 1 });
});

test('checkout can sell the last available unit and cancellation restores it exactly once', function () {
  var p = product(4, 3);
  var order = pendingOrder(p, 1);
  var db = { products: [p], orders: [order] };
  var canSellLast = inventory.check(db.products, order.items).ok;
  var canOversellAcrossLines = inventory.check([product(4, 1)], [
    lineItem(p, 2), lineItem(p, 2)
  ]).ok;

  inventory.reserve(db.products, order.items);
  var afterReserve = stockLevels(p);
  var cancelled = orders.cancel(db, order.id, 'Customer request').ok;
  var afterCancel = stockLevels(p);
  var cancelledAgain = orders.cancel(db, order.id, 'Duplicate request').ok;

  assert.deepEqual({
    canSellLast: canSellLast,
    canOversellAcrossLines: canOversellAcrossLines,
    afterReserve: afterReserve,
    cancelled: cancelled,
    afterCancel: afterCancel,
    cancelledAgain: cancelledAgain,
    afterRetry: stockLevels(p)
  }, {
    canSellLast: true,
    canOversellAcrossLines: false,
    afterReserve: { stock: 3, reserved: 3 },
    cancelled: true,
    afterCancel: { stock: 4, reserved: 3 },
    cancelledAgain: false,
    afterRetry: { stock: 4, reserved: 3 }
  });
});
