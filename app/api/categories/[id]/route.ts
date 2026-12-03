
import { NextRequest, NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDatabase } from "@/lib/mongodb";
import { getAuthUser, requireRole } from "@/lib/auth";

type Context = { params: Promise<{ id: string }> };

export async function GET(
  _req: NextRequest,
  { params }: Context
) {
  try {
    const auth = await getAuthUser();
    if (!auth) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    if (!ObjectId.isValid(id)) {
      return NextResponse.json({ message: "Invalid category ID" }, { status: 400 });
    }

    const db = await getDatabase();
    const category = await db.collection("categories").findOne({
      _id: new ObjectId(id),
    });

    if (!category) {
      return NextResponse.json({ message: "Category not found" }, { status: 404 });
    }

    return NextResponse.json({ category });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ message: "Failed to get category" }, { status: 500 });
  }
}

export async function PUT(
  req: NextRequest,
  { params }: Context
) {
  try {
    const auth = await requireRole(["ADMIN"]);
    if (!auth) {
      return NextResponse.json({ message: "Forbidden" }, { status: 403 });
    }

    const { id } = await params;
    if (!ObjectId.isValid(id)) {
      return NextResponse.json({ message: "Invalid category ID" }, { status: 400 });
    }

    const body = await req.json();
    const name = String(body.name || "").trim();

    if (!name) {
      return NextResponse.json({ message: "Category name is required" }, { status: 400 });
    }

    const db = await getDatabase();
    const result = await db.collection("categories").updateOne(
      { _id: new ObjectId(id) },
      {
        $set: {
          name,
          description: body.description ? String(body.description).trim() : null,
          isActive: body.isActive !== false,
          updatedAt: new Date(),
        },
      }
    );

    if (!result.matchedCount) {
      return NextResponse.json({ message: "Category not found" }, { status: 404 });
    }

    return NextResponse.json({ message: "Category updated successfully" });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ message: "Failed to update category" }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: Context
) {
  try {
    const auth = await requireRole(["ADMIN"]);
    if (!auth) {
      return NextResponse.json({ message: "Forbidden" }, { status: 403 });
    }

    const { id } = await params;
    if (!ObjectId.isValid(id)) {
      return NextResponse.json({ message: "Invalid category ID" }, { status: 400 });
    }

    const db = await getDatabase();
    const categoryId = new ObjectId(id);

    const used = await db.collection("products").countDocuments({ categoryId });
    if (used > 0) {
      return NextResponse.json(
        { message: "This category has products. Deactivate it instead." },
        { status: 409 }
      );
    }

    const result = await db.collection("categories").deleteOne({ _id: categoryId });

    if (!result.deletedCount) {
      return NextResponse.json({ message: "Category not found" }, { status: 404 });
    }

    return NextResponse.json({ message: "Category deleted successfully" });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ message: "Failed to delete category" }, { status: 500 });
  }
}
