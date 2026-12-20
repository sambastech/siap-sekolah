-- CreateEnum
CREATE TYPE "PpdbTrackKind" AS ENUM ('DOMICILE', 'AFFIRMATION', 'ACHIEVEMENT', 'TRANSFER', 'OTHER');

-- AlterTable
ALTER TABLE "ppdb_periods" ADD COLUMN     "capacity" INTEGER;

-- AlterTable
ALTER TABLE "ppdb_tracks" ADD COLUMN     "kind" "PpdbTrackKind" NOT NULL DEFAULT 'OTHER';

