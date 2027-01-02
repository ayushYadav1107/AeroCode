/** Open to everyone. Anything not listed here needs an account, including the API. */
export const publicRoutes = ["/", "/auth/sign-in", "/privacy", "/opengraph-image", "/api/health", "/guide"];

/** Public profiles (/u/<name>) and the field guide. */
export const publicPrefixes = ["/u/", "/guide/"];

export const SIGN_IN = "/auth/sign-in";

/** Where people land after signing in, unless they were on their way somewhere. */
export const HOME = "/dashboard";

/** Only paths inside this site, so a crafted link can't send people elsewhere after signing in. */
export function safePath(path: unknown): string {
  return typeof path === "string" && /^\/(?![/\\])/.test(path) ? path : HOME;
}
