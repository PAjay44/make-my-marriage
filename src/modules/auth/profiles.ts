import { ObjectId } from "mongodb";
import { database } from "@/lib/mongodb";

// Call only with IDs obtained from an authorized wedding membership.
export async function accountProfiles(ids: string[]) {
  const keys: (string | ObjectId)[] = ids.flatMap(
    (id): (string | ObjectId)[] =>
      ObjectId.isValid(id) ? [id, new ObjectId(id)] : [id],
  );
  const rows = await database()
    .collection<{
      _id: string | ObjectId;
      name: string;
      email: string;
    }>("user")
    .find({ _id: { $in: keys } }, { projection: { name: 1, email: 1 } })
    .toArray();
  return rows.map((row) => ({
    id: String(row._id),
    name: row.name,
    email: row.email,
  }));
}
