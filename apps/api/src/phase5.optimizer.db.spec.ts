import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import 'dotenv/config';
import { buildServer } from './server.ts';
import { prisma, pgPool } from './lib/prisma.ts';
import { optimizeFulfilment, type OptimizableItem } from './lib/fulfilmentOptimizer.ts';
import { createInitialPlanAndReservations, rejectItemAndReplan } from './lib/replanService.ts';

describe('Phase 5 Deterministic Optimizer & Concurrency Suite (11 Cases against Real Postgres)', () => {
  const app = buildServer();
  let baseUrl = '';
  let patientToken = '';

  const origin = { lat: 23.0301, lng: 72.5481 };
  const futureDate = new Date(Date.now() + 180 * 24 * 60 * 60 * 1000);
  const staleDate = new Date(Date.now() - 90 * 60 * 1000); // 90 mins ago (> 30m default)

  const pIds = ['p5_ph_a', 'p5_ph_b', 'p5_ph_c'];
  const mIds = ['p5_med_1', 'p5_med_2', 'p5_med_3', 'p5_med_diff_str', 'p5_med_diff_form'];

  const makeItem = (id: string, productId: string | null, name: string, salt: string, strength: string, form: string): OptimizableItem => ({
    prescriptionItemId: id,
    matchedProductId: productId,
    medicineName: name,
    saltComposition: salt,
    strength,
    dosageForm: form,
    quantity: 1,
  });

  async function seedBatch(
    pharmacyId: string,
    productId: string,
    qty: number,
    price: number,
    updatedAt: Date = new Date()
  ) {
    const row = await prisma.inventoryBatch.create({
      data: {
        pharmacyId,
        productId,
        batchNumber: `P5-${pharmacyId}-${productId}-${Math.random().toString(36).slice(2, 6)}`,
        qty,
        reservedQty: 0,
        expiryDate: futureDate,
        purchasePriceInr: Number((price * 0.8).toFixed(2)),
        sellingPriceInr: price,
        updatedAt,
      },
    });
    // Explicitly stamp updatedAt via SQL because @updatedAt overrides create timestamps
    await prisma.$executeRaw`
      UPDATE "inventory_batches" SET "updated_at" = ${updatedAt} WHERE "id" = ${row.id}
    `;
    return row;
  }

  async function clearP5Batches() {
    await prisma.reservationItem.deleteMany({ where: { productId: { in: mIds } } });
    await prisma.reservation.deleteMany({ where: { pharmacyId: { in: pIds } } });
    await prisma.pharmacyItemResponse.deleteMany({ where: { pharmacyId: { in: pIds } } });
    await prisma.fulfilmentPlanItem.deleteMany({ where: { pharmacyId: { in: pIds } } });
    await prisma.fulfilmentPlan.deleteMany({ where: { requestId: 'p5_rx_req' } });
    await prisma.prescriptionItem.deleteMany({ where: { prescription: { requestId: 'p5_rx_req' } } });
    await prisma.prescription.deleteMany({ where: { requestId: 'p5_rx_req' } });
    await prisma.agentExecution.deleteMany({ where: { requestId: 'p5_rx_req' } });
    await prisma.inventoryBatch.deleteMany({ where: { pharmacyId: { in: pIds } } });
  }

  before(async () => {
    baseUrl = await app.listen({ port: 0, host: '127.0.0.1' });

    const r = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        identifier: 'patient@mednivo.com',
        password: process.env.DEMO_SEED_PASSWORD || 'MedNivo@123',
      }),
    });
    assert.equal(r.status, 200);
    patientToken = (await r.json()).accessToken;

    await clearP5Batches();

    // 3 synthetic pharmacies at distinct distances from origin (23.0301, 72.5481)
    await prisma.pharmacy.upsert({
      where: { id: 'p5_ph_a' },
      update: { lat: 23.031, lng: 72.549, isOpen: true },
      create: {
        id: 'p5_ph_a',
        legalName: 'P5 Pharmacy A',
        name: 'P5 Pharmacy A (Near)',
        branchName: 'Navrangpura',
        city: 'Ahmedabad',
        address: '101 Test Road',
        lat: 23.031,
        lng: 72.549,
        isOpen: true,
      },
    });
    await prisma.pharmacy.upsert({
      where: { id: 'p5_ph_b' },
      update: { lat: 23.05, lng: 72.56, isOpen: true },
      create: {
        id: 'p5_ph_b',
        legalName: 'P5 Pharmacy B',
        name: 'P5 Pharmacy B (Mid)',
        branchName: 'Satellite',
        city: 'Ahmedabad',
        address: '202 Test Road',
        lat: 23.05,
        lng: 72.56,
        isOpen: true,
      },
    });
    await prisma.pharmacy.upsert({
      where: { id: 'p5_ph_c' },
      update: { lat: 23.09, lng: 72.6, isOpen: true },
      create: {
        id: 'p5_ph_c',
        legalName: 'P5 Pharmacy C',
        name: 'P5 Pharmacy C (Far)',
        branchName: 'Bopal',
        city: 'Ahmedabad',
        address: '303 Test Road',
        lat: 23.09,
        lng: 72.6,
        isOpen: true,
      },
    });

    const prods = [
      { id: 'p5_med_1', name: 'P5 Amoxi', brandName: 'P5 Amoxi', genericName: 'Amoxicillin', saltComposition: 'Amoxicillin', strength: '500 mg', dosageForm: 'Capsule', mrpInr: 100, sellingPriceInr: 100 },
      { id: 'p5_med_2', name: 'P5 Para', brandName: 'P5 Para', genericName: 'Paracetamol', saltComposition: 'Paracetamol', strength: '650 mg', dosageForm: 'Tablet', mrpInr: 50, sellingPriceInr: 50 },
      { id: 'p5_med_3', name: 'P5 Panto', brandName: 'P5 Panto', genericName: 'Pantoprazole', saltComposition: 'Pantoprazole', strength: '40 mg', dosageForm: 'Tablet', mrpInr: 80, sellingPriceInr: 80 },
      { id: 'p5_med_diff_str', name: 'P5 Amoxi 250', brandName: 'P5 Amoxi', genericName: 'Amoxicillin', saltComposition: 'Amoxicillin', strength: '250 mg', dosageForm: 'Capsule', mrpInr: 60, sellingPriceInr: 60 },
      { id: 'p5_med_diff_form', name: 'P5 Para Syrup', brandName: 'P5 Para', genericName: 'Paracetamol', saltComposition: 'Paracetamol', strength: '650 mg', dosageForm: 'Syrup', mrpInr: 70, sellingPriceInr: 70 },
    ];
    for (const p of prods) {
      await prisma.product.upsert({
        where: { id: p.id },
        update: { ...p, packSize: '10 Units', manufacturer: 'TestLabs', category: 'Test', isArchived: false },
        create: { ...p, packSize: '10 Units', manufacturer: 'TestLabs', category: 'Test', isArchived: false },
      });
    }
  });

  after(async () => {
    await clearP5Batches();
    await prisma.product.deleteMany({ where: { id: { in: mIds } } });
    await prisma.pharmacy.deleteMany({ where: { id: { in: pIds } } });
    await app.close();
    await prisma.$disconnect();
    await pgPool.end();
  });

  it('1 one pharmacy full cover', async () => {
    await clearP5Batches();
    await seedBatch('p5_ph_a', 'p5_med_1', 10, 100);
    await seedBatch('p5_ph_a', 'p5_med_2', 10, 50);
    await seedBatch('p5_ph_b', 'p5_med_1', 10, 90); // cheaper on 1 item, but B doesn't cover both

    const items = [
      makeItem('i1', 'p5_med_1', 'P5 Amoxi', 'Amoxicillin', '500 mg', 'Capsule'),
      makeItem('i2', 'p5_med_2', 'P5 Para', 'Paracetamol', '650 mg', 'Tablet'),
    ];
    const res = await optimizeFulfilment(prisma, items, origin);
    assert.equal(res.coveredCount, 2);
    assert.equal(res.pharmacyCount, 1);
    assert.ok(res.items.every(i => i.pharmacyId === 'p5_ph_a'));
  });

  it('2 two-pharmacy split', async () => {
    await clearP5Batches();
    await seedBatch('p5_ph_a', 'p5_med_1', 10, 100);
    await seedBatch('p5_ph_b', 'p5_med_2', 10, 50);

    const items = [
      makeItem('i1', 'p5_med_1', 'P5 Amoxi', 'Amoxicillin', '500 mg', 'Capsule'),
      makeItem('i2', 'p5_med_2', 'P5 Para', 'Paracetamol', '650 mg', 'Tablet'),
    ];
    const res = await optimizeFulfilment(prisma, items, origin);
    assert.equal(res.coveredCount, 2);
    assert.equal(res.pharmacyCount, 2);
    assert.equal(res.items[0].pharmacyId, 'p5_ph_a');
    assert.equal(res.items[1].pharmacyId, 'p5_ph_b');
  });

  it('3 three-pharmacy vs two-pharmacy (prefer fewer)', async () => {
    await clearP5Batches();
    // 2-pharmacy solution: A covers (1,2), B covers (3)
    await seedBatch('p5_ph_a', 'p5_med_1', 10, 100);
    await seedBatch('p5_ph_a', 'p5_med_2', 10, 50);
    await seedBatch('p5_ph_b', 'p5_med_3', 10, 80);
    // 3-pharmacy cheaper individual options: C has med_2 cheaper, B has med_1 cheaper
    await seedBatch('p5_ph_b', 'p5_med_1', 10, 90);
    await seedBatch('p5_ph_c', 'p5_med_2', 10, 40);

    const items = [
      makeItem('i1', 'p5_med_1', 'P5 Amoxi', 'Amoxicillin', '500 mg', 'Capsule'),
      makeItem('i2', 'p5_med_2', 'P5 Para', 'Paracetamol', '650 mg', 'Tablet'),
      makeItem('i3', 'p5_med_3', 'P5 Panto', 'Pantoprazole', '40 mg', 'Tablet'),
    ];
    const res = await optimizeFulfilment(prisma, items, origin);
    assert.equal(res.coveredCount, 3);
    assert.equal(res.pharmacyCount, 2);
  });

  it('4 stale inventory excluded', async () => {
    await clearP5Batches();
    // Pharmacy A is stale (90 mins old), Pharmacy B is fresh
    await seedBatch('p5_ph_a', 'p5_med_1', 10, 50, staleDate);
    await seedBatch('p5_ph_b', 'p5_med_1', 10, 100, new Date());

    const items = [makeItem('i1', 'p5_med_1', 'P5 Amoxi', 'Amoxicillin', '500 mg', 'Capsule')];
    const res = await optimizeFulfilment(prisma, items, origin, new Set(), 30);
    assert.equal(res.coveredCount, 1);
    assert.equal(res.items[0].pharmacyId, 'p5_ph_b');
  });

  it('5 rejection replanning', async () => {
    await clearP5Batches();
    await seedBatch('p5_ph_a', 'p5_med_1', 5, 100);
    await seedBatch('p5_ph_b', 'p5_med_1', 5, 120);

    await prisma.prescription.create({
      data: {
        requestId: 'p5_rx_req',
        userId: 'user_patient_01',
        patientAlias: 'P5 Tester',
        status: 'EXTRACTED',
        patientLat: origin.lat,
        patientLng: origin.lng,
        items: {
          create: {
            rawText: 'P5 Amoxi 500 mg Capsule',
            matchedProductId: 'p5_med_1',
            medicineName: 'P5 Amoxi',
            saltComposition: 'Amoxicillin',
            strength: '500 mg',
            dosageForm: 'Capsule',
            quantity: 1,
          },
        },
      },
    });

    const p1 = await createInitialPlanAndReservations('p5_rx_req', 'user_patient_01');
    assert.equal(p1.plan.items[0].pharmacyId, 'p5_ph_a');

    const p2 = await rejectItemAndReplan({
      requestId: 'p5_rx_req',
      pharmacyId: 'p5_ph_a',
      productId: 'p5_med_1',
      reason: 'Stock damaged',
      actorUserId: 'user_super_admin_01',
    });
    assert.equal(p2.plan.version, 2);
    assert.equal(p2.movedItem.toPharmacyId, 'p5_ph_b');
  });

  it('6 unavailable item handled gracefully', async () => {
    await clearP5Batches();
    await seedBatch('p5_ph_a', 'p5_med_1', 10, 100);

    const items = [
      makeItem('i1', 'p5_med_1', 'P5 Amoxi', 'Amoxicillin', '500 mg', 'Capsule'),
      makeItem('i2', 'p5_med_2', 'P5 Para', 'Paracetamol', '650 mg', 'Tablet'),
    ];
    const res = await optimizeFulfilment(prisma, items, origin);
    assert.equal(res.coveredCount, 1);
    assert.equal(res.items[0].status, 'PLANNED');
    assert.equal(res.items[1].status, 'UNAVAILABLE');
    assert.equal(res.items[1].pharmacyId, null);
  });

  it('7 same name different strength must NOT match', async () => {
    await clearP5Batches();
    // Only 250 mg stocked; prescription asks for 500 mg (unmatched productId)
    await seedBatch('p5_ph_a', 'p5_med_diff_str', 10, 60);

    const items = [makeItem('i1', null, 'P5 Amoxi', 'Amoxicillin', '500 mg', 'Capsule')];
    const res = await optimizeFulfilment(prisma, items, origin);
    assert.equal(res.coveredCount, 0);
    assert.equal(res.items[0].status, 'UNAVAILABLE');
  });

  it('8 same salt different formulation must NOT match', async () => {
    await clearP5Batches();
    // Only Syrup stocked; prescription asks for Tablet (unmatched productId)
    await seedBatch('p5_ph_a', 'p5_med_diff_form', 10, 70);

    const items = [makeItem('i1', null, 'P5 Para', 'Paracetamol', '650 mg', 'Tablet')];
    const res = await optimizeFulfilment(prisma, items, origin);
    assert.equal(res.coveredCount, 0);
    assert.equal(res.items[0].status, 'UNAVAILABLE');
  });

  it('9 price tie-break', async () => {
    await clearP5Batches();
    // A is closer, B is cheaper -> equal coverage & pharmacyCount=1, so lowest price wins!
    await seedBatch('p5_ph_a', 'p5_med_1', 10, 120);
    await seedBatch('p5_ph_b', 'p5_med_1', 10, 85);

    const items = [makeItem('i1', 'p5_med_1', 'P5 Amoxi', 'Amoxicillin', '500 mg', 'Capsule')];
    const res = await optimizeFulfilment(prisma, items, origin);
    assert.equal(res.items[0].pharmacyId, 'p5_ph_b');
    assert.equal(res.totalPriceInr, 85);
  });

  it('10 distance tie-break', async () => {
    await clearP5Batches();
    // Equal price across C (far) and A (near) -> lowest distance wins!
    await seedBatch('p5_ph_c', 'p5_med_1', 10, 99);
    await seedBatch('p5_ph_a', 'p5_med_1', 10, 99);

    const items = [makeItem('i1', 'p5_med_1', 'P5 Amoxi', 'Amoxicillin', '500 mg', 'Capsule')];
    const res = await optimizeFulfilment(prisma, items, origin);
    assert.equal(res.items[0].pharmacyId, 'p5_ph_a');
  });

  it('11 reserved-unit race (simultaneous reservations for 1 unit -> exactly 1 succeeds, stock never negative)', async () => {
    await clearP5Batches();
    const batch = await seedBatch('p5_ph_a', 'p5_med_1', 1, 100);

    const fireReserve = (idx: number) =>
      fetch(`${baseUrl}/reservations`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${patientToken}`,
        },
        body: JSON.stringify({
          pharmacyId: 'p5_ph_a',
          idempotencyKey: `p5_race_${Date.now()}_${idx}`,
          items: [{ productId: 'p5_med_1', quantity: 1 }],
        }),
      });

    const responses = await Promise.all([fireReserve(1), fireReserve(2), fireReserve(3)]);
    const statuses = responses.map(r => r.status);
    assert.equal(statuses.filter(s => s === 201).length, 1);
    assert.equal(statuses.filter(s => s === 409).length, 2);

    const updated = await prisma.inventoryBatch.findUnique({ where: { id: batch.id } });
    assert.equal(updated?.qty, 1);
    assert.equal(updated?.reservedQty, 1);
  });
});
