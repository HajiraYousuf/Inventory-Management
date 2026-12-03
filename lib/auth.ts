
import jwt from "jsonwebtoken";
import { cookies } from "next/headers";
import { ObjectId } from "mongodb";

export const AUTH_COOKIE_NAME = "inventory_token";

const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET) {
  throw new Error("JWT_SECRET is missing");
}

export type UserRole = "ADMIN" | "SUPPLIER" | "CLIENT";

export interface AuthUser {
  userId: string;
  role: UserRole;
}

export function signAuthToken(user: AuthUser) {
  return jwt.sign(user, JWT_SECRET!, {
    expiresIn: "7d",
  });
}

export function verifyAuthToken(token: string): AuthUser | null {
  try {
    const decoded = jwt.verify(token, JWT_SECRET!) as AuthUser;

    if (!decoded.userId || !decoded.role) return null;

    return decoded;
  } catch {
    return null;
  }
}

export async function getAuthUser() {
  const cookieStore = await cookies();
  const token = cookieStore.get(AUTH_COOKIE_NAME)?.value;

  if (!token) return null;

  const payload = verifyAuthToken(token);

  if (!payload || !ObjectId.isValid(payload.userId)) {
    return null;
  }

  return payload;
}

export async function requireRole(roles: UserRole[]) {
  const user = await getAuthUser();

  if (!user || !roles.includes(user.role)) {
    return null;
  }

  return user;
}
