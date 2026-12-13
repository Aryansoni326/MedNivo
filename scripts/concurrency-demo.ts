/**
 * One-command live concurrency proof for hackathon judges (Scenario D).
 * Fires 3 simultaneous reservation requests for a single 1-unit batch (RACE-1-UNIT).
 * Expected: exactly 1 succeeds (201 Created) and 2 fail cleanly (409 Conflict).
 *
 * Usage:
 *   pnpm --filter @mednivo/api exec tsx ../../scripts/concurrency-demo.ts
 *   $env:MEDNIVO_API_URL="https://mednivo-api.onrender.com"; pnpm --filter @mednivo/api exec tsx ../../scripts/concurrency-demo.ts
 */

const API_BASE = (process.env.MEDNIVO_API_URL || 'http://localhost:4000').replace(/\/+$/, '');
const DEMO_PASSWORD = process.env.DEMO_SEED_PASSWORD || 'MedNivo@123';

async function login(identifier: string): Promise<string> {
  const res = await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ identifier, password: DEMO_PASSWORD }),
  });
  if (!res.ok) {
    throw new Error(`Login failed for ${identifier}: ${res.status} ${await res.text()}`);
  }
  const json = (await res.json()) as { accessToken: string };
  return json.accessToken;
}

async function main() {
  console.log(`\n[MedNivo Concurrency Demo] Target API: ${API_BASE}`);

  const adminToken = await login('superadmin@mednivo.com');
  const patientToken = await login('patient@mednivo.com');

  console.log('1) Resetting demo state so RACE-1-UNIT at branch_05 has qty=1, reservedQty=0...');
  const resetRes = await fetch(`${API_BASE}/admin/reset-demo`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  if (!resetRes.ok) {
    throw new Error(`Reset demo failed: ${resetRes.status} ${await resetRes.text()}`);
  }

  console.log('2) Firing 3 simultaneous POST /reservations requests for 1 unit of med_001 at branch_05...');
  const fire = (n: number) =>
    fetch(`${API_BASE}/reservations`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${patientToken}`,
      },
      body: JSON.stringify({
        pharmacyId: 'branch_05',
        idempotencyKey: `judge_race_${Date.now()}_${n}`,
        items: [{ productId: 'med_001', quantity: 1 }],
      }),
    }).then(async r => ({ worker: n, status: r.status, body: await r.json() }));

  const results = await Promise.all([fire(1), fire(2), fire(3)]);
  for (const r of results) {
    console.log(
      `   - Request #${r.worker}: HTTP ${r.status}`,
      r.status === 201 ? `(RESERVED code=${r.body.reservationCode})` : `(${r.body.error || r.body.message})`
    );
  }

  const wins = results.filter(r => r.status === 201).length;
  const conflicts = results.filter(r => r.status === 409).length;
  console.log(`\nResult: ${wins} succeeded (201), ${conflicts} blocked safely (409).`);

  if (wins !== 1 || conflicts !== 2) {
    process.exitCode = 1;
    console.error('FAIL: Concurrency invariant violated!');
  } else {
    console.log('PASS: Atomic SELECT ... FOR UPDATE prevented double-allocation.\n');
  }
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
