import NextAuth from "next-auth";

import authConfig from "./auth.config";
import { publicPrefixes, publicRoutes, SIGN_IN } from "./routes";

const { auth } = NextAuth(authConfig);

export default auth(({ auth: session, nextUrl }) => {
  const { pathname, search } = nextUrl;
  const isPublic =
    publicRoutes.includes(pathname) || publicPrefixes.some((prefix) => pathname.startsWith(prefix));
  if (session || isPublic) return null;

  if (pathname.startsWith("/api/")) {
    return Response.json({ error: "Not signed in" }, { status: 401 });
  }

  const signIn = new URL(SIGN_IN, nextUrl);
  signIn.searchParams.set("callbackUrl", pathname + search);
  return Response.redirect(signIn);
});

export const config = {
  // /api/auth/* is left out: running the auth() wrapper on Auth.js's own routes
  // means two separate NextAuth engines process the same request, which throws
  // "UnknownAction: Only GET and POST requests are supported" in production.
  matcher: ["/((?!api|_next|.+\\.[\\w]+$).*)", "/api/((?!auth).*)"],
};
