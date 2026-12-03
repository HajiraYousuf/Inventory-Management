
import { NextResponse } from 'next/server';
import { db } from '@/prisma/db';
import { hashPassword } from '@/lib/password';
import { signAuthToken, type UserRole } from '@/lib/jwt';
import { AUTH_COOKIE_NAME } from '@/lib/auth';

const ALLOWED_PUBLIC_ROLES: UserRole[] = ['CLIENT', 'SUPPLIER'];

export async function POST(req: Request) {
  try {
    const body = await req.json();

    const fullName =
      typeof body.fullName === 'string' ? body.fullName.trim() : '';

    const email =
      typeof body.email === 'string'
        ? body.email.trim().toLowerCase()
        : '';

    const password =
      typeof body.password === 'string' ? body.password : '';

    const phone =
      typeof body.phone === 'string' && body.phone.trim()
        ? body.phone.trim()
        : null;

    const requestedRole =
      typeof body.role === 'string'
        ? body.role.toUpperCase()
        : 'CLIENT';

    // Validate required fields
    if (!fullName || !email || !password) {
      return NextResponse.json(
        { error: 'Fadlan geli fullName, email, iyo password.' },
        { status: 400 }
      );
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: 'Email sax ah geli.' },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: 'Password-ku waa inuu ugu yaraan 6 xaraf ahaadaa.' },
        { status: 400 }
      );
    }

    // Public users cannot register as Admin
    const role: UserRole = ALLOWED_PUBLIC_ROLES.includes(
      requestedRole as UserRole
    )
      ? (requestedRole as UserRole)
      : 'CLIENT';

    // Check existing email
    const existingUser = await db.orm.users
      .where({ email })
      .first();

    if (existingUser) {
      return NextResponse.json(
        { error: 'Email-kan horay ayaa loo isticmaalay.' },
        { status: 409 }
      );
    }

    // Hash password
    const hashedPassword = await hashPassword(password);

    // Create user
    const createdUser = await db.orm.users.create({
      fullName,
      email,
      password: hashedPassword,
      phone,
      role,
      isActive: true,
    });

    // Create role-specific profile
    if (role === 'SUPPLIER') {
      await db.orm.suppliers.create({
        userId: createdUser.id,
        companyName:
          typeof body.companyName === 'string'
            ? body.companyName.trim() || null
            : null,
        address:
          typeof body.address === 'string'
            ? body.address.trim() || null
            : null,
      });
    } else {
      await db.orm.clients.create({
        userId: createdUser.id,
        address:
          typeof body.address === 'string'
            ? body.address.trim() || null
            : null,
      });
    }

    // Generate JWT
    const token = signAuthToken({
      userId: String(createdUser.id),
      role,
      email: createdUser.email,
    });

    const response = NextResponse.json(
      {
        message: 'Akoonka si guul leh ayaa loo sameeyey.',
        user: {
          id: String(createdUser.id),
          fullName: createdUser.fullName,
          email: createdUser.email,
          phone: createdUser.phone,
          role: createdUser.role,
          isActive: createdUser.isActive,
        },
      },
      { status: 201 }
    );

    // Set authentication cookie
    response.cookies.set(AUTH_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
      secure: process.env.NODE_ENV === 'production',
    });

    return response;

  } catch (error) {
    console.error('Register error:', error);

    // MongoDB duplicate key error
    if (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === 11000
    ) {
      return NextResponse.json(
        { error: 'Email-kan horay ayaa loo isticmaalay.' },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { error: 'Khalad ayaa dhacay intii la diiwaangelinayey user-ka.' },
      { status: 500 }
    );
  }
}
