export default function Loading() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8" aria-hidden="true">
      <div className="h-8 w-56 animate-pulse rounded-lg bg-white/10" />
      <div className="mt-4 h-5 w-full max-w-xl animate-pulse rounded bg-white/10" />
      <div className="mt-6 h-36 animate-pulse rounded-2xl bg-white/[0.04]" />
    </main>
  );
}
