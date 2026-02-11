import { prisma } from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } },
) {
  try {
    const { id } = params;

    const research = await prisma.research.findUnique({
      where: { id },
    });

    if (!research) {
      return NextResponse.json(
        { error: "Research not found" },
        { status: 404 },
      );
    }

    return NextResponse.json({
      success: true,
      data: research,
    });
  } catch (error) {
    console.error("Error fetching research:", error);

    return NextResponse.json(
      { error: "Failed to fetch research" },
      { status: 500 },
    );
  }
}
