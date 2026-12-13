import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import 'dotenv/config';
import { buildServer } from './server.ts';
import { prisma, pgPool } from './lib/prisma.ts';

describe('Phase 4 Integration (7-Agent Orchestrator + Persistent Trace + SSE Stream)', () => {
  const app = buildServer();
  let baseUrl = '';
  let patientToken = '';
  let superAdminToken = '';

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

    await fetch(`${baseUrl}/admin/reset-demo`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${superAdminToken}` },
    });
  });

  after(async () => {
    await prisma.agentExecution.deleteMany({ where: { requestId: 'req_p4_redact_test' } });
    await fetch(`${baseUrl}/admin/reset-demo`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${superAdminToken}` },
    });
    await app.close();
    await prisma.$disconnect();
    await pgPool.end();
  });

  it('Executes all 7 agents in order, persists AgentExecution rows, and streams agent_step SSE events', async () => {
    const sseAbort = new AbortController();
    const sseRes = await fetch(`${baseUrl}/events/patient/req_seed_001?token=${encodeURIComponent(patientToken)}`, {
      signal: sseAbort.signal,
    });
    assert.equal(sseRes.status, 200);
    const reader = sseRes.body!.getReader();
    const decoder = new TextDecoder();
    let sseBuffer = '';

    try {
      const firstChunk = await reader.read();
      sseBuffer += decoder.decode(firstChunk.value, { stream: true });
      assert.match(sseBuffer, /event: connected/);

      const runRes = await fetch(`${baseUrl}/orchestrator/run`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${patientToken}`,
        },
        body: JSON.stringify({ requestId: 'req_seed_001' }),
      });
      assert.equal(runRes.status, 200);
      const runBody = await runRes.json();
      assert.equal(runBody.ok, true);
      assert.equal(runBody.trace.length, 7);

      const expectedAgents = [
        'PrescriptionAgent',
        'MedicineMatchingAgent',
        'ComplianceSafetyAgent',
        'AvailabilityAgent',
        'FulfilmentOptimizationAgent',
        'PharmacyCoordinationAgent',
        'FollowThroughAgent',
      ];
      assert.deepEqual(
        runBody.trace.map((s: any) => s.agentName),
        expectedAgents
      );
      for (const step of runBody.trace) {
        assert.equal(step.status, 'COMPLETED');
        assert.ok(step.durationMs >= 1);
      }

      const deadline = Date.now() + 3000;
      while (!sseBuffer.includes('FollowThroughAgent') && Date.now() < deadline) {
        const next = await Promise.race([
          reader.read(),
          new Promise<never>((_, rej) => setTimeout(() => rej(new Error('SSE timeout')), 1500)),
        ]);
        if (next.done) break;
        sseBuffer += decoder.decode(next.value, { stream: true });
      }
      assert.match(sseBuffer, /event: agent_step/);
      assert.match(sseBuffer, /FollowThroughAgent/);
    } finally {
      sseAbort.abort();
      await reader.cancel().catch(() => {});
    }

    const traceRes = await fetch(`${baseUrl}/orchestrator/trace/req_seed_001`, {
      headers: { Authorization: `Bearer ${patientToken}` },
    });
    assert.equal(traceRes.status, 200);
    const traceBody = await traceRes.json();
    assert.equal(traceBody.totalSteps, 7);
  });

  it('Records FAILED agent step with redacted input when Gemini OCR key is missing', async () => {
    const prevKey = process.env.GEMINI_API_KEY;
    delete process.env.GEMINI_API_KEY;
    try {
      const failRes = await fetch(`${baseUrl}/orchestrator/run`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${patientToken}`,
        },
        body: JSON.stringify({
          requestId: 'req_p4_redact_test',
          imageBase64: 'c29tZS1zZW5zaXRpdmUtcHJlc2NyaXB0aW9uLWltYWdl',
        }),
      });
      assert.equal(failRes.status, 503);

      const rows = await prisma.agentExecution.findMany({
        where: { requestId: 'req_p4_redact_test' },
      });
      assert.equal(rows.length, 1);
      assert.equal(rows[0].status, 'FAILED');
      assert.equal(rows[0].agentName, 'PrescriptionAgent');
      assert.equal((rows[0].input as any).hasImage, true);
      assert.equal((rows[0].input as any).imageBase64, undefined);
    } finally {
      if (prevKey !== undefined) process.env.GEMINI_API_KEY = prevKey;
    }
  });
});
