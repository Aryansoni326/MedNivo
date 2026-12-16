-- CreateTable
CREATE TABLE "pharmacy_distributors" (
    "id" TEXT NOT NULL,
    "pharmacy_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pharmacy_distributors_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "pharmacy_distributors_pharmacy_id_idx" ON "pharmacy_distributors"("pharmacy_id");

-- CreateIndex
CREATE UNIQUE INDEX "pharmacy_distributors_pharmacy_id_name_key" ON "pharmacy_distributors"("pharmacy_id", "name");

-- Enable Row Level Security
ALTER TABLE "pharmacy_distributors" ENABLE ROW LEVEL SECURITY;
