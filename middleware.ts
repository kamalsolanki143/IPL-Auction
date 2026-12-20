import { NextRequest, NextResponse } from "next/server";

/**
 * Direct-access middleware for the Live College Event Auctioneer Console.
 * All event pages (`/`, `/rules`, `/setup`, `/auction`, `/auction/report`)
 * are directly reachable with zero cookie-gate friction so the host can
 * launch or switch between projector rules, setup, and the live desk anytime.
 */
export function middleware(_request: NextRequest): NextResponse {
  return NextResponse.next();
}

export const config = {
  matcher: [
    "/",
    "/rules/:path*",
    "/setup/:path*",
    "/auction/:path*"
  ]
};
