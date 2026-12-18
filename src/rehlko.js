// -----------------------------------------------------------------------------
// Client of the Rehlko (formerly Kohler) cloud, the one the Rehlko Home mobile
// app and the Home Assistant integration use (library `aiokem`).
//
//   - login:  OAuth2 "password" grant on the Okta server of Kohler, then a
//             refresh token to renew the access token without the password;
//   - data:   REST API `api.hems.rehlko.com/kem/api/v3`, bearer token plus the
//             public `apikey` header of the mobile app.
//
// The client is read-only: it never sends a command to a generator. Tokens and
// the password live in memory only and are never logged.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';

const logger = createLogger({ name: 'rehlko' });

const AUTH_URL = 'https://kohler-homeenergy.okta.com/oauth2/default/v1/token';
const API_BASE = 'https://api.hems.rehlko.com';
// Public identifiers embedded in the official mobile app, not user secrets.
const CLIENT_KEY =
  'MG9hMXFpY3BkYWdLaXdFekYxZDg6d3Raa1FwNlY1T09vMW9OcjhlSFJHTnFBWEY3azZJaXhtWGhINHZjcnU2TWwxSnRLUE5obXdsMEN1MGlnQkVIRg==';
const API_KEY = 'pgH7QzFHJx4w46fI~5Uzi4RvtTwlEXp';
const SCOPE = 'openid profile offline_access email';
const TIMEOUT_MS = 20_000;
// Renew the token a little before it really expires.
const EXPIRY_MARGIN_MS = 30_000;

export class RehlkoError extends Error {
  /** @param {'credentials'|'communication'} kind */
  constructor(message, kind) {
    super(message);
    this.name = 'RehlkoError';
    this.kind = kind;
  }
}

export class RehlkoClient {
  constructor({ email, password }) {
    this.email = email;
    this.password = password;
    this.token = null;
    this.refreshToken = null;
    this.expiresAt = 0;
    // One login at a time, however many generators poll together.
    this.pendingLogin = null;
  }

  async tokenRequest(form) {
    let response;
    try {
      response = await fetch(AUTH_URL, {
        method: 'POST',
        headers: {
          accept: 'application/json',
          authorization: `Basic ${CLIENT_KEY}`,
          'content-type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({ ...form, scope: SCOPE }),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
    } catch (err) {
      throw new RehlkoError(`Rehlko login unreachable: ${err.message}`, 'communication');
    }
    const body = await response.json().catch(() => ({}));
    if (response.status === 400 || response.status === 401) {
      throw new RehlkoError(
        `Invalid credentials: ${body.error_description ?? 'unknown'}`,
        'credentials',
      );
    }
    if (!response.ok || !body.access_token) {
      throw new RehlkoError(`Rehlko login failed (HTTP ${response.status})`, 'communication');
    }
    this.token = body.access_token;
    this.refreshToken = body.refresh_token ?? this.refreshToken;
    this.expiresAt = Date.now() + Number(body.expires_in ?? 3600) * 1000;
  }

  async login() {
    if (!this.email || !this.password) {
      throw new RehlkoError('Email and password are required', 'credentials');
    }
    this.pendingLogin ??= (async () => {
      try {
        if (this.refreshToken) {
          try {
            await this.tokenRequest({
              grant_type: 'refresh_token',
              refresh_token: this.refreshToken,
            });
            return;
          } catch (err) {
            logger.debug('Refresh token refused, logging in again:', err.message);
            this.refreshToken = null;
          }
        }
        await this.tokenRequest({
          grant_type: 'password',
          username: this.email,
          password: this.password,
        });
      } finally {
        this.pendingLogin = null;
      }
    })();
    return this.pendingLogin;
  }

  async get(path, retried = false) {
    if (!this.token || Date.now() >= this.expiresAt - EXPIRY_MARGIN_MS) {
      await this.login();
    }
    let response;
    try {
      response = await fetch(`${API_BASE}${path}`, {
        headers: { apikey: API_KEY, authorization: `bearer ${this.token}` },
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
    } catch (err) {
      throw new RehlkoError(`Rehlko API unreachable: ${err.message}`, 'communication');
    }
    if (response.status === 401 && !retried) {
      this.token = null;
      return this.get(path, true);
    }
    if (response.status === 401) {
      throw new RehlkoError('Rehlko API refused the token', 'credentials');
    }
    if (!response.ok) {
      throw new RehlkoError(`Rehlko API HTTP ${response.status} on ${path}`, 'communication');
    }
    return response.json();
  }

  /** Every generator of the account: `[{ id, name, home }]`. */
  async listGenerators() {
    const homes = await this.get('/kem/api/v3/homeowner/homes');
    if (!Array.isArray(homes)) {
      throw new RehlkoError('Unexpected homes answer', 'communication');
    }
    return homes.flatMap((home) =>
      (home.devices ?? [])
        .filter((device) => device.id !== undefined && device.id !== null)
        .map((device) => ({
          id: String(device.id),
          name: device.name || device.displayName || `Generator ${device.id}`,
          home: home.name ?? '',
        })),
    );
  }

  /** Live data of one generator (top level, plus the `device` and `exercise` documents). */
  async getGenerator(id) {
    const data = await this.get(`/kem/api/v3/devices/${encodeURIComponent(id)}`);
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      throw new RehlkoError('Unexpected generator answer', 'communication');
    }
    return data;
  }
}

let shared = null;

/**
 * The client of the current credentials, kept between calls so the tokens are
 * reused; a new one as soon as the email or the password changes.
 */
export function clientFor(config) {
  if (!shared || shared.email !== config.email || shared.password !== config.password) {
    shared = new RehlkoClient({ email: config.email, password: config.password });
  }
  return shared;
}
