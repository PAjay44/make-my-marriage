"use client";

import Link from "next/link";
import { BrandMark, Icon } from "./icons";

const navigation = [
  { label: "Features", href: "#features" },
  { label: "How It Works", href: "#how-it-works" },
];

export function HomeBrand() {
  return (
    <a
      href="#top"
      className="inline-flex items-center gap-2.5 text-2xl leading-tight"
    >
      <BrandMark className="size-8 shrink-0 text-home-primary" />
      <span className="font-home-display">Make My Marriage</span>
    </a>
  );
}

function closeMobileMenu(element: HTMLElement) {
  element.closest("details")?.removeAttribute("open");
}

export function AccountAction({
  kind = "planning",
  appearance = "primary",
  className = "",
}: {
  kind?: "planning" | "signin";
  appearance?: "primary" | "light" | "text";
  className?: string;
}) {
  const styles = {
    primary: "bg-home-primary text-home-surface hover:bg-home-primary-hover",
    light: "bg-home-surface text-home-primary hover:bg-home-line",
    text: "hover:bg-home-line/45",
  };
  return (
    <Link
      href={kind === "planning" ? "/signup" : "/login"}
      className={`inline-flex min-h-11 cursor-pointer items-center justify-center rounded-lg px-5 py-3 text-sm font-medium transition-colors ${styles[appearance]} ${className}`}
    >
      {kind === "planning" ? "Start Planning" : "Sign In"}
    </Link>
  );
}

export function HomepageHeader() {
  return (
    <header className="sticky top-0 z-20 border-b border-home-line bg-home-surface">
      <div className="home-container relative flex min-h-16 items-center justify-between gap-4 md:min-h-[77px]">
        <HomeBrand />
        <nav
          aria-label="Primary"
          className="hidden items-center gap-8 text-sm text-home-muted md:flex"
        >
          {navigation.map(({ label, href }) => (
            <a key={href} href={href} className="hover:text-home-ink">
              {label}
            </a>
          ))}
        </nav>
        <div className="hidden items-center gap-2 md:flex">
          <AccountAction kind="signin" appearance="text" />
          <AccountAction />
        </div>
        <details className="group md:hidden">
          <summary
            className="grid size-11 cursor-pointer list-none place-items-center rounded-lg border border-home-line text-home-primary [&::-webkit-details-marker]:hidden"
            aria-label="Menu"
          >
            <Icon name="menu" className="size-5 group-open:hidden" />
            <Icon name="close" className="hidden size-5 group-open:block" />
          </summary>
          <nav
            aria-label="Mobile"
            className="absolute inset-x-0 top-full flex flex-col gap-1 border-y border-home-line bg-home-surface px-5 py-4 text-sm shadow-sm"
          >
            {navigation.map(({ label, href }) => (
              <a
                key={href}
                href={href}
                className="rounded-lg px-3 py-3 hover:bg-home-line/45"
                onClick={(event) => closeMobileMenu(event.currentTarget)}
              >
                {label}
              </a>
            ))}
            <AccountAction
              kind="signin"
              appearance="text"
              className="justify-start px-3"
            />
            <AccountAction className="mt-2 w-full" />
          </nav>
        </details>
      </div>
    </header>
  );
}
