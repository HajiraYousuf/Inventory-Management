
import { NextResponse } from "next/server";
import { getAuthUser } from "@/lib/auth";
import { ObjectId } from "mongodb";
import { getDatabase } from "@/lib/mongodb";

export async function GET() {
  try {
    const auth = await getAuthUser();

    if (!auth) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 }
      );
    }

    const db = await getDatabase();

    const user = await db.collection("users").findOne(
      { _id: new ObjectId(auth.userId) },
      { projection: { password: 0 } }
    );

    if (!user || !user.isActive) {
      return NextResponse.json(
        { success: false, message: "Account not found or inactive" },
        { status: 401 }
      );
    }

    return NextResponse.json({
      success: true,
      user: {
        id: user._id.toString(),
        userId: user._id.toString(),
        fullName: user.fullName,
        email: user.email,
        phone: user.phone ?? "",
        role: user.role,
        isActive: user.isActive,
      },
    });
  } catch (error) {
    console.error("AUTH ME ERROR:", error);

    return NextResponse.json(
      { success: false, message: "Failed to get user information" },
      { status: 500 }
    );
  }
}
