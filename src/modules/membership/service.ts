import type { ClientSession } from "mongodb";
import { database } from "@/lib/mongodb";
type Membership = {
  _id: { weddingId: string; userId: string };
  weddingId: string;
  userId: string;
  role: "ADMIN";
  status: "ACTIVE";
  createdAt: Date;
};
function memberships() {
  return database().collection<Membership>("wedding_memberships");
}
export async function addWeddingAdmin(
  weddingId: string,
  userId: string,
  session: ClientSession,
) {
  const membershipId = { weddingId, userId };
  await memberships().updateOne(
    { _id: membershipId, weddingId, userId, role: "ADMIN", status: "ACTIVE" },
    {
      $setOnInsert: { createdAt: new Date() },
    },
    { session, upsert: true },
  );
}
export async function adminWeddingIds(userId: string) {
  return memberships().distinct("weddingId", {
    userId,
    role: "ADMIN",
    status: "ACTIVE",
  });
}
export async function canOpenAdminWorkspace(userId: string, weddingId: string) {
  return !!(await memberships().findOne(
    { userId, weddingId, role: "ADMIN", status: "ACTIVE" },
    { projection: { _id: 1 } },
  ));
}
export async function weddingAdminIds(userId: string, weddingId: string) {
  if (!(await canOpenAdminWorkspace(userId, weddingId))) return [];
  return memberships().distinct("userId", {
    weddingId,
    role: "ADMIN",
    status: "ACTIVE",
  });
}
