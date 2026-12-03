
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
      return NextResponse.json({ message: "Invalid sale ID" }, { status: 400 });
    }

    const db = await getDatabase();
    const saleId = new ObjectId(id);
    const sale = await db.collection("sales").findOne({ _id: saleId });

    if (!sale) {
      return NextResponse.json({ message: "Sale not found" }, { status: 404 });
    }

    // Clients may only view their own sales.
    if (auth.role === "CLIENT") {
      const client = await db.collection("clients").findOne({
        userId: new ObjectId(auth.userId),
      });

      if (!client || !sale.clientId || !sale.clientId.equals(client._id)) {
        return NextResponse.json({ message: "Forbidden" }, { status: 403 });
      }
    }

    const [items, payments, client] = await Promise.all([
      db.collection("sale_items").find({ saleId }).toArray(),
      db.collection("payments").find({ saleId }).toArray(),
      sale.clientId
        ? db.collection("clients").findOne({ _id: sale.clientId })
        : Promise.resolve(null),
    ]);

    return NextResponse.json({ sale, items, payments, client });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ message: "Failed to get sale" }, { status: 500 });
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
      return NextResponse.json({ message: "Invalid sale ID" }, { status: 400 });
    }

    const body = await req.json();
    const update: Record<string, unknown> = { updatedAt: new Date() };

    if (body.notes !== undefined) {
      update.notes = body.notes ? String(body.notes).trim() : null;
    }

    if (body.status !== undefined) {
      const allowed = ["PENDING", "COMPLETED", "CANCELLED"];
      if (!allowed.includes(String(body.status))) {
        return NextResponse.json({ message: "Invalid sale status" }, { status: 400 });
      }
      update.status = String(body.status);
    }

    const db = await getDatabase();
    const result = await db.collection("sales").updateOne(
      { _id: new ObjectId(id) },
      { $set: update }
    );

    if (!result.matchedCount) {
      return NextResponse.json({ message: "Sale not found" }, { status: 404 });
    }

    return NextResponse.json({ message: "Sale updated successfully" });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ message: "Failed to update sale" }, { status: 500 });
  }
}

export async function DELETE() {
  return NextResponse.json(
    { message: "Sales cannot be deleted because they affect stock and financial history." },
    { status: 409 }
  );
}
