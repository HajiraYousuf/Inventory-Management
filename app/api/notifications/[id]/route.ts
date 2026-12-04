import { NextRequest, NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDatabase } from "@/lib/mongodb";
import { getAuthUser } from "@/lib/auth";

interface RouteContext {
  params: Promise<{ id: string }>;
}

// PATCH: Hal notification ka dhig read
export async function PATCH(
  _req: NextRequest,
  context: RouteContext
) {
  try {
    const auth = await getAuthUser();

    if (!auth || !ObjectId.isValid(auth.userId)) {
      return NextResponse.json(
        { message: "Unauthorized" },
        { status: 401 }
      );
    }

    const { id } = await context.params;

    if (!ObjectId.isValid(id)) {
      return NextResponse.json(
        { message: "Invalid notification ID" },
        { status: 400 }
      );
    }

    const db = await getDatabase();

    const result = await db.collection("notifications").updateOne(
      {
        _id: new ObjectId(id),
        userId: new ObjectId(auth.userId),
      },
      {
        $set: { isRead: true },
      }
    );

    if (result.matchedCount === 0) {
      return NextResponse.json(
        { message: "Notification not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      message: "Notification marked as read",
    });
  } catch (error) {
    console.error("PATCH notification error:", error);

    return NextResponse.json(
      { message: "Failed to update notification" },
      { status: 500 }
    );
  }
}

// DELETE: Tirtir notification-ka user-ka iska leh
export async function DELETE(
  _req: NextRequest,
  context: RouteContext
) {
  try {
    const auth = await getAuthUser();

    if (!auth || !ObjectId.isValid(auth.userId)) {
      return NextResponse.json(
        { message: "Unauthorized" },
        { status: 401 }
      );
    }

    const { id } = await context.params;

    if (!ObjectId.isValid(id)) {
      return NextResponse.json(
        { message: "Invalid notification ID" },
        { status: 400 }
      );
    }

    const db = await getDatabase();

    const result = await db.collection("notifications").deleteOne({
      _id: new ObjectId(id),
      userId: new ObjectId(auth.userId),
    });

    if (result.deletedCount === 0) {
      return NextResponse.json(
        { message: "Notification not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      message: "Notification deleted successfully",
    });
  } catch (error) {
    console.error("DELETE notification error:", error);

    return NextResponse.json(
      { message: "Failed to delete notification" },
      { status: 500 }
    );
  }
}