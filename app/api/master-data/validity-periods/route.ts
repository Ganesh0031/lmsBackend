import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { validateMasterData } from "@/lib/validations";
import type { ApiResponse, MasterDataResponse } from "@/types/course-category";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

// ==================== GET ALL ====================
export async function GET() {
  try {
    const data = await prisma.validityPeriod.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
    });

    return NextResponse.json(
      {
        success: true,
        data,
      },
      { headers: corsHeaders }
    );
  } catch (error) {
    console.error("GET validity-periods error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch validity periods" },
      { status: 500, headers: corsHeaders }
    );
  }
}

// ==================== CREATE ====================
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const errors = validateMasterData(body);
    if (errors.length > 0) {
      return NextResponse.json(
        { success: false, error: errors.join(", ") },
        { status: 400, headers: corsHeaders }
      );
    }

    // Duplicate check
    const existing = await prisma.validityPeriod.findUnique({
      where: { name: body.name },
    });

    if (existing) {
      return NextResponse.json(
        { success: false, error: "Validity period already exists" },
        { status: 409, headers: corsHeaders }
      );
    }

    // Sort order logic
    const maxOrder = await prisma.validityPeriod.aggregate({
      _max: { sortOrder: true },
    });

    const newItem = await prisma.validityPeriod.create({
      data: {
        name: body.name,
        sortOrder:
          body.sortOrder ?? (maxOrder._max.sortOrder ?? 0) + 1,
      },
    });

    const response: ApiResponse<MasterDataResponse> = {
      success: true,
      data: newItem as unknown as MasterDataResponse,
      message: "Validity period created successfully",
    };

    return NextResponse.json(response, {
      status: 201,
      headers: corsHeaders,
    });
  } catch (error) {
    console.error("POST validity-periods error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to create validity period" },
      { status: 500, headers: corsHeaders }
    );
  }
}

// ==================== OPTIONS (CORS FIX) ====================
export async function OPTIONS() {
  return NextResponse.json({}, { headers: corsHeaders });
}