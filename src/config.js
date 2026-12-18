// -----------------------------------------------------------------------------
// Integration configuration, filled in by the user from the `config_schema` of
// the manifest. The SDK fetches it (`gladys.getConfig()`) and notifies every
// change (`gladys.onConfigUpdated()`); this module gives it defaults and types
// so the rest of the code never deals with `undefined`.
// -----------------------------------------------------------------------------

// MUST stay consistent with the `default` values of the manifest. The account
// has no default: it is the user's own.
export const DEFAULT_CONFIG = {
  email: '',
  password: '',
  // Seconds between two reads of a generator. Gladys polls at most once a
  // minute: slower intervals are applied by skipping polls (see createPoller).
  // The Rehlko cloud refreshes a generator every few minutes at best.
  poll_frequency: 600,
};

/**
 * Merge the user config with the defaults.
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  const poll = Number(raw.poll_frequency ?? DEFAULT_CONFIG.poll_frequency);
  return {
    ...DEFAULT_CONFIG,
    ...raw,
    email: String(raw.email ?? DEFAULT_CONFIG.email).trim(),
    password: String(raw.password ?? DEFAULT_CONFIG.password),
    poll_frequency: Number.isFinite(poll) ? poll : DEFAULT_CONFIG.poll_frequency,
  };
}

/** True when the account fields are filled in. */
export function hasCredentials(config) {
  return Boolean(config.email && config.password);
}
