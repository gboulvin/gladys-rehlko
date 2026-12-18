import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RehlkoClient, RehlkoError, clientFor } from '../src/rehlko.js';
import { mockRehlko } from './helpers/rehlko-fake.js';

test('lists the generators of every home', async (t) => {
  mockRehlko(t);
  const client = new RehlkoClient({ email: 'a@b.c', password: 'secret' });
  assert.deepEqual(await client.listGenerators(), [
    { id: '42', name: 'Garage generator', home: 'Home' },
  ]);
});

test('logs in once and reuses the token', async (t) => {
  const state = mockRehlko(t);
  const client = new RehlkoClient({ email: 'a@b.c', password: 'secret' });
  await client.getGenerator('42');
  await client.getGenerator('42');
  assert.equal(state.calls.filter((c) => c.url.includes('okta.com')).length, 1);
  const api = state.calls.find((c) => c.url.includes('/devices/42'));
  assert.equal(api.options.headers.authorization, 'bearer tok');
});

test('a refused password is a credentials error', async (t) => {
  mockRehlko(t);
  const client = new RehlkoClient({ email: 'a@b.c', password: 'wrong' });
  await assert.rejects(client.listGenerators(), (err) => {
    assert.ok(err instanceof RehlkoError);
    assert.equal(err.kind, 'credentials');
    assert.ok(!err.message.includes('wrong'), 'the password is never in an error');
    return true;
  });
});

test('an unreachable cloud is a communication error', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => {
    throw new Error('offline');
  });
  const client = new RehlkoClient({ email: 'a@b.c', password: 'p' });
  await assert.rejects(client.listGenerators(), (err) => err.kind === 'communication');
});

test('clientFor keeps the client until the credentials change', () => {
  const a = clientFor({ email: 'a@b.c', password: 'p' });
  assert.equal(clientFor({ email: 'a@b.c', password: 'p' }), a);
  assert.notEqual(clientFor({ email: 'a@b.c', password: 'other' }), a);
});
