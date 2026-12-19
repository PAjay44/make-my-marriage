import { Icon, type IconName } from "@/components/homepage/icons";

export function InvitationIcon({
  name,
  tone = "sage",
}: {
  name: IconName;
  tone?: "sage" | "amber" | "success" | "error";
}) {
  const color = {
    sage: "bg-[#d0e8d9] text-[#0b1f16]",
    amber: "bg-home-amber-soft text-home-amber",
    success: "bg-home-green-soft text-[#2d5a3f]",
    error: "bg-[#fbf1f0] text-[#932d2d]",
  }[tone];
  return (
    <span
      className={
        "inline-flex size-10 shrink-0 items-center justify-center rounded-xl sm:size-11 " +
        color
      }
    >
      <Icon name={name} />
    </span>
  );
}
export function CoupleCard({
  names,
  detail,
  badge,
}: {
  names: string;
  detail: string;
  badge?: string;
}) {
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-xl border border-home-line bg-home-paper px-3.5 py-2.5 sm:px-4 sm:py-3">
      <div className="flex -space-x-2" aria-hidden="true">
        {names
          .split(" & ")
          .slice(0, 2)
          .map((name, i) => (
            <span
              key={i}
              className={
                "grid size-8 place-items-center rounded-full ring-2 ring-home-paper text-xs font-semibold sm:size-9 " +
                (i
                  ? "bg-[#efe9df] text-[#3e2d1d]"
                  : "bg-home-primary text-white")
              }
            >
              {name
                .trim()
                .split(/\s+/u)
                .slice(0, 2)
                .map((n) => Array.from(n)[0])
                .join("")
                .toUpperCase()}
            </span>
          ))}
      </div>
      <div className="min-w-0 flex-1">
        <strong className="block break-words text-sm">{names}</strong>
        <p className="text-[13px] leading-5 text-home-muted">{detail}</p>
      </div>
      {badge && (
        <span className="hidden rounded-full bg-[#d0e8d9] px-2.5 py-1 text-xs font-medium sm:inline">
          {badge}
        </span>
      )}
    </div>
  );
}
export function InvitationDetails({ rows }: { rows: [string, string][] }) {
  return (
    <dl className="divide-y divide-home-line rounded-xl border border-home-line bg-home-paper px-4">
      {rows.map(([label, value]) => (
        <div
          key={label}
          className="flex flex-wrap items-center justify-between gap-2 py-3"
        >
          <dt className="text-[13px] text-home-muted">{label}</dt>
          <dd
            className={
              value === "Awaiting acceptance"
                ? "rounded-full bg-home-amber-soft px-2.5 py-1 text-xs font-medium text-home-amber"
                : "break-all text-sm font-medium"
            }
          >
            {value === "Awaiting acceptance" && "● "}
            {value}
          </dd>
        </div>
      ))}
    </dl>
  );
}
export const invitePrimary =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-home-primary px-5 py-2.5 text-center text-sm font-medium text-white hover:bg-home-primary-hover disabled:opacity-60";
export const inviteSecondary =
  "inline-flex min-h-11 items-center justify-center rounded-lg border border-home-line bg-white px-5 py-2.5 text-center text-sm font-medium hover:bg-home-paper disabled:opacity-60";
