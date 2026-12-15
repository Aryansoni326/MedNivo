-- AlterTable
ALTER TABLE "registered_pharmacies"
ADD COLUMN "district" TEXT NOT NULL DEFAULT '',
ADD COLUMN "plan_tier" TEXT NOT NULL DEFAULT 'Starter (₹499/mo)',
ADD COLUMN "validation_score" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN "validation_checklist" JSONB,
ADD COLUMN "rejection_reason" TEXT,
ADD COLUMN "requested_document" TEXT,
ADD COLUMN "requested_document_message" TEXT,
ADD COLUMN "requested_by_staff_name" TEXT,
ADD COLUMN "reviewed_by_staff_name" TEXT,
ADD COLUMN "approved_at" TIMESTAMP(3),
ADD COLUMN "pharmacy_id" TEXT;

-- CreateIndex
CREATE INDEX "registered_pharmacies_state_district_idx" ON "registered_pharmacies"("state", "district");
