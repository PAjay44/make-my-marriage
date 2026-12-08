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
export async function addFirstAdmin(
  weddingId: string,
  userId: string,
  session: ClientSession,
) {
  await memberships().insertOne(
    {
      _id: { weddingId, userId },
      weddingId,
      userId,
      role: "ADMIN",
      status: "ACTIVE",
      createdAt: new Date(),
    },
    { session },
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
