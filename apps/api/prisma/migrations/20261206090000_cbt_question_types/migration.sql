-- CreateEnum
CREATE TYPE "CbtQuestionType" AS ENUM ('SINGLE', 'MULTIPLE', 'TRUE_FALSE', 'MATCHING', 'SHORT', 'ESSAY');

-- AlterTable
ALTER TABLE "cbt_attempts" ADD COLUMN     "grading_pending" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "item_scores" JSONB NOT NULL DEFAULT '{}';

-- AlterTable
ALTER TABLE "cbt_questions" ADD COLUMN     "answer_key" JSONB,
ADD COLUMN     "content" JSONB,
ADD COLUMN     "type" "CbtQuestionType" NOT NULL DEFAULT 'SINGLE';

UPDATE "cbt_questions"
SET "content" = jsonb_build_object('options', "options"),
    "answer_key" = jsonb_build_object('correct', "answer_index");

ALTER TABLE "cbt_questions" ALTER COLUMN "answer_key" SET NOT NULL,
ALTER COLUMN "content" SET NOT NULL,
DROP COLUMN "answer_index",
DROP COLUMN "options";
