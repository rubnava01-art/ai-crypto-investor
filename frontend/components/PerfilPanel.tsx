"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { api, ApiError, logout, type MiSuscripcion, type ReferralCampaign, type Suscripcion, type UserProfile } from "../lib/api";
import { Panel } from "./Panel";
import { ProfileEditor } from "./ProfileMenu";
import { useLanguage } from "../lib/i18n";
import { useCancelled } from "../lib/useLoad";
import { encodeQr, type QrCode } from "../lib/qr";
import { mostrarAvisoPrueba } from "../lib/suscripcion";
import { MODULES } from "./ModuleNav";
import { copyTextWithFallback, useDialogFocus } from "./ui";
import { isSafeAvatarSrc } from "../lib/urls";

const MAX_AVATAR_BYTES = 500 * 1024;

/** Iconos de trazo (currentColor) — mismo patrón que ModuleNav. */
function Icon({ d, size = 20, children }: { d?: string; size?: number; children?: React.ReactNode }) {
  return (
    <svg
      className="shrink-0"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {d ? <path d={d} /> : children}
    </svg>
  );
}

const ICONS = {
  crown: <path d="M3 8l4 4 5-6 5 6 4-4-1.5 9h-15L3 8z" />,
  pencil: <path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />,
  camera: (
    <>
      <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2v11z" />
      <circle cx="12" cy="13" r="4" />
    </>
  ),
  pin: (
    <>
      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
      <circle cx="12" cy="10" r="3" />
    </>
  ),
  share: (
    <>
      <circle cx="18" cy="5" r="3" />
      <circle cx="6" cy="12" r="3" />
      <circle cx="18" cy="19" r="3" />
      <path d="M8.6 10.5l6.8-4M8.6 13.5l6.8 4" />
    </>
  ),
  qr: (
    <>
      <rect x="3" y="3" width="7" height="7" rx="1" />
      <rect x="14" y="3" width="7" height="7" rx="1" />
      <rect x="3" y="14" width="7" height="7" rx="1" />
      <path d="M14 14h3v3h-3zM21 14v.01M14 21v.01M18 18h3v3h-2" />
    </>
  ),
  invite: (
    <>
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M19 8v6M22 11h-6" />
    </>
  ),
  sparkle: <path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3zM19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9L19 15z" />,
  check: <path d="M20 6L9 17l-5-5" />,
  home: <path d="M3 12l9-9 9 9M5 10v10h14V10M9 20v-6h6v6" />,
  users: (
    <>
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
    </>
  ),
  briefcase: (
    <>
      <rect x="2" y="7" width="20" height="14" rx="2" />
      <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
    </>
  ),
  grid: (
    <>
      <rect x="3" y="3" width="7" height="7" rx="1" />
      <rect x="14" y="3" width="7" height="7" rx="1" />
      <rect x="14" y="14" width="7" height="7" rx="1" />
      <rect x="3" y="14" width="7" height="7" rx="1" />
    </>
  ),
};

function QrSvg({ qr }: { qr: QrCode }) {
  const size = qr.size;
  const cells: React.ReactNode[] = [];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (qr.modules[y][x]) {
        cells.push(<rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill="#030712" />);
      }
    }
  }
  return (
    <svg
      viewBox={`-4 -4 ${size + 8} ${size + 8}`}
      className="h-56 w-56"
      role="img"
      aria-label="QR"
      shapeRendering="crispEdges"
    >
      <rect x={-4} y={-4} width={size + 8} height={size + 8} fill="#ffffff" />
      {cells}
    </svg>
  );
}

/** Barra inferior flotante, solo en la vista de perfil (no hay patrón
 * de navegación móvil en la plataforma: se crea aquí, no en el layout). */
function ProfileBottomNav() {
  const { t } = useLanguage();
  const pathname = usePathname();
  const [moreOpen, setMoreOpen] = useState(false);
  const moreDialogRef = useRef<HTMLDivElement>(null);

  // 4.1: focus-trap + Escape + retorno de foco al botón «Más»
  // (antes solo Escape, sin trap ni retorno).
  useDialogFocus({ open: moreOpen, onEscape: () => setMoreOpen(false), dialogRef: moreDialogRef });

  const itemCls = (active: boolean) =>
    `flex min-h-[48px] min-w-[56px] flex-col items-center justify-center gap-0.5 rounded-2xl px-1 text-[11px] font-semibold transition-colors ${
      active ? "text-emerald-400" : "text-zinc-400 hover:text-zinc-100"
    }`;

  return (
    <>
      <nav
        aria-label={t.perfil.moreTitle}
        className="fixed inset-x-3 bottom-3 z-40 mx-auto flex max-w-lg items-end justify-between rounded-full border border-zinc-700/80 bg-zinc-900/95 px-2 py-2 shadow-2xl backdrop-blur"
      >
        <Link href="/inicio" className={itemCls(pathname === "/inicio")}>
          <Icon size={22}>{ICONS.home}</Icon>
          {t.perfil.navHome}
        </Link>
        <Link href="/crm" className={itemCls(pathname === "/crm")}>
          <Icon size={22}>{ICONS.users}</Icon>
          {t.perfil.navNetwork}
        </Link>
        <Link
          href="/"
          aria-label={t.perfil.navAi}
          className="flex flex-col items-center gap-0.5"
        >
          <span className="-mt-8 flex h-14 w-14 items-center justify-center rounded-full bg-amber-400 text-zinc-950 shadow-lg ring-4 ring-zinc-900 transition-transform hover:scale-105">
            <Icon size={26}>{ICONS.sparkle}</Icon>
          </span>
          <span className="-mt-0.5 text-[11px] font-semibold text-amber-300">{t.perfil.navAi}</span>
        </Link>
        <Link href="/business" className={itemCls(pathname === "/business")}>
          <Icon size={22}>{ICONS.briefcase}</Icon>
          {t.perfil.navBusiness}
        </Link>
        <button
          type="button"
          onClick={() => setMoreOpen(true)}
          aria-expanded={moreOpen}
          className={itemCls(false)}
        >
          <Icon size={22}>{ICONS.grid}</Icon>
          {t.perfil.navMore}
        </button>
      </nav>

      {moreOpen && (
        <div
          ref={moreDialogRef}
          role="dialog"
          aria-modal="true"
          aria-label={t.perfil.moreTitle}
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 px-4 pb-4"
          onClick={() => setMoreOpen(false)}
        >
          <div
            className="max-h-[75dvh] w-full max-w-lg overflow-y-auto rounded-2xl border border-zinc-700 bg-zinc-900 p-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-bold text-zinc-100">{t.perfil.moreTitle}</h2>
              <button
                type="button"
                onClick={() => setMoreOpen(false)}
                aria-label={t.perfil.closeAria}
                className="flex h-11 w-11 items-center justify-center rounded-lg border border-zinc-700 text-sm text-zinc-300 hover:bg-zinc-800"
              >
                ✕
              </button>
            </div>
            <ul className="divide-y divide-zinc-800">
              {MODULES.map((m) => (
                <li key={m.href}>
                  <Link
                    href={m.href}
                    onClick={() => setMoreOpen(false)}
                    className="flex items-center gap-3 px-2 py-3 text-sm text-zinc-200 hover:text-white"
                  >
                    <span className="text-emerald-400">{m.icon}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold">{m.label}</span>
                      <span className="block truncate text-xs text-zinc-400">{m.hint}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </>
  );
}

/** Botón mostrar/ocultar contraseña (2026-11-26): mismo ojo que el
 * login, en oscuro — antes los tres campos de "Cambiar mi clave" no
 * dejaban ver lo escrito. Reutiliza t.login.showPassword/hidePassword.
 * Exportado desde 2026-11-27 para Control de usuarios (UsersPanel). */
export function PwToggle({ show, onToggle, showLabel, hideLabel }: {
  show: boolean;
  onToggle: () => void;
  showLabel: string;
  hideLabel: string;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={show ? hideLabel : showLabel}
      className="absolute right-1.5 top-1/2 flex min-h-[44px] min-w-[44px] -translate-y-1/2 items-center justify-center rounded-lg text-zinc-400 hover:text-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60"
    >
      {show ? (
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" strokeWidth={1.5} stroke="currentColor" className="h-5 w-5">
          <path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 0 0 1.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0 1 12 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 0 1-4.293 5.774M6.228 6.228 3 3m3.228 3.228 3.65 3.65m7.894 7.894L21 21m-3.228-3.228-3.65-3.65m0 0a3 3 0 1 0-4.243-4.243m4.242 4.242L9.88 9.88" />
        </svg>
      ) : (
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" strokeWidth={1.5} stroke="currentColor" className="h-5 w-5">
          <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 0 1 0-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.01 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.01-9.963-7.178Z" />
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
        </svg>
      )}
    </button>
  );
}

/** Mi perfil como tarjeta de red: avatar con anillo, insignia de rol
 * real, bio, ubicación, estadísticas reales, compartir/QR/invitar y
 * tarjeta de negocio. Nada se inventa: lo vacío no se muestra y cada
 * estadística que no carga se omite. */
export function PerfilPanel() {
  const isCancelled = useCancelled();
  const { lang, t } = useLanguage();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [failed, setFailed] = useState(false);
  const [editing, setEditing] = useState(false);
  const [origin, setOrigin] = useState("");
  const [toast, setToast] = useState<string | null>(null);
  const [qrOpen, setQrOpen] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [stats, setStats] = useState<{ contacts?: number; clients?: number; referrals?: number }>({});
  const [activeCampaign, setActiveCampaign] = useState<ReferralCampaign | null>(null);
  // Cambiar mi clave (2026-11-21): antes no existía forma de que un
  // usuario cambiara su propia clave; solo el admin podía hacerlo desde
  // Control de usuarios. Requiere la clave actual; al guardar, el
  // backend revoca la sesión y hay que volver a entrar.
  const [cpCurrent, setCpCurrent] = useState("");
  const [cpNew, setCpNew] = useState("");
  const [cpConfirm, setCpConfirm] = useState("");
  const [cpMsg, setCpMsg] = useState<string | null>(null);
  const [cpError, setCpError] = useState<string | null>(null);
  const [cpBusy, setCpBusy] = useState(false);
  // Mis datos (Fase 2 mejoras-v1, tarea 4): exportar los datos propios
  // (JSON descargable) y borrar la propia cuenta (con contraseña).
  const [exportBusy, setExportBusy] = useState(false);
  const [exportMsg, setExportMsg] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const [delOpen, setDelOpen] = useState(false);
  const [delPassword, setDelPassword] = useState("");
  const [delBusy, setDelBusy] = useState(false);
  const [delError, setDelError] = useState<string | null>(null);
  const [delMsg, setDelMsg] = useState<string | null>(null);
  // F1 (correcciones Fase 1 mejoras-v1): aviso + reenvío de verificación
  // de correo, y enrollment 2FA para admin/super admin.
  const [emailResendMsg, setEmailResendMsg] = useState<string | null>(null);
  const [emailResendError, setEmailResendError] = useState<string | null>(null);
  const [emailResendBusy, setEmailResendBusy] = useState(false);
  const [twoFa, setTwoFa] = useState<{
    enabled: boolean;
    pending_setup: boolean;
    recovery_codes_left: number;
  } | null>(null);
  const [twoFaFailed, setTwoFaFailed] = useState(false);
  const [twoFaSetup, setTwoFaSetup] = useState<{ secret: string; otpauth_url: string } | null>(null);
  const [twoFaCode, setTwoFaCode] = useState("");
  const [twoFaPw, setTwoFaPw] = useState("");
  const [twoFaRecovery, setTwoFaRecovery] = useState<string[] | null>(null);
  const [twoFaMsg, setTwoFaMsg] = useState<string | null>(null);
  const [twoFaError, setTwoFaError] = useState<string | null>(null);
  const [twoFaBusy, setTwoFaBusy] = useState(false);
  const [twoFaSecretCopied, setTwoFaSecretCopied] = useState(false);
  const [twoFaCodesCopied, setTwoFaCodesCopied] = useState(false);
  // Confirmar y desactivar revocan la sesión: hay que volver a entrar.
  const [twoFaNeedsRelogin, setTwoFaNeedsRelogin] = useState(false);
  // Fase 7 mejoras-v1: suscripción propia (plan, estado, aviso de
  // fin de prueba y cancelación en un clic). Si la carga falla, la
  // sección no se muestra: el perfil sigue funcionando.
  const [sub, setSub] = useState<MiSuscripcion | null>(null);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelBusy, setCancelBusy] = useState(false);
  const [cancelMsg, setCancelMsg] = useState<string | null>(null);
  const [cancelError, setCancelError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  useEffect(() => {
    api.getMyProfile().then((v) => { if (!isCancelled()) setProfile(v); }).catch(() => { if (!isCancelled()) setFailed(true); });
  }, [editing]);

  useEffect(() => {
    api.getMiSuscripcion().then((v) => { if (!isCancelled()) setSub(v); }).catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Estado del 2FA propio (solo admin/super admin): se carga cuando el
  // perfil ya dice si la cuenta es admin.
  const profileIsAdmin = profile?.is_admin ?? false;
  useEffect(() => {
    if (!profileIsAdmin) return;
    api.getTwoFactorStatus().then((v) => { if (!isCancelled()) setTwoFa(v); }).catch(() => { if (!isCancelled()) setTwoFaFailed(true); });
    // Solo al cambiar el rol: el resto de cambios del perfil no
    // recargan el estado 2FA.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profileIsAdmin]);

  // Estadísticas reales, cada fuente por su lado: si una falla, esa
  // estadística se omite en vez de mostrar un número inventado.
  useEffect(() => {
    api.listContacts()
      .then((list) => {
        if (isCancelled()) return;
        setStats((s) => ({
          ...s,
          contacts: list.length,
          clients: list.filter((c) => c.status === "cliente").length,
        }));
      })
      .catch(() => undefined);
    api.listReferralCampaigns()
      .then((campaigns) => {
        if (isCancelled()) return;
        setStats((s) => ({
          ...s,
          referrals: campaigns.reduce((n, c) => n + (c.referrals_count ?? 0), 0),
        }));
        setActiveCampaign(campaigns.find((c) => c.status === "active") ?? null);
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 4000);
    return () => window.clearTimeout(id);
  }, [toast]);

  const qrDialogRef = useRef<HTMLDivElement>(null);

  // 4.1: focus-trap + Escape + retorno de foco al botón «Ver QR»
  // (antes solo Escape, sin trap ni retorno).
  useDialogFocus({ open: qrOpen, onEscape: () => setQrOpen(false), dialogRef: qrDialogRef });

  const profileUrl = origin ? `${origin}/perfil` : "";
  const displayName = profile?.display_name?.trim() || profile?.username || "";
  const hasBusiness =
    !!profile?.business_handle?.trim() ||
    !!profile?.business_description?.trim() ||
    (profile?.skills?.length ?? 0) > 0;

  const qr = useMemo(() => {
    if (!qrOpen || !profileUrl) return null;
    try {
      return encodeQr(profileUrl);
    } catch {
      return null;
    }
  }, [qrOpen, profileUrl]);

  const twoFaQrCode = useMemo(() => {
    if (!twoFaSetup) return null;
    try {
      return encodeQr(twoFaSetup.otpauth_url);
    } catch {
      return null;
    }
  }, [twoFaSetup]);

  const resendEmailVerification = async () => {
    if (!profile) return;
    setEmailResendMsg(null);
    setEmailResendError(null);
    setEmailResendBusy(true);
    try {
      await api.resendVerification(profile.username);
      setEmailResendMsg(t.perfil.resendSent);
    } catch {
      setEmailResendError(t.perfil.resendFailed);
    } finally {
      setEmailResendBusy(false);
    }
  };

  const startTwoFaSetup = async () => {
    setTwoFaError(null);
    setTwoFaMsg(null);
    setTwoFaRecovery(null);
    setTwoFaBusy(true);
    try {
      const setup = await api.setupTwoFactor();
      if (!isCancelled()) {
        setTwoFaSetup({ secret: setup.secret, otpauth_url: setup.otpauth_url });
        setTwoFa({ enabled: false, pending_setup: true, recovery_codes_left: 0 });
      }
    } catch {
      if (!isCancelled()) setTwoFaError(t.perfil.twoFactorError);
    } finally {
      if (!isCancelled()) setTwoFaBusy(false);
    }
  };

  const copyTwoFaSecret = async () => {
    if (!twoFaSetup) return;
    const ok = await copyTextWithFallback(twoFaSetup.secret);
    setTwoFaSecretCopied(ok);
    if (ok) window.setTimeout(() => setTwoFaSecretCopied(false), 4000);
  };

  const copyTwoFaCodes = async () => {
    if (!twoFaRecovery) return;
    const ok = await copyTextWithFallback(twoFaRecovery.join("\n"));
    setTwoFaCodesCopied(ok);
    if (ok) window.setTimeout(() => setTwoFaCodesCopied(false), 4000);
  };

  const confirmTwoFa = async (e: React.FormEvent) => {
    e.preventDefault();
    setTwoFaError(null);
    setTwoFaMsg(null);
    if (!twoFaCode.trim()) return;
    setTwoFaBusy(true);
    try {
      const res = await api.confirmTwoFactor(twoFaCode.trim());
      if (!isCancelled()) {
        // Confirmar revoca la sesión actual: los códigos se muestran
        // aquí y el usuario vuelve a entrar con clave + código.
        setTwoFaRecovery(res.recovery_codes);
        setTwoFa({ enabled: true, pending_setup: false, recovery_codes_left: res.recovery_codes.length });
        setTwoFaSetup(null);
        setTwoFaCode("");
        setTwoFaNeedsRelogin(true);
        setTwoFaMsg(t.perfil.twoFactorEnabledMsg);
      }
    } catch (err) {
      if (!isCancelled()) {
        setTwoFaError(
          err instanceof ApiError && err.status === 401
            ? t.perfil.twoFactorWrongCode
            : t.perfil.twoFactorError,
        );
      }
    } finally {
      if (!isCancelled()) setTwoFaBusy(false);
    }
  };

  const regenerateTwoFaCodes = async () => {
    setTwoFaError(null);
    setTwoFaMsg(null);
    if (!twoFaCode.trim()) return;
    setTwoFaBusy(true);
    try {
      const res = await api.regenerateTwoFactorRecoveryCodes(twoFaCode.trim());
      if (!isCancelled()) {
        setTwoFaRecovery(res.recovery_codes);
        setTwoFa((s) => (s ? { ...s, recovery_codes_left: res.recovery_codes.length } : s));
        setTwoFaCode("");
        setTwoFaNeedsRelogin(false);
        setTwoFaMsg(t.perfil.twoFactorRegenerated);
      }
    } catch (err) {
      if (!isCancelled()) {
        setTwoFaError(
          err instanceof ApiError && err.status === 401
            ? t.perfil.twoFactorWrongCode
            : t.perfil.twoFactorError,
        );
      }
    } finally {
      if (!isCancelled()) setTwoFaBusy(false);
    }
  };

  const disableTwoFa = async (e: React.FormEvent) => {
    e.preventDefault();
    setTwoFaError(null);
    setTwoFaMsg(null);
    if (!twoFaCode.trim() || !twoFaPw) return;
    setTwoFaBusy(true);
    try {
      await api.disableTwoFactor(twoFaPw, twoFaCode.trim());
      if (!isCancelled()) {
        // Desactivar también revoca la sesión: el usuario vuelve a
        // entrar con solo su clave.
        setTwoFa({ enabled: false, pending_setup: false, recovery_codes_left: 0 });
        setTwoFaRecovery(null);
        setTwoFaCode("");
        setTwoFaPw("");
        setTwoFaNeedsRelogin(true);
        setTwoFaMsg(t.perfil.twoFactorDisabledMsg);
      }
    } catch (err) {
      if (!isCancelled()) {
        setTwoFaError(
          err instanceof ApiError && err.status === 401
            ? (err.detail ?? "").includes("contraseña actual")
              ? t.perfil.errPwCurrent
              : t.perfil.twoFactorWrongCode
            : t.perfil.twoFactorError,
        );
      }
    } finally {
      if (!isCancelled()) setTwoFaBusy(false);
    }
  };

  const onPhoto = (file: File | undefined) => {
    setPhotoError(null);
    if (!file || !profile) return;
    if (!file.type.startsWith("image/")) {
      setPhotoError(t.perfil.photoNotImage);
      return;
    }
    if (file.size > MAX_AVATAR_BYTES) {
      setPhotoError(t.perfil.photoTooLarge);
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = typeof reader.result === "string" ? reader.result : null;
      if (!dataUrl) {
        setPhotoError(t.perfil.photoReadFailed);
        return;
      }
      setPhotoBusy(true);
      try {
        const saved = await api.updateMyProfile({ avatar_data_url: dataUrl });
        if (!isCancelled()) setProfile(saved);
      } catch (err) {
        if (!isCancelled()) {
          setPhotoError(t.perfil.saveFailed);
        }
      } finally {
        if (!isCancelled()) setPhotoBusy(false);
      }
    };
    reader.onerror = () => setPhotoError(t.perfil.photoReadFailed);
    reader.readAsDataURL(file);
  };

  const shareCard = async () => {
    if (!profileUrl) return;
    const text = `${displayName} (@${profile?.username}) · Grow Business Platform`;
    if (typeof navigator !== "undefined" && "share" in navigator) {
      try {
        await navigator.share({ title: t.perfil.title, text, url: profileUrl });
        return;
      } catch (err) {
        if ((err as Error)?.name === "AbortError") return;
      }
    }
    const ok = await copyTextWithFallback(profileUrl);
    setToast(ok ? t.perfil.shareCardCopied : t.perfil.shareCardFailed);
  };

  const invite = async () => {
    if (!origin) return;
    const registerUrl = `${origin}/login?mode=register`;
    const code = activeCampaign?.share_code;
    const text = code
      ? t.perfil.inviteTextCode.replace("{url}", registerUrl).replace("{codigo}", code)
      : t.perfil.inviteText.replace("{url}", registerUrl);
    if (typeof navigator !== "undefined" && "share" in navigator) {
      try {
        await navigator.share({ title: t.perfil.invite, text, url: registerUrl });
        return;
      } catch (err) {
        if ((err as Error)?.name === "AbortError") return;
      }
    }
    const ok = await copyTextWithFallback(text);
    setToast(ok ? (code ? t.perfil.inviteCopied : t.perfil.inviteNoCampaign) : t.perfil.shareCardFailed);
  };

  const fmtDate = (iso: string | null) =>
    iso
      ? new Date(iso).toLocaleDateString(lang === "en" ? "en-US" : "es-MX", { day: "numeric", month: "long", year: "numeric" })
      : t.perfil.notRegistered;

  // Fase 7 mejoras-v1: cancelar MI suscripción en un clic. El
  // backend es idempotente (cancelar dos veces no rompe nada) y
  // conserva el acceso hasta el fin del periodo.
  const cancelSubscription = async () => {
    setCancelError(null);
    setCancelMsg(null);
    setCancelBusy(true);
    try {
      const res = await api.cancelarMiSuscripcion();
      setSub((prev) => (prev ? { ...prev, suscripcion: res.suscripcion } : prev));
      setCancelOpen(false);
      setCancelMsg(t.perfil.suscripcionCancelada.replace("{fecha}", fmtDate(res.suscripcion.acceso_hasta)));
    } catch {
      setCancelError(t.perfil.suscripcionCancelarError);
    } finally {
      setCancelBusy(false);
    }
  };

  const estadoSuscripcion = (s: Suscripcion) => {
    switch (s.estado_efectivo) {
      case "prueba_activa": return t.perfil.suscripcionEstadoPruebaActiva;
      case "activa": return t.perfil.suscripcionEstadoActiva;
      case "cancelada": return t.perfil.suscripcionEstadoCancelada;
      case "vencida": return t.perfil.suscripcionEstadoVencida;
      case "en_pausa": return t.perfil.suscripcionEstadoEnPausa;
      default: return s.estado_efectivo;
    }
  };

  const changeMyPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setCpMsg(null);
    setCpError(null);
    if (cpNew.trim().length < 12) {
      setCpError(t.perfil.errPwShort);
      return;
    }
    if (cpNew !== cpConfirm) {
      setCpError(t.perfil.errPwMismatch);
      return;
    }
    setCpBusy(true);
    try {
      await api.changeMyPassword(cpCurrent, cpNew);
      setCpCurrent("");
      setCpNew("");
      setCpConfirm("");
      setCpMsg(t.perfil.msgPwChanged);
      window.setTimeout(() => {
        logout();
        window.location.replace("/login");
      }, 3000);
    } catch (err) {
      setCpError(
        err instanceof ApiError && err.status === 401
          ? t.perfil.errPwCurrent
          : t.perfil.errChangePw,
      );
    } finally {
      setCpBusy(false);
    }
  };

  // Mis datos (Fase 2 mejoras-v1, tarea 4): exportar los datos propios
  // como JSON descargable. El nombre lleva el usuario y la fecha; si la
  // descarga falla, se avisa sin borrar nada.
  const exportMyData = async () => {
    setExportMsg(null);
    setExportError(null);
    setExportBusy(true);
    try {
      const data = await api.exportMyData();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      const today = new Date().toISOString().slice(0, 10);
      a.href = url;
      a.download = `mis-datos-${profile?.username ?? "usuario"}-${today}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setExportMsg(t.perfil.exportDone);
    } catch {
      setExportError(t.perfil.exportFailed);
    } finally {
      setExportBusy(false);
    }
  };

  // Mis datos (Fase 2 mejoras-v1, tarea 4): borrar la propia cuenta con
  // la contraseña como confirmación. Tras el éxito, mismo patrón que el
  // cambio de clave: aviso + cierre de sesión a los 3 s (el token ya no
  // vale: la cuenta no existe).
  const deleteMyAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setDelError(null);
    setDelMsg(null);
    if (!delPassword) return;
    setDelBusy(true);
    try {
      await api.deleteMyAccount(delPassword);
      setDelPassword("");
      setDelMsg(t.perfil.deleteDone);
      window.setTimeout(() => {
        logout();
        window.location.replace("/login");
      }, 3000);
    } catch (err) {
      setDelError(
        err instanceof ApiError && err.status === 401
          ? t.perfil.deleteWrongPw
          : err instanceof ApiError && err.status === 400
            ? t.perfil.deleteBlocked
            : t.perfil.deleteFailed,
      );
    } finally {
      setDelBusy(false);
    }
  };

  const badge =
    profile?.role === "super_admin" ? (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/50 bg-amber-400/15 px-3 py-1 text-xs font-bold tracking-widest text-amber-300">
        <Icon size={14}>{ICONS.crown}</Icon>
        {t.perfil.badgeSuper}
      </span>
    ) : profile?.role === "admin" ? (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/50 bg-emerald-400/10 px-3 py-1 text-xs font-bold tracking-widest text-emerald-300">
        {t.perfil.badgeAdmin}
      </span>
    ) : (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-zinc-600 bg-zinc-800 px-3 py-1 text-xs font-bold tracking-widest text-zinc-300">
        {t.perfil.badgeTrial}
      </span>
    );

  const ringCls =
    profile?.role === "super_admin"
      ? "ring-amber-400/70"
      : profile?.role === "admin"
        ? "ring-emerald-400/60"
        : "ring-zinc-600";

  const statItems: Array<{ value: number; label: string }> = [];
  if (stats.contacts !== undefined) statItems.push({ value: stats.contacts, label: t.perfil.statsContacts });
  if (stats.clients !== undefined) statItems.push({ value: stats.clients, label: t.perfil.statsClients });
  if (stats.referrals !== undefined) statItems.push({ value: stats.referrals, label: t.perfil.statsReferrals });

  return (
    <Panel title={t.perfil.title}>
      {failed ? (
        <p className="py-2 text-sm text-zinc-400">{t.perfil.loadFailed}</p>
      ) : profile === null ? (
        <p className="py-2 text-sm text-zinc-400">{t.perfil.loadingProfile}</p>
      ) : (
        <div className="space-y-5">
          <div className="flex justify-center">{badge}</div>

          <div className="flex flex-wrap items-start gap-4 sm:gap-5">
            <div className="relative shrink-0">
              {/* F5 (2026-11-23, B6): solo data:image/ o https se
                  renderiza; un valor no-imagen guardado por otra vía
                  muestra la inicial, no una imagen. */}
              {isSafeAvatarSrc(profile.avatar_data_url) ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={profile.avatar_data_url} alt={t.perfil.photoAlt} className={`h-28 w-28 rounded-full object-cover ring-2 ${ringCls}`} />
              ) : (
                <span className={`flex h-28 w-28 items-center justify-center rounded-full bg-emerald-700 text-4xl font-bold text-white ring-2 ${ringCls}`}>
                  {(displayName || profile.username).slice(0, 1).toUpperCase()}
                </span>
              )}
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                disabled={photoBusy}
                aria-label={t.perfil.editPhotoAria}
                className="absolute -bottom-1 -right-1 flex h-9 w-9 items-center justify-center rounded-full bg-zinc-100 text-zinc-900 shadow-md ring-2 ring-zinc-900 transition-transform hover:scale-105 disabled:opacity-60"
              >
                <Icon size={16}>{ICONS.camera}</Icon>
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="image/png,image/jpeg,image/gif,image/webp"
                className="hidden"
                aria-hidden="true"
                tabIndex={-1}
                onChange={(e) => {
                  onPhoto(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
            </div>
            <div className="min-w-0 flex-1">
              <p className="break-words text-2xl font-bold leading-tight text-zinc-100">
                {displayName}
              </p>
              <p className="truncate text-sm text-zinc-400">@{profile.username}</p>
              {profile.bio?.trim() && (
                <p className="mt-2 text-sm leading-relaxed text-zinc-300">{profile.bio.trim()}</p>
              )}
              {profile.location?.trim() && (
                <p className="mt-2 flex items-center gap-1.5 text-sm text-zinc-400">
                  <Icon size={16}>{ICONS.pin}</Icon>
                  {profile.location.trim()}
                </p>
              )}
              {photoBusy && <p className="mt-2 text-xs text-zinc-400">{t.perfil.photoSaving}</p>}
              {photoError && (
                <p role="alert" className="mt-2 text-xs text-red-400">{photoError}</p>
              )}
            </div>
          </div>

          {statItems.length > 0 && (
            <div className="flex items-center justify-around gap-2 rounded-2xl border border-zinc-800 bg-zinc-950 px-2 py-3 text-center">
              {statItems.map((s) => (
                <div key={s.label} className="min-w-0">
                  <p className="text-xl font-bold leading-none text-zinc-100">{s.value}</p>
                  <p className="mt-1 truncate text-xs text-zinc-400">{s.label}</p>
                </div>
              ))}
            </div>
          )}

          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-4 py-3 text-base font-bold text-white shadow-sm transition-colors hover:bg-emerald-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
            >
              <Icon size={20}>{ICONS.pencil}</Icon>
              {t.perfil.editProfile}
            </button>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={shareCard}
                className="flex min-h-[48px] items-center justify-center gap-2 rounded-2xl border border-emerald-500/60 px-3 py-2.5 text-sm font-semibold text-emerald-300 transition-colors hover:bg-emerald-500/10"
              >
                <Icon size={18}>{ICONS.share}</Icon>
                {t.perfil.shareCard}
              </button>
              <button
                type="button"
                onClick={() => setQrOpen(true)}
                className="flex min-h-[48px] items-center justify-center gap-2 rounded-2xl border border-zinc-600 px-3 py-2.5 text-sm font-semibold text-zinc-200 transition-colors hover:bg-zinc-800"
              >
                <Icon size={18}>{ICONS.qr}</Icon>
                {t.perfil.viewQr}
              </button>
            </div>
            <button
              type="button"
              onClick={invite}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl border border-zinc-600 px-3 py-2.5 text-sm font-semibold text-zinc-200 transition-colors hover:bg-zinc-800"
            >
              <Icon size={18}>{ICONS.invite}</Icon>
              {t.perfil.invite}
              {activeCampaign && (
                <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 font-mono text-xs font-bold text-emerald-300">
                  {activeCampaign.share_code}
                </span>
              )}
            </button>
            {toast && (
              <p role="status" className="rounded-lg bg-emerald-500/10 px-3 py-2 text-center text-sm text-emerald-300">
                {toast}
              </p>
            )}
          </div>

          <div>
            <h3 className="mb-2 text-base font-bold text-zinc-100">{t.perfil.businessTitle}</h3>
            {hasBusiness ? (
              <div className="space-y-3 rounded-2xl border border-zinc-800 bg-zinc-950 p-4 shadow-sm">
                {profile.business_handle?.trim() && (
                  <p className="break-words text-lg font-bold text-zinc-100">
                    @{profile.business_handle.trim()}
                  </p>
                )}
                {profile.business_description?.trim() && (
                  <p className="text-sm leading-relaxed text-zinc-300">
                    {profile.business_description.trim()}
                  </p>
                )}
                {(profile.skills?.length ?? 0) > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {profile.skills!.map((skill) => (
                      <span
                        key={skill}
                        className="inline-flex items-center gap-1 rounded-full bg-zinc-800 px-3 py-1 text-xs font-semibold text-zinc-200"
                      >
                        <span className="text-sky-400">
                          <Icon size={13}>{ICONS.check}</Icon>
                        </span>
                        {skill}
                      </span>
                    ))}
                  </div>
                )}
                <Link
                  href="/crear"
                  className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-violet-500"
                >
                  <Icon size={18}>{ICONS.sparkle}</Icon>
                  {t.perfil.createCta}
                  <span className="font-normal text-violet-200">{t.perfil.createHint}</span>
                </Link>
              </div>
            ) : (
              <div className="space-y-3 rounded-2xl border border-dashed border-zinc-700 bg-zinc-950 p-4 text-center">
                <p className="text-sm leading-relaxed text-zinc-400">{t.perfil.businessEmpty}</p>
                <button
                  type="button"
                  onClick={() => setEditing(true)}
                  className="min-h-[44px] rounded-lg border border-emerald-500/60 px-4 py-2 text-sm font-semibold text-emerald-300 transition-colors hover:bg-emerald-500/10"
                >
                  {t.perfil.addBusiness}
                </button>
              </div>
            )}
          </div>

          <dl className="grid gap-3 sm:grid-cols-2 sm:gap-4">
            <div className="rounded-lg border border-zinc-800 bg-zinc-950 p-4 shadow-sm">
              <dt className="text-xs font-medium text-zinc-400">{t.perfil.email}</dt>
              <dd className="mt-1 break-words text-sm text-zinc-100">
                {profile.email?.trim() || t.perfil.notRegistered}
              </dd>
            </div>
            <div className="rounded-lg border border-zinc-800 bg-zinc-950 p-4 shadow-sm">
              <dt className="text-xs font-medium text-zinc-400">{t.perfil.memberSince}</dt>
              <dd className="mt-1 text-sm text-zinc-100">{fmtDate(profile.created_at)}</dd>
            </div>
            <div className="rounded-lg border border-zinc-800 bg-zinc-950 p-4 shadow-sm sm:col-span-2">
              <dt className="text-xs font-medium text-zinc-400">{t.perfil.address}</dt>
              <dd className="mt-1 break-words text-sm text-zinc-100">
                {profile.address?.trim() || t.perfil.notRegistered}
              </dd>
            </div>
          </dl>

          {/* F1 (correcciones Fase 1): aviso + reenvío de verificación de
              correo. Solo cuando hay correo sin verificar y la cuenta no
              es admin (los admin están exentos del bloqueo de login). */}
          {profile.email?.trim() && !profile.email_verified && !profile.is_admin && (
            <div role="status" className="space-y-3 rounded-2xl border border-amber-700/60 bg-amber-500/10 p-4 shadow-sm">
              <h3 className="text-base font-bold text-amber-300">{t.perfil.emailUnverifiedTitle}</h3>
              <p className="text-sm leading-relaxed text-zinc-300">
                {t.perfil.emailUnverifiedBody.replace("{email}", profile.email.trim())}
              </p>
              <button
                type="button"
                onClick={resendEmailVerification}
                disabled={emailResendBusy}
                className="min-h-[44px] rounded-lg border border-amber-500/60 px-4 py-2.5 text-sm font-semibold text-amber-300 hover:bg-amber-500/10 disabled:opacity-50"
              >
                {emailResendBusy ? t.perfil.resending : t.perfil.resendVerification}
              </button>
              {emailResendMsg && <p role="status" className="text-sm text-emerald-400">{emailResendMsg}</p>}
              {emailResendError && <p role="alert" className="text-sm text-red-400">{emailResendError}</p>}
            </div>
          )}

          {/* F1 (correcciones Fase 1): enrollment 2FA para admin/super
              admin. Setup (QR + secreto) -> confirm con código -> códigos
              de recuperación; desactivar exige clave + código. Confirmar
              y desactivar revocan la sesión: hay que volver a entrar. */}
          {profile.is_admin && (
            <section aria-label={t.perfil.twoFactorTitle} className="space-y-3 rounded-2xl border border-zinc-800 bg-zinc-950 p-4 shadow-sm">
              <h3 className="text-base font-bold text-zinc-100">{t.perfil.twoFactorTitle}</h3>
              <p className="text-sm leading-relaxed text-zinc-400">{t.perfil.twoFactorHint}</p>
              {twoFaFailed ? (
                <p role="alert" className="text-sm text-red-400">{t.perfil.twoFactorLoadFailed}</p>
              ) : twoFa === null ? (
                <p className="text-sm text-zinc-400">{t.perfil.loadingProfile}</p>
              ) : twoFa.enabled ? (
                <>
                  <p role="status" className="text-sm font-semibold text-emerald-400">{t.perfil.twoFactorEnabled}</p>
                  <p className="text-sm text-zinc-400">
                    {t.perfil.twoFactorRecoveryLeft.replace("{count}", String(twoFa.recovery_codes_left))}
                  </p>
                  {twoFaRecovery && (
                    <div className="space-y-2 rounded-xl border border-emerald-700/50 bg-emerald-500/10 p-3">
                      <h4 className="text-sm font-bold text-emerald-300">{t.perfil.twoFactorRecoveryTitle}</h4>
                      <p className="text-xs leading-relaxed text-zinc-400">{t.perfil.twoFactorRecoveryHint}</p>
                      <ul className="grid grid-cols-2 gap-1 font-mono text-sm text-zinc-100">
                        {twoFaRecovery.map((code) => (
                          <li key={code}>{code}</li>
                        ))}
                      </ul>
                      <button
                        type="button"
                        onClick={copyTwoFaCodes}
                        className="min-h-[44px] rounded-lg border border-zinc-700 px-4 py-2 text-sm font-semibold text-zinc-200 hover:bg-zinc-800"
                      >
                        {twoFaCodesCopied ? t.perfil.twoFactorRecoveryCopied : t.perfil.twoFactorCopyCodes}
                      </button>
                    </div>
                  )}
                  <label className="block">
                    <span className="mb-1 block text-xs font-medium text-zinc-400">{t.perfil.twoFactorCodeLabel}</span>
                    <input
                      aria-label={t.perfil.twoFactorCodeLabel}
                      className="w-full min-h-[44px] rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2.5 text-sm text-zinc-100 placeholder-zinc-400 focus:border-emerald-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60"
                      placeholder={t.perfil.twoFactorCodePlaceholder}
                      value={twoFaCode}
                      onChange={(e) => setTwoFaCode(e.target.value)}
                      autoComplete="one-time-code"
                      maxLength={16}
                    />
                  </label>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={regenerateTwoFaCodes}
                      disabled={twoFaBusy || !twoFaCode.trim()}
                      className="min-h-[44px] rounded-lg border border-zinc-700 px-4 py-2.5 text-sm font-semibold text-zinc-200 hover:bg-zinc-800 disabled:opacity-50"
                    >
                      {t.perfil.twoFactorRegenerate}
                    </button>
                  </div>
                  <p className="text-xs leading-relaxed text-zinc-400">{t.perfil.twoFactorRegenerateHint}</p>
                  <form onSubmit={disableTwoFa} className="space-y-3 border-t border-zinc-800 pt-3">
                    <h4 className="text-sm font-bold text-zinc-100">{t.perfil.twoFactorDisableTitle}</h4>
                    <p className="text-sm leading-relaxed text-zinc-400">{t.perfil.twoFactorDisableHint}</p>
                    <label className="block">
                      <span className="mb-1 block text-xs font-medium text-zinc-400">{t.perfil.twoFactorCurrentPwLabel}</span>
                      <input
                        aria-label={t.perfil.twoFactorCurrentPwLabel}
                        className="w-full min-h-[44px] rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2.5 text-sm text-zinc-100 placeholder-zinc-400 focus:border-emerald-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60"
                        type="password"
                        value={twoFaPw}
                        onChange={(e) => setTwoFaPw(e.target.value)}
                        autoComplete="current-password"
                        required
                      />
                    </label>
                    <button
                      type="submit"
                      disabled={twoFaBusy || !twoFaCode.trim() || !twoFaPw}
                      className="min-h-[44px] rounded-lg border border-red-700/60 px-4 py-2.5 text-sm font-semibold text-red-300 hover:bg-red-500/10 disabled:opacity-50"
                    >
                      {twoFaBusy ? t.perfil.twoFactorDisabling : t.perfil.twoFactorDisable}
                    </button>
                  </form>
                </>
              ) : (
                <>
                  <p role="status" className="text-sm text-zinc-400">{t.perfil.twoFactorDisabled}</p>
                  {!twoFaSetup ? (
                    <button
                      type="button"
                      onClick={startTwoFaSetup}
                      disabled={twoFaBusy}
                      className="min-h-[44px] rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
                    >
                      {twoFaBusy ? t.perfil.twoFactorActivating : t.perfil.twoFactorActivate}
                    </button>
                  ) : (
                    <>
                      <h4 className="text-sm font-bold text-zinc-100">{t.perfil.twoFactorScanTitle}</h4>
                      <p className="text-sm leading-relaxed text-zinc-400">{t.perfil.twoFactorScanHint}</p>
                      {twoFaQrCode ? (
                        <div className="flex justify-center">
                          <QrSvg qr={twoFaQrCode} />
                        </div>
                      ) : (
                        <p className="text-sm text-zinc-400">{t.perfil.twoFactorSecretLabel}</p>
                      )}
                      <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-3">
                        <p className="text-xs font-medium text-zinc-400">{t.perfil.twoFactorSecretLabel}</p>
                        <p className="mt-1 break-all font-mono text-sm text-zinc-100">{twoFaSetup.secret}</p>
                        <button
                          type="button"
                          onClick={copyTwoFaSecret}
                          className="mt-2 min-h-[44px] rounded-lg border border-zinc-700 px-4 py-2 text-sm font-semibold text-zinc-200 hover:bg-zinc-800"
                        >
                          {twoFaSecretCopied ? t.perfil.twoFactorSecretCopied : t.perfil.twoFactorCopy}
                        </button>
                      </div>
                      <form onSubmit={confirmTwoFa} className="space-y-3">
                        <h4 className="text-sm font-bold text-zinc-100">{t.perfil.twoFactorConfirmTitle}</h4>
                        <p className="text-sm leading-relaxed text-zinc-400">{t.perfil.twoFactorConfirmHint}</p>
                        <label className="block">
                          <span className="mb-1 block text-xs font-medium text-zinc-400">{t.perfil.twoFactorCodeLabel}</span>
                          <input
                            aria-label={t.perfil.twoFactorCodeLabel}
                            className="w-full min-h-[44px] rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2.5 text-sm text-zinc-100 placeholder-zinc-400 focus:border-emerald-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60"
                            placeholder={t.perfil.twoFactorCodePlaceholder}
                            value={twoFaCode}
                            onChange={(e) => setTwoFaCode(e.target.value)}
                            autoComplete="one-time-code"
                            maxLength={16}
                            required
                          />
                        </label>
                        <button
                          type="submit"
                          disabled={twoFaBusy || !twoFaCode.trim()}
                          className="min-h-[44px] w-full rounded-lg bg-emerald-700 px-3 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
                        >
                          {twoFaBusy ? t.perfil.twoFactorConfirming : t.perfil.twoFactorConfirm}
                        </button>
                      </form>
                    </>
                  )}
                </>
              )}
              {twoFaMsg && <p role="status" className="text-sm text-emerald-400">{twoFaMsg}</p>}
              {twoFaError && <p role="alert" className="text-sm text-red-400">{twoFaError}</p>}
              {twoFaNeedsRelogin && (
                <p className="text-sm leading-relaxed text-zinc-400">
                  <Link href="/login" className="font-semibold text-emerald-300 underline underline-offset-2 hover:text-emerald-200">
                    {t.login.loginSubmit}
                  </Link>
                </p>
              )}
            </section>
          )}

          <form onSubmit={changeMyPassword} className="space-y-3 rounded-2xl border border-zinc-800 bg-zinc-950 p-4 shadow-sm">
            <h3 className="text-base font-bold text-zinc-100">{t.perfil.changePwTitle}</h3>
            <p className="text-sm leading-relaxed text-zinc-400">{t.perfil.changePwHint}</p>
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-zinc-400">{t.perfil.currentPwAria}</span>
              <input
                aria-label={t.perfil.currentPwAria}
                className="w-full min-h-[44px] rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2.5 text-sm text-zinc-100 placeholder-zinc-400 focus:border-emerald-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60"
                placeholder={t.perfil.currentPwPlaceholder}
                type="password"
                value={cpCurrent}
                onChange={(e) => setCpCurrent(e.target.value)}
                required
                autoComplete="current-password"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-zinc-400">{t.perfil.newPwAria}</span>
              <input
                aria-label={t.perfil.newPwAria}
                className="w-full min-h-[44px] rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2.5 text-sm text-zinc-100 placeholder-zinc-400 focus:border-emerald-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60"
                placeholder={t.perfil.newPwPlaceholder}
                type="password"
                value={cpNew}
                onChange={(e) => setCpNew(e.target.value)}
                required
                minLength={12}
                autoComplete="new-password"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-zinc-400">{t.perfil.confirmPwAria}</span>
              <input
                aria-label={t.perfil.confirmPwAria}
                className="w-full min-h-[44px] rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2.5 text-sm text-zinc-100 placeholder-zinc-400 focus:border-emerald-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60"
                placeholder={t.perfil.confirmPwPlaceholder}
                type="password"
                value={cpConfirm}
                onChange={(e) => setCpConfirm(e.target.value)}
                required
                minLength={12}
                autoComplete="new-password"
              />
            </label>
            <button
              type="submit"
              disabled={cpBusy}
              className="min-h-[44px] w-full rounded-lg bg-emerald-700 px-3 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60"
            >
              {cpBusy ? t.perfil.changingPw : t.perfil.changePwSave}
            </button>
            {cpMsg && <p role="status" className="text-sm text-emerald-400">{cpMsg}</p>}
            {cpError && <p role="alert" className="text-sm text-red-400">{cpError}</p>}
          </form>

          {/* Fase 7 mejoras-v1: mi suscripción — plan, estado, aviso
              de fin de prueba (≤3 días) y cancelación en un clic. El
              pago en línea aún no está activo: lo dice en claro y la
              activación la hace el administrador. */}
          {sub !== null && (
            <section aria-label={t.perfil.suscripcionTitle} className="space-y-3 rounded-2xl border border-zinc-800 bg-zinc-950 p-4 shadow-sm">
              <h3 className="text-base font-bold text-zinc-100">{t.perfil.suscripcionTitle}</h3>
              {sub.suscripcion === null ? (
                <p className="text-sm leading-relaxed text-zinc-400">{t.perfil.suscripcionNone}</p>
              ) : (
                <>
                  <p className="text-sm text-zinc-100">
                    <span className="font-semibold">{t.perfil.suscripcionPlan}: </span>
                    {sub.suscripcion.plan_nombre} ·{" "}
                    {t.perfil.suscripcionPrecio.replace("{precio}", `$${sub.suscripcion.precio_mensual_usd}`)}
                  </p>
                  <p className="text-sm text-zinc-400">
                    <span className="font-semibold text-zinc-300">{t.perfil.suscripcionEstado}: </span>
                    {estadoSuscripcion(sub.suscripcion)}
                  </p>
                  {sub.suscripcion.estado_efectivo === "prueba_activa" && sub.suscripcion.prueba_fin && (
                    <p className="text-sm text-zinc-400">{t.perfil.suscripcionPruebaFin.replace("{fecha}", fmtDate(sub.suscripcion.prueba_fin))}</p>
                  )}
                  {sub.suscripcion.estado_efectivo === "activa" && sub.suscripcion.renovacion_en && (
                    <p className="text-sm text-zinc-400">{t.perfil.suscripcionRenovacion.replace("{fecha}", fmtDate(sub.suscripcion.renovacion_en))}</p>
                  )}
                  {sub.suscripcion.estado_efectivo === "cancelada" && sub.suscripcion.acceso_hasta && (
                    <p className="text-sm text-zinc-400">{t.perfil.suscripcionAccesoHasta.replace("{fecha}", fmtDate(sub.suscripcion.acceso_hasta))}</p>
                  )}
                  {mostrarAvisoPrueba(sub.suscripcion) &&
                    sub.suscripcion.prueba_fin && (
                    <p role="status" className="rounded-xl border border-amber-700/60 bg-amber-500/10 p-3 text-sm leading-relaxed text-amber-200">
                      {/* H3-1 (QA Fase 7): dias=0 es hoy (<24 h), no
                          mañana: cada caso tiene su propio texto. */}
                      {(sub.suscripcion.dias_restantes_prueba ?? 99) === 0
                        ? t.perfil.suscripcionAvisoPruebaHoy.replace("{fecha}", fmtDate(sub.suscripcion.prueba_fin))
                        : (sub.suscripcion.dias_restantes_prueba ?? 99) === 1
                        ? t.perfil.suscripcionAvisoPrueba1dia.replace("{fecha}", fmtDate(sub.suscripcion.prueba_fin))
                        : t.perfil.suscripcionAvisoPrueba
                            .replace("{dias}", String(sub.suscripcion.dias_restantes_prueba))
                            .replace("{fecha}", fmtDate(sub.suscripcion.prueba_fin))}
                    </p>
                  )}
                  {(sub.suscripcion.estado_efectivo === "prueba_activa" || sub.suscripcion.estado_efectivo === "activa") && (
                    !cancelOpen ? (
                      <button
                        type="button"
                        onClick={() => { setCancelOpen(true); setCancelError(null); setCancelMsg(null); }}
                        className="min-h-[44px] w-full rounded-lg border border-red-700/60 px-3 py-2.5 text-sm font-semibold text-red-300 transition-colors hover:bg-red-500/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
                      >
                        {t.perfil.suscripcionCancelar}
                      </button>
                    ) : (
                      <div className="space-y-3 rounded-xl border border-red-700/60 bg-red-500/10 p-3">
                        <p className="text-sm leading-relaxed text-zinc-200">
                          {t.perfil.suscripcionCancelarConfirm.replace(
                            "{fecha}",
                            fmtDate(sub.suscripcion.estado_efectivo === "prueba_activa" ? sub.suscripcion.prueba_fin : sub.suscripcion.renovacion_en),
                          )}
                        </p>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={cancelSubscription}
                            disabled={cancelBusy}
                            className="min-h-[44px] flex-1 rounded-lg bg-red-700 px-3 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-red-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400 disabled:opacity-50"
                          >
                            {cancelBusy ? t.perfil.suscripcionCancelando : t.perfil.suscripcionCancelarSi}
                          </button>
                          <button
                            type="button"
                            onClick={() => setCancelOpen(false)}
                            className="min-h-[44px] rounded-lg border border-zinc-700 px-4 py-2.5 text-sm text-zinc-300 transition-colors hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60"
                          >
                            {t.perfil.suscripcionCancelarNo}
                          </button>
                        </div>
                      </div>
                    )
                  )}
                  {cancelMsg && <p role="status" className="text-sm text-emerald-400">{cancelMsg}</p>}
                  {cancelError && <p role="alert" className="text-sm text-red-400">{cancelError}</p>}
                </>
              )}
              <p className="text-sm leading-relaxed text-zinc-400">{t.perfil.suscripcionPagoNoActivo}</p>
            </section>
          )}

          {/* Mis datos (Fase 2 mejoras-v1, tarea 4): exportar y borrar.
              La zona de borrado es peligrosa y pide la contraseña: sin
              ella no hay borrado, y el backend protege la última cuenta
              super admin y la última administradora. */}
          <section aria-label={t.perfil.misDatosTitle} className="space-y-3 rounded-2xl border border-zinc-800 bg-zinc-950 p-4 shadow-sm">
            <h3 className="text-base font-bold text-zinc-100">{t.perfil.misDatosTitle}</h3>
            <p className="text-sm leading-relaxed text-zinc-400">{t.perfil.misDatosIntro}</p>
            <button
              type="button"
              onClick={exportMyData}
              disabled={exportBusy}
              className="min-h-[44px] w-full rounded-lg border border-zinc-700 px-3 py-2.5 text-sm font-semibold text-zinc-200 transition-colors hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60 disabled:opacity-50"
            >
              {exportBusy ? t.perfil.exporting : t.perfil.exportButton}
            </button>
            <p className="text-sm leading-relaxed text-zinc-400">{t.perfil.exportHint}</p>
            {exportMsg && <p role="status" className="text-sm text-emerald-400">{exportMsg}</p>}
            {exportError && <p role="alert" className="text-sm text-red-400">{exportError}</p>}

            <div className="border-t border-zinc-800 pt-3">
              <h4 className="text-sm font-bold text-zinc-100">{t.perfil.deleteTitle}</h4>
              <p className="mt-1 text-sm leading-relaxed text-zinc-400">{t.perfil.deleteHint}</p>
              {!delOpen ? (
                <button
                  type="button"
                  onClick={() => { setDelOpen(true); setDelError(null); setDelMsg(null); }}
                  className="mt-3 min-h-[44px] w-full rounded-lg bg-red-700 px-3 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-red-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
                >
                  {t.perfil.deleteButton}
                </button>
              ) : (
                <form onSubmit={deleteMyAccount} className="mt-3 space-y-3">
                  <label className="block">
                    <span className="mb-1 block text-xs font-medium text-zinc-400">{t.perfil.deletePwLabel}</span>
                    <input
                      aria-label={t.perfil.deletePwLabel}
                      className="w-full min-h-[44px] rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2.5 text-sm text-zinc-100 placeholder-zinc-400 focus:border-red-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500/60"
                      placeholder={t.perfil.deletePwPlaceholder}
                      type="password"
                      value={delPassword}
                      onChange={(e) => setDelPassword(e.target.value)}
                      required
                      autoComplete="current-password"
                    />
                  </label>
                  <div className="flex gap-2">
                    <button
                      type="submit"
                      disabled={delBusy || !delPassword}
                      className="min-h-[44px] flex-1 rounded-lg bg-red-700 px-3 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-red-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400 disabled:opacity-50"
                    >
                      {delBusy ? t.perfil.deleting : t.perfil.deleteConfirm}
                    </button>
                    <button
                      type="button"
                      onClick={() => { setDelOpen(false); setDelPassword(""); setDelError(null); }}
                      className="min-h-[44px] rounded-lg border border-zinc-700 px-4 py-2.5 text-sm text-zinc-300 transition-colors hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60"
                    >
                      {t.perfil.deleteCancel}
                    </button>
                  </div>
                </form>
              )}
              {delMsg && <p role="status" className="mt-2 text-sm text-emerald-400">{delMsg}</p>}
              {delError && <p role="alert" className="mt-2 text-sm text-red-400">{delError}</p>}
            </div>
          </section>

          <p className="text-sm leading-relaxed text-zinc-400">{t.perfil.note}</p>
        </div>
      )}

      {editing && profile && (
        <ProfileEditor
          initial={profile}
          onClose={() => setEditing(false)}
          onSaved={(p) => {
            setProfile(p);
            setEditing(false);
          }}
        />
      )}

      {qrOpen && (
        <div
          ref={qrDialogRef}
          role="dialog"
          aria-modal="true"
          aria-label={t.perfil.qrTitle}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4"
          onClick={() => setQrOpen(false)}
        >
          <div
            className="w-full max-w-xs space-y-4 rounded-2xl border border-zinc-700 bg-zinc-900 p-6 text-center shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-lg font-bold text-zinc-100">{t.perfil.qrTitle}</h2>
            {qr ? (
              <div className="flex justify-center">
                <QrSvg qr={qr} />
              </div>
            ) : (
              <p className="text-sm text-zinc-400">{t.perfil.shareCardFailed}</p>
            )}
            <p className="text-sm leading-relaxed text-zinc-400">{t.perfil.qrHint}</p>
            <button
              type="button"
              onClick={() => setQrOpen(false)}
              className="min-h-[44px] w-full rounded-lg border border-zinc-700 px-4 py-2.5 text-sm text-zinc-300 transition-colors hover:bg-zinc-800"
            >
              {t.common.close}
            </button>
          </div>
        </div>
      )}

      <ProfileBottomNav />
    </Panel>
  );
}
