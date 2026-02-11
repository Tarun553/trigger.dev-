-- AlterTable
ALTER TABLE "ScheduledResearch" ADD COLUMN     "nextRun" TIMESTAMP(3),
ADD COLUMN     "runCount" INTEGER NOT NULL DEFAULT 0;
