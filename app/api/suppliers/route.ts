
import { NextRequest, NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDatabase } from "@/lib/mongodb";
import { getAuthUser } from "@/lib/auth";
import { hashPassword } from "@/lib/password";
import { notifyAdmins, notifyUser } from "@/lib/notifications";
// app/api/suppliers/route.ts

export async function GET() {
  try {
    const auth = await getAuthUser();

    if (!auth) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    if (auth.role !== "ADMIN" && auth.role !== "SUPPLIER") {
      return NextResponse.json({ message: "Forbidden" }, { status: 403 });
    }

    const db = await getDatabase();

    const filter =
      auth.role === "SUPPLIER"
        ? { userId: new ObjectId(auth.userId) }
        : {};

    const suppliers = await db.collection("suppliers").aggregate([
      { $match: filter },
      {
        $lookup: {
          from: "users",
          localField: "userId",
          foreignField: "_id",
          as: "user",
        },
      },
      { $unwind: "$user" },
      {
        $project: {
          _id: 1,
          userId: 1,
          companyName: 1,
          address: 1,
          createdAt: 1,
          updatedAt: 1,
          "user.fullName": 1,
          "user.email": 1,
          "user.phone": 1,
          "user.isActive": 1,
        },
      },
      { $sort: { createdAt: -1 } },
    ]).toArray();

    const formattedSuppliers = suppliers.map((supplier) => {
      const { _id, ...rest } = supplier;

      return {
        ...rest,
        id: _id.toString(),
      };
    });

    return NextResponse.json(formattedSuppliers);
  } catch (error) {
    console.error("GET SUPPLIERS ERROR:", error);

    return NextResponse.json(
      { message: "Failed to fetch suppliers" },
      { status: 500 }
    );
  }
}
export async function POST(req: NextRequest) {
  try {
    const auth = await getAuthUser();
    if (!auth || auth.role !== "ADMIN") {
      return NextResponse.json({ message: "Forbidden" }, { status: 403 });
    }

    const body = await req.json();
    const fullName = String(body.fullName || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");

    if (!fullName || !email || password.length < 8) {
      return NextResponse.json(
        { message: "Full name, email and password (at least 8 characters) are required" },
        { status: 400 }
      );
    }

    const db = await getDatabase();
    const users = db.collection("users");

    if (await users.findOne({ email })) {
      return NextResponse.json({ message: "Email already exists" }, { status: 409 });
    }

    const now = new Date();
    const userId = new ObjectId();

    await users.insertOne({
      _id: userId,
      fullName,
      email,
      password: await hashPassword(password),
      phone: body.phone ? String(body.phone) : null,
      role: "SUPPLIER",
      isActive: true,
      createdAt: now,
      updatedAt: now,
    });

    await db.collection("suppliers").insertOne({
      userId,
      companyName: body.companyName ? String(body.companyName).trim() : null,
      address: body.address ? String(body.address).trim() : null,
      createdAt: now,
      updatedAt: now,
    });

    // Notify Admins
    await notifyAdmins(db, {
      title: "New Supplier Created",
      message: `${fullName} has been added as a new supplier.`,
      type: "SUPPLIER",
    });

    // Welcome notification for the new Supplier
    await notifyUser(db, userId, {
      title: "Welcome, Supplier!",
      message: "Your supplier account has been successfully created.",
      type: "INFO",
    });
    return NextResponse.json({
      message: "Supplier created successfully",
      userId: userId.toString(),
    }, { status: 201 });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ message: "Failed to create supplier" }, { status: 500 });
  }
}
