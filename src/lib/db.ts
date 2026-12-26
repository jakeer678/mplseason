import { MongoClient, Db } from "mongodb";
const g = globalThis as unknown as { _mongo?: Promise<MongoClient>; _idx?: boolean };
export async function getDb(): Promise<Db> {
  if (!process.env.MONGODB_URI) throw new Error("MONGODB_URI is not set");
  g._mongo ??= new MongoClient(process.env.MONGODB_URI, {
    maxPoolSize: 5,
    minPoolSize: 0,
    maxIdleTimeMS: 60_000,
  }).connect();
  const db = (await g._mongo).db(process.env.MONGODB_DB);
  if (!g._idx) {
    await db.collection("players").createIndex({ mobileNumber: 1 }, { unique: true });
    await db.collection("players").createIndex({ registrationId: 1 }, { unique: true });
    await db.collection("admins").createIndex({ email: 1 }, { unique: true });
    g._idx = true;
  }
  return db;
}
