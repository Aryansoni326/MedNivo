-- CreateTable
CREATE TABLE "registered_pharmacies" (
    "id" TEXT NOT NULL,
    "pharmacy_name" TEXT NOT NULL,
    "owner_name" TEXT NOT NULL,
    "mobile_number" TEXT NOT NULL,
    "email" TEXT,
    "location" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "state" TEXT NOT NULL,
    "pincode" TEXT NOT NULL,
    "drug_license_number" TEXT NOT NULL,
    "gst_number" TEXT NOT NULL,
    "license_document_name" TEXT,
    "license_document_data" TEXT,
    "opening_hours" TEXT,
    "delivery_supported" BOOLEAN NOT NULL DEFAULT true,
    "status" TEXT NOT NULL DEFAULT 'PENDING_VERIFICATION',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "registered_pharmacies_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "registered_pharmacies_mobile_number_idx" ON "registered_pharmacies"("mobile_number");

-- CreateIndex
CREATE INDEX "registered_pharmacies_status_idx" ON "registered_pharmacies"("status");

-- Enable Row Level Security (server connects with privileged DB role)
ALTER TABLE "registered_pharmacies" ENABLE ROW LEVEL SECURITY;
