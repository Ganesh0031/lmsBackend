// app/api/master-data/duration-types/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { validateMasterData } from "@/lib/validations";
import type { ApiResponse, MasterDataResponse } from "@/types/course-category";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*", // 🔥 allow React app
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

// ==================== GET ALL DURATION TYPES ====================
export async function GET() {
  try {
    const durationTypes = await prisma.courseDurationType.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
    });

   return NextResponse.json(
      {
        success: true,
        data: durationTypes,
      },
      { headers: corsHeaders } // ✅ correct
    );

    

  } catch (error) {
    console.error("GET /api/master-data/duration-types error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch duration types" },
      { status: 500,headers: corsHeaders  }
    );
  }
}

// ==================== CREATE DURATION TYPE ====================
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const errors = validateMasterData(body);
    if (errors.length > 0) {
      return NextResponse.json(
        { success: false, headers: corsHeaders, error: errors.join(", ") },
        { status: 400 }
      );
    }

    // Check for duplicate
    const existing = await prisma.courseDurationType.findUnique({
      where: { name: body.name },
    });

    if (existing) {
      return NextResponse.json(
        { success: false, error: "Duration type with this name already exists" },
        { status: 409 ,  headers: corsHeaders }
      );
    }

    // Get max sort order
    const maxOrder = await prisma.courseDurationType.aggregate({
      _max: { sortOrder: true },
    });

    const durationType = await prisma.courseDurationType.create({
      data: {
        name: body.name,
        sortOrder: body.sortOrder ?? (maxOrder._max.sortOrder ?? 0) + 1,
      },
    });

    const response: ApiResponse<MasterDataResponse> = {
      success: true,
      data: durationType as unknown as MasterDataResponse,
      message: "Duration type created successfully",
    };

    return NextResponse.json(response,  { status: 201, headers: corsHeaders });
  } catch (error) {
    console.error("POST /api/master-data/duration-types error:", error);
    return NextResponse.json(
      { success: false,  error: "Failed to create duration type" },
      { status: 500 ,  headers: corsHeaders}
    );
  }
}
