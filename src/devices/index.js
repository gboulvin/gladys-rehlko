// -----------------------------------------------------------------------------
// Device registry of the integration: the generators of the Rehlko account.
// The devices are not fixed: discovery asks the cloud which generators the
// account owns, the poller and the commands route back by external_id.
// -----------------------------------------------------------------------------

import { DEVICE_POLL_FREQUENCIES } from '@gladysassistant/integration-sdk';
import { clientFor } from '../rehlko.js';
import { hasCredentials } from '../config.js';
import {
  TRIGGERS,
  buildDevice,
  generatorIdOf,
  refreshGenerator,
  rememberNames,
} from './generator.js';

// Every scene trigger key the integration fires: each one must be declared in
// the manifest `scene_triggers` field, or the core answers 404 (see the tests).
export const SCENE_TRIGGER_KEYS = Object.values(TRIGGERS);

/**
 * Build the discovery payload: one device per generator of the account.
 * Resolves an empty list while the account is not configured.
 */
export async function buildDiscoveredDevices(gladys, config) {
  if (!hasCredentials(config)) {
    return [];
  }
  const generators = await clientFor(config).listGenerators();
  rememberNames(generators);
  return generators.map((generator) => buildDevice(gladys, generator));
}

// Gladys' poll ticks drift by a few milliseconds: a read due within the next
// half-minute runs now, so a 600 s interval does not slip to 660 s.
const POLL_TOLERANCE_MS = DEVICE_POLL_FREQUENCIES.EVERY_MINUTES / 2;

/**
 * Create the `onPoll` dispatcher: read the polled generator at the refresh
 * interval the user chose (`poll_frequency`, in seconds). Gladys polls once a
 * minute at most, so the slower interval is applied by skipping polls.
 * Resolves `true` when the generator was read, `false` when the poll was
 * skipped. A read that throws is retried at the next poll.
 */
export function createPoller() {
  const lastReads = new Map();
  return async function pollDevice(gladys, device, config) {
    const generatorId = generatorIdOf(device);
    if (generatorId === undefined || !hasCredentials(config)) {
      return false;
    }
    const now = Date.now();
    const lastRead = lastReads.get(generatorId);
    if (
      lastRead !== undefined &&
      now - lastRead < config.poll_frequency * 1000 - POLL_TOLERANCE_MS
    ) {
      return false;
    }
    await refreshGenerator(gladys, clientFor(config), generatorId);
    lastReads.set(generatorId, now);
    return true;
  };
}

/**
 * Read a generator now, whatever the refresh interval (scene action, widget
 * button). Resolves the summary of the read.
 */
export function refreshNow(gladys, config, generatorId) {
  return refreshGenerator(gladys, clientFor(config), generatorId);
}

/** Handler of the `test_connection` manifest action. */
export async function testConnection(gladys, config) {
  if (!hasCredentials(config)) {
    return {
      en: 'Fill in your Rehlko email and password first.',
      fr: "Renseignez d'abord l'email et le mot de passe Rehlko.",
      de: 'Geben Sie zuerst E-Mail und Passwort von Rehlko ein.',
      es: 'Introduzca primero el correo y la contraseña de Rehlko.',
    };
  }
  const generators = await clientFor(config).listGenerators();
  return {
    en: `Connected to Rehlko: ${generators.length} generator(s) found.`,
    fr: `Connecté à Rehlko : ${generators.length} générateur(s) trouvé(s).`,
    de: `Mit Rehlko verbunden: ${generators.length} Generator(en) gefunden.`,
    es: `Conectado a Rehlko: ${generators.length} generador(es) encontrado(s).`,
  };
}
