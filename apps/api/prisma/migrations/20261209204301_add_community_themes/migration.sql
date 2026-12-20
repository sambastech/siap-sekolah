-- CreateEnum
CREATE TYPE "CommunityThemeStatus" AS ENUM ('PUBLISHED', 'PENDING', 'HIDDEN');

-- DropIndex
DROP INDEX "fee_rules_unique_combo";

-- DropIndex
DROP INDEX "student_discounts_unique_combo";

-- CreateTable
CREATE TABLE "community_themes" (
    "id" UUID NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "author_name" TEXT NOT NULL,
    "author_url" TEXT,
    "category" TEXT NOT NULL DEFAULT 'umum',
    "base_layout" TEXT NOT NULL,
    "primary_color" TEXT NOT NULL,
    "accent_color" TEXT NOT NULL,
    "config_json" JSONB NOT NULL,
    "file_size_bytes" INTEGER NOT NULL DEFAULT 0,
    "status" "CommunityThemeStatus" NOT NULL DEFAULT 'PUBLISHED',
    "download_count" INTEGER NOT NULL DEFAULT 0,
    "install_count" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "community_themes_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "community_themes_slug_key" ON "community_themes"("slug");

-- CreateIndex
CREATE INDEX "community_themes_status_created_at_idx" ON "community_themes"("status", "created_at");

-- CreateIndex
CREATE INDEX "community_themes_category_status_idx" ON "community_themes"("category", "status");
