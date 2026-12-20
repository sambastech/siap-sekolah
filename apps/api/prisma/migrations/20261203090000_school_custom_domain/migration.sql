-- AlterTable
ALTER TABLE "schools" ADD COLUMN     "custom_domain" TEXT,
ADD COLUMN     "custom_domain_verified_at" TIMESTAMPTZ(3);

-- CreateIndex
CREATE UNIQUE INDEX "schools_custom_domain_key" ON "schools"("custom_domain");
