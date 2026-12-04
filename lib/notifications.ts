
import { ObjectId, type Db } from "mongodb";

interface NotificationData {
  title: string;
  message: string;
  type: string;
}

export async function notifyUser(
  db: Db,
  userId: ObjectId,
  notification: NotificationData
) {
  try {
    await db.collection("notifications").insertOne({
      _id: new ObjectId(),
      userId,
      title: notification.title,
      message: notification.message,
      type: notification.type,
      isRead: false,
      createdAt: new Date(),
    });
  } catch (error) {
    // Notification failure should not cancel the main operation.
    console.error("NOTIFICATION ERROR:", error);
  }
}

export async function notifyAdmins(
  db: Db,
  notification: NotificationData
) {
  try {
    const admins = await db.collection("users").find({
      role: "ADMIN",
      isActive: true,
    }).project({ _id: 1 }).toArray();

    if (admins.length === 0) return;

    const now = new Date();

    await db.collection("notifications").insertMany(
      admins.map((admin) => ({
        _id: new ObjectId(),
        userId: admin._id,
        title: notification.title,
        message: notification.message,
        type: notification.type,
        isRead: false,
        createdAt: now,
      }))
    );
  } catch (error) {
    console.error("ADMIN NOTIFICATION ERROR:", error);
  }
}
