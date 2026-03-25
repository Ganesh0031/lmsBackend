// app/api/master-data/award-categories/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { validateMasterData } from "@/lib/validations";
import type { ApiResponse, MasterDataResponse } from "@/types/course-category";
const corsHeaders = {
   "Access-Control-Allow-Origin": "http://localhost:5173", // 🔥 allow React app
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

// ==================== GET ALL AWARD CATEGORIES ====================
export async function GET() {
  try {
    const awardCategories = await prisma.awardCategory.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
    });

    return NextResponse.json({
      success: true,
      data: awardCategories,
    }, { headers: corsHeaders });
  } catch (error) {
    console.error("GET /api/master-data/award-categories error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch award categories" },
      { status: 500,headers: corsHeaders }
    );
  }
}

// ==================== CREATE AWARD CATEGORY ====================
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const errors = validateMasterData(body);
    if (errors.length > 0) {
      return NextResponse.json(
        { success: false, error: errors.join(", ") },
        { status: 400 ,headers: corsHeaders}
      );
    }

    // Check for duplicate
    const existing = await prisma.awardCategory.findUnique({
      where: { name: body.name },
    });

    if (existing) {
      return NextResponse.json(
        { success: false, error: "Award category with this name already exists" },
        { status: 409,headers: corsHeaders }
      );
    }

    // Get max sort order
    const maxOrder = await prisma.awardCategory.aggregate({
      _max: { sortOrder: true },
    });

    const awardCategory = await prisma.awardCategory.create({
      data: {
        name: body.name,
        sortOrder: body.sortOrder ?? (maxOrder._max.sortOrder ?? 0) + 1,
      },
    });

    const response: ApiResponse<MasterDataResponse> = {
      success: true,
      data: awardCategory as unknown as MasterDataResponse,
      message: "Award category created successfully",
    };

    return NextResponse.json(response, { status: 201 });
  } catch (error) {
    console.error("POST /api/master-data/award-categories error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to create award category" },
      { status: 500 ,headers: corsHeaders}
    );
  }
}
