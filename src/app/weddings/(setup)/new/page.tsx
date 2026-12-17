import { redirect } from "next/navigation";
import { Suspense } from "react";
import { requireUser } from "@/modules/auth/identity";
import { ownedWeddingId } from "@/modules/wedding/service";
import { SetupForm } from "@/components/wedding/setup-form";
export const metadata = { title: "Create Wedding | Make My Marriage" };
export default function CreateWeddingPage() {
  return (
    <Suspense fallback={<p>Loading wedding setup…</p>}>
      <CreateWedding />
    </Suspense>
  );
}

async function CreateWedding() {
  const user = await requireUser();
  const owned = await ownedWeddingId(user.id);
  if (owned) redirect("/weddings/" + owned);

  return (
    <div className="min-h-[calc(100dvh-4rem)] lg:grid lg:grid-cols-[60%_40%]">
      <main className="flex flex-col justify-center bg-white px-5 py-7 sm:px-8 lg:px-10 xl:px-16">
        <div className="mx-auto w-full max-w-2xl">
          <SetupForm />
        </div>
      </main>
      <aside className="hidden flex-col justify-between gap-10 bg-home-primary px-10 py-12 text-white lg:flex xl:px-14">
        <p className="text-xs font-medium tracking-[.16em] uppercase">
          A thoughtful beginning
        </p>
        <div>
          <h2 className="max-w-md font-home-display text-[clamp(3rem,5vw,5rem)] leading-none">
            The beginning of something beautiful.
          </h2>
          <p className="mt-5 max-w-sm text-lg text-white/80">
            One space for your wedding, your people and every important detail.
          </p>
        </div>
        <ol>
          {["Create your wedding", "Organize your events", "Plan together"].map(
            (step, i) => (
              <li
                className="flex gap-5 border-t border-white/20 py-4"
                key={step}
              >
                <span className="text-sm text-white/65">0{i + 1}</span>
                {step}
              </li>
            ),
          )}
        </ol>
      </aside>
    </div>
  );
}
