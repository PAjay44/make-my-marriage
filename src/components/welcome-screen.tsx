export function WelcomeScreen() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-rose-50 px-6 py-16 text-slate-900">
      <section className="w-full max-w-2xl rounded-3xl border border-rose-100 bg-white p-8 shadow-sm sm:p-12">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-rose-700">
          Make My Marriage
        </p>
        <h1 className="mt-5 text-4xl font-semibold tracking-tight sm:text-5xl">
          A thoughtful start to your next chapter.
        </h1>
        <p className="mt-5 max-w-xl text-lg leading-8 text-slate-600">
          Welcome. This is the foundation for Make My Marriage. The planning
          tools and features will take shape here in future phases.
        </p>
      </section>
    </main>
  );
}
