import { assignedEvents, taskEvent } from "@/modules/events/service";
import { operatorEventIds } from "@/modules/task/service";
import { canOpenAdminWorkspace } from "@/modules/membership/service";

// A live assignment is required for every non-admin wedding read or upload.
export async function teamWorkspaces(userId: string) {
  const [managed, operated] = await Promise.all([
    assignedEvents(userId),
    operatorEventIds(userId),
  ]);
  const ids = [...new Set([...managed.map((event) => event._id), ...operated])];
  const events = (await Promise.all(ids.map(taskEvent))).filter(
    (event) => event !== null,
  );
  const weddings = new Map<
    string,
    { role: "manager" | "operator"; eventIds: string[]; managedIds: string[] }
  >();
  const managedIds = new Set(managed.map((event) => event._id));
  for (const event of events) {
    const current = weddings.get(event.weddingId);
    const role = managedIds.has(event.id) ? "manager" : "operator";
    if (current) {
      current.eventIds.push(event.id);
      if (role === "manager") {
        current.role = role;
        current.managedIds.push(event.id);
      }
    } else
      weddings.set(event.weddingId, {
        role,
        eventIds: [event.id],
        managedIds: role === "manager" ? [event.id] : [],
      });
  }
  return weddings;
}

export async function teamWorkspaceAccess(userId: string, weddingId: string) {
  return (await teamWorkspaces(userId)).get(weddingId) ?? null;
}

export async function canContributeToWeddingAlbum(
  userId: string,
  weddingId: string,
) {
  return (
    (await canOpenAdminWorkspace(userId, weddingId)) ||
    !!(await teamWorkspaceAccess(userId, weddingId))
  );
}
