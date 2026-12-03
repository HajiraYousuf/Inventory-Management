
import { NextRequest, NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDatabase } from "@/lib/mongodb";
import { getAuthUser, requireRole } from "@/lib/auth";

type Context = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, { params }: Context) {
  try {
    const auth = await getAuthUser();
    if (!auth) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    if (!ObjectId.isValid(id)) {
      return NextResponse.json({ message: "Invalid client ID" }, { status: 400 });
    }

    const db = await getDatabase();
    const client = await db.collection("clients").findOne({ _id: new ObjectId(id) });

    if (!client) {
      return NextResponse.json({ message: "Client not found" }, { status: 404 });
    }

    const user = await db.collection("users").findOne(
      { _id: client.userId },
      { projection: { password: 0 } }
    );

    return NextResponse.json({ client: { ...client, user } });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ message: "Failed to get client" }, { status: 500 });
  }
}

export async function PUT(req: NextRequest, { params }: Context) {
  try {
    const auth = await requireRole(["ADMIN"]);
    if (!auth) {
      return NextResponse.json({ message: "Forbidden" }, { status: 403 });
    }

    const { id } = await params;
    if (!ObjectId.isValid(id)) {
      return NextResponse.json({ message: "Invalid client ID" }, { status: 400 });
    }

    const body = await req.json();
    const db = await getDatabase();
    const clientId = new ObjectId(id);
    const client = await db.collection("clients").findOne({ _id: clientId });

    if (!client) {
      return NextResponse.json({ message: "Client not found" }, { status: 404 });
    }

    const userUpdate: Record<string, unknown> = { updatedAt: new Date() };

    if (body.fullName !== undefined) userUpdate.fullName = String(body.fullName).trim();
    if (body.phone !== undefined) userUpdate.phone = String(body.phone).trim();
    if (body.isActive !== undefined) userUpdate.isActive = Boolean(body.isActive);

    if (body.fullName !== undefined && !userUpdate.fullName) {
      return NextResponse.json({ message: "Full name is required" }, { status: 400 });
    }

    await db.collection("users").updateOne(
      { _id: client.userId },
      { $set: userUpdate }
    );

    await db.collection("clients").updateOne(
      { _id: clientId },
      {
        $set: {
          address: body.address === undefined ? client.address : String(body.address).trim(),
          updatedAt: new Date(),
        },
      }
    );

    return NextResponse.json({ message: "Client updated successfully" });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ message: "Failed to update client" }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: Context) {
  try {
    const auth = await requireRole(["ADMIN"]);
    if (!auth) {
      return NextResponse.json({ message: "Forbidden" }, { status: 403 });
    }

    const { id } = await params;
    if (!ObjectId.isValid(id)) {
      return NextResponse.json({ message: "Invalid client ID" }, { status: 400 });
    }

    const db = await getDatabase();
    const clientId = new ObjectId(id);
    const client = await db.collection("clients").findOne({ _id: clientId });

    if (!client) {
      return NextResponse.json({ message: "Client not found" }, { status: 404 });
    }

    const sales = await db.collection("sales").countDocuments({ clientId });

    if (sales > 0) {
      return NextResponse.json(
        { message: "Client has sales history. Deactivate the account instead." },
        { status: 409 }
      );
    }

    await db.collection("clients").deleteOne({ _id: clientId });
    await db.collection("users").updateOne(
      { _id: client.userId },
      { $set: { isActive: false, updatedAt: new Date() } }
    );

    return NextResponse.json({ message: "Client deactivated successfully" });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ message: "Failed to deactivate client" }, { status: 500 });
  }
}
