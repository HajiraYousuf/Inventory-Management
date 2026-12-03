import { NextResponse } from 'next/server';
import { db } from '@/prisma/db';
import { verifyPassword } from '@/lib/password';
import { signAuthToken, type UserRole } from '@/lib/jwt';
import { AUTH_COOKIE_NAME } from '@/lib/auth';

export async function POST(req: Request) {
  try {
    const body = await req.json();

    const email =
      typeof body.email === 'string'
        ? body.email.trim().toLowerCase()
        : '';

    const password =
      typeof body.password === 'string' ? body.password : '';

    if (!email || !password) {
      return NextResponse.json(
        { error: 'Fadlan geli email iyo password.' },
        { status: 400 }
      );
    }

    const user = await db.orm.users
      .where({ email })
      .first();

    if (!user) {
      return NextResponse.json(
        { error: 'Email ama password waa khalad.' },
        { status: 401 }
      );
    }

    if (!user.isActive) {
      return NextResponse.json(
        { error: 'Akoonkan waa la hakiyey (inactive).' },
        { status: 403 }
      );
    }

    const isValid = await verifyPassword(password, user.password);

    if (!isValid) {
      return NextResponse.json(
        { error: 'Email ama password waa khalad.' },
        { status: 401 }
      );
    }

    const role = user.role as UserRole;

    const token = signAuthToken({
      userId: String(user.id),
      role,
      email: user.email,
    });

    const response = NextResponse.json(
      {
        message: 'Si guul leh ayaad u gashay.',
        user: {
          id: String(user.id),
          fullName: user.fullName,
          email: user.email,
          phone: user.phone,
          role: user.role,
          isActive: user.isActive,
        },
      },
      { status: 200 }
    );

    response.cookies.set(AUTH_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
      secure: process.env.NODE_ENV === 'production',
    });

    return response;
  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json(
      { error: 'Khalad ayaa dhacay intii la soo gelayey.' },
      { status: 500 }
    );
  }
}