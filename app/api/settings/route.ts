import { NextRequest, NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDatabase } from "@/lib/mongodb";
import { getAuthUser } from "@/lib/auth";

const SETTINGS_ID = new ObjectId("000000000000000000000001");

const DEFAULT_SETTINGS = {
  companyName: "Inventory Pro",
  companyEmail: "",
  phone: "",
  address: "",
  currency: "USD",
  lowStockAlert: 5,
};

const ALLOWED_CURRENCIES = ["USD", "EUR", "GBP", "SOS"];

export async function GET() {
  try {
    const auth = await getAuthUser();

    if (!auth || auth.role !== "ADMIN") {
      return NextResponse.json(
        { message: "Forbidden" },
        { status: 403 }
      );
    }

    const db = await getDatabase();

    const settings = await db.collection("settings").findOne({
      _id: SETTINGS_ID,
    });

    if (!settings) {
      return NextResponse.json({
        settings: {
          ...DEFAULT_SETTINGS,
          id: null,
        },
      });
    }

    return NextResponse.json({
      settings: {
        id: settings._id.toString(),
        companyName: settings.companyName,
        companyEmail: settings.companyEmail,
        phone: settings.phone ?? "",
        address: settings.address ?? "",
        currency: settings.currency,
        lowStockAlert: settings.lowStockAlert,
        createdAt: settings.createdAt,
        updatedAt: settings.updatedAt,
      },
    });
  } catch (error) {
    console.error("GET settings error:", error);

    return NextResponse.json(
      { message: "Failed to load settings" },
      { status: 500 }
    );
  }
}

export async function PUT(req: NextRequest) {
  try {
    const auth = await getAuthUser();

    if (!auth || auth.role !== "ADMIN") {
      return NextResponse.json(
        { message: "Forbidden" },
        { status: 403 }
      );
    }

    const body = (await req.json()) as Record<string, unknown>;

    const companyName =
      typeof body.companyName === "string"
        ? body.companyName.trim()
        : "";

    const companyEmail =
      typeof body.companyEmail === "string"
        ? body.companyEmail.trim().toLowerCase()
        : "";

    const phone =
      typeof body.phone === "string" ? body.phone.trim() : "";

    const address =
      typeof body.address === "string" ? body.address.trim() : "";

    const currency =
      typeof body.currency === "string" ? body.currency : "";

    const lowStockAlert = Number(body.lowStockAlert);

    if (!companyName) {
      return NextResponse.json(
        { message: "Company name is required" },
        { status: 400 }
      );
    }

    if (
      !companyEmail ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(companyEmail)
    ) {
      return NextResponse.json(
        { message: "Please enter a valid company email" },
        { status: 400 }
      );
    }

    if (!ALLOWED_CURRENCIES.includes(currency)) {
      return NextResponse.json(
        { message: "Invalid currency" },
        { status: 400 }
      );
    }

    if (
      !Number.isInteger(lowStockAlert) ||
      lowStockAlert < 0 ||
      lowStockAlert > 100000
    ) {
      return NextResponse.json(
        { message: "Low stock alert must be a valid non-negative number" },
        { status: 400 }
      );
    }

    const db = await getDatabase();
    const now = new Date();

    await db.collection("settings").updateOne(
      { _id: SETTINGS_ID },
      {
        $set: {
          companyName,
          companyEmail,
          phone,
          address,
          currency,
          lowStockAlert,
          updatedAt: now,
        },
        $setOnInsert: {
          _id: SETTINGS_ID,
          createdAt: now,
        },
      },
      { upsert: true }
    );

    const savedSettings = await db.collection("settings").findOne({
      _id: SETTINGS_ID,
    });

    if (!savedSettings) {
      throw new Error("Settings could not be retrieved after saving");
    }

    return NextResponse.json({
      message: "Settings saved successfully",
      settings: {
        id: savedSettings._id.toString(),
        companyName: savedSettings.companyName,
        companyEmail: savedSettings.companyEmail,
        phone: savedSettings.phone ?? "",
        address: savedSettings.address ?? "",
        currency: savedSettings.currency,
        lowStockAlert: savedSettings.lowStockAlert,
        createdAt: savedSettings.createdAt,
        updatedAt: savedSettings.updatedAt,
      },
    });
  } catch (error) {
    console.error("PUT settings error:", error);

    return NextResponse.json(
      { message: "Failed to save settings" },
      { status: 500 }
    );
  }
}