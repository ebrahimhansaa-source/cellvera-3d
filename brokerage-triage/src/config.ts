import dotenv from 'dotenv';

dotenv.config();

/**
 * Centralised, validated configuration.
 *
 * Everything the non-technical owner is allowed to change (spec §9) is read
 * from the environment here and nowhere else, so an admin can re-point the
 * system by editing env vars / the hosting dashboard with no code change.
 */

function str(name: string, fallback?: string): string {
  const v = process.env[name];
  if (v === undefined || v === '') {
    if (fallback !== undefined) return fallback;
    throw new Error(`Missing required env var: ${name}`);
  }
  return v;
}

function optional(name: string): string | undefined {
  const v = process.env[name];
  return v === undefined || v === '' ? undefined : v;
}

function num(name: string, fallback: number): number {
  const v = process.env[name];
  if (v === undefined || v === '') return fallback;
  const n = Number(v);
  if (Number.isNaN(n)) throw new Error(`Env var ${name} must be a number, got "${v}"`);
  return n;
}

function bool(name: string, fallback: boolean): boolean {
  const v = process.env[name];
  if (v === undefined || v === '') return fallback;
  return ['1', 'true', 'yes', 'on'].includes(v.toLowerCase());
}

function list(name: string, fallback: string[] = []): string[] {
  const v = process.env[name];
  if (v === undefined || v === '') return fallback;
  return v
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

export type Category =
  | 'policy_change'
  | 'new_claim'
  | 'claim_update'
  | 'quote_request'
  | 'general_query'
  | 'admin'
  | 'spam';

export type Priority = 'high' | 'normal' | 'low';

/** category -> priority, parsed from CATEGORY_PRIORITY. */
function parseCategoryPriority(): Record<Category, Priority> {
  const defaults: Record<Category, Priority> = {
    policy_change: 'high',
    new_claim: 'high',
    claim_update: 'high',
    quote_request: 'normal',
    general_query: 'normal',
    admin: 'low',
    spam: 'low',
  };
  for (const pair of list('CATEGORY_PRIORITY')) {
    const [cat, pri] = pair.split(':').map((s) => s.trim());
    if (cat in defaults && (pri === 'high' || pri === 'normal' || pri === 'low')) {
      defaults[cat as Category] = pri;
    }
  }
  return defaults;
}

export const config = {
  env: str('NODE_ENV', 'development'),
  port: num('PORT', 8080),
  publicBaseUrl: str('PUBLIC_BASE_URL', 'http://localhost:8080'),

  /**
   * DEV_MODE removes the hard dependency on Gmail / Anthropic / Postgres so the
   * pipeline and dashboard can be demonstrated locally. NEVER true in prod.
   */
  devMode: bool('DEV_MODE', true),

  database: {
    url: optional('DATABASE_URL'),
    ssl: bool('DATABASE_SSL', false),
  },

  anthropic: {
    apiKey: optional('ANTHROPIC_API_KEY'),
    model: str('CLASSIFIER_MODEL', 'claude-sonnet-4-6'),
  },

  gmail: {
    user: str('GMAIL_USER', 'triage@brokerage.example'),
    clientId: optional('GOOGLE_CLIENT_ID'),
    clientSecret: optional('GOOGLE_CLIENT_SECRET'),
    refreshToken: optional('GOOGLE_OAUTH_REFRESH_TOKEN'),
    pubsubTopic: str('GMAIL_PUBSUB_TOPIC', 'projects/your-gcp-project/topics/gmail-inbox'),
    pushToken: str('PUBSUB_PUSH_TOKEN', 'dev-push-token'),
  },

  dashboard: {
    googleClientId: optional('DASHBOARD_GOOGLE_CLIENT_ID'),
    allowedDomains: list('ALLOWED_DASHBOARD_DOMAINS', ['brokerage.example']),
    sessionSecret: str('SESSION_SECRET', 'dev-session-secret'),
  },

  // ── §9 owner-configurable knobs ───────────────────────────────────────────
  slaBusinessHours: num('SLA_BUSINESS_HOURS', 4),
  businessDayStart: num('BUSINESS_DAY_START', 9),
  businessDayEnd: num('BUSINESS_DAY_END', 17),
  confidenceThreshold: num('CONFIDENCE_THRESHOLD', 0.6),
  digestSendTime: str('DIGEST_SEND_TIME', '08:00'),
  reconcileAfterMinutes: num('RECONCILE_AFTER_MINUTES', 30),
  staffEmails: list('STAFF_EMAILS', []),
  categoryPriority: parseCategoryPriority(),

  alerts: {
    slackWebhookUrl: optional('SLACK_WEBHOOK_URL'),
    email: str('ALERT_EMAIL', 'ops@brokerage.example'),
  },
} as const;

/** Categories that are never silently dropped (spec §4). */
export const PROTECTED_CATEGORIES: Category[] = ['policy_change', 'new_claim'];

export function priorityForCategory(category: Category): Priority {
  return config.categoryPriority[category] ?? 'normal';
}

export function isProtected(category: Category): boolean {
  return PROTECTED_CATEGORIES.includes(category);
}
