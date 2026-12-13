import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { MEDICINE_CATALOGUE, SEEDED_BRANCHES, SEEDED_PHARMACIES } from '@mednivo/types';
import { prisma } from '../src/lib/prisma.ts';

async function main() {
  const defaultPass = process.env.DEMO_SEED_PASSWORD || 'MedNivo@123';
  const passwordHash = await bcrypt.hash(defaultPass, 10);

  // 1. Seed Pharmacies (branches in Ahmedabad & nearby cities)
  const pharmacyById = new Map(SEEDED_PHARMACIES.map(p => [p.id, p]));
  for (const branch of SEEDED_BRANCHES) {
    const parent = pharmacyById.get(branch.pharmacyId);
    await prisma.pharmacy.upsert({
      where: { id: branch.id },
      update: {
        legalName: parent?.legalName || branch.branchName,
        name: parent?.tradeName || branch.branchName,
        branchName: branch.branchName,
        city: branch.city,
        address: `${branch.addressLine1}, ${branch.locality}, ${branch.city} - ${branch.pincode}`,
        lat: branch.latitude,
        lng: branch.longitude,
        googleRating: parent?.rating ?? 4.7,
        googleReviewsCount: parent?.reviewCount ?? 150,
        gstin: parent?.gstin || null,
        licenseNumber: parent?.drugLicenseNoForm20 || null,
        isVerified: parent?.isVerified ?? true,
        isOpen: branch.isActive,
        pickupEnabled: branch.hasPickup,
        deliveryEnabled: branch.hasDelivery,
        deliveryRadiusKm: 5.0,
      },
      create: {
        id: branch.id,
        legalName: parent?.legalName || branch.branchName,
        name: parent?.tradeName || branch.branchName,
        branchName: branch.branchName,
        city: branch.city,
        address: `${branch.addressLine1}, ${branch.locality}, ${branch.city} - ${branch.pincode}`,
        lat: branch.latitude,
        lng: branch.longitude,
        googleRating: parent?.rating ?? 4.7,
        googleReviewsCount: parent?.reviewCount ?? 150,
        gstin: parent?.gstin || null,
        licenseNumber: parent?.drugLicenseNoForm20 || null,
        isVerified: parent?.isVerified ?? true,
        isOpen: branch.isActive,
        pickupEnabled: branch.hasPickup,
        deliveryEnabled: branch.hasDelivery,
        deliveryRadiusKm: 5.0,
      },
    });
  }

  // 2. Seed Users across every RBAC role
  const usersToSeed = [
    {
      id: 'user_patient_01',
      email: 'patient@mednivo.com',
      phone: '+919876543210',
      fullName: 'Aarav Mehta',
      role: 'patient' as const,
      locationText: 'Navrangpura, Ahmedabad - 380009',
    },
    {
      id: 'user_patient_02',
      email: 'priya.shah@mednivo.com',
      phone: '+919876543211',
      fullName: 'Priya Shah',
      role: 'patient' as const,
      locationText: 'Satellite, Ahmedabad - 380015',
    },
    {
      id: 'user_staff_01',
      email: 'staff.apollo@mednivo.com',
      phone: '+919825000001',
      fullName: 'Bhavin Patel (Pharmacist)',
      role: 'pharmacy_staff' as const,
      locationText: 'Bodakdev, Ahmedabad - 380054',
    },
    {
      id: 'user_owner_01',
      email: 'owner.apollo@mednivo.com',
      phone: '+919825000002',
      fullName: 'Apollo Bodakdev Owner',
      role: 'owner' as const,
      locationText: 'Bodakdev, Ahmedabad - 380054',
    },
    {
      id: 'user_owner_02',
      email: 'owner.medplus@mednivo.com',
      phone: '+919825000003',
      fullName: 'MedPlus Navrangpura Owner',
      role: 'owner' as const,
      locationText: 'Navrangpura, Ahmedabad - 380009',
    },
    {
      id: 'user_super_staff_01',
      email: 'superstaff@mednivo.com',
      phone: '+919825000004',
      fullName: 'MedNivo SuperStaff Admin',
      role: 'super_staff' as const,
      locationText: 'Ahmedabad HQ',
    },
    {
      id: 'user_super_admin_01',
      email: 'superadmin@mednivo.com',
      phone: '+919825000005',
      fullName: 'MedNivo Super Admin',
      role: 'super_admin' as const,
      locationText: 'Ahmedabad HQ',
    },
  ];

  for (const u of usersToSeed) {
    await prisma.user.upsert({
      where: { id: u.id },
      update: {
        email: u.email,
        phone: u.phone,
        fullName: u.fullName,
        role: u.role,
        passwordHash,
        locationText: u.locationText,
      },
      create: {
        id: u.id,
        email: u.email,
        phone: u.phone,
        fullName: u.fullName,
        role: u.role,
        passwordHash,
        locationText: u.locationText,
      },
    });
  }

  // Bind staff/owners strictly to their assigned pharmacy tenant
  const staffBindings = [
    { pharmacyId: 'branch_01', userId: 'user_staff_01', staffRole: 'pharmacy_staff' as const },
    { pharmacyId: 'branch_01', userId: 'user_owner_01', staffRole: 'owner' as const },
    { pharmacyId: 'branch_02', userId: 'user_owner_02', staffRole: 'owner' as const },
  ];
  for (const b of staffBindings) {
    await prisma.pharmacyStaff.upsert({
      where: { pharmacyId_userId: { pharmacyId: b.pharmacyId, userId: b.userId } },
      update: { staffRole: b.staffRole, isActive: true },
      create: b,
    });
  }

  // 3. Seed 40+ Products from MEDICINE_CATALOGUE + supplemental wellness SKUs
  const extraProducts = [
    {
      id: 'med_extra_01',
      name: 'Cetaphil Gentle Skin Cleanser',
      brandName: 'Cetaphil Gentle Skin Cleanser',
      genericName: 'Cetyl Alcohol + Stearyl Alcohol',
      saltComposition: 'Cetyl Alcohol + Stearyl Alcohol Gentle Surfactant',
      strength: '250ml',
      dosageForm: 'LOTION',
      packSize: 'Bottle of 250 ml',
      manufacturer: 'Galderma India Pvt Ltd',
      category: 'Skin Care',
      hsnCode: '3304',
      gstRate: 18,
      barcode: '8906009990011',
      rxRequired: false,
      mrpInr: 599,
      sellingPriceInr: 525,
    },
    {
      id: 'med_extra_02',
      name: 'Accu-Chek Active Test Strips',
      brandName: 'Accu-Chek Active 50 Strips',
      genericName: 'Blood Glucose Diagnostic Test Strips',
      saltComposition: 'Glucose Dye Oxidoreductase Strips',
      strength: '50 Strips',
      dosageForm: 'DEVICE_CONSUMABLE',
      packSize: 'Vial of 50 Strips',
      manufacturer: 'Roche Diabetes Care',
      category: 'Healthcare Devices',
      hsnCode: '3822',
      gstRate: 12,
      barcode: '8906009990028',
      rxRequired: false,
      mrpInr: 975,
      sellingPriceInr: 865,
    },
    {
      id: 'med_extra_03',
      name: 'Electral ORS Powder',
      brandName: 'Electral ORS 21.8g Sachet',
      genericName: 'Oral Rehydration Salts WHO Formula',
      saltComposition: 'Sodium Chloride + Potassium Chloride + Sodium Citrate + Dextrose',
      strength: '21.8g',
      dosageForm: 'POWDER',
      packSize: 'Sachet of 21.8 g',
      manufacturer: 'FDC Limited',
      category: 'Fitness & Hydration',
      hsnCode: '3004',
      gstRate: 12,
      barcode: '8906009990035',
      rxRequired: false,
      mrpInr: 22.5,
      sellingPriceInr: 20,
    },
  ];

  const allCatalog = [
    ...MEDICINE_CATALOGUE.map(m => ({
      id: m.id,
      name: m.brandName,
      brandName: m.brandName,
      genericName: m.genericComposition,
      saltComposition: m.genericComposition,
      strength: m.strength,
      dosageForm: m.dosageForm,
      packSize: m.packSize,
      manufacturer: m.manufacturer,
      category: m.therapeuticCategory,
      hsnCode: '3004',
      gstRate: 12,
      barcode: m.barcode || null,
      rxRequired: m.rxRequired,
      mrpInr: m.mrp,
      sellingPriceInr: Number(m.discountedPrice ?? m.mrp),
    })),
    ...extraProducts,
  ];

  for (const prod of allCatalog) {
    await prisma.product.upsert({
      where: { id: prod.id },
      update: { ...prod, isArchived: false },
      create: { ...prod, isArchived: false },
    });
  }

  // Ensure test-specific edge batches remain isolated on re-seeds
  await prisma.inventoryBatch.deleteMany({
    where: {
      OR: [
        { pharmacyId: 'branch_05', productId: allCatalog[0].id, batchNumber: { not: 'RACE-1-UNIT' } },
        {
          pharmacyId: 'branch_06',
          productId: allCatalog[1]?.id || allCatalog[0].id,
          batchNumber: { not: 'STALE-90M' },
        },
      ],
    },
  });

  // 4. Seed Inventory Batches (live, low-stock, 1-unit race, near-expiry, expired, stale)
  const now = Date.now();
  const days = (n: number) => new Date(now + n * 24 * 60 * 60 * 1000);
  const minsAgo = (m: number) => new Date(now - m * 60 * 1000);

  const demoBranches = SEEDED_BRANCHES.slice(0, 6);
  const batchSeeds: Array<{
    pharmacyId: string;
    productId: string;
    batchNumber: string;
    qty: number;
    reservedQty: number;
    expiryDate: Date;
    purchasePriceInr: number;
    sellingPriceInr: number;
    supplierName: string;
    lowStockThreshold: number;
    updatedAt: Date;
  }> = [];

  allCatalog.forEach((prod, idx) => {
    demoBranches.forEach((br, bIdx) => {
      // Reserve branch_05 + prod[0] exclusively for the deterministic 1-unit concurrency race test
      if (idx === 0 && bIdx === 4) return;
      // Reserve branch_06 + prod[1] exclusively for the deterministic stale-inventory test
      if (idx === 1 && bIdx === 5) return;
      // Vary distribution across branches so multi-pharmacy split fulfilment is meaningful
      if ((idx + bIdx) % 3 === 2 && idx > 4) return;
      const discountFactor = 1 - bIdx * 0.015;
      batchSeeds.push({
        pharmacyId: br.id,
        productId: prod.id,
        batchNumber: `BN-${br.id.slice(-2).toUpperCase()}-${String(idx + 1).padStart(3, '0')}`,
        qty: idx === 0 && bIdx === 1 ? 4 : 35 + ((idx * 7 + bIdx * 5) % 40),
        reservedQty: 0,
        expiryDate: idx % 9 === 0 && bIdx === 0 ? days(22) : days(360 + idx * 10),
        purchasePriceInr: Number((prod.sellingPriceInr * 0.78).toFixed(2)),
        sellingPriceInr: Number((prod.sellingPriceInr * discountFactor).toFixed(2)),
        supplierName: bIdx % 2 === 0 ? 'Gujarat Pharma Distributors' : 'Shreeji Meditech Wholesale',
        lowStockThreshold: 10,
        updatedAt: new Date(now),
      });
    });
  });

  // Explicit test batches:
  // (a) Exact 1-unit remaining batch for Concurrency Race (Scenario D)
  batchSeeds.push({
    pharmacyId: 'branch_05',
    productId: allCatalog[0].id,
    batchNumber: 'RACE-1-UNIT',
    qty: 1,
    reservedQty: 0,
    expiryDate: days(400),
    purchasePriceInr: 130,
    sellingPriceInr: 168,
    supplierName: 'Gujarat Pharma Distributors',
    lowStockThreshold: 5,
    updatedAt: new Date(now),
  });

  // (b) Expired batch (must NEVER be returned as available)
  batchSeeds.push({
    pharmacyId: 'branch_01',
    productId: allCatalog[0].id,
    batchNumber: 'EXPIRED-PREV-90',
    qty: 18,
    reservedQty: 0,
    expiryDate: days(-30),
    purchasePriceInr: 120,
    sellingPriceInr: 160,
    supplierName: 'Legacy Distributor',
    lowStockThreshold: 10,
    updatedAt: new Date(now),
  });

  // (c) Stale batch (> 90 mins old vs 30m STALE_INVENTORY_MINUTES threshold)
  batchSeeds.push({
    pharmacyId: 'branch_06',
    productId: allCatalog[1]?.id || allCatalog[0].id,
    batchNumber: 'STALE-90M',
    qty: 20,
    reservedQty: 0,
    expiryDate: days(300),
    purchasePriceInr: 115,
    sellingPriceInr: 155,
    supplierName: 'Shreeji Meditech Wholesale',
    lowStockThreshold: 10,
    updatedAt: minsAgo(95),
  });

  for (const b of batchSeeds) {
    await prisma.inventoryBatch.upsert({
      where: {
        pharmacyId_productId_batchNumber: {
          pharmacyId: b.pharmacyId,
          productId: b.productId,
          batchNumber: b.batchNumber,
        },
      },
      update: {
        qty: b.qty,
        reservedQty: b.reservedQty,
        expiryDate: b.expiryDate,
        purchasePriceInr: b.purchasePriceInr,
        sellingPriceInr: b.sellingPriceInr,
        supplierName: b.supplierName,
        lowStockThreshold: b.lowStockThreshold,
      },
      create: b,
    });
    // Explicitly stamp updatedAt for stale batch test
    if (b.batchNumber === 'STALE-90M') {
      await prisma.$executeRaw`
        UPDATE "inventory_batches" SET "updated_at" = ${b.updatedAt}
        WHERE "pharmacy_id" = ${b.pharmacyId} AND "product_id" = ${b.productId} AND "batch_number" = ${b.batchNumber}
      `;
    }
  }

  // 5. Seed 1 Sample Prescription with multi-medicine items
  const sampleItems = allCatalog.slice(0, 5);
  await prisma.prescription.upsert({
    where: { id: 'rx_seed_001' },
    update: {
      status: 'NEEDS_USER_REVIEW',
      patientAlias: 'Aarav Mehta',
      notes: 'Sample test prescription for hackathon demonstration',
    },
    create: {
      id: 'rx_seed_001',
      requestId: 'req_seed_001',
      userId: 'user_patient_01',
      patientAlias: 'Aarav Mehta',
      imageUrl: 'https://images.unsplash.com/photo-1584515979956-d9f6e5d09982?w=800&q=80',
      status: 'NEEDS_USER_REVIEW',
      notes: 'Sample test prescription for hackathon demonstration',
      patientLat: 23.0301,
      patientLng: 72.5481,
    },
  });

  await prisma.prescriptionItem.deleteMany({ where: { prescriptionId: 'rx_seed_001' } });
  await prisma.prescriptionItem.createMany({
    data: sampleItems.map((m, idx) => ({
      id: `rxi_seed_00${idx + 1}`,
      prescriptionId: 'rx_seed_001',
      rawText: `${m.brandName} (${m.strength})`,
      matchedProductId: m.id,
      medicineName: m.brandName,
      saltComposition: m.saltComposition,
      strength: m.strength,
      dosageForm: m.dosageForm,
      quantity: 1,
      dosageNote: idx % 2 === 0 ? 'Twice daily after meals' : 'Once daily at night',
      confidence: 0.96,
      requiresReview: idx === 2,
    })),
  });

  console.log(
    `[MedNivo Seed] Seeded ${SEEDED_BRANCHES.length} pharmacies, ${usersToSeed.length} users, ${allCatalog.length} products, ${batchSeeds.length} inventory batches, and 1 sample prescription (rx_seed_001).`
  );
}

main()
  .catch(err => {
    console.error('[MedNivo Seed] Failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
