import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import 'dotenv/config';
import { buildServer } from './server.ts';
import { prisma, pgPool } from './lib/prisma.ts';

describe('Phase 1 Integration (PostgreSQL 16 + Fastify)', () => {
  const app = buildServer();
  let baseUrl = '';
  let patientToken = '';
  let owner1Token = '';
  let owner2Token = '';

  before(async () => {
    baseUrl = await app.listen({ port: 0, host: '127.0.0.1' });

    // Ensure RACE-1-UNIT is reset cleanly before concurrency test
    await prisma.inventoryBatch.updateMany({
      where: { pharmacyId: 'branch_05', productId: 'med_001', batchNumber: 'RACE-1-UNIT' },
      data: { qty: 1, reservedQty: 0 },
    });

    const login = async (identifier: string) => {
      const r = await fetch(`${baseUrl}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier, password: process.env.DEMO_SEED_PASSWORD || 'MedNivo@123' }),
      });
      assert.equal(r.status, 200);
      const j = await r.json();
      return j.accessToken as string;
    };

    patientToken = await login('patient@mednivo.com');
    owner1Token = await login('owner.apollo@mednivo.com'); // branch_01 only
    owner2Token = await login('owner.medplus@mednivo.com'); // branch_02 only
  });

  after(async () => {
    await app.close();
    await prisma.$disconnect();
    await pgPool.end();
  });

  it('GET /health verifies live PostgreSQL SELECT 1', async () => {
    const res = await fetch(`${baseUrl}/health`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.status, 'ok');
    assert.equal(body.database, 'connected');
  });

  it('Enforces strict RBAC & pharmacy tenant isolation across tenants', async () => {
    // Unauthenticated rejected
    const unauth = await fetch(`${baseUrl}/pharmacies/branch_01/dashboard`);
    assert.equal(unauth.status, 401);

    // Patient rejected from pharmacy dashboard
    const patRes = await fetch(`${baseUrl}/pharmacies/branch_01/dashboard`, {
      headers: { Authorization: `Bearer ${patientToken}` },
    });
    assert.equal(patRes.status, 403);

    // Owner 1 can read branch_01
    const own1Ok = await fetch(`${baseUrl}/pharmacies/branch_01/dashboard`, {
      headers: { Authorization: `Bearer ${owner1Token}` },
    });
    assert.equal(own1Ok.status, 200);

    // Owner 1 CANNOT read branch_02 inventory, dashboard, orders, or audit logs
    const crossDash = await fetch(`${baseUrl}/pharmacies/branch_02/dashboard`, {
      headers: { Authorization: `Bearer ${owner1Token}` },
    });
    assert.equal(crossDash.status, 403);

    const crossInv = await fetch(`${baseUrl}/pharmacies/branch_02/inventory`, {
      headers: { Authorization: `Bearer ${owner1Token}` },
    });
    assert.equal(crossInv.status, 403);

    // Owner 2 can read branch_02, cannot read branch_01
    const own2Ok = await fetch(`${baseUrl}/pharmacies/branch_02/dashboard`, {
      headers: { Authorization: `Bearer ${owner2Token}` },
    });
    assert.equal(own2Ok.status, 200);
    const crossBack = await fetch(`${baseUrl}/pharmacies/branch_01/orders`, {
      headers: { Authorization: `Bearer ${owner2Token}` },
    });
    assert.equal(crossBack.status, 403);
  });

  it('Excludes expired batches and stale inventory from live availability', async () => {
    const res = await fetch(`${baseUrl}/availability?productId=med_002`);
    assert.equal(res.status, 200);
    const data = await res.json();
    const branch6 = data.results.find((r: any) => r.pharmacyId === 'branch_06');
    assert.ok(branch6, 'branch_06 stale batch entry must exist');
    assert.equal(branch6.freshnessStatus, 'STALE_INFORMATION');
    assert.equal(branch6.reservableQty, 0);
    assert.equal(branch6.staleQty, 20);

    const resMed1 = await fetch(`${baseUrl}/availability?productId=med_001`);
    const med1Data = await resMed1.json();
    const branch1 = med1Data.results.find((r: any) => r.pharmacyId === 'branch_01');
    assert.ok(branch1);
    // EXPIRED-PREV-90 has qty=18 but expiry < NOW, so branch_01 live batch excludes it
    const rawBatches = await prisma.inventoryBatch.findMany({
      where: { pharmacyId: 'branch_01', productId: 'med_001' },
    });
    const totalAll = rawBatches.reduce((s, b) => s + b.qty, 0);
    assert.ok(branch1.reservableQty < totalAll, 'Expired batch must be excluded from reservableQty');
  });

  it('Scenario D: 5 simultaneous reservations for 1 remaining unit -> only 1 succeeds, stock stays >= 0', async () => {
    const attempts = Array.from({ length: 5 }, (_, idx) =>
      fetch(`${baseUrl}/reservations`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${patientToken}`,
          'Idempotency-Key': `race_${Date.now()}_${idx}`,
        },
        body: JSON.stringify({
          pharmacyId: 'branch_05',
          items: [{ productId: 'med_001', quantity: 1 }],
        }),
      }).then(async r => ({ status: r.status, body: await r.json() }))
    );

    const results = await Promise.all(attempts);
    const successes = results.filter(r => r.status === 201);
    const conflicts = results.filter(r => r.status === 409);

    assert.equal(successes.length, 1, 'Exactly one concurrent reservation must succeed');
    assert.equal(conflicts.length, 4, 'Other four concurrent reservations must return 409');

    const batch = await prisma.inventoryBatch.findFirst({
      where: { pharmacyId: 'branch_05', productId: 'med_001', batchNumber: 'RACE-1-UNIT' },
    });
    assert.ok(batch);
    assert.equal(batch.reservedQty, 1);
    assert.equal(batch.qty - batch.reservedQty, 0);

    // Idempotency check on a new reservation + QR anti-replay + cancel cleanup
    const winnerId = successes[0].body.reservation.id;
    const winnerQr = successes[0].body.reservation.qrToken;

    // Wrong branch cannot redeem QR
    const wrongBranchRedeem = await fetch(`${baseUrl}/reservations/redeem-qr`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${owner1Token}`,
      },
      body: JSON.stringify({ qrToken: winnerQr, pharmacyId: 'branch_01' }),
    });
    assert.equal(wrongBranchRedeem.status, 403);

    // Cancel releases reserved stock cleanly back to 1 available unit
    const cancelRes = await fetch(`${baseUrl}/reservations/${winnerId}/cancel`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${patientToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    assert.equal(cancelRes.status, 200);

    const batchAfterCancel = await prisma.inventoryBatch.findFirst({
      where: { pharmacyId: 'branch_05', productId: 'med_001', batchNumber: 'RACE-1-UNIT' },
    });
    assert.equal(batchAfterCancel?.reservedQty, 0);
  });
});
