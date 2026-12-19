import Link from "next/link";
import { BrandMark } from "../homepage/icons";
import { AccountForm } from "./account-form";

const features = [
  ["Multi-Event", "Ceremonies, timelines, and coordinators."],
  ["Guests & RSVPs", "Invitations and attendance tracking."],
  ["Private Space", "Role-scoped family & team access."],
];

export function AccountScreen({
  signup = false,
  children,
  notice,
}: {
  signup?: boolean;
  children?: React.ReactNode;
  notice?: string;
}) {
  return (
    <div className="min-h-dvh bg-white font-home-body text-home-ink lg:grid lg:grid-cols-[46%_54%]">
      <main className="flex flex-col lg:px-10 lg:py-8 xl:px-14">
        <header className="flex items-center justify-between gap-2 bg-home-primary px-5 py-4 text-white lg:bg-white lg:p-0 lg:text-home-ink">
          <Link
            href="/"
            className="flex items-center gap-2 font-home-display text-2xl"
          >
            <BrandMark className="size-8" />
            Make My Marriage
          </Link>
          <Link href="/" className="py-2 text-sm">
            ← <span className="hidden lg:inline">Back to </span>Home
          </Link>
        </header>
        <div className="mx-auto w-full max-w-[440px] px-5 py-7 lg:my-auto lg:max-w-[400px] lg:px-0">
          {children ?? <AccountForm signup={signup} notice={notice} />}
        </div>
        <p className="hidden text-center text-xs text-home-muted lg:block">
          Private by default. Built for couples, families, and coordinators.
        </p>
      </main>
      <aside className="hidden min-h-dvh flex-col justify-between bg-home-primary px-12 py-12 text-white lg:flex xl:px-16">
        <div className="flex justify-between border-b border-white/25 pb-5 text-xs tracking-widest uppercase">
          <span>Wedding Planning Workspace</span>
          <span>
            {signup
              ? "Create your account"
              : children
                ? "Account recovery"
                : "Private access"}
          </span>
        </div>
        <div className="max-w-xl py-12">
          <h2 className="font-home-display text-[clamp(4rem,6vw,6rem)] leading-none">
            {signup
              ? "Every celebration deserves a calm beginning."
              : "Thoughtfully planned. Beautifully celebrated."}
          </h2>
          <p className="mt-6 max-w-md text-lg text-white/80">
            {signup
              ? "Register your personal account first, then create your wedding workspace or accept an invitation from family."
              : "One shared workspace for your events, guest lists, vendors, and family coordination."}
          </p>
        </div>
        <div className="grid grid-cols-3 gap-6 border-t border-white/25 pt-6">
          {features.map(([title, description]) => (
            <div key={title}>
              <h3 className="font-medium">{title}</h3>
              <p className="mt-1 text-sm text-white/75">{description}</p>
            </div>
          ))}
        </div>
      </aside>
    </div>
  );
}
