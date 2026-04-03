/** Align cookie lifetime with JWT (default 7 days in seconds). */
const DEFAULT_MAX_AGE = 60 * 60 * 24 * 7;

export function getAuthCookieOptions(maxAge = DEFAULT_MAX_AGE) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge,
  };
}
