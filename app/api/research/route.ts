import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { researchAgentTask } from "@/src/trigger/research-agent";

export async function POST(request: NextRequest) {
  try {
    const { topic } = await request.json();

    if (!topic || typeof topic !== "string" || topic.trim().length === 0) {
      return NextResponse.json(
        { error: "Topic is required and must be a non-empty string" },
        { status: 400 },
      );
    }

    if (topic.length > 200) {
      return NextResponse.json(
        { error: "Topic must be less than 200 characters" },
        { status: 400 },
      );
    }

    const research = await prisma.research.create({
      data: {
        topic: topic.trim(),
        status: "pending",
      },
    });

    const handle = await researchAgentTask.trigger({
      researchId: research.id,
      topic: topic.trim(),
    });

    await prisma.research.update({
      where: { id: research.id },
      data: {
        triggerRunId: handle.id,
      },
    });

    return NextResponse.json({
      success: true,
      message: "Research started successfully",
      data: {
        researchId: research.id,
        topic: research.topic,
        status: research.status,
        triggerRunId: handle.id,
        createdAt: research.createdAt,
      },
    });
  } catch (error) {
    console.error("Error starting research:", error);

    return NextResponse.json(
      {
        error: "Failed to start research",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status");
    const limit = parseInt(searchParams.get("limit") || "20");

    const where: any = {};
    if (
      status &&
      ["pending", "running", "completed", "failed"].includes(status)
    ) {
      where.status = status;
    }

    const research = await prisma.research.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: Math.min(limit, 100),
      select: {
        id: true,
        topic: true,
        status: true,
        summary: true,
        keyFindings: true,
        sources: true,
        triggerRunId: true,
        articlesAnalyzed: true,
        tokensUsed: true,
        error: true,
        createdAt: true,
        startedAt: true,
        completedAt: true,
      },
    });

    return NextResponse.json({
      success: true,
      count: research.length,
      data: research,
    });
  } catch (error) {
    console.error("Error fetching research:", error);

    return NextResponse.json(
      { error: "Failed to fetch research jobs" },
      { status: 500 },
    );
  }
}
