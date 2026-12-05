var assert = require('node:assert/strict');
var test = require('node:test');
var invoice = require('../lib/invoice');
var pricing = require('../lib/pricing');

function item(id, hsn, price, qty) {
  // Checkout stores HSN but omits gstRate on order lines.
  return { id: id, name: 'Item ' + id, sku: 'SKU-' + id, hsn: hsn, price: price, qty: qty };
}

function invoiceAmounts(figures) {
  return {
    subtotal: figures.subtotal,
    discount: figures.discount,
    tax: figures.tax,
    cgst: figures.cgst,
    sgst: figures.sgst,
    total: figures.total,
    rates: figures.rows.map(function (row) { return row.gstPercent; }),
    lineTaxes: figures.rows.map(function (row) { return row.lineTax; })
  };
}

var mixed = { id: 1001, items: [item(1, '1006', 200, 2), item(2, '0405', 200, 1)], coupon: '' };
var save10 = { id: 1002, items: [item(1, '1006', 200, 2), item(3, '1512', 100, 2)], coupon: 'SAVE10' };
var capped = { id: 1004, items: [item(4, '1508', 1120, 2)], coupon: 'SAVE10' };
var standard = { id: 1008, items: [item(5, '0902', 300, 1), item(6, '2106', 100, 2)], coupon: '' };

test('CURRENT BEHAVIOUR: #1001 prints the 5% and 12% HSN rates', function () {
  var checkout = pricing.computeTotals(mixed.items, mixed.coupon);
  assert.equal(checkout.total, 644);
  assert.deepEqual(invoiceAmounts(invoice.computeInvoiceFigures(mixed)), {
    subtotal: 600, discount: 0, tax: 44, cgst: 22, sgst: 22, total: 644,
    rates: [5, 12], lineTaxes: [20, 24]
  });
});

test('CURRENT BEHAVIOUR: #1002 applies SAVE10 before GST', function () {
  var checkout = pricing.computeTotals(save10.items, save10.coupon);
  assert.equal(checkout.total, 567);
  assert.deepEqual(invoiceAmounts(invoice.computeInvoiceFigures(save10)), {
    subtotal: 600, discount: 60, tax: 27, cgst: 13.5, sgst: 13.5, total: 567,
    rates: [5, 5], lineTaxes: [18, 9]
  });
});

test('CURRENT BEHAVIOUR: #1004 honours the SAVE10 cap on a subtotal of Rs 2240', function () {
  var checkout = pricing.computeTotals(capped.items, capped.coupon);
  assert.equal(checkout.discount, 150);
  assert.equal(checkout.total, 2194.5);
  assert.deepEqual(invoiceAmounts(invoice.computeInvoiceFigures(capped)), {
    subtotal: 2240, discount: 150, tax: 104.5, cgst: 52.25, sgst: 52.25, total: 2194.5,
    rates: [5], lineTaxes: [104.5]
  });
});

test('CURRENT BEHAVIOUR: #1008 matches checkout for 18% lines without a coupon', function () {
  var checkout = pricing.computeTotals(standard.items, standard.coupon);
  assert.equal(checkout.total, 590);
  assert.deepEqual(invoiceAmounts(invoice.computeInvoiceFigures(standard)), {
    subtotal: 500, discount: 0, tax: 90, cgst: 45, sgst: 45, total: 590,
    rates: [18, 18], lineTaxes: [54, 36]
  });
});

test('invoice matches checkout GST lines, capped discount and totals', function () {
  [mixed, save10, capped, standard].forEach(function (order) {
    var checkout = pricing.computeTotals(order.items, order.coupon);
    var figures = invoice.computeInvoiceFigures(order);
    assert.deepEqual(invoiceAmounts(figures), {
      subtotal: checkout.subtotal,
      discount: checkout.discount,
      tax: checkout.tax,
      cgst: checkout.cgst,
      sgst: checkout.sgst,
      total: checkout.total,
      rates: checkout.lines.map(function (line) { return line.gstPercent; }),
      lineTaxes: checkout.lines.map(function (line) { return line.tax; })
    }, 'Order #' + order.id);
  });
});
