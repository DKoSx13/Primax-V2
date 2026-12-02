// Creates two repeatable terminals and Encargado fixture for a local DEMO only.
const { PrismaClient } = require('@prisma/client');
const { compare, hash } = require('bcryptjs');
const { assertLocalDatabase } = require('./database-safety.cjs');

async function main() {
  if (process.env.APP_MODE !== 'local' || process.env.PAYMENT_ENV !== 'demo' || process.env.DEMO_OPERATIONS_ENABLED !== 'true' || process.env.DATABASE_PURPOSE !== 'local-v12.1-demo')
    throw new Error('Operational demo seed requires the isolated local V12.1 DEMO profile');
  assertLocalDatabase();
  const email = String(process.env.DEMO_ENCARGADO_EMAIL || '').trim().toLowerCase();
  const password = String(process.env.DEMO_ENCARGADO_PASSWORD || '');
  if (!/^[^@\s]+@primax\.local$/.test(email) || password.length < 8 || Buffer.byteLength(password) > 72 || password.includes('REPLACE_'))
    throw new Error('Set a local @primax.local Encargado email and 8-72 byte demo password');
  const db = new PrismaClient();
  try {
    const station = await db.station.findUnique({ where: { code: 'PRIMAX-SUR' } });
    if (!station?.active) throw new Error('The local DEMO station PRIMAX-SUR must be provisioned by the base seed');
    const include = { adminControlAccount: true };
    let user = await db.user.findUnique({ where: { email }, include });
    if (user && (!user.active || !(await compare(password, user.passwordHash)) || !user.adminControlAccount))
      throw new Error('The existing Encargado does not match the expected active account; no changes made');
    if (!user) {
      user = await db.user.create({ include, data: {
        email, name: 'Encargado Primax DEMO', passwordHash: await hash(password, 12),
        adminControlAccount: { create: { role: 'ENCARGADO', status: 'APPROVED', emailVerifiedAt: new Date(), approvedAt: new Date() } },
      } });
    }
    const account = user.adminControlAccount;
    if (!await db.adminStationAssignment.findFirst({ where: { userId: user.id, stationId: station.id, endedAt: null } }))
      await db.adminStationAssignment.create({ data: { userId: user.id, accountId: account.id, stationId: station.id, reason: 'Asignación inicial local DEMO' } });
    for (const permission of ['ADMIN_CONTROL_ACCESS', 'ADMIN_DASHBOARD_VIEW', 'ADMIN_TERMINAL_VIEW', 'ADMIN_TERMINAL_MANAGE', 'ADMIN_INCIDENT_VIEW', 'ADMIN_INCIDENT_MANAGE']) {
      if (!await db.adminControlGrant.findFirst({ where: { userId: user.id, permission, revokedAt: null } }))
        await db.adminControlGrant.create({ data: { userId: user.id, permission, reason: 'Permiso local DEMO' } });
    }

    for (const [terminalCode, pumpCode] of [['PRIMAX-SUR-T01', '03'], ['PRIMAX-SUR-T02', '04']]) {
      const [pump, terminal] = await Promise.all([
        db.pump.upsert({ where: { stationId_code: { stationId: station.id, code: pumpCode } }, update: {}, create: { stationId: station.id, code: pumpCode, name: `Surtidor DEMO ${pumpCode}` } }),
        db.terminal.upsert({ where: { stationId_code: { stationId: station.id, code: terminalCode } }, update: {}, create: { stationId: station.id, code: terminalCode, operationalStatus: 'DISPONIBLE' } }),
      ]);
      const assignment = await db.terminalPumpAssignment.findFirst({ where: { stationId: station.id, terminalId: terminal.id, pumpId: pump.id, endedAt: null } });
      if (!assignment) await db.terminalPumpAssignment.create({ data: { stationId: station.id, terminalId: terminal.id, pumpId: pump.id } });
    }
    console.log('Local DEMO Encargado, station and terminal fixtures are ready.');
  } finally {
    await db.$disconnect();
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : 'Local operations seed failed');
  process.exitCode = 1;
});
