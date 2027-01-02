"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { api, ApiError, logout, type AdminUser, type AdminUserDetail } from "../lib/api";
import { Panel } from "./Panel";
import { PwToggle } from "./PerfilPanel";
import { useConfirm, Field, SearchInput, copyTextWithFallback } from "./ui";
import { useLanguage } from "../lib/i18n";
import { useCancelled } from "../lib/useLoad";
import { isPlanKey, planNameForKey, planSearchTerms } from "../lib/planes";
import { matchesUsuariosSearch } from "../lib/usuariosSearch";

const inputCls =
  "w-full min-h-[44px] rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2.5 text-sm text-zinc-100 placeholder-zinc-400 transition-colors focus:border-emerald-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60";


export function UsersPanel() {
  const isCancelled = useCancelled();
  const { t, lang } = useLanguage();
  const locale = lang === "en" ? "en-US" : "es-MX";
  const { confirm, dialog } = useConfirm(t);
  const roleLabel = (u: AdminUser) =>
    u.status === "pending"
      ? t.usuarios.rolePending
      : u.is_super_admin
        ? t.usuarios.roleSuper
        : u.is_admin
          ? t.usuarios.roleAdmin
          : t.usuarios.roleTrial;
  // P1-1 (2026-11-13): nombre visible del plan elegido en el registro.
  // La misma fuente alimenta la búsqueda: clave cruda + nombre
  // localizado (2026-12-17), sin duplicar el mapa en el panel.
  const planName = (key: string | null) =>
    isPlanKey(key) ? planNameForKey(t, key) : key;
  const [users, setUsers] = useState<AdminUser[] | null>(null);
  const [roleFilter, setRoleFilter] = useState<"all" | "pending" | "prueba" | "admin" | "super_admin" | "cuentasPrueba">("all");
  // Perfil completo por usuario (2026-12-20): el admin abre el detalle
  // (módulos, suscripción, contacto y cursos) sin salir del panel.
  const [detalleId, setDetalleId] = useState<number | null>(null);
  const [detalle, setDetalle] = useState<AdminUserDetail | null>(null);
  const [detalleError, setDetalleError] = useState(false);
  // Llegada desde el Mapa del administrador (?filtro=prueba): abre
  // directamente la vista de cuentas de prueba.
  useEffect(() => {
    try {
      if (new URLSearchParams(window.location.search).get("filtro") === "prueba") {
        setRoleFilter("cuentasPrueba");
      }
    } catch {
      // Sin URL legible: filtro por defecto.
    }
  }, []);
  // Búsqueda por nombre de usuario (2026-11-21): el filtro por rol ya
  // existía, pero con muchos usuarios no había forma de encontrar uno
  // por su nombre. Solo presentación sobre la lista ya cargada.
  const [query, setQuery] = useState("");
  const [meSuper, setMeSuper] = useState(false);
  const [meUsername, setMeUsername] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"admin" | "prueba" | "super_admin">("prueba");
  const [busy, setBusy] = useState(false);
  // Control de claves por usuario: cambiar (el admin escribe la nueva) o
  // restablecer (se genera una temporal y se muestra una sola vez para
  // pasarla al usuario). La plataforma no envía correo, así que el
  // restablecimiento es siempre a través del admin.
  const [pwUserId, setPwUserId] = useState<number | null>(null);
  const [pwValue, setPwValue] = useState("");
  // Mostrar/ocultar en los dos campos de clave (2026-11-27): mismo ojo
  // que el login y que "Cambiar mi clave" — antes el admin escribía la
  // clave nueva y la de creación a ciegas. Se resetean al guardar o al
  // cerrar el formulario, como los valores.
  const [pwShow, setPwShow] = useState(false);
  const [createPwShow, setCreatePwShow] = useState(false);
  const [pwTemp, setPwTemp] = useState<string | null>(null);
  const [pwBusy, setPwBusy] = useState(false);
  // Renombrar usuario (2026-11-21): el admin corrige el nombre; el
  // backend lo valida como único y revoca las sesiones del usuario.
  const [renameUserId, setRenameUserId] = useState<number | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [renameBusy, setRenameBusy] = useState(false);

  const load = useCallback(async () => {
    setLoadError(null);
    // F7 (2026-11-23, B1): al recargar la lista, ninguna temporal queda
    // visible (el botón de cada fila ya la limpia al cambiar de fila).
    setPwTemp(null);
    try {
      const _load1 = await api.listUsers();
      if (isCancelled()) return;
      setUsers(_load1);
    } catch {
      setUsers([]);
      setLoadError(t.usuarios.loadError);
    }
    try {
      const _meSuper = await api.me();
      if (isCancelled()) return;
      setMeSuper(_meSuper.is_super_admin);
      setMeUsername(_meSuper.username);
    } catch {
      setMeSuper(false);
      setMeUsername(null);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setMsg(null);
    try {
      await api.createUser(username.trim(), password, role);
      setUsername("");
      setPassword("");
      setCreatePwShow(false);
      setRole("prueba");
      setMsg(
        t.usuarios.msgUserCreated.replace("{rol}", role === "super_admin" ? t.usuarios.roleSuperName : role === "admin" ? t.usuarios.roleAdminName : t.usuarios.roleTrialName)
      );
      await load();
    } catch (err) {
      setError(t.usuarios.errCreateUser);
    } finally {
      setBusy(false);
    }
  };

  const toggleRole = async (u: AdminUser) => {
    if (!(await confirm(t.usuarios.confirmChangeRole.replace("{nombre}", u.username)))) return;
    setError(null);
    setMsg(null);
    try {
      await api.updateUser(u.id, { role: u.is_admin ? "prueba" : "admin" });
      await load();
    } catch (err) {
      setError(t.usuarios.errChangeRole);
    }
  };

  const setSuper = async (u: AdminUser, grant: boolean) => {
    if (!(await confirm((grant ? t.usuarios.confirmSuperGrant : t.usuarios.confirmSuperRemove).replace("{nombre}", u.username)))) return;
    setError(null);
    setMsg(null);
    try {
      await api.updateUser(u.id, { role: grant ? "super_admin" : "admin" });
      setMsg(
        grant
          ? t.usuarios.msgNowSuper.replace("{nombre}", u.username)
          : t.usuarios.msgNoLongerSuper.replace("{nombre}", u.username)
      );
      await load();
    } catch (err) {
      setError(t.usuarios.errChangeRole);
    }
  };

  const approve = async (u: AdminUser) => {
    if (!(await confirm(t.usuarios.confirmApprove.replace("{nombre}", u.username)))) return;
    setError(null);
    setMsg(null);
    try {
      await api.approveUser(u.id);
      setMsg(t.usuarios.msgActivated.replace("{nombre}", u.username));
      await load();
    } catch (err) {
      setError(t.usuarios.errActivate);
    }
  };

  const reject = async (u: AdminUser) => {
    if (!(await confirm(t.usuarios.confirmReject.replace("{nombre}", u.username)))) return;
    setError(null);
    setMsg(null);
    try {
      await api.rejectUser(u.id);
      setMsg(t.usuarios.msgRejected.replace("{nombre}", u.username));
      await load();
    } catch (err) {
      setError(t.usuarios.errReject);
    }
  };

  const savePassword = async (u: AdminUser) => {
    // CAUSA RAÍZ (2026-11-21): antes se pedían 4 caracteres y el
    // backend exige 12 (decisión de Rubén 2026-11-02): cualquier clave
    // de 4-11 caracteres fallaba con un 422 en inglés y el cambio
    // "no funcionaba". Ahora la UI pide 12 desde el principio.
    if (pwValue.trim().length < 12) {
      setError(t.usuarios.errPwShort);
      return;
    }
    setPwBusy(true);
    setError(null);
    setMsg(null);
    try {
      await api.updateUser(u.id, { password: pwValue });
      const isMe = meUsername !== null && u.username === meUsername;
      setPwValue("");
      setPwShow(false);
      setPwTemp(null);
      setPwUserId(null);
      if (isMe) {
        // Cambiar la propia clave revoca la sesión actual: avisar y
        // llevar al login, en vez de dejar el panel atascado con 401.
        setMsg(t.usuarios.msgPwUpdatedOwn);
        window.setTimeout(() => {
          logout();
          window.location.replace("/login");
        }, 3000);
      } else {
        setMsg(t.usuarios.msgPwUpdated.replace("{nombre}", u.username));
      }
    } catch (err) {
      setError(t.usuarios.errChangePw);
    } finally {
      setPwBusy(false);
    }
  };

  const saveRename = async (u: AdminUser) => {
    const next = renameValue.trim();
    if (next.length < 3) {
      setError(t.usuarios.errNameShort);
      return;
    }
    if (next === u.username) {
      setRenameUserId(null);
      return;
    }
    setRenameBusy(true);
    setError(null);
    setMsg(null);
    try {
      await api.updateUser(u.id, { username: next });
      const isMe = meUsername !== null && u.username === meUsername;
      setRenameUserId(null);
      setRenameValue("");
      if (isMe) {
        // Renombrarse revoca la sesión (el token lleva el nombre):
        // avisar y llevar al login con el nombre nuevo.
        setMsg(t.usuarios.msgRenamedOwn.replace("{nombre}", next));
        window.setTimeout(() => {
          logout();
          window.location.replace("/login");
        }, 3000);
      } else {
        setMsg(t.usuarios.msgRenamed.replace("{nombre}", next));
        await load();
      }
    } catch (err) {
      setError(
        err instanceof ApiError && err.status === 409
          ? t.usuarios.errUsernameTaken
          : t.usuarios.errRename,
      );
    } finally {
      setRenameBusy(false);
    }
  };

  const resetPassword = async (u: AdminUser) => {
    // Temporal aleatoria de 12 caracteres; se muestra una sola vez para
    // que el admin se la pase al usuario por su canal habitual.
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
    const buf = new Uint32Array(12);
    crypto.getRandomValues(buf);
    const temp = Array.from(buf, (n) => chars[n % chars.length]).join("");
    setPwBusy(true);
    setError(null);
    setMsg(null);
    try {
      await api.updateUser(u.id, { password: temp });
      setPwTemp(temp);
      setMsg(t.usuarios.msgPwReset.replace("{nombre}", u.username));
    } catch (err) {
      setError(t.usuarios.errResetPw);
    } finally {
      setPwBusy(false);
    }
  };

  // F7 (2026-11-23, B1): copiar la temporal y ocultarla de inmediato —
  // no queda visible en pantalla ni en el estado tras copiarla.
  const copyTempAndHide = async () => {
    if (!pwTemp) return;
    const ok = await copyTextWithFallback(pwTemp);
    if (!ok) return; // si la copia falló, la temporal sigue visible para reintentarlo a mano
    setPwTemp(null);
    setMsg(t.usuarios.tempCopied);
  };

  const remove = async (u: AdminUser) => {
    if (!(await confirm(t.usuarios.confirmDeleteUser.replace("{nombre}", u.username)))) return;
    setError(null);
    setMsg(null);
    try {
      await api.deleteUser(u.id);
      setMsg(t.usuarios.msgUserDeleted.replace("{nombre}", u.username));
      await load();
    } catch (err) {
      setError(t.usuarios.errDeleteUser);
    }
  };

  // Cuentas pendientes: solo presentación, derivada de la lista ya cargada.
  const pendingCount = (users ?? []).filter((u) => u.status === "pending").length;

  // Filtro por rol o estado (2026-11-19): solo presentación sobre la lista
  // ya cargada; no cambia permisos ni la carga.
  const visibleUsers = useMemo(() => {
    const rows = users ?? [];
    let filtered = rows;
    if (roleFilter === "pending") filtered = rows.filter((u) => u.status === "pending");
    else if (roleFilter === "super_admin") filtered = rows.filter((u) => u.is_super_admin && u.status !== "pending");
    else if (roleFilter === "admin") filtered = rows.filter((u) => u.is_admin && !u.is_super_admin && u.status !== "pending");
    else if (roleFilter === "prueba") filtered = rows.filter((u) => !u.is_admin && !u.is_super_admin && u.status !== "pending");
    else if (roleFilter === "cuentasPrueba") filtered = rows.filter((u) => u.es_cuenta_prueba);
    const q = query.trim().toLowerCase();
    if (!q) return filtered;
    // Búsqueda ampliada (2026-12-11): también por plan pedido, para
    // encontrar de un vistazo quién pidió cada plan sin abrir cada
    // cuenta pendiente. Desde 2026-12-17 incluye el nombre localizado
    // visible («Growth», «Negocio Total»), no solo la clave cruda.
    // Solo filtra en cliente.
    // Ampliada de nuevo (2026-12-13, Acceso): también por rol y estado
    // (valores del API y sus etiquetas en español), para teclear
    // "pendiente", "prueba" o "admin" y ver ese grupo sin tocar el
    // selector de filtro. Solo filtra en cliente; no cambia permisos.
    // Ampliada de nuevo (2026-12-16, Acceso): también por las
    // etiquetas localizadas de rol y estado (en inglés "trial",
    // "administrator" o "pending" ya coinciden, como en Riesgos
    // 2026-12-15) y por la fecha de alta (created_at, p. ej.
    // "2026-12" para ver los registros de un mes). Solo filtra en
    // cliente; no cambia permisos.
    // Ampliada de nuevo (2026-12-20, Acceso): también por el correo
    // y el nombre visible del perfil (el login acepta el correo como
    // identificador, así que quien escribe por correo se localiza
    // sin adivinar su usuario). Solo filtra en cliente.
    // Ampliada de nuevo (2026-12-31, Acceso): también por el nombre
    // localizado del plan pedido y la fecha de alta formateada,
    // texto en lib/usuariosSearch.ts. Solo filtra en cliente.
    const fmtDate = (iso: string | null) => {
      if (!iso) return "";
      const d = new Date(iso);
      return Number.isNaN(d.getTime())
        ? ""
        : d.toLocaleDateString(locale, { day: "numeric", month: "short", year: "numeric" });
    };
    return filtered.filter((u) =>
      [
        u.username,
        u.email ?? "",
        u.display_name ?? "",
        ...planSearchTerms(t, u.requested_plan),
        // Captación UTM (2026-12-17): buscar "instagram" o el nombre
        // de campaña filtra los registros de esa campaña.
        u.utm_source ?? "",
        u.utm_medium ?? "",
        u.utm_campaign ?? "",
        u.role,
        u.status,
        u.status === "pending" ? "pendiente" : "activo",
        u.is_super_admin ? "super admin" : u.is_admin ? "administrador" : "prueba",
        u.is_super_admin ? t.usuarios.roleSuperName : u.is_admin ? t.usuarios.roleAdminName : t.usuarios.roleTrialName,
        u.status === "pending" ? t.usuarios.pendingBadge : "",
        u.es_cuenta_prueba ? t.usuarios.pruebaBadge : "",
        u.created_at ?? "",
      ]
        .join(" ")
        .toLowerCase()
        .includes(q) ||
      matchesUsuariosSearch(
        u,
        q,
        {
          planLabel: planName(u.requested_plan) ?? "",
          roleLabel: u.is_super_admin ? t.usuarios.roleSuperName : u.is_admin ? t.usuarios.roleAdminName : t.usuarios.roleTrialName,
          pendingLabel: u.status === "pending" ? t.usuarios.pendingBadge : "",
        },
        fmtDate,
      ),
    );
  }, [users, roleFilter, query, t, locale]);
  // Conteo filtrado (2026-11-25): con búsqueda o filtro de rol activo
  // el badge muestra "visibles / total", mismo patrón que Talento,
  // Riesgos, Planillas, Facturas y Clases; sin filtro, solo el badge
  // de admin como antes.
  const filtering = query.trim() !== "" || roleFilter !== "all";

  return (
    <>
      {dialog}
    <Panel
      title={t.usuarios.panelTitle}
      badge={
        <span className="flex shrink-0 items-center gap-2">
          {users !== null && filtering && (
            <span aria-live="polite" className="whitespace-nowrap rounded-full bg-zinc-800 px-2.5 py-1 text-xs font-semibold text-zinc-300">
              {`${visibleUsers.length} / ${users.length}`}
            </span>
          )}
          <span className="shrink-0 whitespace-nowrap rounded-full bg-emerald-500/15 px-2.5 py-1 text-xs font-semibold text-emerald-400">
            {t.usuarios.adminBadge}
          </span>
        </span>
      }
    >
      {/* Cómo funciona el acceso (2026-11-12): la misma información de
       * antes, ahora como lista por tema — cuentas nuevas primero, que es
       * lo que el admin revisa a diario — en vez de un solo párrafo. Sin
       * cambios de lógica ni de permisos. */}
      <div className="mb-4">
        <p className="mb-2 text-sm font-semibold text-zinc-200">{t.usuarios.introTitle}</p>
        <ul className="space-y-1.5 text-sm leading-relaxed text-zinc-400">
          <li><strong className="text-zinc-300">{t.usuarios.introNewLabel}</strong>{t.usuarios.introNewBody}</li>
          <li><strong className="text-zinc-300">{t.usuarios.introTrialLabel}</strong>{t.usuarios.introTrialBody}</li>
          <li><strong className="text-zinc-300">{t.usuarios.introAdminLabel}</strong>{t.usuarios.introAdminBody}</li>
          <li><strong className="text-zinc-300">{t.usuarios.introSuperLabel}</strong>{t.usuarios.introSuperBody}</li>
          <li><strong className="text-zinc-300">{t.usuarios.introKeysLabel}</strong>{t.usuarios.introKeysBody}</li>
        </ul>
        {users !== null && pendingCount > 0 && (
          <p role="status" className="mt-3 inline-block rounded-full bg-amber-500/15 px-3 py-1.5 text-xs font-semibold text-amber-400">
            {t.usuarios.pendingCount.replace("{n}", String(pendingCount))}
          </p>
        )}
      </div>

      {loadError && (
        <div role="alert" className="mb-2 flex flex-wrap items-center gap-3">
          <p className="text-sm text-red-400">{loadError}</p>
          <button
            type="button"
            onClick={load}
            className="min-h-[36px] rounded-lg border border-zinc-600 px-3 py-1.5 text-xs font-semibold text-zinc-200 hover:border-zinc-400 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60"
          >
            {t.misc.retry}
          </button>
        </div>
      )}

      {users === null ? (
        <p className="py-4 text-center text-sm text-zinc-400">{t.usuarios.loadingUsers}</p>
      ) : users.length === 0 ? (
        // A5 (2026-11-10): con error de carga no se muestra el vacío: el
        // fallo ya está anunciado arriba y "Sin usuarios todavía." mentiría.
        loadError ? null : (
          <p className="py-4 text-center text-sm text-zinc-400">{t.usuarios.emptyUsers}</p>
        )
      ) : (
        <>
        <Field label={t.usuarios.searchAria}>
          <SearchInput className={inputCls} placeholder={t.usuarios.searchPlaceholder} value={query}
            onChange={setQuery} aria-label={t.usuarios.searchAria} />
        </Field>
        <Field label={t.usuarios.filterAria}>
          <select className={inputCls} value={roleFilter} onChange={(e) => setRoleFilter(e.target.value as typeof roleFilter)} aria-label={t.usuarios.filterAria}>
            <option value="all">{t.usuarios.filterAll}</option>
            <option value="pending">{t.usuarios.filterPending}</option>
            <option value="prueba">{t.usuarios.filterTrial}</option>
            <option value="admin">{t.usuarios.filterAdmin}</option>
            <option value="super_admin">{t.usuarios.filterSuper}</option>
            <option value="cuentasPrueba">{t.usuarios.filterCuentasPrueba}</option>
          </select>
        </Field>
        {visibleUsers.length === 0 ? (
          <p className="py-4 text-center text-sm text-zinc-400">{t.usuarios.noMatch}</p>
        ) : (
        <ul className="divide-y divide-zinc-800/70">
          {visibleUsers.map((u) => (
            <li key={u.id} className="py-2.5">
              <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                <span
                  aria-hidden="true"
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-base font-bold text-white ${
                    u.status === "pending"
                      ? "bg-amber-700"
                      : u.is_super_admin
                        ? "bg-violet-600"
                        : u.is_admin
                          ? "bg-emerald-700"
                          : "bg-zinc-600"
                  }`}
                >
                  {u.username.slice(0, 1).toUpperCase()}
                </span>
                <div className="min-w-0 flex-1 basis-48">
                  <p className="truncate text-sm font-semibold text-zinc-100">
                    {u.username}
                    {u.status === "pending" && (
                      <span className="ml-2 whitespace-nowrap rounded-full bg-amber-500/15 px-2 py-0.5 text-xs font-semibold text-amber-400">
                        {t.usuarios.pendingBadge}
                      </span>
                    )}
                    {u.es_cuenta_prueba && (
                      <span className="ml-2 whitespace-nowrap rounded-full bg-sky-500/15 px-2 py-0.5 text-xs font-semibold text-sky-300">
                        {t.usuarios.pruebaBadge}
                      </span>
                    )}
                  </p>
                  <p className="text-xs text-zinc-400">{roleLabel(u)}</p>
                  {/* Correo y nombre visible del perfil (2026-12-20):
                      el login acepta el correo como identificador, así
                      que el admin localiza la cuenta de quien escribe
                      por correo sin abrir su perfil. */}
                  {(u.display_name || u.email) && (
                    <p className="truncate text-xs text-zinc-500">
                      {[u.display_name, u.email].filter(Boolean).join(" · ")}
                    </p>
                  )}
                  {u.status === "pending" && u.requested_plan && (
                    <p className="mt-1">
                      <span className="whitespace-nowrap rounded-full bg-sky-500/15 px-2 py-0.5 text-xs font-semibold text-sky-400">
                        {t.usuarios.requestedPlan.replace(
                          "{plan}",
                          planName(u.requested_plan) ?? u.requested_plan,
                        )}
                      </span>
                    </p>
                  )}
                  {(u.utm_source || u.utm_campaign) && (
                    <p className="mt-1">
                      <span className="whitespace-nowrap rounded-full bg-violet-500/15 px-2 py-0.5 text-xs font-semibold text-violet-300">
                        {t.usuarios.utmOrigin
                          .replace("{source}", u.utm_source ?? "—")
                          .replace("{campaign}", u.utm_campaign ?? "—")}
                      </span>
                    </p>
                  )}
                </div>
                {u.status === "pending" ? (
                  <>
                    <button
                      onClick={() => approve(u)}
                      aria-label={t.usuarios.approveTitle}
                      className="min-h-[44px] rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60"
                      title={t.usuarios.approveTitle}
                    >
                      {t.usuarios.activate}
                    </button>
                    <button
                      onClick={() => reject(u)}
                      aria-label={t.usuarios.rejectTitle}
                      className="min-h-[44px] rounded-lg border border-red-900/60 px-3 py-1.5 text-xs text-red-400 hover:bg-red-950/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500/60"
                      title={t.usuarios.rejectTitle}
                    >
                      {t.usuarios.reject}
                    </button>
                  </>
                ) : (
                  <>
                    {u.is_super_admin ? (
                      meSuper && (
                        <button
                          onClick={() => setSuper(u, false)}
                          aria-label={t.usuarios.removeSuperTitle}
                          className="min-h-[44px] rounded-lg border border-zinc-700 px-3 py-1.5 text-xs text-zinc-300 hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60"
                          title={t.usuarios.removeSuperTitle}
                        >
                          {t.usuarios.removeSuper}
                        </button>
                      )
                    ) : (
                      <>
                        <button
                          onClick={() => toggleRole(u)}
                          aria-label={t.usuarios.changeRoleTitle}
                          className="min-h-[44px] rounded-lg border border-zinc-700 px-3 py-1.5 text-xs text-zinc-300 hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60"
                          title={t.usuarios.changeRoleTitle}
                        >
                          {u.is_admin ? t.usuarios.makeTrial : t.usuarios.makeAdmin}
                        </button>
                        {meSuper && (
                          <button
                            onClick={() => setSuper(u, true)}
                            aria-label={t.usuarios.grantSuperTitle}
                            className="min-h-[44px] rounded-lg border border-violet-900/60 px-3 py-1.5 text-xs text-violet-300 hover:bg-violet-950/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500/60"
                            title={t.usuarios.grantSuperTitle}
                          >
                            {t.usuarios.makeSuper}
                          </button>
                        )}
                      </>
                    )}
                    <button
                      onClick={() => {
                        if (detalleId === u.id) {
                          setDetalleId(null);
                          setDetalle(null);
                          return;
                        }
                        setDetalleId(u.id);
                        setDetalle(null);
                        setDetalleError(false);
                        api
                          .getUserDetail(u.id)
                          .then((d) => {
                            if (!isCancelled()) setDetalle(d);
                          })
                          .catch(() => {
                            if (!isCancelled()) setDetalleError(true);
                          });
                      }}
                      aria-expanded={detalleId === u.id}
                      className="min-h-[44px] rounded-lg border border-zinc-700 px-3 py-1.5 text-xs text-zinc-300 hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60"
                    >
                      {detalleId === u.id ? t.usuarios.detalleOcultar : t.usuarios.detalleVer}
                    </button>
                    <button
                      onClick={() => {
                        setPwUserId(pwUserId === u.id ? null : u.id);
                        setPwValue("");
                        setPwShow(false);
                        setPwTemp(null);
                      }}
                      aria-label={t.usuarios.pwTitle}
                      className="min-h-[44px] rounded-lg border border-zinc-700 px-3 py-1.5 text-xs text-zinc-300 hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60"
                      title={t.usuarios.pwTitle}
                    >
                      {t.usuarios.pwButton}
                    </button>
                    <button
                      onClick={() => {
                        setRenameUserId(renameUserId === u.id ? null : u.id);
                        setRenameValue(u.username);
                      }}
                      aria-label={t.usuarios.renameTitle}
                      className="min-h-[44px] rounded-lg border border-zinc-700 px-3 py-1.5 text-xs text-zinc-300 hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60"
                      title={t.usuarios.renameTitle}
                    >
                      {t.usuarios.renameButton}
                    </button>
                    <button
                      onClick={() => remove(u)}
                      aria-label={t.usuarios.deleteTitle}
                      className="min-h-[44px] rounded-lg border border-red-900/60 px-3 py-1.5 text-xs text-red-400 hover:bg-red-950/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500/60"
                      title={t.usuarios.deleteTitle}
                    >
                      {t.usuarios.delete}
                    </button>
                  </>
                )}
              </div>
              {pwUserId === u.id && u.status !== "pending" && (
                <div className="mt-3 flex flex-col gap-3 rounded-lg border border-zinc-800 bg-zinc-900/60 p-4 sm:flex-row sm:items-center">
                  <Field label={t.usuarios.newPwAria.replace("{nombre}", u.username)} className="flex-1"><span className="relative block"><input
                    aria-label={t.usuarios.newPwAria.replace("{nombre}", u.username)}
                    className={`${inputCls} pr-12`}
                    placeholder={t.usuarios.newPwPlaceholder}
                    type={pwShow ? "text" : "password"}
                    value={pwValue}
                    onChange={(e) => setPwValue(e.target.value)}
                    autoComplete="new-password"
                    minLength={12}
                  /><PwToggle show={pwShow} onToggle={() => setPwShow((v) => !v)} showLabel={t.login.showPassword} hideLabel={t.login.hidePassword} /></span></Field>
                  <button
                    onClick={() => savePassword(u)}
                    disabled={pwBusy}
                    className="min-h-[44px] shrink-0 rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60"
                  >
                    {t.usuarios.saveNewPw}
                  </button>
                  <button
                    onClick={() => resetPassword(u)}
                    disabled={pwBusy}
                    className="min-h-[44px] shrink-0 rounded-lg border border-zinc-700 px-4 py-2.5 text-sm text-zinc-300 hover:bg-zinc-800 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60"
                    title={t.usuarios.resetTempTitle}
                  >
                    {t.usuarios.resetTemp}
                  </button>
                </div>
              )}
              {pwUserId === u.id && pwTemp && (
                <div className="mt-3 flex flex-wrap items-center gap-3 rounded-lg border border-amber-700/60 bg-amber-500/10 px-4 py-3 text-sm text-amber-200">
                  <p className="min-w-0 flex-1">
                    {t.usuarios.tempPrefix.replace("{nombre}", u.username)}
                    <code className="font-mono font-semibold">{pwTemp}</code>{t.usuarios.tempSuffix}
                  </p>
                  <button
                    type="button"
                    onClick={copyTempAndHide}
                    className="min-h-[44px] shrink-0 rounded-lg border border-amber-700/60 px-4 py-2.5 text-sm font-semibold text-amber-200 hover:bg-amber-500/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/60"
                  >
                    {t.usuarios.copyTempHide}
                  </button>
                </div>
              )}
              {detalleId === u.id && (
                <div className="mt-3 space-y-2 rounded-lg border border-zinc-800 bg-zinc-900/60 p-4 text-sm text-zinc-300">
                  {detalleError ? (
                    <p role="alert" className="text-red-400">{t.usuarios.detalleError}</p>
                  ) : detalle === null ? (
                    <p className="text-zinc-400">{t.usuarios.loadingUsers}</p>
                  ) : (
                    <>
                      <p>
                        <strong className="text-zinc-100">{t.usuarios.detalleModulos}: </strong>
                        {detalle.modulos.join(", ")}
                      </p>
                      <p>
                        <strong className="text-zinc-100">{t.usuarios.detalleSuscripcion}: </strong>
                        {detalle.suscripcion
                          ? `${detalle.suscripcion.plan} · ${detalle.suscripcion.estado} · ${detalle.suscripcion.acceso_activo ? t.usuarios.detalleAccesoActivo : t.usuarios.detalleSinAcceso}`
                          : t.usuarios.detalleSinSuscripcion}
                      </p>
                      <p>
                        <strong className="text-zinc-100">{t.usuarios.detalleContacto}: </strong>
                        {detalle.contacto
                          ? [detalle.contacto.name, detalle.contacto.email].filter(Boolean).join(" · ")
                          : t.usuarios.detalleSinContacto}
                      </p>
                      {detalle.cursos.length > 0 && (
                        <div>
                          <p className="font-semibold text-zinc-100">{t.usuarios.detalleCursos}</p>
                          <ul className="mt-1 list-disc space-y-0.5 pl-5">
                            {detalle.cursos.map((c) => (
                              <li key={c.course_title}>
                                {c.course_title}
                                {c.purchased ? ` · ${t.usuarios.detalleComprado}` : ""}
                                {c.delivered ? ` · ${t.usuarios.detalleEntregado}` : ""}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}
              {renameUserId === u.id && u.status !== "pending" && (
                <div className="mt-3 flex flex-col gap-3 rounded-lg border border-zinc-800 bg-zinc-900/60 p-4 sm:flex-row sm:items-center">
                  <Field label={t.usuarios.renameAria.replace("{nombre}", u.username)} className="flex-1"><input
                    aria-label={t.usuarios.renameAria.replace("{nombre}", u.username)}
                    className={inputCls}
                    placeholder={t.usuarios.renamePlaceholder}
                    value={renameValue}
                    onChange={(e) => setRenameValue(e.target.value)}
                    autoComplete="off"
                    minLength={3}
                  /></Field>
                  <button
                    onClick={() => saveRename(u)}
                    disabled={renameBusy}
                    className="min-h-[44px] shrink-0 rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60"
                  >
                    {t.usuarios.renameSave}
                  </button>
                  <button
                    onClick={() => setRenameUserId(null)}
                    disabled={renameBusy}
                    className="min-h-[44px] shrink-0 rounded-lg border border-zinc-700 px-4 py-2.5 text-sm text-zinc-300 hover:bg-zinc-800 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60"
                  >
                    {t.usuarios.renameCancel}
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
        )}
        </>
      )}

      <form onSubmit={create} className="mt-5 space-y-3 border-t border-zinc-800 pt-5">
        <p className="text-sm font-semibold text-zinc-200">{t.usuarios.addUser}</p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Field label={t.usuarios.userAria}><input aria-label={t.usuarios.userAria}
            className={inputCls}
            placeholder={t.usuarios.userPlaceholder}
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
            minLength={3}
            autoComplete="off"
          /></Field>
          <Field label={t.usuarios.passwordAria}><span className="relative block"><input aria-label={t.usuarios.passwordAria}
            className={`${inputCls} pr-12`}
            placeholder={t.usuarios.passwordPlaceholder}
            type={createPwShow ? "text" : "password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={12}
            autoComplete="new-password"
          /><PwToggle show={createPwShow} onToggle={() => setCreatePwShow((v) => !v)} showLabel={t.login.showPassword} hideLabel={t.login.hidePassword} /></span></Field>
          <Field label={t.usuarios.roleAria}><select aria-label={t.usuarios.roleAria}
            className={inputCls}
            value={role}
            onChange={(e) => setRole(e.target.value as "admin" | "prueba" | "super_admin")}
          >
            <option value="prueba">{t.usuarios.roleTrialOption}</option>
            <option value="admin">{t.usuarios.roleAdminOption}</option>
            {meSuper && <option value="super_admin">{t.usuarios.roleSuperOption}</option>}
          </select></Field>
        </div>
        <button
          type="submit"
          disabled={busy}
          className="min-h-[44px] w-full rounded-lg bg-emerald-700 px-3 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60"
        >
          {busy ? t.usuarios.creating : t.usuarios.createUser}
        </button>
        {msg && <p role="status" className="text-sm text-emerald-400">{msg}</p>}
        {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
      </form>
    </Panel>
    </>
  );
}
