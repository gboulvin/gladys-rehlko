import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEVICE_POLL_FREQUENCIES } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import {
  SCENE_TRIGGER_KEYS,
  buildDiscoveredDevices,
  createPoller,
  testConnection,
} from '../src/devices/index.js';
import { TRIGGERS, forgetGenerators, generatorIdOf, isRunning } from '../src/devices/generator.js';
import { normalizeConfig } from '../src/config.js';
import { mockRehlko } from './helpers/rehlko-fake.js';

const config = normalizeConfig({ email: 'a@b.c', password: 'secret' });

test('no account configured: nothing to discover', async () => {
  assert.deepEqual(await buildDiscoveredDevices(createFakeGladys(), normalizeConfig()), []);
});

test('Gladys accepts the discovery payload, one device per generator', async (t) => {
  mockRehlko(t);
  const gladys = createFakeGladys();
  const devices = await buildDiscoveredDevices(gladys, config);
  await gladys.publishDiscoveredDevices(devices);
  assert.equal(gladys.fake.discoveredDevices.length, 1);
  assert.equal(devices[0].name, 'Garage generator');
  assert.equal(devices[0].external_id, gladys.externalIds('generator', '42').device);
});

test('every feature carries the columns Gladys needs to create it', async (t) => {
  mockRehlko(t);
  const [device] = await buildDiscoveredDevices(createFakeGladys(), config);
  const ids = new Set();
  for (const feature of device.features) {
    assert.ok(feature.name, 'name');
    assert.ok(Number.isFinite(feature.min) && Number.isFinite(feature.max), feature.name);
    assert.ok(feature.min <= feature.max, feature.name);
    assert.equal(feature.read_only, true);
    assert.equal(typeof feature.has_feedback, 'boolean');
    ids.add(feature.external_id);
  }
  assert.equal(ids.size, device.features.length, 'feature ids are unique');
});

test('generatorIdOf routes an external_id back to the generator id', () => {
  const gladys = createFakeGladys();
  assert.equal(generatorIdOf({ external_id: gladys.externalIds('generator', '42').device }), '42');
  assert.equal(generatorIdOf({ external_id: 'does-not-exist' }), undefined);
  assert.equal(generatorIdOf({ external_id: gladys.externalIds('other', '42').device }), undefined);
});

test('a poll publishes numeric, text and running states', async (t) => {
  mockRehlko(t);
  forgetGenerators();
  const gladys = createFakeGladys();
  const pollDevice = createPoller();
  const device = { external_id: gladys.externalIds('generator', '42').device };
  assert.equal(await pollDevice(gladys, device, config), true);
  const feature = (key) => gladys.externalIds('generator', '42').feature(key);
  assert.equal(gladys.fake.lastState(feature('battery_voltage')), 13.4);
  assert.equal(gladys.fake.lastState(feature('load_power')), 4200, 'the load is an absolute value');
  assert.equal(
    gladys.fake.lastState(feature('total_runtime_hours')),
    98,
    'read in the device document',
  );
  assert.equal(gladys.fake.lastState(feature('running')), 1);
  const text = gladys.fake.states.find(
    (s) => s.device_feature_external_id === feature('power_source'),
  );
  assert.equal(text.text, 'Standby');
  assert.ok(
    !gladys.fake.states.some(
      (s) => s.device_feature_external_id === feature('lube_oil_temperature'),
    ),
    'a value the cloud does not report is not published',
  );
});

test('the poller reads a generator at the refresh interval of the config', async (t) => {
  t.mock.timers.enable({ apis: ['Date'] });
  mockRehlko(t);
  const gladys = createFakeGladys();
  const pollDevice = createPoller();
  const device = { external_id: gladys.externalIds('generator', '42').device };
  const everyFiveMinutes = normalizeConfig({ ...config, poll_frequency: 300 });
  assert.equal(await pollDevice(gladys, device, everyFiveMinutes), true);
  for (let minute = 1; minute < 5; minute += 1) {
    t.mock.timers.tick(DEVICE_POLL_FREQUENCIES.EVERY_MINUTES);
    assert.equal(await pollDevice(gladys, device, everyFiveMinutes), false, `skipped at ${minute}`);
  }
  t.mock.timers.tick(DEVICE_POLL_FREQUENCIES.EVERY_MINUTES - 50);
  assert.equal(await pollDevice(gladys, device, everyFiveMinutes), true);
});

test('the poller ignores foreign devices and unconfigured accounts', async () => {
  const gladys = createFakeGladys();
  const pollDevice = createPoller();
  assert.equal(await pollDevice(gladys, { external_id: 'nope' }, config), false);
  const device = { external_id: gladys.externalIds('generator', '42').device };
  assert.equal(await pollDevice(gladys, device, normalizeConfig()), false);
});

test('the poller retries a failed read at the next poll', async (t) => {
  t.mock.timers.enable({ apis: ['Date'] });
  const state = mockRehlko(t);
  const gladys = createFakeGladys();
  const pollDevice = createPoller();
  const device = { external_id: gladys.externalIds('generator', '42').device };
  state.generator = null;
  await assert.rejects(pollDevice(gladys, device, config));
  state.generator = { engineState: 'Stopped' };
  assert.equal(await pollDevice(gladys, device, config), true, 'not delayed by the failure');
});

test('scene events: start, stop and power source change, never on the first read', async (t) => {
  const state = mockRehlko(t, { generator: { engineState: 'Stopped', powerSource: 'Utility' } });
  forgetGenerators();
  const gladys = createFakeGladys();
  const device = { external_id: gladys.externalIds('generator', '42').device };
  const poll = (data) => {
    state.generator = data;
    return createPoller()(gladys, device, config);
  };
  await poll({ engineState: 'Stopped', powerSource: 'Utility' });
  assert.equal(gladys.fake.sceneEvents.length, 0, 'first read fires nothing');

  await poll({ engineState: 'Running', powerSource: 'Standby' });
  assert.deepEqual(
    gladys.fake.sceneEvents.map((e) => e.key),
    [TRIGGERS.STARTED, TRIGGERS.POWER_SOURCE_CHANGED],
  );
  assert.deepEqual(gladys.fake.sceneEvents[0].data, {
    device: device.external_id,
    engine_state: 'Running',
    power_source: 'Standby',
  });

  await poll({ engineState: 'Running', powerSource: 'Standby' });
  assert.equal(gladys.fake.sceneEvents.length, 2, 'no change, no event');

  await poll({ engineState: 'Stopped', powerSource: 'Standby' });
  assert.equal(gladys.fake.sceneEvents.at(-1).key, TRIGGERS.STOPPED);
});

test('every trigger key is a distinct string', () => {
  assert.equal(new Set(SCENE_TRIGGER_KEYS).size, 3);
});

test('isRunning understands the engine states', () => {
  assert.equal(isRunning('Running'), true);
  assert.equal(isRunning('Exercising'), true);
  assert.equal(isRunning('Stopped'), false);
  assert.equal(isRunning(undefined), false);
});

test('test_connection counts the generators, in four languages', async (t) => {
  mockRehlko(t);
  const message = await testConnection(createFakeGladys(), config);
  for (const lang of ['en', 'fr', 'de', 'es']) {
    assert.match(message[lang], /1/);
  }
  assert.match((await testConnection(createFakeGladys(), normalizeConfig())).en, /Fill in/);
});
