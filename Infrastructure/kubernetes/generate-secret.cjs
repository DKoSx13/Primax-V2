// Run once inside the project's init image. Redirect output to a private file.
const { randomBytes } = require('node:crypto');
const { hashSync } = require('bcryptjs');
const token = () => randomBytes(32).toString('hex');
const postgres = token();
const redis = token();
const database = 'postgresql://astra_original:' + postgres + '@postgres:5432/primax_astra_original_local?schema=public';
const operator = token();
const values = {
  POSTGRES_PASSWORD: postgres, REDIS_PASSWORD: redis,
  DATABASE_URL: database, DATABASE_URL_UNPOOLED: database,
  KIOSK_REDIS_URL: 'redis://:' + redis + '@redis:6379/0',
  JWT_SECRET: token(), KIOSK_API_KEY: token(), KIOSK_GATEWAY_SECRET: token(),
  OCR_SERVICE_SECRET: token(), KIOSK_OPERATOR_PASSWORD_HASH: hashSync(operator, 12),
  DEMO_PASSWORD: token(), DEMO_CONTROL_ADMIN_PASSWORD: token(), DEMO_ENCARGADO_PASSWORD: token(),
};
console.log('# Local kiosk operator password: ' + operator);
for (const [key, value] of Object.entries(values)) console.log(key + '=' + value);
