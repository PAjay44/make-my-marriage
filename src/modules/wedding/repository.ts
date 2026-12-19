import type { ClientSession } from "mongodb";
import { database } from "@/lib/mongodb";
import type { WeddingDetails } from "./schema";
export type Wedding = WeddingDetails & {
  _id: string;
  createdByUserId: string;
  createdAt: Date;
  creationFingerprint?: string;
  version?: number;
};
const weddings = () => database().collection<Wedding>("weddings");
export function insertWedding(wedding: Wedding, session: ClientSession) {
  return weddings().insertOne(wedding, { session });
}
export function findWedding(id: string) {
  return weddings().findOne({ _id: id });
}
export function listWeddings(ids: string[]) {
  return weddings()
    .find({ _id: { $in: ids } })
    .sort({ createdAt: -1 })
    .toArray();
}

export function findByCreator(createdByUserId: string) {
  return weddings().findOne({ createdByUserId });
}
export function updateDetails(
  id: string,
  version: number,
  details: WeddingDetails,
) {
  const revision =
    version === 0
      ? { $or: [{ version: 0 }, { version: { $exists: false } }] }
      : { version };
  return weddings().updateOne(
    { _id: id, ...revision },
    { $set: details, $inc: { version: 1 } },
  );
}
