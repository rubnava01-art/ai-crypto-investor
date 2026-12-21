import React from "react";

export function Panel({ title, badge, children, accent, roomy }: {
  title: string;
  badge?: React.ReactNode;
  children: React.ReactNode;
  accent?: boolean;
  /** Paneles principales (dashboard): más aire interior. Los densos
   * de trabajo (CRM, Correos…) se quedan en p-5. */
  roomy?: boolean;
}) {
  return (
    <section
      className={`fintech-card ${roomy ? "p-6 sm:p-8" : "p-5 sm:p-6"} ${
        accent ? "border-red-800/60" : ""
      }`}
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex min-w-0 flex-1 items-center gap-2.5 text-sm font-bold uppercase leading-6 tracking-wider text-slate-100"><span aria-hidden="true" className="h-4 w-1 shrink-0 rounded-full bg-amber-400/80" />{title}</h2>
        {badge}
      </div>
      {children}
    </section>
  );
}
