// -----------------------------------------------------------------------------
// Entry point of the Gladys external integration.
//
// Role of this file: wire the SDK to the device catalog (src/devices/). It holds
// NO hardware logic: all the control "work" lives in the device modules. This
// file only:
//   1. instantiates the SDK (connection, auth, reconnection: handled for you);
//   2. registers the event handlers BEFORE connect();
//   3. connects and publishes the discovered devices.
//
// Environment variables provided by the Gladys supervisor to the container:
//   - GLADYS_HOST_API_URL         (host API URL)
//   - GLADYS_INTEGRATION_TOKEN    (integration-scoped JWT)
//   - GLADYS_INTEGRATION_SELECTOR (integration identifier)
// The SDK reads them automatically: `new GladysIntegration()` is enough.
// -----------------------------------------------------------------------------

import { GladysIntegration, logger } from '@gladysassistant/integration-sdk';
import { hasCredentials, normalizeConfig } from './src/config.js';
import { buildDiscoveredDevices, createPoller, testConnection } from './src/devices/index.js';
import { RehlkoError } from './src/rehlko.js';
import { SCENE_ACTIONS } from './src/scenes.js';
import { WIDGETS, refreshWidgets } from './src/widgets.js';

const gladys = new GladysIntegration();

// Current configuration (hot-reloaded via onConfigUpdated).
let config = normalizeConfig();

// Publish the generators of the account. A cloud failure must not crash the
// integration: it is reported in the connection status instead.
async function publishDevices() {
  const devices = await buildDiscoveredDevices(gladys, config);
  await gladys.publishDiscoveredDevices(devices);
  return devices.length;
}

async function reportStatus() {
  if (!hasCredentials(config)) {
    await gladys.setConnectionStatus(false, {
      en: 'Enter your Rehlko email and password.',
      fr: 'Saisissez votre email et mot de passe Rehlko.',
      de: 'Geben Sie Ihre Rehlko-E-Mail und Ihr Passwort ein.',
      es: 'Introduzca su correo y contraseña de Rehlko.',
    });
    return;
  }
  try {
    await publishDevices();
    await gladys.setConnectionStatus(true);
  } catch (err) {
    logger.error('Rehlko cloud unavailable:', err.message);
    const badLogin = err instanceof RehlkoError && err.kind === 'credentials';
    await gladys.setConnectionStatus(
      false,
      badLogin
        ? {
            en: 'Rehlko refused the email or password.',
            fr: "Rehlko a refusé l'email ou le mot de passe.",
            de: 'Rehlko hat E-Mail oder Passwort abgelehnt.',
            es: 'Rehlko rechazó el correo o la contraseña.',
          }
        : {
            en: 'The Rehlko cloud is unreachable, retrying later.',
            fr: 'Le cloud Rehlko est injoignable, nouvelle tentative plus tard.',
            de: 'Die Rehlko-Cloud ist nicht erreichbar, später erneut versucht.',
            es: 'La nube de Rehlko no responde, se reintentará más tarde.',
          },
    );
  }
}

// --- Discovery: Gladys asks for the list of devices --------------------------
gladys.onScanRequest(async () => {
  logger.info('onScanRequest -> publishing discovered generators');
  await publishDevices();
});

// --- Polling: Gladys asks to refresh a device --------------------------------
// Gladys polls once a minute; the poller reads at the interval the user chose.
const pollDevice = createPoller();
gladys.onPoll(async (device) => {
  if (!(await pollDevice(gladys, device, config))) {
    logger.debug(`onPoll skipped (not due) for ${device.external_id}`);
  }
});

// The generators are read-only: no onSetValue handler.

// --- Manifest actions: buttons in the Configuration screen -------------------
gladys.onAction('test_connection', () => testConnection(gladys, config));

// --- Scene actions -----------------------------------------------------------
// Scene TRIGGERS need no handler: the poll fires them (src/devices/generator.js).
for (const [actionKey, handler] of Object.entries(SCENE_ACTIONS)) {
  gladys.onSceneAction(actionKey, (fields) => handler(gladys, { fields, config }));
}

// --- Dashboard widgets -------------------------------------------------------
for (const [widgetKey, widget] of Object.entries(WIDGETS)) {
  gladys.onWidgetGet(widgetKey, (request) => widget.get(gladys, { ...request, config }));
  if (typeof widget.action === 'function') {
    gladys.onWidgetAction(widgetKey, (actionKey, params, { settings }) =>
      widget.action(gladys, { actionKey, params, settings, config }),
    );
  }
}

// --- Configuration updated by the user ---------------------------------------
gladys.onConfigUpdated(async (newConfig) => {
  logger.info('onConfigUpdated -> new configuration received');
  config = normalizeConfig(newConfig);
  await reportStatus();
  refreshWidgets(gladys);
});

// --- Connection lifecycle ----------------------------------------------------
gladys.on('connected', async () => {
  try {
    config = normalizeConfig(await gladys.getConfig());
    await reportStatus();
    refreshWidgets(gladys);
  } catch (err) {
    logger.error('Post-connection initialization failed', err);
    await gladys
      .setConnectionStatus(false, {
        en: 'Initialization failed, check the integration logs.',
        fr: "L'initialisation a échoué, consultez les logs de l'intégration.",
        de: 'Initialisierung fehlgeschlagen, prüfen Sie die Logs der Integration.',
        es: 'Falló la inicialización, consulte los registros de la integración.',
      })
      .catch(() => {});
  }
});

// --- Graceful shutdown -------------------------------------------------------
gladys.handleShutdown((signal) => {
  logger.info(`Received ${signal} -> graceful shutdown`);
});

// --- Startup -----------------------------------------------------------------
logger.info('Starting the Rehlko integration...');
gladys.connect().catch((err) => {
  logger.error('Initial connection failed', err);
  process.exit(1);
});
