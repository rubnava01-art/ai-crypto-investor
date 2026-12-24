// Skeleton de altura fija (cero CLS) mientras llega el chunk.
export default function Loading() {
  return (
    <div className="min-h-dvh bg-fintech-bg" aria-hidden="true">
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="h-10 w-64 animate-pulse rounded-lg bg-white/10" />
        <div className="mt-4 h-5 w-full max-w-2xl animate-pulse rounded bg-white/10" />
        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-44 animate-pulse rounded-2xl bg-white/[0.04]" />
          ))}
        </div>
      </div>
    </div>
  );
}
