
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
      return NextResponse.json({ message: "Invalid payment ID" }, { status: 400 });
    }

    const db = await getDatabase();
    const payment = await db.collection("payments").findOne({ _id: new ObjectId(id) });

    if (!payment) {
      return NextResponse.json({ message: "Payment not found" }, { status: 404 });
    }

    if (auth.role !== "ADMIN" && payment.recordedById.toString() !== auth.userId) {
      return NextResponse.json({ message: "Forbidden" }, { status: 403 });
    }

    return NextResponse.json({ payment });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ message: "Failed to get payment" }, { status: 500 });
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
      return NextResponse.json({ message: "Invalid payment ID" }, { status: 400 });
    }

    const body = await req.json();
    const update: Record<string, unknown> = { updatedAt: new Date() };

    if (body.status !== undefined) {
      const allowed = ["PENDING", "COMPLETED", "FAILED", "CANCELLED"];
      if (!allowed.includes(String(body.status))) {
        return NextResponse.json({ message: "Invalid payment status" }, { status: 400 });
      }
      update.status = String(body.status);
    }

    if (body.reference !== undefined) {
      update.reference = body.reference ? String(body.reference).trim() : null;
    }

    if (body.notes !== undefined) {
      update.notes = body.notes ? String(body.notes).trim() : null;
    }

    const db = await getDatabase();
    const result = await db.collection("payments").updateOne(
      { _id: new ObjectId(id) },
      { $set: update }
    );

    if (!result.matchedCount) {
      return NextResponse.json({ message: "Payment not found" }, { status: 404 });
    }

    return NextResponse.json({ message: "Payment updated successfully" });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ message: "Failed to update payment" }, { status: 500 });
  }
}

export async function DELETE() {
  return NextResponse.json(
    { message: "Payments cannot be deleted. Change the payment status instead." },
    { status: 409 }
  );
}
