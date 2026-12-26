// Usage: npm run create-admin -- "Name" email@example.com Password123
import { MongoClient } from "mongodb";
import bcrypt from "bcryptjs";
const [name, email, password] = process.argv.slice(2);
if (!name || !email || !password || password.length < 8) { console.error('Usage: npm run create-admin -- "Name" email password(min 8 chars)'); process.exit(1); }
const c = await new MongoClient(process.env.MONGODB_URI).connect();
const db = c.db(process.env.MONGODB_DB);
await db.collection("admins").createIndex({ email: 1 }, { unique: true });
await db.collection("admins").insertOne({ name, email: email.toLowerCase(), passwordHash: await bcrypt.hash(password, 12), role: "committee", createdAt: new Date() });
console.log("Admin created:", email);
await c.close();
