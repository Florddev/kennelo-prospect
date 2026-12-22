import { NextResponse, type NextRequest } from "next/server"

import { SESSION_COOKIE } from "@/lib/auth/constants"
import { findSessionUser } from "@/lib/auth/session"

/**
 * Toute l'app demande une session valide, actions serveur comprises.
 * Le MCP a son propre jeton, le formulaire du site (/api/leads) son secret ;
 * le WebSocket /ws est vérifié par server.ts.
 */
export async function proxy(request: NextRequest) {
  const user = await findSessionUser(request.cookies.get(SESSION_COOKIE)?.value)
  if (user) return NextResponse.next()

  const url = new URL("/login", request.url)
  const next = request.nextUrl.pathname + request.nextUrl.search
  if (next !== "/") url.searchParams.set("next", next)
  return NextResponse.redirect(url)
}

export const config = {
  matcher: [
    "/((?!login|register|api/mcp|api/leads|_next/static|_next/image|favicon\\.ico).*)",
  ],
}
