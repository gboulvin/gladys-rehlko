// -----------------------------------------------------------------------------
// Dashboard widgets (manifest `widgets`): a declarative content the core
// renders with its own theme and translations.
//
// `generators` shows, for each generator read so far, its engine state and
// power source, plus a button to refresh them all now.
// -----------------------------------------------------------------------------

import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { knownGenerators } from './devices/generator.js';
import { refreshNow } from './devices/index.js';

const logger = createLogger({ name: 'widgets' });

export const GENERATORS_WIDGET = 'generators';
const ACTIONS = { REFRESH: 'refresh' };

const LABELS = {
  engine: { en: 'Engine', fr: 'Moteur', de: 'Motor', es: 'Motor' },
  source: {
    en: 'Power source',
    fr: "Source d'énergie",
    de: 'Energiequelle',
    es: 'Fuente de energía',
  },
};

// "<generator name> – <label>" in every language.
const labelFor = (name, label) =>
  Object.fromEntries(Object.entries(label).map(([lang, text]) => [lang, `${name} – ${text}`]));

export const WIDGETS = {
  [GENERATORS_WIDGET]: {
    async get() {
      logger.debug(`onWidgetGet <- ${GENERATORS_WIDGET}`);
      const generators = knownGenerators().filter((g) => g.readAt !== undefined);
      const components = [];
      if (generators.length === 0) {
        components.push({
          type: 'text',
          text: {
            en: 'No generator read yet. Check the account in the integration settings.',
            fr: "Aucun générateur lu pour l'instant. Vérifiez le compte dans la configuration.",
            de: 'Noch kein Generator gelesen. Prüfen Sie das Konto in den Einstellungen.',
            es: 'Ningún generador leído todavía. Compruebe la cuenta en la configuración.',
          },
        });
      }
      for (const generator of generators) {
        components.push({
          type: 'status',
          items: [
            {
              label: labelFor(generator.name, LABELS.engine),
              value: generator.engineState ?? '–',
              icon: 'zap',
              color: generator.running ? WIDGET_COLORS.SUCCESS : WIDGET_COLORS.NEUTRAL,
            },
            {
              label: labelFor(generator.name, LABELS.source),
              value: generator.powerSource ?? '–',
              icon: 'plug',
              color: WIDGET_COLORS.INFO,
            },
          ],
        });
      }
      components.push({
        type: 'button',
        label: {
          en: 'Refresh now',
          fr: 'Rafraîchir',
          de: 'Jetzt aktualisieren',
          es: 'Actualizar ahora',
        },
        icon: 'refresh-cw',
        style: 'secondary',
        action: { key: ACTIONS.REFRESH },
      });
      // The data changes at each poll: let the core ask again every few minutes.
      return { ttl_seconds: 300, components };
    },

    async action(gladys, { actionKey, config }) {
      logger.info(`onWidgetAction <- ${GENERATORS_WIDGET}.${actionKey}`);
      if (actionKey !== ACTIONS.REFRESH) {
        throw new Error(`Unknown widget action: ${actionKey}`);
      }
      const generators = knownGenerators();
      await Promise.all(generators.map((g) => refreshNow(gladys, config, g.id)));
      return {
        en: `${generators.length} generator(s) refreshed.`,
        fr: `${generators.length} générateur(s) rafraîchi(s).`,
        de: `${generators.length} Generator(en) aktualisiert.`,
        es: `${generators.length} generador(es) actualizado(s).`,
      };
    },
  },
};

/** Ask the core to re-pull every widget now instead of waiting for the TTL. */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
