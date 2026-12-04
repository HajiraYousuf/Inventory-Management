import { NextRequest, NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDatabase } from "@/lib/mongodb";
import { getAuthUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

// GET: Soo qaad notifications-ka user-ka login-ka ku jira
export async function GET() {
  try {
    const auth = await getAuthUser();

    if (!auth || !ObjectId.isValid(auth.userId)) {
      return NextResponse.json(
        { message: "Unauthorized" },
        { status: 401 }
      );
    }

    const db = await getDatabase();
    const userId = new ObjectId(auth.userId);

    const notifications = await db
      .collection("notifications")
      .find({ userId })
      .sort({ createdAt: -1 })
      .limit(100)
      .toArray();

    const unreadCount = await db
      .collection("notifications")
      .countDocuments({
        userId,
        isRead: false,
      });

    return NextResponse.json({
      notifications: notifications.map((notification) => ({
        id: notification._id.toString(),
        userId: notification.userId.toString(),
        title: notification.title,
        message: notification.message,
        type: notification.type,
        isRead: notification.isRead,
        createdAt: notification.createdAt,
      })),
      unreadCount,
    });
  } catch (error) {
    console.error("GET notifications error:", error);

    return NextResponse.json(
      { message: "Failed to fetch notifications" },
      { status: 500 }
    );
  }
}

// POST: Admin wuxuu notification u diri karaa user gaar ah
export async function POST(req: NextRequest) {
  try {
    const auth = await getAuthUser();

    if (!auth || auth.role !== "ADMIN") {
      return NextResponse.json(
        { message: "Forbidden" },
        { status: 403 }
      );
    }

    const body: {
      userId?: string;
      title?: string;
      message?: string;
      type?: string;
    } = await req.json();

    const userId = body.userId?.trim();
    const title = body.title?.trim();
    const message = body.message?.trim();
    const type = body.type?.trim() || "INFO";

    if (
      !userId ||
      !ObjectId.isValid(userId) ||
      !title ||
      !message
    ) {
      return NextResponse.json(
        { message: "Valid userId, title and message are required" },
        { status: 400 }
      );
    }

    if (title.length > 150 || message.length > 1000) {
      return NextResponse.json(
        { message: "Title or message is too long" },
        { status: 400 }
      );
    }

    const db = await getDatabase();

    const user = await db.collection("users").findOne({
      _id: new ObjectId(userId),
    });

    if (!user) {
      return NextResponse.json(
        { message: "User not found" },
        { status: 404 }
      );
    }

    const notification = {
      _id: new ObjectId(),
      userId: new ObjectId(userId),
      title,
      message,
      type,
      isRead: false,
      createdAt: new Date(),
    };

    await db.collection("notifications").insertOne(notification);

    return NextResponse.json(
      {
        message: "Notification created successfully",
        notification: {
          id: notification._id.toString(),
          userId: notification.userId.toString(),
          title: notification.title,
          message: notification.message,
          type: notification.type,
          isRead: notification.isRead,
          createdAt: notification.createdAt,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST notification error:", error);

    return NextResponse.json(
      { message: "Failed to create notification" },
      { status: 500 }
    );
  }
}

// PATCH: Dhammaan notifications-ka user-ka ka dhig read
export async function PATCH() {
  try {
    const auth = await getAuthUser();

    if (!auth || !ObjectId.isValid(auth.userId)) {
      return NextResponse.json(
        { message: "Unauthorized" },
        { status: 401 }
      );
    }

    const db = await getDatabase();

    const result = await db.collection("notifications").updateMany(
      {
        userId: new ObjectId(auth.userId),
        isRead: false,
      },
      {
        $set: { isRead: true },
      }
    );

    return NextResponse.json({
      message: "All notifications marked as read",
      modifiedCount: result.modifiedCount,
    });
  } catch (error) {
    console.error("PATCH notifications error:", error);

    return NextResponse.json(
      { message: "Failed to update notifications" },
      { status: 500 }
    );
  }
}