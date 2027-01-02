const { test } = require('node:test');
const assert = require('node:assert/strict');
const Q = require('./qr-billing.js');
const at = '2027-01-02T21:30:00.000Z';

test('takeaway KOT is held until the customer QR scan verifies', () => {
  let r = Q.createBill(Q.emptyState(), { kind: 'takeaway', items: 'Sample thali', amount: 450 }, at);
  assert.equal(r.bill.kotStatus, 'held');
  let blocked = Q.attemptKot(r.state, r.bill.id, at);
  assert.equal(blocked.ok, false);
  assert.equal(blocked.state.bills[0].kotStatus, 'held');
  assert.equal(Q.summary(blocked.state).blocked, 1);
  let wrong = Q.verifyScan(blocked.state, r.bill.id, '000000', at);
  assert.equal(wrong.ok, false);
  assert.equal(Q.summary(wrong.state).blocked, 2);
  let ok = Q.verifyScan(wrong.state, r.bill.id, r.bill.code, at);
  assert.equal(ok.ok, true);
  assert.equal(ok.state.bills[0].kotStatus, 'sent');
  assert.equal(ok.state.bills[0].status, 'kot-sent');
});

test('dine-in bill QR scan pays and auto-closes the table', () => {
  let r = Q.createBill(Q.emptyState(), { kind: 'dine-in', table: 'T4', items: 'Sample dinner', amount: 1200 }, at);
  assert.equal(r.bill.tableStatus, 'open');
  assert.throws(() => Q.createBill(r.state, { kind: 'dine-in', table: 'T4', amount: 100 }, at), /open bill/);
  let ok = Q.verifyScan(r.state, r.bill.id, r.bill.code, at);
  assert.equal(ok.ok, true);
  assert.equal(ok.state.bills[0].status, 'paid-closed');
  assert.equal(ok.state.bills[0].tableStatus, 'auto-closed');
  let again = Q.verifyScan(ok.state, r.bill.id, r.bill.code, at);
  assert.equal(again.ok, false);
  assert.ok(again.state.audit.some(a => a.type === 'scan-blocked'));
});

test('validation and storage roundtrip', () => {
  assert.throws(() => Q.createBill(Q.emptyState(), { kind: 'room', amount: 10 }, at), /takeaway or dine-in/);
  assert.throws(() => Q.createBill(Q.emptyState(), { kind: 'takeaway', amount: 0 }, at), /positive/);
  assert.throws(() => Q.createBill(Q.emptyState(), { kind: 'dine-in', amount: 10 }, at), /table/);
  const mem = new Map(), storage = { getItem: k => mem.get(k), setItem: (k, v) => mem.set(k, v) };
  const r = Q.createBill(Q.emptyState(), { kind: 'takeaway', amount: 200 }, at);
  assert.equal(Q.save(storage, r.state), true);
  assert.deepEqual(Q.load(storage), r.state);
  assert.deepEqual(Q.load(null), Q.emptyState());
});
