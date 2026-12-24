import { NextResponse, type NextRequest } from "next/server";

// Login ke baghair portal kholne wale ko pehle hi login page par bhej deta hai.
// Asal hifazat backend mein hai: yahan sirf cookie ka hona dekha jata hai, us ka sahi hona nahi.
// Donor/family app ka login phone se hota hai: wo /join par jata hai.
const APP_SIGN_IN: Record<string, string> = {
  "/profile": "/join",
  "/alerts": "/join?next=/alerts",
  "/request/search": "/request",
  "/request/track": "/request",
};

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const signIn = APP_SIGN_IN[pathname];
  if (signIn) {
    if (request.cookies.has("app_session")) return NextResponse.next();
    return NextResponse.redirect(new URL(signIn, request.url));
  }
  const cookie = pathname.startsWith("/admin") ? "admin_session" : "staff_session";
  if (request.cookies.has(cookie)) return NextResponse.next();
  return NextResponse.redirect(new URL("/login", request.url));
}

export const config = { matcher: ["/admin/:path*", "/dashboard", "/map", "/donors", "/requests/:path*", "/team", "/settings", "/profile", "/alerts", "/request/search", "/request/track"] };
