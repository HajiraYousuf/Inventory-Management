
import { NextRequest, NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDatabase } from "@/lib/mongodb";
import { getAuthUser } from "@/lib/auth";

export async function GET() {
  try {
    const auth = await getAuthUser();
    if (!auth) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

    const db = await getDatabase();

    const notifications = await db.collection("notifications")
      .find({ userId: new ObjectId(auth.userId) })
      .sort({ createdAt: -1 })
      .limit(100)
      .toArray();

    const unreadCount = notifications.filter((item) => !item.isRead).length;

    return NextResponse.json({
      notifications: notifications.map((item) => ({
        ...item,
        id: item._id.toString(),
        _id: undefined,
      })),
      unreadCount,
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ message: "Failed to fetch notifications" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const auth = await getAuthUser();
    if (!auth) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

    const body = await req.json();
    const db = await getDatabase();
    const collection = db.collection("notifications");

    if (body.markAllRead === true) {
      await collection.updateMany(
        { userId: new ObjectId(auth.userId), isRead: false },
        { $set: { isRead: true } }
      );

      return NextResponse.json({ message: "All notifications marked as read" });
    }

    const id = String(body.id || "");

    if (!ObjectId.isValid(id)) {
      return NextResponse.json({ message: "Valid notification ID is required" }, { status: 400 });
    }

    const result = await collection.updateOne(
      {
        _id: new ObjectId(id),
        userId: new ObjectId(auth.userId),
      },
      { $set: { isRead: true } }
    );

    if (!result.matchedCount) {
      return NextResponse.json({ message: "Notification not found" }, { status: 404 });
    }

    return NextResponse.json({ message: "Notification marked as read" });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ message: "Failed to update notification" }, { status: 500 });
  }
}
