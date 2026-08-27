import test from 'node:test';
import assert from 'node:assert/strict';
import { generateId, validateJar, validateDeposit, calculateSavedAmount, calculateProgressPercent, deriveStatus, truncateHistory, normalizePersistedData } from './core.js';

test('saved amount calculation', () => {
  assert.equal(calculateSavedAmount([{ amount: 10.5 }, { amount: 20.25 }, { amount: '5.25' }]), 36);
  assert.equal(calculateSavedAmount([]), 0);
  assert.equal(calculateSavedAmount([{ amount: -10 }, { amount: 'invalid' }]), 0);
});

test('zero savings => Not Started', () => {
  assert.equal(deriveStatus(0, 100), 'Not Started');
});

test('partial savings => In Progress', () => {
  assert.equal(deriveStatus(50, 100), 'In Progress');
});

test('>= target => Reached 🎉', () => {
  assert.equal(deriveStatus(100, 100), 'Reached 🎉');
  assert.equal(deriveStatus(150, 100), 'Reached 🎉');
});

test('overfunded visual progress capped at 100', () => {
  assert.equal(calculateProgressPercent(150, 100), 100);
  assert.equal(calculateProgressPercent(0, 100), 0);
  assert.equal(calculateProgressPercent(50, 100), 50);
  assert.equal(calculateProgressPercent(50, 0), 0);
});

test('invalid target rejected in validateJar', () => {
  assert.equal(validateJar({ name: 'Emergency', target: 0 }).valid, false);
  assert.equal(validateJar({ name: 'Emergency', target: -50 }).valid, false);
  assert.equal(validateJar({ name: 'Emergency', target: NaN }).valid, false);
  assert.equal(validateJar({ name: '', target: 100 }).valid, false);
  assert.equal(validateJar({ name: 'Vacation', target: 500 }).valid, true);
});

test('zero/negative/NaN deposit rejected in validateDeposit', () => {
  assert.equal(validateDeposit({ amount: 0 }).valid, false);
  assert.equal(validateDeposit({ amount: -20 }).valid, false);
  assert.equal(validateDeposit({ amount: 'abc' }).valid, false);
  assert.equal(validateDeposit({ amount: 50 }).valid, true);
});

test('malformed persisted data recovery/normalization', () => {
  assert.deepEqual(normalizePersistedData('{ malformed json'), { jars: [] });
  const normalized = normalizePersistedData({
    jars: [
      { id: '1', name: 'Valid Jar', target: 100, deposits: [{ id: 'd1', amount: 10 }] },
      { id: '2', name: '', target: 100 },
      { id: '3', name: 'No target', target: -10 },
      'not an object'
    ]
  });
  assert.equal(normalized.jars.length, 1);
  assert.equal(normalized.jars[0].name, 'Valid Jar');
  assert.equal(normalized.jars[0].deposits.length, 1);
});

test('deposit history ordering & truncation to 5 entries', () => {
  const deposits = [
    { id: '1', amount: 10, date: '2026-01-01' },
    { id: '2', amount: 20, date: '2026-03-01' },
    { id: '3', amount: 30, date: '2026-02-01' },
    { id: '4', amount: 40, date: '2026-05-01' },
    { id: '5', amount: 50, date: '2026-04-01' },
    { id: '6', amount: 60, date: '2026-06-01' }
  ];
  const truncated = truncateHistory(deposits, 5);
  assert.equal(truncated.length, 5);
  assert.equal(truncated[0].id, '6');
  assert.equal(truncated[1].id, '4');
  assert.equal(truncated[4].id, '3');
});
