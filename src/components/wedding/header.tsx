import Link from "next/link";
import { BrandMark } from "@/components/homepage/icons";
export function WeddingHeader({ name }: { name: string }) {
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => Array.from(part)[0])
    .join("");
  return (
    <header className="flex min-h-16 items-center justify-between gap-4 border-b border-home-line bg-home-primary px-5 text-white lg:bg-home-surface lg:px-12 lg:text-home-ink">
      <div className="flex items-center gap-6">
        <Link
          href="/weddings"
          className="flex items-center gap-2 font-home-display text-2xl"
        >
          <BrandMark className="size-8" />
          Make My Marriage
        </Link>
        <Link
          href="/weddings"
          className="hidden border-l border-home-line pl-5 text-sm lg:block"
        >
          ← Workspaces
        </Link>
      </div>
      <div className="flex items-center gap-2 rounded-full lg:border lg:border-home-line lg:bg-home-paper lg:px-3 lg:py-1.5">
        <span
          className="grid size-8 place-items-center rounded-full bg-white/15 text-sm lg:bg-home-primary lg:text-white"
          aria-label={name}
        >
          {initials}
        </span>
        <span className="hidden text-sm font-medium lg:block">{name}</span>
      </div>
    </header>
  );
}
