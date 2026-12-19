import type { ReactNode } from "react";
import { BrandMark, Icon, type IconName } from "./icons";

const events = [
  {
    name: "Mehendi Courtyard",
    date: "14 Feb 2027",
    time: "2:00 PM",
    venue: "Zenana Mahal",
    lead: "Ananya Nair",
    confirmed: 165,
  },
  {
    name: "Sangeet Evening",
    date: "15 Feb 2027",
    time: "7:30 PM",
    venue: "Lakefront Terrace",
    lead: "Vikram Mehta",
    confirmed: 214,
  },
  {
    name: "Haldi Morning",
    date: "16 Feb 2027",
    time: "10:00 AM",
    venue: "Champa Bagh",
    lead: "Meera Kapoor",
    confirmed: 118,
    needsReview: true,
  },
  {
    name: "Wedding Ceremony & Pheras",
    date: "16 Feb 2027",
    time: "6:00 PM",
    venue: "Main Mandap Lawn",
    lead: "Kabir Verma",
    confirmed: 248,
  },
];

const members = [
  {
    initials: "AK",
    name: "Ananya Nair & Kabir Verma",
    compactName: "Ananya & Kabir",
    scope: "All 5 events · Guests, vendors, expenses, website",
    role: "Couple / Admin",
  },
  {
    initials: "VM",
    name: "Vikram Mehta",
    scope: "Sangeet Evening & Reception",
    role: "Event Manager",
  },
  {
    initials: "MK",
    name: "Meera Kapoor",
    scope: "Assigned Mehendi & Haldi tasks",
    role: "Operator",
  },
  {
    initials: "AK",
    name: "Arjun Kapoor",
    scope: "Guest hospitality & transport tasks",
    role: "Operator",
  },
];

const metrics = [
  {
    name: "Wedding Overview",
    compactName: "14–17 Feb 2027",
    value: "72 days left",
    detail: "5 ceremonies",
    extra: " · 14–17 Feb",
  },
  {
    name: "Guest RSVP Summary",
    compactName: "Guest RSVPs",
    value: "214 / 280",
    detail: "42 awaiting",
    extra: " · 24 declined",
  },
  {
    name: "Tasks Progress",
    compactName: "Tasks",
    value: "38 / 52 done",
    detail: "14 open",
    extra: " (73% complete)",
  },
  {
    name: "Payments Recorded",
    value: "₹26,80,000",
    compactValue: "₹26.8L paid",
    detail: "₹15,70,000 outstanding",
    compactDetail: "₹15.7L outstanding",
  },
];

const sidebar: { icon: IconName; title: string; count?: string }[] = [
  { icon: "grid", title: "Overview" },
  { icon: "calendar", title: "Events", count: "5" },
  { icon: "task", title: "Tasks", count: "14 open" },
  { icon: "mail", title: "Guests & RSVP", count: "280" },
  { icon: "wallet", title: "Vendors & Expenses" },
  { icon: "web", title: "Wedding Website" },
  { icon: "photos", title: "Photos & Albums" },
];

const overviewTasks = [
  {
    title: "Confirm airport transfer list",
    detail: "Assigned to Arjun Kapoor",
    status: "18 Jan",
  },
  {
    title: "Finalize Sangeet sound check",
    detail: "Assigned to Vikram Mehta",
    status: "25 Jan",
  },
  {
    title: "Send Mehendi email invitations",
    detail: "Completed by Ananya Nair",
    status: "Done",
  },
  {
    title: "Record caterer advance payment",
    detail: "Completed by Meera Kapoor",
    status: "Done",
  },
];

const showcaseTasks = [
  {
    title: "Confirm stage lighting layout",
    detail: "Vikram Mehta",
    status: "Completed",
  },
  {
    title: "Coordinate family performance order",
    detail: "Riya Sharma",
    status: "In progress",
  },
  {
    title: "Confirm guest shuttle timings",
    detail: "Arjun Kapoor",
    status: "Assigned",
  },
];

const guests = [
  {
    title: "Deshmukh Family",
    detail: "4 guests · All 5 events",
    status: "Confirmed",
  },
  {
    title: "Siddharth & Priya Rao",
    detail: "2 guests · Sangeet, Wedding",
    status: "Awaiting RSVP",
  },
  {
    title: "Neha Kulkarni",
    detail: "1 guest · Mehendi, Sangeet",
    status: "Confirmed",
  },
];

function Badge({
  children,
  tone = "neutral",
}: {
  children: ReactNode;
  tone?: "neutral" | "green" | "amber";
}) {
  const colors = {
    neutral: "border-home-line bg-white text-home-muted",
    green: "border-transparent bg-home-green-soft text-home-primary",
    amber: "border-transparent bg-home-amber-soft text-home-amber",
  };

  return (
    <span
      className={`inline-flex shrink-0 rounded-full border px-2.5 py-0.5 text-[10px] leading-4 font-medium md:text-xs ${colors[tone]}`}
    >
      {children}
    </span>
  );
}

function Panel({
  title,
  label,
  children,
  featured = false,
}: {
  title: ReactNode;
  label?: string;
  children: ReactNode;
  featured?: boolean;
}) {
  return (
    <div
      className={`min-w-0 rounded-lg border border-home-line bg-white ${featured ? "home-frame" : ""}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-home-line bg-home-paper px-3.5 py-3 md:px-5">
        <p className="text-[13px] font-semibold md:text-sm">{title}</p>
        {label && <Badge>{label}</Badge>}
      </div>
      <div className="px-3.5 py-1 md:px-5">{children}</div>
    </div>
  );
}

function PreviewRows({
  rows,
}: {
  rows: { title: string; detail: string; status: string }[];
}) {
  return (
    <ul className="divide-y divide-home-line">
      {rows.map(({ title, detail, status }) => (
        <li
          key={title}
          className="flex items-center justify-between gap-2 py-3"
        >
          <div className="min-w-0">
            <p className="text-xs font-semibold md:text-sm">{title}</p>
            <p className="mt-0.5 text-[11px] text-home-muted md:text-xs">
              {detail}
            </p>
          </div>
          <Badge
            tone={
              ["Completed", "Confirmed", "Done"].includes(status)
                ? "green"
                : ["In progress", "Awaiting RSVP"].includes(status)
                  ? "amber"
                  : "neutral"
            }
          >
            {status}
          </Badge>
        </li>
      ))}
    </ul>
  );
}

export function ShowcasePreview({
  kind,
}: {
  kind: "events" | "tasks" | "guests";
}) {
  if (kind === "events") {
    return (
      <Panel
        title="Event Schedule & Managers"
        label="Sample Workspace"
        featured
      >
        <PreviewRows
          rows={[events[0], events[1], events[3]].map(
            ({ name, date, time, venue, lead }) => ({
              title: name,
              detail: `${date} · ${time} · ${venue}`,
              status: lead,
            }),
          )}
        />
      </Panel>
    );
  }

  return (
    <Panel
      title={
        kind === "tasks"
          ? "Sangeet Evening · Delegated Tasks"
          : "Guest List & Event Invitations"
      }
      label="Sample Workspace"
      featured
    >
      <PreviewRows rows={kind === "tasks" ? showcaseTasks : guests} />
    </Panel>
  );
}

export function MembersPreview() {
  return (
    <Panel
      title="Workspace Members & Permissions"
      label="Sample Workspace"
      featured
    >
      <ul className="divide-y divide-home-line">
        {members.map(({ initials, name, compactName, scope, role }) => (
          <li key={name} className="flex items-center gap-2.5 py-3.5 md:gap-3">
            <span
              aria-hidden="true"
              className="grid size-8 shrink-0 place-items-center rounded-full bg-home-green-soft text-[10px] font-semibold text-home-primary"
            >
              {initials}
            </span>
            <div className="min-w-0 grow">
              <p className="text-xs font-semibold md:text-sm">
                {compactName ? (
                  <>
                    <span className="md:hidden">{compactName}</span>
                    <span className="hidden md:inline">{name}</span>
                  </>
                ) : (
                  name
                )}
              </p>
              <p className="mt-0.5 text-[11px] text-home-muted md:text-xs">
                {scope}
              </p>
            </div>
            <Badge tone={role === "Couple / Admin" ? "green" : "neutral"}>
              {role}
            </Badge>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

export function WorkspacePreview() {
  return (
    <figure
      aria-label="Sample wedding dashboard"
      className="home-frame mt-10 overflow-hidden rounded-2xl border border-home-line bg-white lg:mt-14"
    >
      <figcaption className="flex flex-wrap items-center justify-between gap-2 border-b border-home-line bg-home-paper px-4 py-3 lg:px-6 lg:py-3.5">
        <div className="flex items-center gap-2 lg:gap-3">
          <BrandMark className="size-5 shrink-0 text-home-primary" />
          <p className="text-sm font-semibold">
            Ananya & Kabir
            <span className="hidden lg:inline"> — Udaipur Celebration</span>
          </p>
          <p className="hidden text-[13px] text-home-muted lg:block">
            14–17 Feb 2027
          </p>
        </div>
        <Badge>Sample Workspace</Badge>
      </figcaption>
      <div className="lg:grid lg:grid-cols-[1fr_3fr]">
        <div className="hidden min-w-0 flex-col justify-between gap-6 border-r border-home-line bg-home-paper p-5 lg:flex">
          <ul className="space-y-1 text-sm">
            {sidebar.map(({ icon, title, count }, index) => (
              <li
                key={title}
                className={`flex items-center gap-2.5 rounded-lg px-3 py-2.5 ${index === 0 ? "bg-home-primary text-home-surface" : "text-home-muted"}`}
              >
                <Icon name={icon} className="size-4 shrink-0" />
                <span className="grow">{title}</span>
                {count && (
                  <span className="text-[11px] whitespace-nowrap">{count}</span>
                )}
              </li>
            ))}
          </ul>
          <div className="rounded-lg border border-home-line bg-white p-3">
            <p className="mb-3 text-xs font-semibold">
              Workspace Team{" "}
              <span className="float-right font-normal text-home-muted">
                6 active
              </span>
            </p>
            <ul className="space-y-2.5">
              {members
                .slice(0, 3)
                .map(({ initials, name, compactName, role }) => (
                  <li key={name} className="flex items-center gap-2">
                    <span
                      aria-hidden="true"
                      className="grid size-7 shrink-0 place-items-center rounded-full bg-home-green-soft text-[10px] text-home-primary"
                    >
                      {initials}
                    </span>
                    <div>
                      <p className="text-xs font-semibold">
                        {compactName ?? name}
                      </p>
                      <p className="text-[11px] text-home-muted">{role}</p>
                    </div>
                  </li>
                ))}
            </ul>
          </div>
        </div>
        <div className="grid min-w-0 gap-4 p-4 lg:gap-5 lg:bg-home-paper/40 lg:p-6">
          <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
            {metrics.map(
              ({
                name,
                compactName,
                value,
                compactValue,
                detail,
                compactDetail,
                extra,
              }) => (
                <div
                  key={name}
                  className="min-w-0 rounded-lg border border-home-line bg-home-paper p-3 lg:bg-white lg:p-4"
                >
                  <dt className="text-[11px] text-home-muted lg:text-xs">
                    {compactName ? (
                      <>
                        <span className="lg:hidden">{compactName}</span>
                        <span className="hidden lg:inline">{name}</span>
                      </>
                    ) : (
                      name
                    )}
                  </dt>
                  <dd className="mt-1 text-sm font-semibold tabular-nums md:text-base lg:text-lg">
                    {compactValue ? (
                      <>
                        <span className="lg:hidden">{compactValue}</span>
                        <span className="hidden lg:inline">{value}</span>
                      </>
                    ) : (
                      value
                    )}
                  </dd>
                  <dd className="mt-0.5 text-[11px] text-home-muted lg:text-xs">
                    {compactDetail ? (
                      <>
                        <span className="lg:hidden">{compactDetail}</span>
                        <span className="hidden lg:inline">{detail}</span>
                      </>
                    ) : (
                      detail
                    )}
                    {extra && <span className="hidden lg:inline">{extra}</span>}
                  </dd>
                </div>
              ),
            )}
          </dl>
          <div className="grid gap-5 lg:grid-cols-[7fr_5fr]">
            <Panel
              title={
                <>
                  <span className="lg:hidden">Upcoming Events</span>
                  <span className="hidden lg:inline">
                    Upcoming Wedding Events
                  </span>
                </>
              }
              label="5 total"
            >
              <ul className="divide-y divide-home-line">
                {events.map(
                  (
                    { name, date, time, venue, confirmed, needsReview },
                    index,
                  ) => (
                    <li
                      key={name}
                      className={`items-center justify-between gap-2 py-3 lg:flex ${index > 1 ? "hidden" : "flex"}`}
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold">{name}</p>
                        <p className="mt-0.5 text-[11px] text-home-muted">
                          {date}
                          <span className="hidden lg:inline">
                            {" "}
                            · {time}
                          </span> · {venue}
                        </p>
                      </div>
                      <span className="hidden shrink-0 text-[11px] text-home-muted xl:inline">
                        {confirmed} confirmed
                      </span>
                      <Badge tone={needsReview ? "amber" : "green"}>
                        {needsReview ? "Needs Review" : "On Track"}
                      </Badge>
                    </li>
                  ),
                )}
              </ul>
            </Panel>
            <div className="hidden lg:block">
              <Panel title="Tasks Overview" label="14 open · 38 done">
                <PreviewRows rows={overviewTasks} />
              </Panel>
            </div>
          </div>
          <div className="flex items-center justify-between gap-2 rounded-lg border border-home-line bg-home-paper p-3 lg:hidden">
            <div>
              <p className="text-xs font-semibold">Workspace Team</p>
              <p className="mt-0.5 text-[11px] text-home-muted">
                Couples, event managers & operators
              </p>
            </div>
            <Badge>6 active</Badge>
          </div>
          <div className="hidden gap-5 lg:grid lg:grid-cols-[7fr_5fr]">
            <Panel title="Vendor Budget & Payments">
              <div className="space-y-2 py-3 text-xs text-home-muted">
                <p>
                  Total committed{" "}
                  <strong className="float-right text-home-ink">
                    ₹42,50,000
                  </strong>
                </p>
                <div
                  aria-hidden="true"
                  className="h-2 rounded-full bg-home-surface"
                >
                  <div className="h-full w-[63%] rounded-full bg-home-primary" />
                </div>
                <p>Payments recorded: ₹26,80,000 (63%)</p>
                <p>Outstanding balance: ₹15,70,000</p>
              </div>
            </Panel>
            <Panel title="Guest RSVP Breakdown" label="280 invited">
              <dl className="grid grid-cols-3 gap-2 py-3 text-xs">
                <div>
                  <dt className="text-home-muted">Confirmed</dt>
                  <dd className="mt-1 font-semibold">214</dd>
                </div>
                <div>
                  <dt className="text-home-muted">Awaiting</dt>
                  <dd className="mt-1 font-semibold">42</dd>
                </div>
                <div>
                  <dt className="text-home-muted">Declined</dt>
                  <dd className="mt-1 font-semibold">24</dd>
                </div>
              </dl>
            </Panel>
          </div>
        </div>
      </div>
    </figure>
  );
}
