import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { TRIGGERS, forgetGenerators } from '../src/devices/generator.js';
import { normalizeConfig } from '../src/config.js';
import { mockRehlko } from './helpers/rehlko-fake.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);
const config = normalizeConfig({ email: 'a@b.c', password: 'secret' });
const keysOf = (list) => (list ?? []).map((entry) => entry.key);

test('refresh_generator reads the generator and returns the declared outputs', async (t) => {
  mockRehlko(t);
  forgetGenerators();
  const gladys = createFakeGladys();
  const outputs = await SCENE_ACTIONS.refresh_generator(gladys, {
    fields: { device: gladys.externalIds('generator', '42').device },
    config,
  });
  assert.deepEqual(outputs, {
    refreshed: true,
    running: true,
    engine_state: 'Running',
    power_source: 'Standby',
  });
  const declared = keysOf(
    manifest.scene_actions.find((a) => a.key === 'refresh_generator').outputs,
  );
  for (const key of Object.keys(outputs)) {
    assert.ok(declared.includes(key), `output "${key}" is not declared`);
  }
  assert.ok(gladys.fake.states.length > 0, 'the states are published too');
});

test('refresh_generator fails for a device that is not a generator', async () => {
  await assert.rejects(
    SCENE_ACTIONS.refresh_generator(createFakeGladys(), { fields: { device: 'nope' }, config }),
    /Not a Rehlko generator/,
  );
});

test('trigger data only carries keys the triggers declare', () => {
  for (const key of Object.values(TRIGGERS)) {
    const trigger = manifest.scene_triggers.find((entry) => entry.key === key);
    assert.ok(trigger, `${key} is declared`);
    const declared = [...keysOf(trigger.fields), ...keysOf(trigger.variables)];
    for (const field of ['device', 'engine_state', 'power_source']) {
      assert.ok(declared.includes(field), `${key} declares ${field}`);
    }
  }
});
