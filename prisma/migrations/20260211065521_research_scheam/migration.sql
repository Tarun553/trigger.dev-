-- CreateTable
CREATE TABLE "Research" (
    "id" TEXT NOT NULL,
    "topic" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "triggerRunId" TEXT,
    "summary" TEXT,
    "keyFindings" TEXT[],
    "sources" JSONB,
    "reportUrl" TEXT,
    "fullReport" TEXT,
    "searchQuery" TEXT,
    "articlesAnalyzed" INTEGER,
    "tokensUsed" INTEGER,
    "error" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "startedAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),

    CONSTRAINT "Research_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ScheduledResearch" (
    "id" TEXT NOT NULL,
    "topic" TEXT NOT NULL,
    "schedule" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "lastRun" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ScheduledResearch_pkey" PRIMARY KEY ("id")
);
