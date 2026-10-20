// Runs before any module loads, because the config files read process.env on import. Values already
// set are kept, so the integration global setup can supply the real database connection.
const TEST_ENV: Record<string, string> = {
  NODE_ENV: 'test',
  TZ: 'Asia/Jerusalem',
  PORT: '3050',
  HOST: 'audit-log',
  DB_HOST: 'localhost',
  DB_USER: 'test',
  DB_PASSWORD: 'test',
  DB_NAME: 'audit-log-test',
  BULL_DB_HOST: 'bull-db.invalid',
  BULL_DB_PORT: '6379',
};

for (const [name, value] of Object.entries(TEST_ENV)) {
  process.env[name] ??= value;
}
