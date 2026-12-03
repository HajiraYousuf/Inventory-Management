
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
      return NextResponse.json({ message: "Invalid purchase ID" }, { status: 400 });
    }

    const db = await getDatabase();
    const purchaseId = new ObjectId(id);
    const purchase = await db.collection("purchases").findOne({ _id: purchaseId });

    if (!purchase) {
      return NextResponse.json({ message: "Purchase not found" }, { status: 404 });
    }

    const [items, payments, supplier] = await Promise.all([
      db.collection("purchase_items").find({ purchaseId }).toArray(),
      db.collection("payments").find({ purchaseId }).toArray(),
      db.collection("suppliers").findOne({ _id: purchase.supplierId }),
    ]);

    return NextResponse.json({ purchase, items, payments, supplier });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ message: "Failed to get purchase" }, { status: 500 });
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
      return NextResponse.json({ message: "Invalid purchase ID" }, { status: 400 });
    }

    const body = await req.json();
    const db = await getDatabase();

    const update: Record<string, unknown> = { updatedAt: new Date() };

    if (body.notes !== undefined) {
      update.notes = body.notes ? String(body.notes).trim() : null;
    }

    if (body.status !== undefined) {
      const allowed = ["PENDING", "RECEIVED", "CANCELLED"];
      if (!allowed.includes(String(body.status))) {
        return NextResponse.json({ message: "Invalid purchase status" }, { status: 400 });
      }
      update.status = String(body.status);
    }

    const result = await db.collection("purchases").updateOne(
      { _id: new ObjectId(id) },
      { $set: update }
    );

    if (!result.matchedCount) {
      return NextResponse.json({ message: "Purchase not found" }, { status: 404 });
    }

    return NextResponse.json({ message: "Purchase updated successfully" });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ message: "Failed to update purchase" }, { status: 500 });
  }
}

export async function DELETE() {
  return NextResponse.json(
    { message: "Purchases cannot be deleted because they affect stock and financial history." },
    { status: 409 }
  );
}
