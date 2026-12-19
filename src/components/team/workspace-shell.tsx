"use client";

import Link from "next/link";
import { useRef, useSyncExternalStore, type ReactNode } from "react";
import { BrandMark, Icon } from "@/components/homepage/icons";
import { ManagerSignOut } from "@/components/events/manager-sign-out";
import {
  workspaceHref,
  workspaceSections,
  type WorkspaceSection,
} from "./workspace-navigation";

const storageKey = "mmm-team-sidebar-collapsed";
function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener("team-sidebar-change", callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener("team-sidebar-change", callback);
  };
}
function collapsedSnapshot() {
  try {
    return localStorage.getItem(storageKey) === "true";
  } catch {
    return false;
  }
}
function toggleSidebar() {
  try {
    localStorage.setItem(storageKey, String(!collapsedSnapshot()));
  } catch {
    return;
  }
  window.dispatchEvent(new Event("team-sidebar-change"));
}

export function TeamWorkspaceShell({
  id,
  weddingName,
  userName,
  role,
  active,
  children,
}: {
  id: string;
  weddingName: string;
  userName: string;
  role: "manager" | "operator";
  active: WorkspaceSection;
  children: ReactNode;
}) {
  const collapsed = useSyncExternalStore(
    subscribe,
    collapsedSnapshot,
    () => false,
  );
  const drawer = useRef<HTMLDialogElement>(null);
  function navigation(compact: boolean, mobile = false) {
    return (
      <div className="flex min-h-full flex-col">
        <div className="flex min-h-16 items-center justify-between gap-2 border-b border-home-line px-3">
          <Link
            href={workspaceHref(id, "dashboard")}
            onClick={() => drawer.current?.close()}
            className="flex items-center gap-2 font-home-display text-2xl"
            title="Make My Marriage"
          >
            <BrandMark className="size-7 shrink-0" />
            {!compact && "Make My Marriage"}
          </Link>
          {!compact && (
            <button
              type="button"
              className="rounded p-2 hover:bg-home-green-soft"
              aria-label={mobile ? "Close navigation" : "Collapse sidebar"}
              onClick={() =>
                mobile ? drawer.current?.close() : toggleSidebar()
              }
            >
              <Icon name={mobile ? "close" : "menu"} />
            </button>
          )}
        </div>
        <nav
          aria-label={
            mobile ? "Mobile team navigation" : "Team workspace navigation"
          }
          className="flex-1 space-y-1 p-3"
        >
          {workspaceSections.map((item) => (
            <Link
              key={item.key}
              href={workspaceHref(id, item.key)}
              title={item.label}
              aria-label={item.label}
              aria-current={active === item.key ? "page" : undefined}
              onClick={() => drawer.current?.close()}
              className={
                "flex min-h-10 items-center gap-3 rounded-lg px-3 text-sm " +
                (active === item.key
                  ? "bg-home-primary font-semibold text-white"
                  : "text-home-muted hover:bg-home-green-soft")
              }
            >
              <Icon name={item.icon} className="size-[19px] shrink-0" />
              {!compact && item.label}
            </Link>
          ))}
        </nav>
        {!compact && (
          <div className="border-t border-home-line p-5 text-sm">
            <p className="font-semibold">
              {role === "manager" ? "Event Manager" : "Operator"}
            </p>
            <p className="mt-1 text-home-muted">Wedding overview access</p>
          </div>
        )}
      </div>
    );
  }
  return (
    <div className="flex min-h-dvh bg-home-surface font-home-body text-home-ink">
      <aside
        className={
          "sticky top-0 hidden h-dvh shrink-0 overflow-y-auto border-r border-home-line bg-home-paper lg:block " +
          (collapsed ? "w-16" : "w-72")
        }
      >
        {navigation(collapsed)}
      </aside>
      <dialog
        ref={drawer}
        aria-label="Team workspace navigation"
        className="fixed inset-y-0 left-0 m-0 h-dvh max-h-none w-72 max-w-[85vw] overflow-y-auto bg-home-paper text-home-ink backdrop:bg-black/40"
        onClick={(event) => {
          if (event.target === drawer.current) drawer.current.close();
        }}
      >
        {navigation(false, true)}
      </dialog>
      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-20 flex min-h-16 flex-wrap items-center gap-3 border-b border-home-line bg-white px-4 py-2 sm:px-8">
          <button
            type="button"
            className="rounded p-2 hover:bg-home-green-soft lg:hidden"
            aria-label="Open navigation"
            onClick={() => drawer.current?.showModal()}
          >
            <Icon name="menu" />
          </button>
          {collapsed && (
            <button
              type="button"
              className="hidden rounded p-2 hover:bg-home-green-soft lg:block"
              aria-label="Expand sidebar"
              onClick={toggleSidebar}
            >
              <Icon name="menu" />
            </button>
          )}
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold tracking-widest text-home-muted uppercase">
              Wedding workspace
            </p>
            <p className="truncate font-home-display text-xl">{weddingName}</p>
          </div>
          <div className="flex items-center gap-4 text-sm">
            <span className="rounded-full bg-home-green-soft px-3 py-1 text-home-primary">
              {userName}
            </span>
            <ManagerSignOut />
          </div>
        </header>
        {children}
      </div>
    </div>
  );
}
