var assert = require('node:assert/strict');
var test = require('node:test');
var orders = require('../lib/orders');
var dates = require('../lib/dates');
var ledger = require('../lib/ledger');

function orderIds(filters) {
  var db = {
    orders: [
      { id: 1, date: '15/03/2022' },
      { id: 2, date: '30/01/2022' },
      { id: 3, date: '28/12/2021' }
    ]
  };
  return orders.list(db, filters).map(function (order) { return order.id; });
}

function ledgerState() {
  return {
    customers: [{
      id: 1, name: 'Meera', openingBalance: 0, totalBilled: 2432.01,
      totalSettled: 1200, balance: 1232.01
    }],
    settlements: [],
    nextSettlementId: 501
  };
}

test('CURRENT BEHAVIOUR: order history sorts newest first across months and years', function () {
  assert.deepEqual(orderIds(), [1, 2, 3]);
});

test('CURRENT BEHAVIOUR: ISO date picker bounds are chronological and inclusive', function () {
  assert.deepEqual(orderIds({ from: '2022-01-30' }), [1, 2]);
  assert.deepEqual(orderIds({ to: '2022-03-15' }), [1, 2, 3]);
  assert.deepEqual(orderIds({ from: '2022-01-30', to: '2022-03-15' }), [1, 2]);
});

test('CURRENT BEHAVIOUR: normalizeDateKey returns year-first date keys', function () {
  assert.equal(dates.normalizeDateKey(' 2022-03-15 '), '2022-03-15');
  assert.equal(dates.normalizeDateKey(' 15/03/2022 '), '2022-03-15');
  assert.equal(dates.normalizeDateKey(''), '');
});

test('CURRENT BEHAVIOUR: numeric settlement of 500 leaves a balance of 732.01', function () {
  var db = ledgerState();
  var result = ledger.recordSettlement(db, '1', 500);
  assert.equal(result.ok, true);
  assert.equal(result.customer.totalSettled, 1700);
  assert.equal(result.customer.balance, 732.01);
  assert.equal(db.settlements[0], result.settlement);
  assert.equal(result.settlement.amount, 500);
  assert.equal(result.settlement.id, 501);
  assert.equal(db.nextSettlementId, 502);
});

test('CURRENT BEHAVIOUR: string settlement of 500 leaves a balance of 732.01', function () {
  var db = ledgerState();
  var result = ledger.recordSettlement(db, '1', '500');
  assert.equal(result.ok, true);
  assert.equal(result.customer.totalSettled, 1700);
  assert.equal(result.customer.balance, 732.01);
  assert.equal(result.settlement.amount, 500);
});

test('CURRENT BEHAVIOUR: zero and negative settlements are rejected without mutation', function () {
  [0, -1].forEach(function (amount) {
    var db = ledgerState();
    var result = ledger.recordSettlement(db, '1', amount);
    assert.equal(result.ok, false);
    assert.deepEqual(db, ledgerState());
  });
});

test('CURRENT BEHAVIOUR: invalid settlements are rejected without mutation', function () {
  ['invalid', '', '  ', 'Infinity', Infinity, NaN, true, [500]].forEach(function (amount) {
    var db = ledgerState();
    var result = ledger.recordSettlement(db, '1', amount);
    assert.equal(result.ok, false);
    assert.deepEqual(db, ledgerState());
  });
});

test('order history and Khata apply chronological dates and numeric settlements', function () {
  var db = ledgerState();
  var result = ledger.recordSettlement(db, '1', '500');
  var invalidDb = ledgerState();
  var invalid = ledger.recordSettlement(invalidDb, '1', 'invalid');

  assert.deepEqual({
    history: orderIds(),
    filtered: orderIds({ from: '2022-01-30', to: '2022-03-15' }),
    balance: result.customer.balance,
    totalSettled: result.customer.totalSettled,
    invalidAccepted: invalid.ok
  }, {
    history: [1, 2, 3],
    filtered: [1, 2],
    balance: 732.01,
    totalSettled: 1700,
    invalidAccepted: false
  });
});
