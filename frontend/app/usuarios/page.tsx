"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api, ApiError } from "../../lib/api";
import { expiredLoginUrlFromLocation } from "../../lib/session";
import { ModuleShell } from "../../components/ModuleShell";
import { useLanguage } from "../../lib/i18n";
import { UsersPanel } from "../../components/UsersPanel";

/** Módulo Control de usuarios (2026-10-30): el control maestro de
 * cuentas — aprobar/rechazar pendientes, cambiar roles, cambiar y
 * restablecer claves, borrar usuarios. Solo administradores: cualquier
 * otro rol es devuelto al dashboard. */
export default function UsuariosPage() {
  const { t } = useLanguage();
  const router = useRouter();
  const [allowed, setAllowed] = useState(false);
  const [denied, setDenied] = useState(false);

  useEffect(() => {
    api
      .me()
      .then((m) => {
        if (m.is_admin) setAllowed(true);
        else setDenied(true);
      })
      .catch((err) => {
        // C2: el 401 usa el redirect central (lib/session.ts) con
        // expired=1 y el destino preservado, como el cliente API.
        if (err instanceof ApiError && err.status === 401) router.replace(expiredLoginUrlFromLocation());
        else setDenied(true);
      });
  }, [router]);

  if (denied) {
    return (
      <main className="mx-auto max-w-6xl px-4 py-6">
        <div role="status" className="fintech-card mx-auto max-w-lg p-6 text-center sm:p-8">
          <h1 className="fintech-h2">{t.usuarios.noAccessTitle}</h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-400">{t.usuarios.noAccessBody}</p>
          <Link
            href="/inicio"
            className="fintech-btn fintech-btn-primary mt-5 px-5 py-2.5 text-sm font-semibold"
          >
            {t.usuarios.noAccessCta}
          </Link>
        </div>
      </main>
    );
  }

  if (!allowed) {
    return (
      <main className="mx-auto max-w-6xl px-4 py-6">
        <p className="text-sm text-zinc-400">{t.usuarios.loading}</p>
      </main>
    );
  }

  return (
    <ModuleShell
      moduleTitle={t.usuarios.title}
      subtitle={t.usuarios.subtitle}
    >
      <UsersPanel />
    </ModuleShell>
  );
}
