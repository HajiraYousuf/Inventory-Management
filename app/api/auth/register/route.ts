
import { NextResponse } from "next/server";
import { db } from "@/prisma/db";
import { hashPassword } from "@/lib/password";
import { signAuthToken } from "@/lib/jwt";
import { AUTH_COOKIE_NAME } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const body = await req.json();

    const fullName =
      typeof body.fullName === "string" ? body.fullName.trim() : "";

    const email =
      typeof body.email === "string"
        ? body.email.trim().toLowerCase()
        : "";

    const password =
      typeof body.password === "string" ? body.password : "";

    const phone =
      typeof body.phone === "string" && body.phone.trim()
        ? body.phone.trim()
        : null;

    const address =
      typeof body.address === "string" && body.address.trim()
        ? body.address.trim()
        : null;

    // Required fields
    if (!fullName || !email || !password) {
      return NextResponse.json(
        { error: "Fadlan geli magacaaga, email-kaaga iyo password-kaaga." },
        { status: 400 }
      );
    }

    // Validate email
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: "Fadlan geli email sax ah." },
        { status: 400 }
      );
    }

    // Validate password
    if (password.length < 6) {
      return NextResponse.json(
        { error: "Password-ku waa inuu ugu yaraan 6 xaraf ahaadaa." },
        { status: 400 }
      );
    }

    // Public registration is CLIENT only
    const existingUser = await db.orm.users
      .where({ email })
      .first();

    if (existingUser) {
      return NextResponse.json(
        { error: "Email-kan horay ayaa loo isticmaalay." },
        { status: 409 }
      );
    }

    const hashedPassword = await hashPassword(password);

    // Always create a CLIENT account
    const createdUser = await db.orm.users.create({
      fullName,
      email,
      password: hashedPassword,
      phone,
      role: "CLIENT",
      isActive: true,
    });

    // Always create the Client profile
    await db.orm.clients.create({
      userId: createdUser.id,
      address,
    });

    // Generate authentication token
    const token = signAuthToken({
      userId: String(createdUser.id),
      role: "CLIENT",
      email: createdUser.email,
    });

    const response = NextResponse.json(
      {
        message: "Client account si guul leh ayaa loo sameeyey.",
        user: {
          id: String(createdUser.id),
          fullName: createdUser.fullName,
          email: createdUser.email,
          phone: createdUser.phone,
          role: "CLIENT",
          isActive: createdUser.isActive,
        },
      },
      { status: 201 }
    );

    response.cookies.set(AUTH_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
      secure: process.env.NODE_ENV === "production",
    });

    return response;
  } catch (error) {
    console.error("CLIENT REGISTER ERROR:", error);

    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === 11000
    ) {
      return NextResponse.json(
        { error: "Email-kan horay ayaa loo isticmaalay." },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { error: "Khalad ayaa dhacay intii la diiwaangelinayey account-ka." },
      { status: 500 }
    );
  }
}
