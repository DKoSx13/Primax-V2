// Compose initialization job, never a business runtime or a schema reset.
const fs = require('node:fs');
const crypto = require('node:crypto');
const { spawnSync } = require('node:child_process');
const assert = require('node:assert/strict');
const { Prisma, PrismaClient } = require('@prisma/client');
const { validateEnvironment } = require('../dist/src/config/environment');
const { assertLocalDatabase } = require('./database-safety.cjs');
const stateFile = '/state/bootstrap.json';
const digest = value => crypto.createHash('sha256').update(value).digest('hex');
async function main() {
  validateEnvironment(process.env);
  assertLocalDatabase();
  assert.equal(process.env.APP_MODE, 'local');
  assert.equal(process.env.PAYMENT_ENV, 'demo');
  assert.equal(process.env.DATABASE_PURPOSE, 'local-v12.1-demo');
  assert.notEqual(process.env.RESYNC_DEMO_PASSWORD, '1');
  assert(process.env.DATABASE_URL === process.env.DATABASE_URL_UNPOOLED, 'Bootstrap requires matching database URLs');
  const url = new URL(process.env.DATABASE_URL);
  assert.equal(url.hostname, 'postgres'); assert.equal(url.port, '5432');
  const owner = JSON.parse(fs.readFileSync('/state/.primax-astra-owner.json', 'utf8'));
  assert.equal(owner.project, process.env.COMPOSE_PROJECT_NAME);
  assert.equal(owner.kind, 'bootstrap');
  assert.equal(owner.purpose, 'primax-astra-original-synthetic-v1');
  const migrations = fs.readdirSync('prisma/migrations').filter(name => fs.existsSync('prisma/migrations/' + name + '/migration.sql')).sort();
  assert(migrations.length > 0, 'No packaged migrations');
  const sql = migrations.map(name => fs.readFileSync('prisma/migrations/' + name + '/migration.sql'));
  const prefixHash = count => digest(migrations.slice(0, count).map((name, i) => name + '\n' + sql[i]).join('\n'));
  const migrationHash = prefixHash(migrations.length);
  const configurationHash = digest(JSON.stringify(['DATABASE_URL', 'DEMO_PASSWORD', 'DEMO_CONTROL_ADMIN_EMAIL', 'DEMO_CONTROL_ADMIN_PASSWORD', 'DEMO_ENCARGADO_EMAIL', 'DEMO_ENCARGADO_PASSWORD'].map(key => [key, process.env[key]])));
  const expected = { project: owner.project, migrationHash, configurationHash };
  const db = new PrismaClient();
  try {
    const identity = await db.$queryRaw`SELECT current_database() AS db, current_user AS role`;
    assert.equal(identity[0].db, process.env.POSTGRES_DB);
    assert.equal(identity[0].role, process.env.POSTGRES_USER);
    const tables = await db.$queryRaw`SELECT tablename FROM pg_tables WHERE schemaname='public' ORDER BY tablename`;
    let state;
    if (fs.existsSync(stateFile)) {
      state = JSON.parse(fs.readFileSync(stateFile, 'utf8'));
      assert(state.project === owner.project && state.configurationHash === configurationHash, 'Bootstrap configuration drift');
      const count = state.migrations ?? migrations.length;
      assert(Number.isInteger(count) && count > 0 && count <= migrations.length && state.migrationHash === prefixHash(count), 'Historical migration drift');
      assert(['initializing', 'ready'].includes(state.phase));
    } else {
      assert.equal(tables.length, 0, 'Existing database without owned initialization state; migrations/seeds refused');
      state = { ...expected, phase: 'initializing' };
      fs.writeFileSync(stateFile, JSON.stringify(state) + '\n', { flag: 'wx', mode: 0o600 });
    }
    async function appliedCount() {
      const rows = await db.$queryRaw`SELECT migration_name, checksum, finished_at FROM "_prisma_migrations" WHERE rolled_back_at IS NULL ORDER BY migration_name`;
      rows.forEach((row, i) => {
        assert(row.finished_at && row.migration_name === migrations[i] && row.checksum === digest(sql[i]), 'Invalid migration ledger at ' + row.migration_name);
      });
      return rows.length;
    }
    const count = tables.some(row => row.tablename === '_prisma_migrations') ? await appliedCount() : 0;
    if (state.phase === 'ready') assert(count >= state.migrations, 'Previously applied migrations missing');
    const run = args => {
      const result = spawnSync(process.execPath, args, { stdio: 'inherit', env: process.env });
      assert.equal(result.status, 0, 'Initialization job failed: ' + args[0]);
    };
    if (count < migrations.length) run(['scripts/local-db-command.cjs', 'prisma', 'migrate', 'deploy']);
    assert.equal(await appliedCount(), migrations.length);
    if (state.phase === 'initializing') {
      for (const script of ['seed-local-demo', 'seed-control-admin', 'seed-local-operations']) run(['scripts/' + script + '.cjs']);
    }
    const schema = await db.$queryRaw`SELECT tablename FROM pg_tables WHERE schemaname='public' ORDER BY tablename`;
    const names = new Set(schema.map(row => row.tablename));
    for (const model of Prisma.dmmf.datamodel.models) {
      assert(names.has(model.dbName || model.name), 'Missing application table: ' + model.name);
    }
    const next = { ...expected, phase: 'ready', migrations: migrations.length, tables: schema.length };
    if (state.phase !== 'ready' || state.migrationHash !== migrationHash) {
      fs.writeFileSync(stateFile + '.tmp', JSON.stringify(next) + '\n', { mode: 0o600 });
      fs.renameSync(stateFile + '.tmp', stateFile);
    }
    console.log('Verified ' + migrations.length + ' migrations and found ' + schema.length + ' tables.');
  } finally { await db.$disconnect(); }
}
if (process.argv[2] === '--locked') {
  main().catch(error => { console.error(error.message); process.exitCode = 1; });
} else {
  // A kernel lock survives contention and is released even when the job is killed.
  const result = spawnSync('/usr/bin/flock', ['-w', '180', '/state/.bootstrap.lock', process.execPath, __filename, '--locked'], { stdio: 'inherit' });
  if (result.status !== 0) console.error('Bootstrap lock or initialization failed');
  process.exitCode = result.status ?? 1;
}
