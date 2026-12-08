import {
  AccountAction,
  HomeBrand,
  HomepageHeader,
} from "./homepage-navigation";
import { Icon, type IconName } from "./icons";
import {
  MembersPreview,
  ShowcasePreview,
  WorkspacePreview,
} from "./workspace-preview";

const features: { icon: IconName; title: string; description: string }[] = [
  {
    icon: "calendar",
    title: "Wedding Events",
    description:
      "Organize ceremonies, schedules, locations, and event responsibilities.",
  },
  {
    icon: "task",
    title: "Tasks & Family Coordination",
    description:
      "Assign tasks to trusted family members and keep track of their progress.",
  },
  {
    icon: "mail",
    title: "Guests & RSVP",
    description:
      "Maintain guest lists, send event-specific email invitations, and track responses.",
  },
  {
    icon: "wallet",
    title: "Vendors & Expenses",
    description:
      "Discover vendors and maintain booking records, costs, payments, and remaining balances.",
  },
  {
    icon: "web",
    title: "Personal Wedding Website",
    description:
      "Create a personalized space to share selected celebration information.",
  },
  {
    icon: "photos",
    title: "Photos & Memories",
    description:
      "Organize wedding event albums and securely share permitted photographs.",
  },
];

const showcases = [
  {
    kind: "events",
    label: "Event Management",
    heading: "Multi-day ceremonies with clear venue and lead ownership.",
    description:
      "Set timings and venues for each ritual, from Haldi and Mehendi to Sangeet and Reception. Assign a manager to coordinate each ceremony when you’re ready.",
  },
  {
    kind: "tasks",
    label: "Task Assignment",
    heading: "Delegate responsibilities without endless follow-up calls.",
    description:
      "Break event preparations into clear tasks, assign them to your team, and see what’s complete and what still needs attention.",
  },
  {
    kind: "guests",
    label: "Guest RSVP Tracking",
    heading: "Private event invitations with clear response tracking.",
    description:
      "Send email invitations for the ceremonies each household is invited to and track responses. Guests can RSVP directly through their event link.",
  },
] as const;

const steps = [
  {
    title: "Create your wedding workspace",
    description: "Set up the wedding and organize the details that matter.",
  },
  {
    title: "Plan events and coordinate your people",
    description:
      "Create events, assign managers, and delegate responsibilities.",
  },
  {
    title: "Stay organized as plans come together",
    description:
      "Manage guest responses, tasks, vendors, and expenses in one space.",
  },
];

const roles = [
  {
    title: "Couples / Admins",
    description: "Wedding-wide oversight, settings, and workspace management.",
  },
  {
    title: "Event managers",
    description: "Manage the specific ceremonies assigned to them.",
  },
  {
    title: "Authorized operators",
    description:
      "Family members and coordinators working on delegated responsibilities.",
  },
];

const questions = [
  {
    question: "Who can use Make My Marriage?",
    answer:
      "Couples, event managers, and authorized operators can work together in a shared wedding workspace. Each person has access based on their role and assigned events.",
  },
  {
    question: "Do guests need accounts to RSVP?",
    answer:
      "Guests can open their private, event-specific email invitation link and submit their RSVP without creating an account.",
  },
  {
    question: "Can family members help manage wedding events?",
    answer:
      "Yes. Couples can appoint family members to manage specific ceremonies or authorize them to handle delegated tasks.",
  },
  {
    question: "Does the platform process vendor payments?",
    answer:
      "Make My Marriage tracks vendor commitments, manually recorded payments, and outstanding balances. You pay vendors directly.",
  },
];

function SectionHeading({
  label,
  heading,
  compact = false,
}: {
  label: string;
  heading: string;
  compact?: boolean;
}) {
  return (
    <div className="grid max-w-2xl gap-3 md:gap-4">
      <p className="home-eyebrow">{label}</p>
      <h2
        className={
          compact ? "home-heading home-heading-compact" : "home-heading"
        }
      >
        {heading}
      </h2>
    </div>
  );
}

export function Homepage() {
  return (
    <div
      id="top"
      className="home-page min-h-screen bg-home-surface font-home-body text-home-ink antialiased selection:bg-home-green-soft"
    >
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-30 focus:rounded-lg focus:bg-white focus:p-3"
      >
        Skip to content
      </a>
      <HomepageHeader />
      <main id="main-content" tabIndex={-1}>
        <section className="home-container pt-12 pb-16 lg:pt-20 lg:pb-24">
          <div className="mx-auto flex max-w-3xl flex-col items-center gap-4 text-center lg:gap-6">
            <p className="home-eyebrow">Thoughtful Wedding Planning</p>
            <h1 className="home-hero-heading">
              Plan your wedding beautifully. Manage every detail in one place.
            </h1>
            <p className="home-copy max-w-2xl text-pretty lg:text-lg lg:leading-7">
              From wedding events and family responsibilities to guest
              invitations and expenses, bring every important detail together in
              one thoughtfully organized space.
            </p>
            <div className="flex w-full flex-col items-center gap-3 pt-2 sm:w-auto sm:flex-row sm:gap-6">
              <AccountAction className="w-full sm:w-auto sm:px-6" />
              <a
                href="#features"
                className="inline-flex min-h-11 items-center text-sm font-medium text-home-primary underline underline-offset-4"
              >
                Explore Features
              </a>
            </div>
          </div>
          <WorkspacePreview />
        </section>

        <section className="home-section border-y border-home-line bg-home-paper">
          <div className="home-container home-split items-start">
            <SectionHeading
              label="One Organized Space"
              heading="The details are many. Your planning space should be one."
              compact
            />
            <div className="home-copy max-w-prose space-y-5 lg:pt-2">
              <p>
                Planning an Indian wedding brings together multiple ceremonies,
                extended family, guests travelling across cities, and dozens of
                vendor commitments. Those details can quickly scatter across
                chat threads, phone calls, and spreadsheets.
              </p>
              <p>
                Make My Marriage gives couples, families, and event managers one
                place for ceremony schedules, delegated tasks, guest
                invitations, and vendor records.
              </p>
            </div>
          </div>
        </section>

        <section id="features" className="home-container home-section">
          <SectionHeading
            label="Core Capabilities"
            heading="Everything important, beautifully organized."
          />
          <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:mt-14 lg:grid-cols-3 lg:gap-6">
            {features.map(({ icon, title, description }) => (
              <li
                key={title}
                className="flex flex-col gap-3 rounded-2xl border border-home-line bg-white p-5 lg:gap-4 lg:p-7"
              >
                <span className="grid size-9 place-items-center rounded-lg border border-home-line bg-home-paper text-home-primary lg:size-10">
                  <Icon name={icon} />
                </span>
                <h3 className="text-base font-semibold lg:text-xl">{title}</h3>
                <p className="home-copy">{description}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="home-section border-t border-home-line bg-home-paper">
          <div className="home-container">
            <SectionHeading
              label="Product Experience"
              heading="A clearer view of your entire celebration."
            />
            <div className="mt-10 grid gap-12 lg:mt-20 lg:gap-20">
              {showcases.map(({ kind, label, heading, description }) => (
                <div
                  key={kind}
                  className={`home-split items-center ${kind === "tasks" ? "home-split-reverse" : ""}`}
                >
                  <div className="grid gap-3 lg:gap-4">
                    <p className="text-xs font-medium text-home-primary">
                      {label}
                    </p>
                    <h3 className="font-home-display text-2xl leading-tight text-balance lg:text-[32px]">
                      {heading}
                    </h3>
                    <p className="home-copy">{description}</p>
                  </div>
                  <ShowcasePreview kind={kind} />
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="how-it-works" className="home-container home-section">
          <SectionHeading
            label="How It Works"
            heading="From your first plan to your final celebration."
          />
          <ol className="mt-10 grid gap-8 lg:mt-14 lg:grid-cols-3">
            {steps.map(({ title, description }, index) => (
              <li
                key={title}
                className="grid gap-2 border-t border-home-line pt-5 lg:content-start lg:gap-3 lg:pt-6"
              >
                <span
                  aria-hidden="true"
                  className="text-xs font-medium text-home-muted tabular-nums"
                >
                  0{index + 1}
                </span>
                <h3 className="text-xl font-semibold">{title}</h3>
                <p className="home-copy">{description}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="home-section border-y border-home-line bg-home-paper">
          <div className="home-container home-split items-center">
            <div className="grid gap-5 lg:gap-6">
              <SectionHeading
                label="Plan Together, With Clarity"
                heading="The best celebrations are planned together."
                compact
              />
              <p className="home-copy">
                Give each person access to the wedding details they need for
                their role.
              </p>
              <dl className="grid gap-4">
                {roles.map(({ title, description }) => (
                  <div
                    key={title}
                    className="border-l-2 border-home-primary pl-4"
                  >
                    <dt className="text-sm font-semibold">{title}</dt>
                    <dd className="mt-1 text-[13px] leading-5 text-home-muted">
                      {description}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
            <MembersPreview />
          </div>
        </section>

        <section
          id="privacy"
          className="home-container home-section home-split items-start"
        >
          <div className="grid gap-4">
            <SectionHeading
              label="Privacy & Answers"
              heading="Thoughtful planning includes privacy."
              compact
            />
            <p className="home-copy">
              Share selected celebration details on your public wedding website.
              Private invitations, event details, and albums stay restricted to
              authorized members and invited guests.
            </p>
          </div>
          <div className="border-t border-home-line">
            {questions.map(({ question, answer }, index) => (
              <details
                key={question}
                name="homepage-faq"
                open={index === 0}
                className="group border-b border-home-line"
              >
                <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-3 text-base font-semibold [&::-webkit-details-marker]:hidden">
                  {question}
                  <Icon
                    name="chevron"
                    className="size-5 shrink-0 text-home-primary transition-transform group-open:rotate-180"
                  />
                </summary>
                <p className="home-copy pb-5">{answer}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="home-section bg-home-primary text-home-surface">
          <div className="home-container flex flex-col items-center gap-5 text-center lg:gap-6">
            <h2 className="home-heading max-w-3xl">
              Every celebration deserves a thoughtful plan.
            </h2>
            <p className="max-w-xl text-[15px] leading-6 text-home-surface/90 lg:text-lg lg:leading-7">
              Create your wedding workspace and bring your planning together.
            </p>
            <AccountAction
              appearance="light"
              className="w-full sm:w-auto sm:px-7"
            />
          </div>
        </section>
      </main>

      <footer className="border-t border-home-line py-12 lg:py-14">
        <div className="home-container flex flex-col gap-7 md:flex-row md:items-center md:justify-between">
          <HomeBrand />
          <nav
            aria-label="Footer"
            className="grid grid-cols-2 items-center gap-x-6 gap-y-2 text-sm text-home-muted md:flex"
          >
            <a href="#features" className="py-2 hover:text-home-ink">
              Features
            </a>
            <a href="#how-it-works" className="py-2 hover:text-home-ink">
              How It Works
            </a>
            <AccountAction
              kind="signin"
              appearance="text"
              className="w-fit justify-start px-0 md:px-3"
            />
            <a href="#privacy" className="py-2 hover:text-home-ink">
              Privacy & FAQ
            </a>
          </nav>
        </div>
      </footer>
    </div>
  );
}
