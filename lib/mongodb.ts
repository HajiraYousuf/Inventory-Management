
import { MongoClient } from "mongodb";

const uri = process.env.DATABASE_URL;

if (!uri) {
  throw new Error("DATABASE_URL is missing");
}

const globalForMongo = globalThis as typeof globalThis & {
  mongoClient?: MongoClient;
};

const client =
  globalForMongo.mongoClient ?? new MongoClient(uri);

if (process.env.NODE_ENV !== "production") {
  globalForMongo.mongoClient = client;
}

const databaseName = new URL(uri).pathname.replace("/", "");

if (!databaseName) {
  throw new Error("Database name is missing in DATABASE_URL");
}

export async function getDatabase() {
  await client.connect();
  return client.db(databaseName);
}
