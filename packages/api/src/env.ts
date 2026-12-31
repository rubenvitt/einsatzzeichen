/**
 * Was der Worker von Cloudflare bekommt. Die Typen sind bewusst schmal gehalten (nur, was der
 * Worker aufruft), statt `@cloudflare/workers-types` ins ganze Repository zu ziehen.
 */

export interface D1Result<T> {
  readonly results: T[];
}

export interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  first<T = Record<string, unknown>>(): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<D1Result<T>>;
  run(): Promise<unknown>;
}

export interface D1Database {
  prepare(sql: string): D1PreparedStatement;
  batch(statements: D1PreparedStatement[]): Promise<unknown[]>;
}

/** Bindung `ratelimits` aus wrangler.jsonc: zählt im Speicher je Standort, legt nichts ab. */
export interface RateLimiter {
  limit(options: { key: string }): Promise<{ success: boolean }>;
}

/** Bindung `analytics_engine_datasets`: Nutzungszahlen für Grafana, siehe usage.ts. */
export interface AnalyticsEngineDataset {
  writeDataPoint(point: { indexes?: string[]; blobs?: string[]; doubles?: number[] }): void;
}

export interface Env {
  readonly DB: D1Database;
  /** Adresse der Website mit der Kontoseite, z. B. `https://einsatzzeichen.rubeen.dev`. */
  readonly ACCOUNT_ORIGIN: string;
  /** Passkey-Domain (WebAuthn RP ID), der Host von ACCOUNT_ORIGIN. */
  readonly RP_ID: string;
  /** Geheimnis für Sitzungen und Anmelde-Herausforderungen (`wrangler secret put`). */
  readonly SESSION_SECRET: string;
  /** Geheimer Schlüssel für Cloudflare Turnstile (`wrangler secret put`). */
  readonly TURNSTILE_SECRET?: string;
  readonly REGISTER_LIMITER?: RateLimiter;
  readonly USAGE?: AnalyticsEngineDataset;
}
