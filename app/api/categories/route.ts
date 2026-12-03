
import { NextRequest, NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDatabase } from "@/lib/mongodb";
import { getAuthUser } from "@/lib/auth";

export async function GET() {
  try {
    const user = await getAuthUser();
    if (!user) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const db = await getDatabase();
    const categories = await db.collection("categories")
      .find()
      .sort({ createdAt: -1 })
      .toArray();

    return NextResponse.json(categories.map((item) => ({
      ...item,
      id: item._id.toString(),
      _id: undefined,
    })));
  } catch (error) {
    console.error(error);
    return NextResponse.json({ message: "Failed to fetch categories" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getAuthUser();
    if (!user || user.role !== "ADMIN") {
      return NextResponse.json({ message: "Forbidden" }, { status: 403 });
    }

    const body = await req.json();
    const name = String(body.name || "").trim();

    if (!name) {
      return NextResponse.json({ message: "Category name is required" }, { status: 400 });
    }

    const db = await getDatabase();
    const collection = db.collection("categories");

    if (await collection.findOne({ name })) {
      return NextResponse.json({ message: "Category already exists" }, { status: 409 });
    }

    const now = new Date();
    const result = await collection.insertOne({
      name,
      description: body.description ? String(body.description).trim() : null,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    });

    return NextResponse.json({
      message: "Category created successfully",
      id: result.insertedId.toString(),
    }, { status: 201 });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ message: "Failed to create category" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const user = await getAuthUser();
    if (!user || user.role !== "ADMIN") {
      return NextResponse.json({ message: "Forbidden" }, { status: 403 });
    }

    const id = req.nextUrl.searchParams.get("id");
    if (!id || !ObjectId.isValid(id)) {
      return NextResponse.json({ message: "Valid category ID is required" }, { status: 400 });
    }

    const body = await req.json();
    const update: Record<string, unknown> = {
      updatedAt: new Date(),
    };

    if (body.name !== undefined) update.name = String(body.name).trim();
    if (body.description !== undefined) update.description = body.description;
    if (body.isActive !== undefined) update.isActive = Boolean(body.isActive);

    const db = await getDatabase();
    const result = await db.collection("categories").updateOne(
      { _id: new ObjectId(id) },
      { $set: update }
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

export async function DELETE(req: NextRequest) {
  try {
    const user = await getAuthUser();
    if (!user || user.role !== "ADMIN") {
      return NextResponse.json({ message: "Forbidden" }, { status: 403 });
    }

    const id = req.nextUrl.searchParams.get("id");
    if (!id || !ObjectId.isValid(id)) {
      return NextResponse.json({ message: "Valid category ID is required" }, { status: 400 });
    }

    const db = await getDatabase();
    const categoryId = new ObjectId(id);

    const hasProducts = await db.collection("products").findOne({
      categoryId,
    });

    if (hasProducts) {
      return NextResponse.json(
        { message: "Cannot delete a category that has products. Deactivate it instead." },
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
