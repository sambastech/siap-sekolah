-- AlterTable
ALTER TABLE "schools" ADD COLUMN     "institution_type" TEXT NOT NULL DEFAULT 'smk';

-- Pakai jenjang yang sudah dipilih di Pengaturan Website (config JSON modul blog), bila ada.
UPDATE "schools" s
SET "institution_type" = sm."config"->>'institutionType'
FROM "school_modules" sm
WHERE sm."school_id" = s."id"
  AND sm."module_key" = 'blog'
  AND sm."config"->>'institutionType' IN ('tk','sd','smp','sma','smk','ra','mi','mts','ma','mak');
