import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import 'dotenv/config';
import { buildServer } from './server.ts';
import { prisma, pgPool } from './lib/prisma.ts';

describe('Phase 3 Integration (SSE + Transactional Live Replan on Rejection + Reset Demo)', () => {
  const app = buildServer();
  let baseUrl = '';
  let patientToken = '';
  let superAdminToken = '';
  let owner2Token = '';

  before(async () => {
    baseUrl = await app.listen({ port: 0, host: '127.0.0.1' });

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
    superAdminToken = await login('superadmin@mednivo.com');
    owner2Token = await login('owner.medplus@mednivo.com');

    // Start from a clean reset demo state
    const resetRes = await fetch(`${baseUrl}/admin/reset-demo`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${superAdminToken}` },
    });
    assert.equal(resetRes.status, 200);
  });

  after(async () => {
    // Leave demo in clean v1 state
    await fetch(`${baseUrl}/admin/reset-demo`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${superAdminToken}` },
    });
    await app.close();
    await prisma.$disconnect();
    await pgPool.end();
  });

  it('Enforces super_admin role on /admin/reset-demo and tenant isolation on /reject-item', async () => {
    const patientReset = await fetch(`${baseUrl}/admin/reset-demo`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${patientToken}` },
    });
    assert.equal(patientReset.status, 403);

    const wrongBranchReject = await fetch(`${baseUrl}/fulfilment/req_seed_001/reject-item`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${owner2Token}`,
      },
      body: JSON.stringify({
        pharmacyId: 'branch_01',
        productId: 'med_001',
        reason: 'Cross-tenant attempt',
      }),
    });
    assert.equal(wrongBranchReject.status, 403);
  });

  it('Rejecting an item atomically releases stock, creates Plan v2, logs AgentExecution, and pushes SSE plan_replanned', async () => {
    const getRes = await fetch(`${baseUrl}/fulfilment/req_seed_001`, {
      headers: { Authorization: `Bearer ${patientToken}` },
    });
    assert.equal(getRes.status, 200);
    const initial = await getRes.json();
    assert.equal(initial.activePlan.version, 1);

    const firstPlannedItem = initial.activePlan.items.find((i: any) => i.status === 'PLANNED' && i.pharmacyId && i.productId);
    assert.ok(firstPlannedItem, 'Expected at least one PLANNED item in Plan v1');

    // Open SSE stream before triggering rejection
    const sseAbort = new AbortController();
    const sseRes = await fetch(`${baseUrl}/events/patient/req_seed_001?token=${encodeURIComponent(patientToken)}`, {
      signal: sseAbort.signal,
    });
    assert.equal(sseRes.status, 200);
    assert.match(sseRes.headers.get('content-type') || '', /text\/event-stream/);

    const reader = sseRes.body!.getReader();
    const decoder = new TextDecoder();
    let sseBuffer = '';

    try {
      // Wait briefly for initial connected event
      const firstChunk = await reader.read();
      sseBuffer += decoder.decode(firstChunk.value, { stream: true });
      assert.match(sseBuffer, /event: connected/);

      // Trigger rejection from PharmaOS (super_admin / pharmacy)
      const rejectRes = await fetch(`${baseUrl}/fulfilment/req_seed_001/reject-item`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${superAdminToken}`,
        },
        body: JSON.stringify({
          pharmacyId: firstPlannedItem.pharmacyId,
          productId: firstPlannedItem.productId,
          reason: 'Out of stock at counter',
        }),
      });
      assert.equal(rejectRes.status, 200);
      const replanBody = await rejectRes.json();

      assert.equal(replanBody.previousVersion, 1);
      assert.equal(replanBody.plan.version, 2);
      assert.ok(replanBody.changeSummary.includes('Out of stock at counter'));
      assert.notEqual(replanBody.movedItem.toPharmacyId, firstPlannedItem.pharmacyId);

      // Read SSE until plan_replanned arrives
      const deadline = Date.now() + 4000;
      while (!sseBuffer.includes('event: plan_replanned') && Date.now() < deadline) {
        const next = await Promise.race([
          reader.read(),
          new Promise<never>((_, rej) => setTimeout(() => rej(new Error('SSE timeout')), 2000)),
        ]);
        if (next.done) break;
        sseBuffer += decoder.decode(next.value, { stream: true });
      }
      assert.match(sseBuffer, /event: plan_replanned/);
    } finally {
      sseAbort.abort();
      await reader.cancel().catch(() => {});
    }

    // Verify DB state: v1 SUPERSEDED, v2 ACTIVE, FollowThroughAgent execution logged
    const plans = await prisma.fulfilmentPlan.findMany({
      where: { requestId: 'req_seed_001' },
      orderBy: { version: 'asc' },
    });
    assert.equal(plans.length, 2);
    assert.equal(plans[0].status, 'SUPERSEDED');
    assert.equal(plans[1].status, 'ACTIVE');

    const agentRows = await prisma.agentExecution.findMany({
      where: { requestId: 'req_seed_001', agentName: 'FollowThroughAgent' },
    });
    assert.ok(agentRows.length >= 1);
    assert.equal(agentRows[0].status, 'COMPLETED');
  });
});
