-- AlterTable
ALTER TABLE "schools" ADD COLUMN     "geocode_query" TEXT,
ADD COLUMN     "latitude" DECIMAL(9,6),
ADD COLUMN     "location_source" TEXT,
ADD COLUMN     "longitude" DECIMAL(9,6);
