// app/api/master-data/levels/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { validateMasterData } from "@/lib/validations";
import type { ApiResponse, MasterDataResponse } from "@/types/course-category";
const corsHeaders = {
  "Access-Control-Allow-Origin": "*", // 🔥 allow React app
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};


// ==================== GET ALL COURSE LEVELS ====================
export async function GET() {
  try {
    const levels = await prisma.courseLevel.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
    });

    return NextResponse.json({
      success: true,
      data: levels,
    },
      { headers: corsHeaders });
  } catch (error) {
    console.error("GET /api/master-data/levels error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch course levels" },
      { status: 500 ,headers: corsHeaders}
    );
  }
}

// ==================== CREATE COURSE LEVEL ====================
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const errors = validateMasterData(body);
    if (errors.length > 0) {
      return NextResponse.json(
        { success: false, error: errors.join(", ") },
        { status: 400,headers: corsHeaders }
      );
    }

    // Check for duplicate
    const existing = await prisma.courseLevel.findUnique({
      where: { name: body.name },
    });

    if (existing) {
      return NextResponse.json(
        { success: false, error: "Course level with this name already exists" },
        { status: 409,headers: corsHeaders }
      );
    }

    // Get max sort order
    const maxOrder = await prisma.courseLevel.aggregate({
      _max: { sortOrder: true },
    });

    const level = await prisma.courseLevel.create({
      data: {
        name: body.name,
        sortOrder: body.sortOrder ?? (maxOrder._max.sortOrder ?? 0) + 1,
      },
    });

    const response: ApiResponse<MasterDataResponse> = {
      success: true,
      data: level as unknown as MasterDataResponse,
      message: "Course level created successfully",
    };

    return NextResponse.json(response, { status: 201 });
  } catch (error) {
    console.error("POST /api/master-data/levels error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to create course level" },
      { status: 500,headers: corsHeaders }
    );
  }
}
