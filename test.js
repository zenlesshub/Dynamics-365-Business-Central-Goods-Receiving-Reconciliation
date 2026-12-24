'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const review = require('./receiving');
const {createSession} = review;
const po = {
  id: 'a', lineType: 'Item', lineObjectNumber: 'T48', unitOfMeasureCode: 'PCS',
  quantity: 144, receivedQuantity: 24, receiveQuantity: 0
};
const d = {sku: 'T48', ref: ' GR-1 ', count: 10, unit: 'CTN', pack: 12};
const run = (change = {}, line = {}, log = []) => review({...po, ...line}, {...d, ...change}, log);

test('10 cartons match the outstanding quantity', () => assert.equal(run().status, 'Matched'));
test('one carton short', () => assert.equal(run({count: 9}).gap, -12));
test('one carton over', () => assert.equal(run({count: 11}).gap, 12));
test('PCS ignores carton size', () => assert.equal(run({unit: 'PCS', count: 120, pack: null}).gap, 0));
test('normalise references', () => assert.equal(run({ref: 'gr-1'}, {}, [run()]).status, 'Blocked'));
test('same docket on a different line', () => assert.equal(run({}, {id: 'b'}, [run()]).status, 'Matched'));
for (const edit of [{ref: ' '}, {count: 0}, {count: -1}, {count: 2.5}, {pack: null},
  {unit: 'BOX'}, {sku: 'wrong'}, {count: Number.MAX_SAFE_INTEGER}, {pack: 0}, {pack: 1.2}]) {
  test('block delivery ' + JSON.stringify(edit), () => assert.equal(run(edit).status, 'Blocked'));
}
for (const edit of [{receivedQuantity: 144}, {receivedQuantity: 145}, {receivedQuantity: null},
  {lineType: 'Comment'}, {unitOfMeasureCode: 'KG'}, {id: ' '}, {lineObjectNumber: null},
  {quantity: 1.5}, {receivedQuantity: -1}]) {
  test('block order ' + JSON.stringify(edit), () => assert.equal(run({}, edit).status, 'Blocked'));
}

const source = Object.freeze({...po, quantity: 100, receivedQuantity: 0, receiveQuantity: 100});
const first = {...d, unit: 'PCS', count: 60};
const second = {...first, ref: 'GR-2', count: 40};

test('U01 / planned receipts never count as prior receipts', () => {
  const s = createSession(source);
  assert.equal(s.outstanding, 100);
  assert.equal(s.check(first).gap, -40);
  assert.equal(s.record(first), null);
  assert.equal(s.record(first, 'yes'), null);
  assert.deepEqual(s.entries, []);
  assert.equal(s.outstanding, 100);
});

test('U02-U05 / approve, reject duplicate and excess, then close on balance', () => {
  const s = createSession(source);
  assert.equal(s.record(first, true).after, 40);
  assert.equal(s.received, 60);
  assert.equal(s.record(first, true), null);
  assert.equal(s.record({...second, ref: 'gr-1'}, true), null);
  assert.equal(s.record({...second, count: 41}, true), null);
  assert.equal(s.record({...second, sku: 'Other'}, true), null);
  assert.equal(s.entries.length, 1);
  assert.equal(s.outstanding, 40);
  assert.equal(s.record(second).decision, 'Matched');
  assert.equal(s.outstanding, 0);
  assert.equal(s.record({...first, ref: 'GR-3'}, true), null);
  assert.equal(s.received, 100);
  assert.deepEqual(s.entries.map(e => [e.before, e.units, e.after]), [[100, 60, 40], [40, 40, 0]]);
  assert.equal(s.snapshot.receivedQuantity, 0);
});

test('U06 / preserve previous receipts across mixed units', () => {
  const s = createSession(po);
  assert.equal(s.record({...d, count: 9}, true).after, 12);
  assert.equal(s.record({...second, count: 12}).after, 0);
  assert.equal(s.received, 144);
  assert.equal(s.snapshot.receivedQuantity, 24);
});

test('U07 / invalid import cannot start a session', () => {
  for (const value of [null, [], {...po, id: 1}, {...po, quantity: '144'}]) {
    assert.throws(() => createSession(value), /Invalid purchase line/);
  }
});

test('U08 / every partial requires approval and session history is isolated', () => {
  const s = createSession(source);
  s.record(first, true);
  assert.equal(s.record({...second, count: 20}), null);
  assert.equal(s.record({...second, count: 20}, true).after, 20);
  s.entries.length = 0;
  assert.equal(s.entries.length, 2);
  assert.equal(s.record({...second, count: 20}), null);
  assert.equal(createSession(source).outstanding, 100);
});
