import { NextRequest, NextResponse } from "next/server";
import { searchIgdbGames } from "@/lib/igdb";

export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams.get("q")?.trim() ?? "";

  if (!query) {
    return NextResponse.json({ games: [] }, { status: 200 });
  }

  const limitParam = request.nextUrl.searchParams.get("limit");
  const parsedLimit = limitParam ? Number(limitParam) : 20;
  const limit = Number.isFinite(parsedLimit) ? parsedLimit : 20;

  try {
    const games = await searchIgdbGames(query, limit);
    return NextResponse.json({ games }, { status: 200 });
  } catch (error) {
    console.error("IGDB search route error:", error);
    return NextResponse.json(
      { error: "Failed to search games" },
      { status: 500 }
    );
  }
}
