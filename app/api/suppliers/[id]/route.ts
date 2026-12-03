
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
      return NextResponse.json({ message: "Invalid supplier ID" }, { status: 400 });
    }

    const db = await getDatabase();
    const supplier = await db.collection("suppliers").findOne({ _id: new ObjectId(id) });

    if (!supplier) {
      return NextResponse.json({ message: "Supplier not found" }, { status: 404 });
    }

    const user = await db.collection("users").findOne(
      { _id: supplier.userId },
      { projection: { password: 0 } }
    );

    return NextResponse.json({ supplier: { ...supplier, user } });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ message: "Failed to get supplier" }, { status: 500 });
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
      return NextResponse.json({ message: "Invalid supplier ID" }, { status: 400 });
    }

    const body = await req.json();
    const db = await getDatabase();
    const supplierId = new ObjectId(id);

    const supplier = await db.collection("suppliers").findOne({ _id: supplierId });
    if (!supplier) {
      return NextResponse.json({ message: "Supplier not found" }, { status: 404 });
    }

    const userUpdate: Record<string, unknown> = { updatedAt: new Date() };

    if (body.fullName !== undefined) userUpdate.fullName = String(body.fullName).trim();
    if (body.phone !== undefined) userUpdate.phone = String(body.phone).trim();
    if (body.isActive !== undefined) userUpdate.isActive = Boolean(body.isActive);

    if (body.fullName !== undefined && !userUpdate.fullName) {
      return NextResponse.json({ message: "Full name is required" }, { status: 400 });
    }

    await db.collection("users").updateOne(
      { _id: supplier.userId },
      { $set: userUpdate }
    );

    await db.collection("suppliers").updateOne(
      { _id: supplierId },
      {
        $set: {
          companyName: body.companyName === undefined ? supplier.companyName : String(body.companyName).trim(),
          address: body.address === undefined ? supplier.address : String(body.address).trim(),
          updatedAt: new Date(),
        },
      }
    );

    return NextResponse.json({ message: "Supplier updated successfully" });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ message: "Failed to update supplier" }, { status: 500 });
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
      return NextResponse.json({ message: "Invalid supplier ID" }, { status: 400 });
    }

    const db = await getDatabase();
    const supplierId = new ObjectId(id);
    const supplier = await db.collection("suppliers").findOne({ _id: supplierId });

    if (!supplier) {
      return NextResponse.json({ message: "Supplier not found" }, { status: 404 });
    }

    const [products, purchases] = await Promise.all([
      db.collection("products").countDocuments({ supplierId }),
      db.collection("purchases").countDocuments({ supplierId }),
    ]);

    if (products || purchases) {
      return NextResponse.json(
        { message: "Supplier has related records. Deactivate the account instead." },
        { status: 409 }
      );
    }

    await db.collection("suppliers").deleteOne({ _id: supplierId });
    await db.collection("users").updateOne(
      { _id: supplier.userId },
      { $set: { isActive: false, updatedAt: new Date() } }
    );

    return NextResponse.json({ message: "Supplier deactivated successfully" });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ message: "Failed to deactivate supplier" }, { status: 500 });
  }
}
