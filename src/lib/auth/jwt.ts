import { SignJWT, jwtVerify, type JWTPayload } from "jose";

export type SessionPayload = JWTPayload & {
  sub: string;
  email: string;
};

function getSecretKey(): Uint8Array {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET is not configured");
  }
  return new TextEncoder().encode(secret);
}

export async function signSessionToken(
  userId: string,
  email: string,
): Promise<string> {
  const exp = process.env.JWT_EXPIRES_IN ?? "7d";
  return new SignJWT({ email })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime(exp)
    .sign(getSecretKey());
}

export async function verifySessionToken(
  token: string,
): Promise<SessionPayload> {
  const { payload } = await jwtVerify(token, getSecretKey());
  if (typeof payload.sub !== "string" || typeof payload.email !== "string") {
    throw new Error("Invalid token payload");
  }
  return payload as SessionPayload;
}
