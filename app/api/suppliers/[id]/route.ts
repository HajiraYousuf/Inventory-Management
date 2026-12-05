
import { NextRequest, NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDatabase } from "@/lib/mongodb";
import { getAuthUser } from "@/lib/auth";
import { notifyUser } from "@/lib/notifications";

type Context = {
  params: Promise<{ id: string }>;
};

type UpdateBody = {
  fullName?: unknown;
  phone?: unknown;
  companyName?: unknown;
  address?: unknown;
  isActive?: unknown;
};

// GET SINGLE SUPPLIER
export async function GET(
  _req: NextRequest,
  { params }: Context
) {
  try {
    const auth = await getAuthUser();

    if (!auth) {
      return NextResponse.json(
        { message: "Unauthorized" },
        { status: 401 }
      );
    }

    if (auth.role !== "ADMIN" && auth.role !== "SUPPLIER") {
      return NextResponse.json(
        { message: "Forbidden" },
        { status: 403 }
      );
    }

    const { id } = await params;

    if (!ObjectId.isValid(id)) {
      return NextResponse.json(
        { message: "Invalid supplier ID" },
        { status: 400 }
      );
    }

    const db = await getDatabase();
    const supplierId = new ObjectId(id);

    const supplier = await db.collection("suppliers").findOne({
      _id: supplierId,
    });

    if (!supplier) {
      return NextResponse.json(
        { message: "Supplier not found" },
        { status: 404 }
      );
    }

    // Supplier can only view their own profile.
    if (
      auth.role === "SUPPLIER" &&
      supplier.userId.toString() !== auth.userId
    ) {
      return NextResponse.json(
        { message: "You can only view your own profile" },
        { status: 403 }
      );
    }

    const user = await db.collection("users").findOne(
      { _id: supplier.userId },
      { projection: { password: 0 } }
    );

    if (!user) {
      return NextResponse.json(
        { message: "Supplier account not found" },
        { status: 404 }
      );
    }

    const { _id: supplierMongoId, userId, ...supplierData } = supplier;
    const { _id: userMongoId, ...userData } = user;

    return NextResponse.json({
      supplier: {
        ...supplierData,
        id: supplierMongoId.toString(),
        userId: userId.toString(),
        user: {
          ...userData,
          id: userMongoId.toString(),
        },
      },
    });
  } catch (error) {
    console.error("GET SINGLE SUPPLIER ERROR:", error);

    return NextResponse.json(
      { message: "Failed to get supplier" },
      { status: 500 }
    );
  }
}

// UPDATE SUPPLIER
export async function PUT(
  req: NextRequest,
  { params }: Context
) {
  try {
    const auth = await getAuthUser();

    if (!auth) {
      return NextResponse.json(
        { message: "Unauthorized" },
        { status: 401 }
      );
    }

    if (auth.role !== "ADMIN" && auth.role !== "SUPPLIER") {
      return NextResponse.json(
        { message: "Forbidden" },
        { status: 403 }
      );
    }

    const { id } = await params;

    if (!ObjectId.isValid(id)) {
      return NextResponse.json(
        { message: "Invalid supplier ID" },
        { status: 400 }
      );
    }

    const body: UpdateBody = await req.json();

    const db = await getDatabase();
    const supplierId = new ObjectId(id);

    const supplier = await db.collection("suppliers").findOne({
      _id: supplierId,
    });

    if (!supplier) {
      return NextResponse.json(
        { message: "Supplier not found" },
        { status: 404 }
      );
    }

    // Supplier can only update their own profile.
    if (
      auth.role === "SUPPLIER" &&
      supplier.userId.toString() !== auth.userId
    ) {
      return NextResponse.json(
        { message: "You can only update your own profile" },
        { status: 403 }
      );
    }

    // Only Admin can activate or deactivate supplier accounts.
    if (auth.role === "SUPPLIER" && body.isActive !== undefined) {
      return NextResponse.json(
        { message: "You cannot change your account status" },
        { status: 403 }
      );
    }

    const userUpdate: Record<string, unknown> = {
      updatedAt: new Date(),
    };

    const supplierUpdate: Record<string, unknown> = {
      updatedAt: new Date(),
    };

    // Full Name
    if (body.fullName !== undefined) {
      if (
        typeof body.fullName !== "string" ||
        body.fullName.trim().length < 2 ||
        body.fullName.trim().length > 100
      ) {
        return NextResponse.json(
          { message: "Full name must be between 2 and 100 characters" },
          { status: 400 }
        );
      }

      userUpdate.fullName = body.fullName.trim();
    }

    // Phone
    if (body.phone !== undefined) {
      if (
        body.phone !== null &&
        typeof body.phone !== "string"
      ) {
        return NextResponse.json(
          { message: "Invalid phone number" },
          { status: 400 }
        );
      }

      const phone =
        typeof body.phone === "string"
          ? body.phone.trim()
          : "";

      if (phone.length > 30) {
        return NextResponse.json(
          { message: "Phone number is too long" },
          { status: 400 }
        );
      }

      userUpdate.phone = phone || null;
    }

    // Company Name
    if (body.companyName !== undefined) {
      if (
        body.companyName !== null &&
        typeof body.companyName !== "string"
      ) {
        return NextResponse.json(
          { message: "Invalid company name" },
          { status: 400 }
        );
      }

      const companyName =
        typeof body.companyName === "string"
          ? body.companyName.trim()
          : "";

      if (companyName.length > 150) {
        return NextResponse.json(
          { message: "Company name is too long" },
          { status: 400 }
        );
      }

      supplierUpdate.companyName = companyName || null;
    }

    // Address
    if (body.address !== undefined) {
      if (
        body.address !== null &&
        typeof body.address !== "string"
      ) {
        return NextResponse.json(
          { message: "Invalid address" },
          { status: 400 }
        );
      }

      const address =
        typeof body.address === "string"
          ? body.address.trim()
          : "";

      if (address.length > 300) {
        return NextResponse.json(
          { message: "Address is too long" },
          { status: 400 }
        );
      }

      supplierUpdate.address = address || null;
    }

    // Account status: Admin only
    if (body.isActive !== undefined) {
      if (
        auth.role !== "ADMIN" ||
        typeof body.isActive !== "boolean"
      ) {
        return NextResponse.json(
          { message: "Only Admin can change account status" },
          { status: 403 }
        );
      }

      userUpdate.isActive = body.isActive;
    }

    // Update user information
    const userResult = await db.collection("users").updateOne(
      { _id: supplier.userId },
      { $set: userUpdate }
    );

    if (userResult.matchedCount === 0) {
      return NextResponse.json(
        { message: "Supplier user account not found" },
        { status: 404 }
      );
    }

    // Update supplier company information
    await db.collection("suppliers").updateOne(
      { _id: supplierId, userId: supplier.userId },
      { $set: supplierUpdate }
    );

    // Notify supplier only when Admin changes account status.
    if (
      auth.role === "ADMIN" &&
      typeof body.isActive === "boolean" &&
      body.isActive !== supplier.isActive
    ) {
      await notifyUser(db, supplier.userId, {
        title: body.isActive
          ? "Account Activated"
          : "Account Deactivated",
        message: body.isActive
          ? "Your supplier account has been activated."
          : "Your supplier account has been deactivated.",
        type: "INFO",
      });
    }

    return NextResponse.json({
      message: "Supplier profile updated successfully",
    });
  } catch (error) {
    console.error("UPDATE SUPPLIER ERROR:", error);

    return NextResponse.json(
      { message: "Failed to update supplier" },
      { status: 500 }
    );
  }
}

// DEACTIVATE SUPPLIER - ADMIN ONLY
export async function DELETE(
  _req: NextRequest,
  { params }: Context
) {
  try {
    const auth = await getAuthUser();

    if (!auth || auth.role !== "ADMIN") {
      return NextResponse.json(
        { message: "Forbidden" },
        { status: 403 }
      );
    }

    const { id } = await params;

    if (!ObjectId.isValid(id)) {
      return NextResponse.json(
        { message: "Invalid supplier ID" },
        { status: 400 }
      );
    }

    const db = await getDatabase();
    const supplierId = new ObjectId(id);

    const supplier = await db.collection("suppliers").findOne({
      _id: supplierId,
    });

    if (!supplier) {
      return NextResponse.json(
        { message: "Supplier not found" },
        { status: 404 }
      );
    }

    const result = await db.collection("users").updateOne(
      { _id: supplier.userId },
      {
        $set: {
          isActive: false,
          updatedAt: new Date(),
        },
      }
    );

    if (result.matchedCount === 0) {
      return NextResponse.json(
        { message: "Supplier user account not found" },
        { status: 404 }
      );
    }

    await notifyUser(db, supplier.userId, {
      title: "Account Deactivated",
      message:
        "Your supplier account has been deactivated by the administrator.",
      type: "INFO",
    });

    // Keep supplier document and purchase relationships.
    return NextResponse.json({
      message: "Supplier deactivated successfully",
    });
  } catch (error) {
    console.error("DEACTIVATE SUPPLIER ERROR:", error);

    return NextResponse.json(
      { message: "Failed to deactivate supplier" },
      { status: 500 }
    );
  }
}
