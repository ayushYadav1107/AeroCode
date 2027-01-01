/**
 * An Array of routes that are accessible to the public
 * These routes do not require authentication
 * @type {string[]}
 */

export const publicRoutes: string[] = [
    "/", // landing page + the "How to use the editor" guide
    "/challenges",
]

/**
 * Debugging challenges, open to anyone. They read no user data and run
 * entirely in the visitor's browser.
 * @type {string}
 */

export const challengePrefix: string = "/challenges/"

/**
 * Everything not listed in publicRoutes/authRoutes requires authentication,
 * so /dashboard, /playground/* and the API routes stay protected by default.
 */

/**
 * An Array of routes that are accessible to the public
 * Routes that start with this (/api/auth) prefix do not require authentication
 * @type {string[]}
 */

export const authRoutes: string[] = [
    "/auth/sign-in",   // Added leading slash
   
]

/**
 * An Array of routes that are accessible to the public
 * Routes that start with this (/api/auth) prefix do not require authentication
 * @type {string}
 */

export const apiAuthPrefix: string = "/api/auth"

export const DEFAULT_LOGIN_REDIRECT = "/"; // Changed to redirect to home page after login