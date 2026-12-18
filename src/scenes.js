// -----------------------------------------------------------------------------
// Scene actions (manifest `scene_actions`). Scene TRIGGERS are the other
// direction: they are fired by src/devices/generator.js when a poll sees a
// change.
//
// Rules: `fields` arrive resolved by the core; resolve an object of the
// declared scalar `outputs`; throwing fails THIS action only. Never fire a
// scene event as a consequence of a received action: a scene bound to that
// event would loop through the integration.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { generatorIdOf } from './devices/generator.js';
import { refreshNow } from './devices/index.js';

const logger = createLogger({ name: 'scenes' });

export const SCENE_ACTIONS = {
  // Read a generator right now, without waiting for the refresh interval.
  async refresh_generator(gladys, { fields, config }) {
    logger.info(`Scene action refresh_generator <- ${fields.device}`);
    const generatorId = generatorIdOf({ external_id: fields.device });
    if (generatorId === undefined) {
      throw new Error(`Not a Rehlko generator: ${fields.device}`);
    }
    const { engineState, powerSource, running } = await refreshNow(gladys, config, generatorId);
    return {
      refreshed: true,
      running,
      engine_state: engineState ?? '',
      power_source: powerSource ?? '',
    };
  },
};
