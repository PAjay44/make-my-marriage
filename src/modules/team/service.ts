import {
  canOpenAdminWorkspace,
  weddingAdminIds,
} from "@/modules/membership/service";
import { openWorkspace } from "@/modules/wedding/service";
import { accountProfiles } from "@/modules/auth/profiles";
import { teamEventManagers } from "@/modules/events/service";
import { teamOperators } from "@/modules/task/service";
import { dashboardInvite } from "@/modules/partner-invitation/service";

export async function weddingTeam(userId: string, weddingId: string) {
  if (!(await canOpenAdminWorkspace(userId, weddingId))) return null;
  const [wedding, ids, managers, operators, invite] = await Promise.all([
    openWorkspace(userId, weddingId),
    weddingAdminIds(userId, weddingId),
    teamEventManagers(userId, weddingId),
    teamOperators(userId, { weddingId }),
    dashboardInvite(userId, weddingId),
  ]);
  if (!wedding) return null;
  return {
    wedding: {
      id: wedding._id,
      name: wedding.brideName + " & " + wedding.groomName,
      date: wedding.weddingDate,
      creatorId: wedding.createdByUserId,
    },
    admins: await accountProfiles(ids),
    managers,
    ...operators,
    invite,
  };
}
