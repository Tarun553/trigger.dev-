import { logger, schedules } from "@trigger.dev/sdk/v3";
import { prisma } from "@/lib/prisma";
import { researchAgentTask } from "./research-agent";

export const dailyResearchSchedule = schedules.task({
  id: "daily-research",

  cron: {
    pattern: "26 15 * * *",
    timezone: "Asia/Calcutta",
  },

  run: async () => {
    logger.info("📅 Daily Research Schedule Started");

    try {
      const scheduledTopics = await prisma.scheduledResearch.findMany({
        where: {
          schedule: "daily",
          isActive: true,
        },
      });

      logger.info(`Found ${scheduledTopics.length} daily topics to research`);

      const results = [];

      for (const scheduledTopic of scheduledTopics) {
        try {
          logger.info(`Processing: ${scheduledTopic.topic}`);

          const research = await prisma.research.create({
            data: {
              topic: scheduledTopic.topic,
              status: "pending",
            },
          });

          const handle = await researchAgentTask.trigger({
            researchId: research.id,
            topic: scheduledTopic.topic,
          });

          await prisma.scheduledResearch.update({
            where: { id: scheduledTopic.id },
            data: {
              lastRun: new Date(),
              nextRun: new Date(Date.now() + 24 * 60 * 60 * 1000),
              runCount: { increment: 1 },
            },
          });

          await prisma.research.update({
            where: { id: research.id },
            data: {
              triggerRunId: handle.id,
            },
          });

          results.push({
            topic: scheduledTopic.topic,
            researchId: research.id,
            runId: handle.id,
            success: true,
          });

          logger.info(`✅ Triggered research for: ${scheduledTopic.topic}`);
        } catch (error) {
          logger.error(`❌ Failed to process: ${scheduledTopic.topic}`, {
            error,
          });

          results.push({
            topic: scheduledTopic.topic,
            success: false,
            error: error instanceof Error ? error.message : "Unknown error",
          });
        }
      }

      logger.info("📅 Daily Research Schedule Completed", {
        total: results.length,
        successful: results.filter((r) => r.success).length,
        failed: results.filter((r) => !r.success).length,
      });

      return {
        scheduledAt: new Date().toISOString(),
        processedCount: results.length,
        successCount: results.filter((r) => r.success).length,
        failedCount: results.filter((r) => !r.success).length,
        results,
      };
    } catch (error) {
      logger.error("❌ Daily schedule failed", { error });
      throw error;
    }
  },
});

export const weeklyResearchSchedule = schedules.task({
  id: "weekly-research",

  cron: "0 9 * * 1",

  run: async (payload) => {
    logger.info("📅 Weekly Research Schedule Started");

    try {
      const scheduledTopics = await prisma.scheduledResearch.findMany({
        where: {
          schedule: "weekly",
          isActive: true,
        },
      });

      logger.info(`Found ${scheduledTopics.length} weekly topics to research`);

      const results = [];

      for (const scheduledTopic of scheduledTopics) {
        try {
          const research = await prisma.research.create({
            data: {
              topic: scheduledTopic.topic,
              status: "pending",
            },
          });

          const handle = await researchAgentTask.trigger({
            researchId: research.id,
            topic: scheduledTopic.topic,
          });

          await prisma.scheduledResearch.update({
            where: { id: scheduledTopic.id },
            data: {
              lastRun: new Date(),
              nextRun: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
              runCount: { increment: 1 },
            },
          });

          await prisma.research.update({
            where: { id: research.id },
            data: {
              triggerRunId: handle.id,
            },
          });

          results.push({
            topic: scheduledTopic.topic,
            researchId: research.id,
            runId: handle.id,
            success: true,
          });

          logger.info(`✅ Triggered research for: ${scheduledTopic.topic}`);
        } catch (error) {
          logger.error(`❌ Failed to process: ${scheduledTopic.topic}`, {
            error,
          });

          results.push({
            topic: scheduledTopic.topic,
            success: false,
            error: error instanceof Error ? error.message : "Unknown error",
          });
        }
      }

      logger.info("📅 Weekly Research Schedule Completed", {
        total: results.length,
        successful: results.filter((r) => r.success).length,
        failed: results.filter((r) => !r.success).length,
      });

      return {
        scheduledAt: new Date().toISOString(),
        processedCount: results.length,
        successCount: results.filter((r) => r.success).length,
        failedCount: results.filter((r) => !r.success).length,
        results,
      };
    } catch (error) {
      logger.error("❌ Weekly schedule failed", { error });
      throw error;
    }
  },
});

export const cleanupSchedule = schedules.task({
  id: "cleanup-old-research",

  cron: "0 0 1 * *",

  run: async (payload) => {
    logger.info("🧹 Cleanup Schedule Started");

    const ninetyDaysAgo = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000);

    const deleted = await prisma.research.deleteMany({
      where: {
        status: "completed",
        completedAt: {
          lt: ninetyDaysAgo,
        },
      },
    });

    logger.info(`🧹 Cleaned up ${deleted.count} old research jobs`);

    return {
      deletedCount: deleted.count,
      olderThan: ninetyDaysAgo.toISOString(),
    };
  },
});
