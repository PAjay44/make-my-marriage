import { createHash } from "node:crypto";
import { MongoServerError } from "mongodb";
import { mongoClient } from "@/lib/mongodb";
import {
  addWeddingAdmin,
  adminWeddingIds,
  canOpenAdminWorkspace,
} from "@/modules/membership/service";
import {
  findWedding,
  insertWedding,
  listWeddings,
  findByCreator,
  updateDetails,
} from "./repository";
import { weddingSchema, type WeddingDetails } from "./schema";
export class WeddingConflict extends Error {}
export async function createWedding(
  userId: string,
  key: string,
  input: WeddingDetails,
) {
  const details = weddingSchema.parse(input);
  const fingerprint = createHash("sha256")
    .update(JSON.stringify([key, details]))
    .digest("hex");
  const legacyId = createHash("sha256")
    .update(JSON.stringify([userId, key]))
    .digest("hex");
  async function replayExisting() {
    const existing = await findByCreator(userId);
    if (!existing) return null;
    const replay =
      existing.creationFingerprint === fingerprint ||
      (existing._id === legacyId &&
        JSON.stringify(weddingSchema.parse(existing)) ===
          JSON.stringify(details));
    if (replay && (await canOpenAdminWorkspace(userId, existing._id)))
      return existing._id;
    throw new WeddingConflict(
      "You already have a wedding. Open your workspace to edit it.",
    );
  }
  const existing = await replayExisting();
  if (existing) return existing;
  // One stable MongoDB primary key per creator also serializes simultaneous first submissions.
  const id = createHash("sha256")
    .update(JSON.stringify(["wedding-owner", userId]))
    .digest("hex");
  try {
    await mongoClient().withSession((session) =>
      session.withTransaction(async () => {
        await insertWedding(
          {
            ...details,
            creationFingerprint: fingerprint,
            version: 0,
            _id: id,
            createdByUserId: userId,
            createdAt: new Date(),
          },
          session,
        );
        await addWeddingAdmin(id, userId, session);
      }),
    );
  } catch (error) {
    if (!(error instanceof MongoServerError && error.code === 11000))
      throw error;
    const replay = await replayExisting();
    if (replay) return replay;
    throw error;
  }
  return id;
}
export async function myWorkspaces(userId: string) {
  return listWeddings(await adminWeddingIds(userId));
}
export async function openWorkspace(userId: string, id: string) {
  return (await canOpenAdminWorkspace(userId, id)) ? findWedding(id) : null;
}

// Called by the team workspace after a live assignment has been verified.
export async function workspaceWeddingDetails(id: string) {
  const wedding = await findWedding(id);
  if (!wedding) return null;
  return {
    name: wedding.brideName + " & " + wedding.groomName,
    date: wedding.weddingDate,
    location: wedding.location,
    description: wedding.description,
  };
}

export async function ownedWeddingId(userId: string) {
  return (await findByCreator(userId))?._id;
}
export async function editWedding(
  userId: string,
  id: string,
  version: number,
  input: WeddingDetails,
) {
  if (!(await canOpenAdminWorkspace(userId, id))) return false;
  const result = await updateDetails(id, version, weddingSchema.parse(input));
  if (!result.matchedCount)
    throw new WeddingConflict(
      "Wedding details changed. Reload the page before saving again.",
    );
  return true;
}
