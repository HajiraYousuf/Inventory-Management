
import { NextRequest, NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDatabase } from "@/lib/mongodb";
import { getAuthUser } from "@/lib/auth";
import { hashPassword } from "@/lib/password";
import { compare } from "bcryptjs";

type Context = {
  params: Promise<{ id: string }>;
};

export async function GET(_req: NextRequest, { params }: Context) {
  try {
    const auth = await getAuthUser();

    if (!auth) {
      return NextResponse.json(
        { message: "Unauthorized" },
        { status: 401 }
      );
    }

    if (!["ADMIN", "CLIENT"].includes(auth.role ?? "")) {
      return NextResponse.json(
        { message: "Forbidden" },
        { status: 403 }
      );
    }

    const { id } = await params;

    if (!ObjectId.isValid(id)) {
      return NextResponse.json(
        { message: "Invalid client ID" },
        { status: 400 }
      );
    }

    const db = await getDatabase();

    const client = await db.collection("clients").findOne({
      _id: new ObjectId(id),
    });

    if (!client) {
      return NextResponse.json(
        { message: "Client not found" },
        { status: 404 }
      );
    }

    // Client wuxuu arki karaa profile-kiisa oo keliya
    if (
      auth.role === "CLIENT" &&
      String(client.userId) !== String(auth.userId)
    ) {
      return NextResponse.json(
        { message: "You can only access your own profile" },
        { status: 403 }
      );
    }

    const user = await db.collection("users").findOne(
      { _id: client.userId },
      {
        projection: {
          password: 0,
        },
      }
    );

    if (!user) {
      return NextResponse.json(
        { message: "User not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      client: {
        id: client._id.toString(),
        userId: client.userId.toString(),
        address: client.address ?? "",
        createdAt: client.createdAt,
        updatedAt: client.updatedAt,
        user: {
          id: user._id.toString(),
          fullName: user.fullName,
          email: user.email,
          phone: user.phone ?? "",
          role: user.role,
          isActive: user.isActive,
        },
      },
    });
  } catch (error) {
    console.error("GET CLIENT ERROR:", error);

    return NextResponse.json(
      { message: "Failed to get client profile" },
      { status: 500 }
    );
  }
}

export async function PUT(req: NextRequest, { params }: Context) {
  try {
    const auth = await getAuthUser();

    if (!auth) {
      return NextResponse.json(
        { message: "Unauthorized" },
        { status: 401 }
      );
    }

    if (!["ADMIN", "CLIENT"].includes(auth.role ?? "")) {
      return NextResponse.json(
        { message: "Forbidden" },
        { status: 403 }
      );
    }

    const { id } = await params;

    if (!ObjectId.isValid(id)) {
      return NextResponse.json(
        { message: "Invalid client ID" },
        { status: 400 }
      );
    }

    const db = await getDatabase();
    const clientId = new ObjectId(id);

    const client = await db.collection("clients").findOne({
      _id: clientId,
    });

    if (!client) {
      return NextResponse.json(
        { message: "Client not found" },
        { status: 404 }
      );
    }

    // Client ma beddeli karo profile qof kale leeyahay
    if (
      auth.role === "CLIENT" &&
      String(client.userId) !== String(auth.userId)
    ) {
      return NextResponse.json(
        { message: "You can only edit your own profile" },
        { status: 403 }
      );
    }

    const body = await req.json();

    const userUpdate: Record<string, unknown> = {
      updatedAt: new Date(),
    };

    // Full Name
    if (body.fullName !== undefined) {
      const fullName = String(body.fullName).trim();

      if (!fullName) {
        return NextResponse.json(
          { message: "Full name is required" },
          { status: 400 }
        );
      }

      userUpdate.fullName = fullName;
    }

    // Phone
    if (body.phone !== undefined) {
      userUpdate.phone = String(body.phone).trim();
    }

    // Address
    const clientUpdate: Record<string, unknown> = {
      updatedAt: new Date(),
    };

    if (body.address !== undefined) {
      clientUpdate.address = String(body.address).trim();
    }

    // Password change
    if (body.password !== undefined && String(body.password).trim()) {
      const password = String(body.password);
      const currentPassword = String(body.currentPassword ?? "");

      if (password.length < 8) {
        return NextResponse.json(
          { message: "New password must be at least 8 characters" },
          { status: 400 }
        );
      }

      // Client must verify their current password
      if (auth.role === "CLIENT") {
        if (!currentPassword) {
          return NextResponse.json(
            { message: "Current password is required" },
            { status: 400 }
          );
        }

        const currentUser = await db.collection("users").findOne({
          _id: client.userId,
        });

        if (!currentUser?.password) {
          return NextResponse.json(
            { message: "User account not found" },
            { status: 404 }
          );
        }

        const passwordMatches = await compare(
          currentPassword,
          String(currentUser.password)
        );

        if (!passwordMatches) {
          return NextResponse.json(
            { message: "Current password is incorrect" },
            { status: 400 }
          );
        }
      }

      userUpdate.password = await hashPassword(password);
    }
    // isActive waxaa beddeli kara Admin oo keliya
    if (auth.role === "ADMIN" && body.isActive !== undefined) {
      userUpdate.isActive = Boolean(body.isActive);
    }

    await db.collection("users").updateOne(
      { _id: client.userId },
      { $set: userUpdate }
    );

    await db.collection("clients").updateOne(
      { _id: clientId },
      { $set: clientUpdate }
    );

    return NextResponse.json({
      message: "Profile updated successfully",
    });
  } catch (error) {
    console.error("UPDATE CLIENT ERROR:", error);

    return NextResponse.json(
      { message: "Failed to update profile" },
      { status: 500 }
    );
  }
}

export async function DELETE(_req: NextRequest, { params }: Context) {
  try {
    const auth = await getAuthUser();

    if (!auth) {
      return NextResponse.json(
        { message: "Unauthorized" },
        { status: 401 }
      );
    }

    if (auth.role !== "ADMIN") {
      return NextResponse.json(
        { message: "Forbidden" },
        { status: 403 }
      );
    }

    const { id } = await params;

    if (!ObjectId.isValid(id)) {
      return NextResponse.json(
        { message: "Invalid client ID" },
        { status: 400 }
      );
    }

    const db = await getDatabase();
    const clientId = new ObjectId(id);

    const client = await db.collection("clients").findOne({
      _id: clientId,
    });

    if (!client) {
      return NextResponse.json(
        { message: "Client not found" },
        { status: 404 }
      );
    }

    const sales = await db.collection("sales").countDocuments({
      clientId,
    });

    if (sales > 0) {
      return NextResponse.json(
        {
          message:
            "Client has sales history. Deactivate the account instead.",
        },
        { status: 409 }
      );
    }

    await db.collection("clients").deleteOne({
      _id: clientId,
    });

    await db.collection("users").updateOne(
      { _id: client.userId },
      {
        $set: {
          isActive: false,
          updatedAt: new Date(),
        },
      }
    );

    return NextResponse.json({
      message: "Client deactivated successfully",
    });
  } catch (error) {
    console.error("DELETE CLIENT ERROR:", error);

    return NextResponse.json(
      { message: "Failed to deactivate client" },
      { status: 500 }
    );
  }
}
