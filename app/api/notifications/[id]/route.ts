
import { NextRequest, NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDatabase } from "@/lib/mongodb";
import { getAuthUser } from "@/lib/auth";

type Context = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, { params }: Context) {
  try {
    const auth = await getAuthUser();
    if (!auth) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    if (!ObjectId.isValid(id)) {
      return NextResponse.json({ message: "Invalid notification ID" }, { status: 400 });
    }

    const db = await getDatabase();
    const notification = await db.collection("notifications").findOne({
      _id: new ObjectId(id),
      userId: new ObjectId(auth.userId),
    });

    if (!notification) {
      return NextResponse.json({ message: "Notification not found" }, { status: 404 });
    }

    return NextResponse.json({ notification });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ message: "Failed to get notification" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest, { params }: Context) {
  try {
    const auth = await getAuthUser();
    if (!auth) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    if (!ObjectId.isValid(id)) {
      return NextResponse.json({ message: "Invalid notification ID" }, { status: 400 });
    }

    const body = await req.json();

    if (typeof body.isRead !== "boolean") {
      return NextResponse.json({ message: "isRead must be true or false" }, { status: 400 });
    }

    const db = await getDatabase();
    const result = await db.collection("notifications").updateOne(
      {
        _id: new ObjectId(id),
        userId: new ObjectId(auth.userId),
      },
      { $set: { isRead: body.isRead } }
    );

    if (!result.matchedCount) {
      return NextResponse.json({ message: "Notification not found" }, { status: 404 });
    }

    return NextResponse.json({ message: "Notification updated successfully" });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ message: "Failed to update notification" }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: Context) {
  try {
    const auth = await getAuthUser();
    if (!auth) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    if (!ObjectId.isValid(id)) {
      return NextResponse.json({ message: "Invalid notification ID" }, { status: 400 });
    }

    const db = await getDatabase();
    const result = await db.collection("notifications").deleteOne({
      _id: new ObjectId(id),
      userId: new ObjectId(auth.userId),
    });

    if (!result.deletedCount) {
      return NextResponse.json({ message: "Notification not found" }, { status: 404 });
    }

    return NextResponse.json({ message: "Notification deleted successfully" });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ message: "Failed to delete notification" }, { status: 500 });
  }
}
