// A fake of the Rehlko cloud for the tests: never touches the network.

export const GENERATOR_DATA = {
  engineState: 'Running',
  powerSource: 'Standby',
  engineSpeedRpm: 3600,
  engineOilPressurePsi: 52.5,
  engineCoolantTempF: 190,
  batteryVoltageV: 13.4,
  utilityVoltageV: 0,
  generatorVoltageAvgV: 240,
  generatorLoadW: -4200,
  generatorLoadPercent: -35,
  totalOperationHours: 120.5,
  lastRanTimestamp: '2026-12-18T10:00:00+00:00',
  device: { status: 'Active', totalRuntimeHours: 98, nextMaintenanceTimestamp: null },
  exercise: { nextStartTimestamp: '2026-12-25T09:00:00+00:00' },
};

/**
 * Replace `fetch` with a fake Rehlko cloud. `state.generator` can be edited
 * between two polls; `state.calls` records the requests.
 */
export function mockRehlko(t, state = {}) {
  state.generator ??= { ...GENERATOR_DATA };
  state.calls = [];
  state.password ??= 'secret';
  t.mock.method(globalThis, 'fetch', async (url, options = {}) => {
    state.calls.push({ url: String(url), options });
    const json = (status, body) => ({ ok: status < 400, status, json: async () => body });
    if (String(url).includes('okta.com')) {
      const form = options.body;
      if (form.get('grant_type') === 'password' && form.get('password') !== state.password) {
        return json(400, { error_description: 'bad credentials' });
      }
      return json(200, { access_token: 'tok', refresh_token: 'ref', expires_in: 3600 });
    }
    if (String(url).endsWith('/homeowner/homes')) {
      return json(200, [{ name: 'Home', devices: [{ id: 42, name: 'Garage generator' }] }]);
    }
    if (String(url).endsWith('/devices/42')) {
      return json(200, state.generator);
    }
    return json(404, {});
  });
  return state;
}
