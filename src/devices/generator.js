// -----------------------------------------------------------------------------
// Device type: GENERATOR. One Gladys device per Rehlko generator of the
// account, read-only, refreshed by polling the Rehlko cloud.
//
// The platform id is the numeric id the cloud gives the generator: it never
// changes, unlike its name (users rename it in the Rehlko app).
// -----------------------------------------------------------------------------

import {
  createLogger,
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_FEATURE_UNITS,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';

const logger = createLogger({ name: 'generator' });

export const DEVICE_TYPE = 'generator';

// Scene trigger keys, as declared in the manifest.
export const TRIGGERS = {
  STARTED: 'generator_started',
  STOPPED: 'generator_stopped',
  POWER_SOURCE_CHANGED: 'power_source_changed',
};

const C = DEVICE_FEATURE_CATEGORIES;
const T = DEVICE_FEATURE_TYPES;
const U = DEVICE_FEATURE_UNITS;

// Feature keys are stored by Gladys and used in dashboards: never rename them.
// `path` is where the value sits in the cloud answer (top level, or inside the
// `device` / `exercise` documents). Temperatures stay in °F as the cloud gives
// them: Gladys converts them to the unit of the user.
const NUMERIC = [
  {
    key: 'load_power',
    name: 'Generator load',
    path: ['generatorLoadW'],
    abs: true,
    category: C.ENERGY_PRODUCTION_SENSOR,
    type: T.ENERGY_PRODUCTION_SENSOR.POWER,
    unit: U.WATT,
    min: 0,
    max: 1_000_000,
  },
  {
    key: 'load_percent',
    name: 'Generator load percent',
    path: ['generatorLoadPercent'],
    abs: true,
    category: C.UNKNOWN,
    type: T.SENSOR.DECIMAL,
    unit: U.PERCENT,
    min: 0,
    max: 100,
  },
  {
    key: 'battery_voltage',
    name: 'Battery voltage',
    path: ['batteryVoltageV'],
    category: C.ENERGY_SENSOR,
    type: T.ENERGY_SENSOR.VOLTAGE,
    unit: U.VOLT,
    min: 0,
    max: 60,
  },
  {
    key: 'utility_voltage',
    name: 'Utility voltage',
    path: ['utilityVoltageV'],
    category: C.ENERGY_SENSOR,
    type: T.ENERGY_SENSOR.VOLTAGE,
    unit: U.VOLT,
    min: 0,
    max: 600,
  },
  {
    key: 'generator_voltage',
    name: 'Generator voltage',
    path: ['generatorVoltageAvgV'],
    category: C.ENERGY_SENSOR,
    type: T.ENERGY_SENSOR.VOLTAGE,
    unit: U.VOLT,
    min: 0,
    max: 600,
  },
  {
    key: 'engine_speed',
    name: 'Engine speed (rpm)',
    path: ['engineSpeedRpm'],
    category: C.SPEED_SENSOR,
    type: T.SPEED_SENSOR.INTEGER,
    min: 0,
    max: 10_000,
  },
  {
    key: 'engine_frequency',
    name: 'Engine frequency (Hz)',
    path: ['engineFrequencyHz'],
    category: C.UNKNOWN,
    type: T.SENSOR.DECIMAL,
    min: 0,
    max: 100,
  },
  {
    key: 'oil_pressure',
    name: 'Engine oil pressure',
    path: ['engineOilPressurePsi'],
    category: C.PRESSURE_SENSOR,
    type: T.SENSOR.DECIMAL,
    unit: U.PSI,
    min: 0,
    max: 200,
  },
  {
    key: 'coolant_temperature',
    name: 'Coolant temperature',
    path: ['engineCoolantTempF'],
    category: C.TEMPERATURE_SENSOR,
    type: T.SENSOR.DECIMAL,
    unit: U.FAHRENHEIT,
    min: -60,
    max: 500,
  },
  {
    key: 'lube_oil_temperature',
    name: 'Lube oil temperature',
    path: ['lubeOilTempF'],
    category: C.TEMPERATURE_SENSOR,
    type: T.SENSOR.DECIMAL,
    unit: U.FAHRENHEIT,
    min: -60,
    max: 500,
  },
  {
    key: 'controller_temperature',
    name: 'Controller temperature',
    path: ['controllerTempF'],
    category: C.TEMPERATURE_SENSOR,
    type: T.SENSOR.DECIMAL,
    unit: U.FAHRENHEIT,
    min: -60,
    max: 500,
  },
  {
    key: 'compartment_temperature',
    name: 'Engine compartment temperature',
    path: ['engineCompartmentTempF'],
    category: C.TEMPERATURE_SENSOR,
    type: T.SENSOR.DECIMAL,
    unit: U.FAHRENHEIT,
    min: -60,
    max: 500,
  },
  {
    key: 'total_operation_hours',
    name: 'Total operation hours',
    path: ['totalOperationHours'],
    category: C.DURATION,
    type: T.DURATION.DECIMAL,
    unit: U.HOURS,
    min: 0,
    max: 1_000_000,
  },
  {
    key: 'total_runtime_hours',
    name: 'Total runtime hours',
    path: ['device', 'totalRuntimeHours'],
    category: C.DURATION,
    type: T.DURATION.DECIMAL,
    unit: U.HOURS,
    min: 0,
    max: 1_000_000,
  },
  {
    key: 'runtime_since_maintenance',
    name: 'Runtime since last maintenance',
    path: ['runtimeSinceLastMaintenanceHours'],
    category: C.DURATION,
    type: T.DURATION.DECIMAL,
    unit: U.HOURS,
    min: 0,
    max: 1_000_000,
  },
];

const TEXT = [
  { key: 'status', name: 'Generator status', path: ['device', 'status'] },
  { key: 'engine_state', name: 'Engine state', path: ['engineState'] },
  { key: 'power_source', name: 'Power source', path: ['powerSource'] },
  { key: 'last_run', name: 'Last run', path: ['lastRanTimestamp'] },
  {
    key: 'last_maintenance',
    name: 'Last maintenance',
    path: ['device', 'lastMaintenanceTimestamp'],
  },
  {
    key: 'next_maintenance',
    name: 'Next maintenance',
    path: ['device', 'nextMaintenanceTimestamp'],
  },
  { key: 'next_exercise', name: 'Next exercise', path: ['exercise', 'nextStartTimestamp'] },
];

// Derived binary feature: handy in scenes and dashboards.
const RUNNING = 'running';

const readPath = (data, path) => path.reduce((node, key) => node?.[key], data);

/** The engine is producing power (or exercising) when the cloud says so. */
export function isRunning(engineState) {
  return /^(running|exercising)/i.test(String(engineState ?? ''));
}

export function externalIdsOf(gladys, generatorId) {
  return gladys.externalIds(DEVICE_TYPE, String(generatorId));
}

/** The generator id a Gladys device stands for (last segment of its external_id). */
export function generatorIdOf(device) {
  const id = String(device?.external_id ?? '').split(':');
  return id.length >= 4 && id[id.length - 2] === DEVICE_TYPE ? id[id.length - 1] : undefined;
}

const common = { read_only: true, has_feedback: false };

/**
 * The discovery payload of one generator.
 * @param {{ id: string, name: string }} generator
 */
export function buildDevice(gladys, generator) {
  const ids = externalIdsOf(gladys, generator.id);
  const features = [
    {
      ...common,
      name: 'Running',
      external_id: ids.feature(RUNNING),
      category: C.SWITCH,
      type: T.SWITCH.BINARY,
      min: 0,
      max: 1,
      keep_history: true,
    },
    ...NUMERIC.map(({ key, name, category, type, unit, min, max }) => ({
      ...common,
      name,
      external_id: ids.feature(key),
      category,
      type,
      ...(unit ? { unit } : {}),
      min,
      max,
      keep_history: true,
    })),
    ...TEXT.map(({ key, name }) => ({
      ...common,
      name,
      external_id: ids.feature(key),
      category: C.TEXT,
      type: T.TEXT.TEXT,
      min: 0,
      max: 0,
      keep_history: false,
    })),
  ];
  return {
    name: generator.name,
    external_id: ids.device,
    // The cloud refreshes slowly: the poller skips polls to honor the user's
    // interval (createPoller in ./index.js).
    should_poll: true,
    poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
    features,
  };
}

/**
 * The states to publish for one cloud answer. A value the cloud does not
 * report (generator model without the sensor) is simply skipped.
 */
export function buildStates(gladys, generatorId, data) {
  const ids = externalIdsOf(gladys, generatorId);
  const states = [];
  for (const { key, path, abs } of NUMERIC) {
    const raw = readPath(data, path);
    const value = raw === null || raw === undefined || raw === '' ? NaN : Number(raw);
    if (Number.isFinite(value)) {
      states.push({
        device_feature_external_id: ids.feature(key),
        state: abs ? Math.abs(value) : value,
      });
    }
  }
  for (const { key, path } of TEXT) {
    const value = readPath(data, path);
    if (typeof value === 'string' && value !== '') {
      states.push({ device_feature_external_id: ids.feature(key), text: value });
    }
  }
  if (typeof data.engineState === 'string') {
    states.push({
      device_feature_external_id: ids.feature(RUNNING),
      state: isRunning(data.engineState) ? 1 : 0,
    });
  }
  return states;
}

// What we last knew of each generator, to spot the changes worth a scene
// event and to feed the dashboard widget without calling the cloud again.
const known = new Map();

export function knownGenerators() {
  return [...known.entries()].map(([id, entry]) => ({ id, ...entry }));
}

export function forgetGenerators() {
  known.clear();
}

/** Remember the generator names found by a scan (used by the widget). */
export function rememberNames(generators) {
  for (const { id, name } of generators) {
    known.set(id, { ...known.get(id), name });
  }
}

/**
 * Read one generator, publish its states and fire the scene events of the
 * changes since the previous read. The very first read of a generator fires
 * nothing: there is no "before" to compare to.
 * @returns {Promise<{ engineState?: string, powerSource?: string, running: boolean }>}
 */
export async function refreshGenerator(gladys, client, generatorId) {
  const id = String(generatorId);
  const data = await client.getGenerator(id);
  const states = buildStates(gladys, id, data);
  if (states.length > 0) {
    await gladys.publishStates(states);
  }

  const engineState = typeof data.engineState === 'string' ? data.engineState : undefined;
  const powerSource = typeof data.powerSource === 'string' ? data.powerSource : undefined;
  const running = isRunning(engineState);
  const previous = known.get(id);
  const name = previous?.name ?? data.device?.name ?? `Generator ${id}`;
  known.set(id, { name, engineState, powerSource, running, readAt: Date.now() });

  if (previous?.readAt !== undefined) {
    const payload = {
      device: externalIdsOf(gladys, id).device,
      engine_state: engineState ?? '',
      power_source: powerSource ?? '',
    };
    const events = [];
    if (previous.running !== running) {
      events.push(running ? TRIGGERS.STARTED : TRIGGERS.STOPPED);
    }
    if (previous.powerSource !== powerSource && powerSource !== undefined) {
      events.push(TRIGGERS.POWER_SOURCE_CHANGED);
    }
    for (const key of events) {
      logger.info(`Scene event ${key} for generator ${id}`);
      await gladys.publishSceneEvent(key, payload);
    }
  }
  return { engineState, powerSource, running };
}
