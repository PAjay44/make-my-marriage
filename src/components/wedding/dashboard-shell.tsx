"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createAuthClient } from "better-auth/react";
import { BrandMark, Icon, type IconName } from "@/components/homepage/icons";
const auth = createAuthClient();
const groups: [string, [string, IconName][]][] = [
  ["Overview", [["Dashboard", "grid"]]],
  [
    "Planning",
    [
      ["Events", "calendar"],
      ["Tasks", "task"],
    ],
  ],
  [
    "People",
    [
      ["Guests & Invitations", "mail"],
      ["Team & Permissions", "people"],
    ],
  ],
  ["Services", [["Vendors & Payments", "wallet"]]],
  [
    "Celebration",
    [
      ["Wedding Website", "web"],
      ["Photo Albums", "photos"],
    ],
  ],
  [
    "Other",
    [
      ["Notifications", "bell"],
      ["Wedding Settings", "settings"],
    ],
  ],
];
type Props = {
  id: string;
  weddingName: string;
  choices: { id: string; name: string }[];
  userName: string;
  email: string;
  children: ReactNode;
};
export function DashboardShell({
  id,
  weddingName,
  choices,
  userName,
  email,
  children,
}: Props) {
  const path = usePathname();
  const section = path.endsWith("/tasks")
    ? "Tasks"
    : path.endsWith("/events")
      ? "Events"
      : path.endsWith("/vendors")
        ? "Vendors & Payments"
        : path.endsWith("/team")
          ? "Team & Permissions"
          : path.includes("/website")
            ? "Wedding Website"
            : path.includes("/photos")
              ? "Photo Albums"
              : path.endsWith("/guests")
                ? "Guests & Invitations"
                : "Dashboard";
  const router = useRouter();
  const [compact, setCompact] = useState(false);
  const [menu, setMenu] = useState<
    "workspaces" | "notifications" | "account" | null
  >(null);
  const [error, setError] = useState("");
  const header = useRef<HTMLElement>(null);
  const drawer = useRef<HTMLDialogElement>(null);
  const initials = userName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((n) => Array.from(n)[0])
    .join("");
  useEffect(() => {
    if (!menu) return;
    function outside(e: PointerEvent) {
      if (e.target instanceof Node && !header.current?.contains(e.target))
        setMenu(null);
    }
    function escape(e: KeyboardEvent) {
      if (e.key === "Escape") {
        header.current
          ?.querySelector<HTMLButtonElement>('button[aria-expanded="true"]')
          ?.focus();
        setMenu(null);
      }
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [menu]);
  const pop =
    "absolute top-full z-30 mt-2 w-64 max-w-[85vw] rounded-md border border-home-line bg-white p-3 text-sm shadow-lg";
  function navigation(collapsed: boolean, mobile = false) {
    return (
      <div className="flex min-h-full flex-col">
        <div className="flex min-h-16 items-center justify-between gap-2 border-b border-home-line px-3">
          {!collapsed && (
            <Link
              href="/weddings"
              className="flex items-center gap-2 font-home-display text-2xl"
            >
              <BrandMark className="size-7" />
              Make My Marriage
            </Link>
          )}
          <button
            type="button"
            className="rounded p-2"
            aria-label={
              mobile
                ? "Close navigation"
                : collapsed
                  ? "Expand sidebar"
                  : "Collapse sidebar"
            }
            onClick={() =>
              mobile ? drawer.current?.close() : setCompact(!compact)
            }
          >
            <Icon name={mobile ? "close" : "menu"} />
          </button>
        </div>
        <nav aria-label="Wedding navigation" className="flex-1 space-y-3 p-3">
          {groups.map(([group, items]) => (
            <div key={group}>
              {!collapsed && (
                <p className="mb-1 px-2 text-[10px] font-semibold tracking-[.12em] text-home-muted uppercase">
                  {group}
                </p>
              )}
              {items.map(([name, icon]) => {
                if (
                  [
                    "Wedding Settings",
                    "Tasks",
                    "Events",
                    "Dashboard",
                    "Guests & Invitations",
                    "Vendors & Payments",
                    "Photo Albums",
                    "Wedding Website",
                    "Team & Permissions",
                  ].includes(name)
                ) {
                  const suffix =
                    name === "Tasks"
                      ? "/tasks"
                      : name === "Events"
                        ? "/events"
                        : name === "Wedding Settings"
                          ? "/edit"
                          : name === "Team & Permissions"
                            ? "/team"
                            : name === "Wedding Website"
                              ? "/website"
                              : name === "Vendors & Payments"
                                ? "/vendors"
                                : name === "Photo Albums"
                                  ? "/photos"
                                  : name === "Guests & Invitations"
                                    ? "/guests"
                                    : "";
                  return (
                    <Link
                      key={name}
                      title={name}
                      aria-label={name}
                      aria-current={section === name ? "page" : undefined}
                      href={"/weddings/" + id + suffix}
                      onClick={() => drawer.current?.close()}
                      className={
                        "flex min-h-9 items-center gap-3 rounded px-2 text-sm " +
                        (section === name
                          ? "bg-[#d0e8d9] font-semibold text-home-primary"
                          : "text-home-muted")
                      }
                    >
                      <Icon name={icon} className="size-[18px]" />
                      {!collapsed && name}
                    </Link>
                  );
                }
                const unavailable = name !== "Notifications";
                return (
                  <button
                    key={name}
                    type="button"
                    aria-label={name}
                    title={unavailable ? name + " is coming soon" : name}
                    disabled={unavailable}
                    className="flex min-h-9 w-full items-center gap-3 rounded px-2 text-left text-sm text-home-muted disabled:cursor-not-allowed"
                    onClick={() => {
                      drawer.current?.close();
                      setMenu("notifications");
                    }}
                  >
                    <Icon name={icon} className="size-[18px] shrink-0" />
                    {!collapsed && name}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>
        {!collapsed && (
          <div className="border-t border-home-line px-5 py-4 text-sm font-medium">
            Wedding Admin
            <p className="mt-1 text-xs font-normal text-home-muted">
              Full workspace access
            </p>
          </div>
        )}
      </div>
    );
  }
  if (/\/website\/(templates|edit|events|preview|publish)$/.test(path))
    return <div className="min-h-screen bg-home-surface">{children}</div>;

  return (
    <div className="flex min-h-dvh bg-home-surface font-home-body text-home-ink">
      <aside
        className={
          "sticky top-0 hidden h-dvh shrink-0 overflow-y-auto border-r border-home-line bg-home-paper lg:block " +
          (compact ? "w-16" : "w-72")
        }
      >
        {navigation(compact)}
      </aside>
      <dialog
        ref={drawer}
        aria-label="Workspace navigation"
        className="fixed inset-y-0 left-0 m-0 h-dvh max-h-none w-72 max-w-[85vw] overflow-y-auto bg-home-paper text-home-ink backdrop:bg-black/40"
        onClick={(e) => {
          if (e.target === drawer.current) drawer.current?.close();
        }}
      >
        {navigation(false, true)}
      </dialog>
      <div className="min-w-0 flex-1">
        <header
          ref={header}
          className="sticky top-0 z-20 flex h-16 items-center gap-2 border-b border-home-line bg-white px-3 sm:px-5 lg:px-8"
        >
          <button
            aria-label="Open navigation"
            className="p-2 lg:hidden"
            onClick={() => {
              setMenu(null);
              drawer.current?.showModal();
            }}
          >
            <Icon name="menu" />
          </button>
          <div className="relative min-w-0">
            <button
              aria-expanded={menu === "workspaces"}
              onClick={() =>
                setMenu(menu === "workspaces" ? null : "workspaces")
              }
              className="flex max-w-full items-center gap-2 rounded px-2 py-2 text-sm font-semibold"
            >
              <span className="truncate">{weddingName}</span>
              <Icon name="chevron" className="size-4 shrink-0" />
            </button>
            {menu === "workspaces" && (
              <div className={pop + " left-0"}>
                <p className="mb-2 text-xs text-home-muted">
                  Your wedding workspaces
                </p>
                <ul className="max-h-64 overflow-auto">
                  {choices.map((w) => (
                    <li key={w.id}>
                      <Link
                        aria-current={w.id === id ? "page" : undefined}
                        href={"/weddings/" + w.id}
                        onClick={() => setMenu(null)}
                        className="block rounded px-2 py-2 hover:bg-home-surface"
                      >
                        {w.name}
                        {w.id === id ? " ✓" : ""}
                      </Link>
                    </li>
                  ))}
                </ul>
                <Link
                  href={"/weddings/" + id + "/edit"}
                  className="mt-2 block border-t border-home-line px-2 pt-3"
                >
                  Edit wedding
                </Link>
              </div>
            )}
          </div>
          <span className="ml-3 hidden border-l border-home-line pl-5 text-sm text-home-muted lg:block">
            {section === "Dashboard" ? "Overview" : section}
          </span>
          <div className="ml-auto flex items-center gap-2">
            <div className="relative">
              <button
                aria-label="Notifications"
                aria-expanded={menu === "notifications"}
                className="p-2"
                onClick={() =>
                  setMenu(menu === "notifications" ? null : "notifications")
                }
              >
                <Icon name="bell" />
              </button>
              {menu === "notifications" && (
                <div className={pop + " right-0"}>
                  <strong>Notifications</strong>
                  <p className="mt-3 text-home-muted">Nothing to show yet.</p>
                </div>
              )}
            </div>
            <div className="relative">
              <button
                aria-label="Account menu"
                aria-expanded={menu === "account"}
                onClick={() => setMenu(menu === "account" ? null : "account")}
                className="flex items-center gap-2 rounded-full border border-home-line bg-home-paper p-1 lg:pr-3"
              >
                <span className="grid size-8 place-items-center rounded-full bg-home-primary text-xs font-medium text-white">
                  {initials}
                </span>
                <span className="hidden max-w-40 truncate text-sm lg:block">
                  {userName}
                </span>
              </button>
              {menu === "account" && (
                <div className={pop + " right-0"}>
                  <strong>{userName}</strong>
                  <p className="mb-3 break-all text-xs text-home-muted">
                    {email}
                  </p>
                  <Link
                    className="block border-t border-home-line py-2"
                    href="/weddings"
                  >
                    All Workspaces
                  </Link>
                  <button
                    className="block py-2"
                    onClick={async () => {
                      try {
                        const result = await auth.signOut();
                        if (result.error) throw Error();
                        router.replace("/login");
                        router.refresh();
                      } catch {
                        setError("Unable to sign out. Please try again.");
                      }
                    }}
                  >
                    Sign out
                  </button>
                  {error && <p role="alert">{error}</p>}
                </div>
              )}
            </div>
          </div>
        </header>
        {children}
      </div>
    </div>
  );
}
