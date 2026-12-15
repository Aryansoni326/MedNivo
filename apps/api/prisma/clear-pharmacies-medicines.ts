import 'dotenv/config';
import { prisma, pgPool } from '../src/lib/prisma.ts';

async function main() {
  console.log('Clearing MedNivo pharmacies, medicines, inventory, orders, reservations, and platform state...');

  await prisma.$transaction([
    prisma.pharmacyItemResponse.deleteMany({}),
    prisma.fulfilmentPlanItem.deleteMany({}),
    prisma.fulfilmentPlan.deleteMany({}),
    prisma.orderItem.deleteMany({}),
    prisma.order.deleteMany({}),
    prisma.reservationItem.deleteMany({}),
    prisma.reservation.deleteMany({}),
    prisma.inventoryBatch.deleteMany({}),
    prisma.pharmacyStaff.deleteMany({}),
    prisma.product.deleteMany({}),
    prisma.pharmacy.deleteMany({}),
    prisma.registeredPharmacy.deleteMany({}),
    prisma.platformState.deleteMany({}),
  ]);

  const [pharmCount, prodCount, batchCount, regCount] = await Promise.all([
    prisma.pharmacy.count(),
    prisma.product.count(),
    prisma.inventoryBatch.count(),
    prisma.registeredPharmacy.count(),
  ]);

  console.log(
    `Cleared! Remaining counts -> pharmacies: ${pharmCount}, products: ${prodCount}, inventory_batches: ${batchCount}, registered_pharmacies: ${regCount}`
  );
}

main()
  .catch((err) => {
    console.error('Failed to clear database:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pgPool.end();
  });
