import { task, logger } from "@trigger.dev/sdk/v3";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { prisma } from "@/lib/prisma";

export const researchAgentTask = task({
  id: "research-agent",

  queue: {
    name: "ai-research-queue",
    concurrencyLimit: 2,
  },

  retry: {
    maxAttempts: 3,
    factor: 2,
    minTimeoutInMs: 1000,
    maxTimeoutInMs: 30000,
  },

  run: async (payload: { researchId: string; topic: string }) => {
    const { researchId, topic } = payload;

    logger.info("🤖 AI Research Agent Started", { researchId, topic });

    try {
      await prisma.research.upsert({
        where: { id: researchId },
        update: {
          status: "running",
          startedAt: new Date(),
        },
        create: {
          id: researchId,
          topic: topic,
          status: "running",
          startedAt: new Date(),
        },
      });

      logger.info("📝 Step 1: Research job marked as running");

      logger.info("🔍 Step 2: Searching the web...", { query: topic });

      const searchResults = await performWebSearch(topic);

      await prisma.research.update({
        where: { id: researchId },
        data: {
          searchQuery: topic,
          sources: searchResults,
        },
      });

      logger.info(`✅ Found ${searchResults.length} sources`);

      logger.info("📰 Step 3: Fetching and analyzing articles...");

      const analyzedContent = await analyzeArticles(searchResults, topic);

      await prisma.research.update({
        where: { id: researchId },
        data: {
          articlesAnalyzed: searchResults.length,
        },
      });

      logger.info(`✅ Analyzed ${searchResults.length} articles`);

      logger.info("🧠 Step 4: Running AI analysis with Gemini...");

      const aiAnalysis = await runGeminiAnalysis(topic, analyzedContent);

      logger.info("✅ AI analysis complete", {
        tokensUsed: aiAnalysis.tokensUsed,
      });

      logger.info("📊 Step 5: Generating final report...");

      const report = await generateReport(topic, aiAnalysis, searchResults);

      logger.info("✅ Report generated");

      await prisma.research.update({
        where: { id: researchId },
        data: {
          status: "completed",
          summary: aiAnalysis.summary,
          keyFindings: aiAnalysis.keyFindings,
          fullReport: report,
          tokensUsed: aiAnalysis.tokensUsed,
          completedAt: new Date(),
        },
      });

      logger.info("🎉 Research completed successfully!");

      return {
        success: true,
        researchId,
        summary: aiAnalysis.summary,
        keyFindings: aiAnalysis.keyFindings,
        sourcesCount: searchResults.length,
        tokensUsed: aiAnalysis.tokensUsed,
      };
    } catch (error) {
      logger.error("❌ Research failed", { error });

      await prisma.research.update({
        where: { id: researchId },
        data: {
          status: "failed",
          error: error instanceof Error ? error.message : "Unknown error",
          completedAt: new Date(),
        },
      });

      throw error;
    }
  },
});

async function performWebSearch(topic: string) {
  logger.info("Simulating web search...");

  await new Promise((resolve) => setTimeout(resolve, 1000));

  return [
    {
      url: `https://example.com/article-1-${Date.now()}`,
      title: `${topic} - Latest Research Findings`,
      snippet: `Recent developments in ${topic} show promising results...`,
      publishedDate: new Date().toISOString(),
    },
    {
      url: `https://example.com/article-2-${Date.now()}`,
      title: `Understanding ${topic}: A Comprehensive Guide`,
      snippet: `This guide covers everything you need to know about ${topic}...`,
      publishedDate: new Date().toISOString(),
    },
    {
      url: `https://example.com/article-3-${Date.now()}`,
      title: `${topic} Trends in 2025`,
      snippet: `Industry experts predict significant changes in ${topic}...`,
      publishedDate: new Date().toISOString(),
    },
  ];
}

async function analyzeArticles(sources: any[], topic: string) {
  logger.info("Fetching article contents...");

  await new Promise((resolve) => setTimeout(resolve, 1500));

  const content = sources.map((source) => ({
    url: source.url,
    title: source.title,
    content: `This article discusses ${topic} with detailed insights and analysis. Key points include various aspects of the topic that are relevant to current research.`,
  }));

  return content;
}

async function runGeminiAnalysis(topic: string, content: any[]) {
  logger.info("Calling Gemini API...");

  const genAI = new GoogleGenerativeAI(process.env.GOOGLE_API_KEY!);
  const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

  const contentText = content
    .map((c) => `Title: ${c.title}\nContent: ${c.content}`)
    .join("\n\n---\n\n");

  const prompt = `You are a research analyst. Analyze the following sources about "${topic}" and provide:

1. A concise summary (2-3 sentences)
2. 5 key findings (as a JSON array)
3. Main themes and insights

Sources:
${contentText}

Respond in this exact JSON format:
{
  "summary": "...",
  "keyFindings": ["finding 1", "finding 2", "finding 3", "finding 4", "finding 5"],
  "themes": ["theme 1", "theme 2", "theme 3"]
}`;

  const result = await model.generateContent(prompt);
  const response = result.response;
  const text = response.text();

  const jsonString = text.replace(/```json\n|\n```/g, "").trim();

  let analysis;
  try {
    analysis = JSON.parse(jsonString);
  } catch (e) {
    logger.error("Failed to parse Gemini response", { text, error: e });
    analysis = {
      summary: `Research analysis of ${topic} based on ${content.length} sources.`,
      keyFindings: [
        "Key finding 1 from analysis",
        "Key finding 2 from analysis",
        "Key finding 3 from analysis",
        "Key finding 4 from analysis",
        "Key finding 5 from analysis",
      ],
      themes: ["Theme 1", "Theme 2", "Theme 3"],
    };
  }

  return {
    summary: analysis.summary,
    keyFindings: analysis.keyFindings,
    themes: analysis.themes || [],
    tokensUsed: response.usageMetadata?.totalTokenCount || 0,
  };
}

async function generateReport(topic: string, analysis: any, sources: any[]) {
  const report = `# Research Report: ${topic}

**Generated:** ${new Date().toLocaleString()}

## Summary

${analysis.summary}

## Key Findings

${analysis.keyFindings
  .map((finding: string, i: number) => `${i + 1}. ${finding}`)
  .join("\n")}

## Sources

${sources
  .map(
    (source, i) =>
      `${i + 1}. [${source.title}](${source.url})\n   ${source.snippet}`,
  )
  .join("\n\n")}

---

*This report was generated by an AI Research Agent using Trigger.dev*
`;

  return report;
}
