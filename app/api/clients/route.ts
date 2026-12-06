
import { NextRequest, NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDatabase } from "@/lib/mongodb";
import { getAuthUser } from "@/lib/auth";
import { hashPassword } from "@/lib/password";
import { notifyAdmins, notifyUser } from "@/lib/notifications";


export async function GET() {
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

    const db = await getDatabase();

    const filter =
      auth.role === "CLIENT"
        ? { userId: new ObjectId(auth.userId) }
        : {};

    const clients = await db.collection("clients").aggregate([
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
          address: 1,
          createdAt: 1,
          updatedAt: 1,
          "user._id": 1,
          "user.fullName": 1,
          "user.email": 1,
          "user.phone": 1,
          "user.role": 1,
          "user.isActive": 1,
        },
      },
      { $sort: { createdAt: -1 } },
    ]).toArray();

    const result = clients.map((client) => ({
      ...client,
      id: client._id.toString(),
      userId: client.userId.toString(),
      user: {
        ...client.user,
        id: client.user._id.toString(),
      },
    }));

    // Client wuxuu helayaa hal profile oo isaga u gaar ah
    if (auth.role === "CLIENT") {
      return NextResponse.json(result[0] ?? null);
    }

    return NextResponse.json(result);
  } catch (error) {
    console.error("GET CLIENTS ERROR:", error);

    return NextResponse.json(
      { message: "Failed to fetch clients" },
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
      role: "CLIENT",
      isActive: true,
      createdAt: now,
      updatedAt: now,
    });

    await db.collection("clients").insertOne({
      userId,
      address: body.address ? String(body.address).trim() : null,
      createdAt: now,
      updatedAt: now,
    });

    // Notify Admins
    await notifyAdmins(db, {
      title: "New Client Registered",
      message: `${fullName} has been added as a new client.`,
      type: "CLIENT",
    });

    // Welcome notification for the new Client
    await notifyUser(db, userId, {
      title: "Welcome!",
      message: "Your client account has been successfully created.",
      type: "INFO",
    });

    return NextResponse.json({
      message: "Client created successfully",
      userId: userId.toString(),
    }, { status: 201 });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ message: "Failed to create client" }, { status: 500 });
  }
}
