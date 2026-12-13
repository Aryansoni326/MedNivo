import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import 'dotenv/config';
import { buildServer } from './server.ts';
import { prisma, pgPool } from './lib/prisma.ts';

describe('Phase 7 Integration (Tenant-Isolated Pharmacy AI Assistant)', () => {
  const app = buildServer();
  let baseUrl = '';
  let patientToken = '';
  let owner1Token = '';

  before(async () => {
    baseUrl = await app.listen({ port: 0, host: '127.0.0.1' });

    const login = async (identifier: string) => {
      const r = await fetch(`${baseUrl}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier, password: process.env.DEMO_SEED_PASSWORD || 'MedNivo@123' }),
      });
      assert.equal(r.status, 200);
      return (await r.json()).accessToken as string;
    };

    patientToken = await login('patient@mednivo.com');
    owner1Token = await login('owner.apollo@mednivo.com'); // branch_01 only
  });

  after(async () => {
    await app.close();
    await prisma.$disconnect();
    await pgPool.end();
  });

  it('Enforces strict tenant isolation on /pharmacies/:pharmacyId/assistant', async () => {
    const patRes = await fetch(`${baseUrl}/pharmacies/branch_01/assistant`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${patientToken}` },
      body: JSON.stringify({ question: 'What is my inventory value?' }),
    });
    assert.equal(patRes.status, 403);

    const crossTenantRes = await fetch(`${baseUrl}/pharmacies/branch_02/assistant`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${owner1Token}` },
      body: JSON.stringify({ question: 'What is my inventory value?' }),
    });
    assert.equal(crossTenantRes.status, 403);
  });

  it('Returns grounded DB answers with period + dataSource and honestly reports No data when empty', async () => {
    const valRes = await fetch(`${baseUrl}/pharmacies/branch_01/assistant`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${owner1Token}` },
      body: JSON.stringify({ question: 'What is my current inventory value?' }),
    });
    assert.equal(valRes.status, 200);
    const valBody = await valRes.json();
    assert.equal(valBody.ok, true);
    assert.equal(valBody.toolUsed, 'getInventoryValue');
    assert.equal(valBody.hasData, true);
    assert.match(valBody.answer, /Period:/);
    assert.match(valBody.answer, /pharmacy_id=branch_01/);

    const expRes = await fetch(`${baseUrl}/pharmacies/branch_01/assistant`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${owner1Token}` },
      body: JSON.stringify({ question: 'Which products are close to expiry?' }),
    });
    assert.equal(expRes.status, 200);
    const expBody = await expRes.json();
    assert.equal(expBody.toolUsed, 'getNearExpiryBatches');
    assert.match(expBody.answer, /Period:/);

    const salesRes = await fetch(`${baseUrl}/pharmacies/branch_01/assistant`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${owner1Token}` },
      body: JSON.stringify({ question: 'Which medicines sold the most this month?' }),
    });
    assert.equal(salesRes.status, 200);
    const salesBody = await salesRes.json();
    assert.equal(salesBody.toolUsed, 'getTopSellers');
    assert.match(salesBody.answer, /Period:/);
    if (!salesBody.hasData) {
      assert.match(salesBody.answer, /No data:/);
    }
  });
});
