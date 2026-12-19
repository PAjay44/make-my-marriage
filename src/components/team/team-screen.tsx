import type { ReactNode } from "react";
import { TeamWorkspaceShell } from "./workspace-shell";
import type { WorkspaceSection } from "./workspace-navigation";
import { teamWorkspaceAccess } from "@/modules/workspace-access/service";
import { workspaceWeddingDetails } from "@/modules/wedding/service";

// Call after the destination's own authorization check.
export async function TeamScreen({
  user,
  weddingId,
  active,
  children,
}: {
  user: { id: string; name: string };
  weddingId: string;
  active: WorkspaceSection;
  children: ReactNode;
}) {
  const access = await teamWorkspaceAccess(user.id, weddingId);
  if (!access) return children;
  const wedding = await workspaceWeddingDetails(weddingId);
  if (!wedding) return children;
  return (
    <TeamWorkspaceShell
      id={weddingId}
      weddingName={wedding.name}
      userName={user.name}
      role={access.role}
      active={active}
    >
      {children}
    </TeamWorkspaceShell>
  );
}
