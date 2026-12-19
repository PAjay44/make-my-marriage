import { MongoClient } from "mongodb";
let client: MongoClient | undefined;
export function mongoClient() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("Configure MONGODB_URI.");
  return (client ??= new MongoClient(uri));
}
export function database() {
  return mongoClient().db(process.env.MONGODB_DB_NAME || undefined);
}
