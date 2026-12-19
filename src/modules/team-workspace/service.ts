import { teamWorkspaceAccess } from "@/modules/workspace-access/service";
import { workspaceEventSummaries } from "@/modules/events/service";
import {
  workspaceOperatorSummaries,
  workspaceTaskSummaries,
  guestOperatorPermissions,
} from "@/modules/task/service";
import { workspaceGuestSummaries } from "@/modules/guest/service";
import { workspaceVendorSummaries } from "@/modules/vendor/service";
import { workspaceWebsiteSummary } from "@/modules/wedding-website/service";
import { workspaceWeddingDetails } from "@/modules/wedding/service";
import { teamAlbumSummaries } from "@/modules/gallery/service";

// All reads are scoped to the wedding of a current, accepted assignment.
// Contact details, payment references and invitation tokens are never included.
export async function teamWorkspace(
  userId: string,
  weddingId: string,
  includeAlbums = false,
) {
  const access = await teamWorkspaceAccess(userId, weddingId);
  if (!access) return null;
  const [wedding, events, guests, vendors, website, albums] = await Promise.all(
    [
      workspaceWeddingDetails(weddingId),
      workspaceEventSummaries(weddingId),
      workspaceGuestSummaries(weddingId),
      workspaceVendorSummaries(weddingId),
      workspaceWebsiteSummary(weddingId),
      includeAlbums
        ? teamAlbumSummaries(userId, weddingId)
        : Promise.resolve([]),
    ],
  );
  if (!wedding) return null;
  const ids = events.map((event) => event.id);
  const [tasks, operators, permissions] = await Promise.all([
    workspaceTaskSummaries(ids),
    workspaceOperatorSummaries(ids),
    Promise.all(
      access.eventIds.map(async (id) => ({
        id,
        rights: access.managedIds.includes(id)
          ? []
          : ((await guestOperatorPermissions(userId, id)) ?? []),
      })),
    ),
  ]);
  return {
    access,
    wedding,
    events,
    guests,
    vendors,
    website,
    tasks,
    operators,
    permissions,
    albums,
  };
}
