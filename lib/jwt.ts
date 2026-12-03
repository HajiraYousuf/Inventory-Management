import jwt, { type SignOptions } from 'jsonwebtoken';

export type UserRole = 'ADMIN' | 'SUPPLIER' | 'CLIENT';

export interface AuthTokenPayload {
  userId: string;
  role: UserRole;
  email: string;
}

const JWT_SECRET = process.env.JWT_SECRET;

function getJwtSecret(): string {
  if (!JWT_SECRET || JWT_SECRET.length < 16) {
    throw new Error('JWT_SECRET is missing or too short in environment variables.');
  }
  return JWT_SECRET;
}

export function signAuthToken(
  payload: AuthTokenPayload,
  expiresIn: SignOptions['expiresIn'] = '7d'
): string {
  return jwt.sign(payload, getJwtSecret(), { expiresIn });
}

export function verifyAuthToken(token: string): AuthTokenPayload | null {
  try {
    const decoded = jwt.verify(token, getJwtSecret());
    if (
      typeof decoded === 'object' &&
      decoded !== null &&
      typeof decoded.userId === 'string' &&
      typeof decoded.role === 'string' &&
      typeof decoded.email === 'string'
    ) {
      return {
        userId: decoded.userId,
        role: decoded.role as UserRole,
        email: decoded.email,
      };
    }
    return null;
  } catch {
    return null;
  }
}