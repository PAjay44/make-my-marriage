import type { IconName } from "@/components/homepage/icons";

export const workspaceSections = [
  { key: "dashboard", label: "Dashboard", icon: "grid" },
  { key: "events", label: "Events", icon: "calendar" },
  { key: "tasks", label: "Tasks", icon: "task" },
  { key: "guests", label: "Guests & Invitations", icon: "mail" },
  { key: "team", label: "Team & Permissions", icon: "people" },
  { key: "vendors", label: "Vendors & Payments", icon: "wallet" },
  { key: "website", label: "Wedding Website", icon: "web" },
  { key: "photos", label: "Photo Albums", icon: "photos" },
  { key: "details", label: "Wedding Details", icon: "settings" },
] as const satisfies readonly { key: string; label: string; icon: IconName }[];

export type WorkspaceSection = (typeof workspaceSections)[number]["key"];
export function workspaceHref(id: string, section: WorkspaceSection) {
  return (
    "/team-workspace/" +
    id +
    (section === "dashboard" ? "" : "?section=" + section)
  );
}
