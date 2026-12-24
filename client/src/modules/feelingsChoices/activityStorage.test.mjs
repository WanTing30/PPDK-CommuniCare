import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';

import {
  saveActivityAttempt,
  getPendingActivities,
  syncPendingActivities
} from './activityStorage.js';

// Create isolated test storage
const storage = new Map();
const network = { onLine: false };

Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: {
    getItem: key => storage.get(key) || null,
    setItem: (key, value) => storage.set(key, value)
  }
});

Object.defineProperty(globalThis, 'navigator', {
  configurable: true,
  value: network
});

globalThis.window = new EventTarget();

const student = { student_id: 99999 };

const answers = [
  { answer: 'Happy', correct: true },
  { answer: 'Sad', correct: false }
];

beforeEach(() => {
  storage.clear();
  network.onLine = false;

  globalThis.fetch = async () => {
    throw new Error('Mock network error');
  };
});

// Test 1
test('Save activity locally with correct score', () => {
  saveActivityAttempt(student, 'feelings', answers);

  const pending = getPendingActivities();

  assert.equal(pending.length, 1);
  assert.equal(pending[0].score, 1);
});

// Test 2
test('Keep activity records when offline', async () => {
  saveActivityAttempt(student, 'feelings', answers);

  await syncPendingActivities();

  assert.equal(getPendingActivities().length, 1);
});

// Test 3
test('Keep records when server is unavailable', async () => {
  saveActivityAttempt(student, 'feelings', answers);

  network.onLine = true;

  globalThis.fetch = async () => ({
    ok: false,
    status: 503
  });

  await syncPendingActivities();

  assert.equal(getPendingActivities().length, 1);
});

// Test 4
test('Remove records after successful synchronisation', async () => {
  saveActivityAttempt(student, 'feelings', answers);

  network.onLine = true;

  globalThis.fetch = async () => ({
    ok: true,
    status: 201
  });

  await syncPendingActivities();

  assert.equal(getPendingActivities().length, 0);
});

// Test 5
test('Choice activities do not have a score', () => {
  saveActivityAttempt(student, 'choices', answers);

  assert.equal(getPendingActivities()[0].score, null);
});