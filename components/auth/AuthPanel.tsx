"use client";

import { FormEvent, useMemo, useRef, useState } from "react";
import { StudioLogoMark } from "@/components/studio/StudioPrimitives";
import {
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  Mail,
  MailCheck,
  Search,
  Settings,
  ShieldCheck
} from "lucide-react";

type AuthView = "sign-in" | "sign-up" | "forgot-password";
type FieldName = "fullName" | "email" | "password";
type FormValues = Record<FieldName, string>;
type FormErrors = Partial<Record<FieldName, string>>;
type AuthStatus = "idle" | "loading" | "success" | "error";

const initialValues: FormValues = { fullName: "", email: "", password: "" };

const copy: Record<
  AuthView,
  { eyebrow: string; title: string; description: string; submit: string }
> = {
  "sign-in": {
    eyebrow: "Welcome back",
    title: "Sign in to your account",
    description: "Continue making practical choices for your next shop.",
    submit: "Sign in"
  },
  "sign-up": {
    eyebrow: "Get started",
    title: "Create your account",
    description: "Start making practical choices for your next shop.",
    submit: "Create account"
  },
  "forgot-password": {
    eyebrow: "Account recovery",
    title: "Reset your password",
    description: "Enter your email address and we’ll send you a reset link.",
    submit: "Send reset link"
  }
};

function validate(values: FormValues, view: AuthView): FormErrors {
  const errors: FormErrors = {};
  if (view === "sign-up" && values.fullName.trim().length < 2) {
    errors.fullName = "Enter your full name.";
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) {
    errors.email = "Enter a valid email address.";
  }
  if (view !== "forgot-password" && values.password.length < 8) {
    errors.password = "Use at least 8 characters.";
  }
  return errors;
}

function CerealThumb() {
  return (
    <div
      className="w-9 h-10 rounded-lg bg-gradient-to-b from-sky-400/25 via-indigo-500/20 to-slate-900/80 border border-white/15 flex items-center justify-center shrink-0 shadow-inner"
      aria-hidden="true"
    >
      <svg width="22" height="24" viewBox="0 0 24 26" fill="none">
        <rect x="4" y="2" width="16" height="22" rx="2.5" fill="#1E3A5F" stroke="#60A5FA" strokeWidth="1.2" />
        <rect x="6.5" y="5" width="11" height="5" rx="1" fill="#38BDF8" fillOpacity="0.85" />
        <circle cx="12" cy="16" r="4" fill="#FBBF24" fillOpacity="0.9" />
        <circle cx="12" cy="16" r="2" fill="#FEF3C7" />
      </svg>
    </div>
  );
}

function OatsThumb() {
  return (
    <div
      className="w-9 h-10 rounded-lg bg-gradient-to-b from-emerald-400/25 via-teal-500/15 to-slate-900/80 border border-emerald-400/35 flex items-center justify-center shrink-0 shadow-inner"
      aria-hidden="true"
    >
      <svg width="22" height="24" viewBox="0 0 24 26" fill="none">
        <rect x="4.5" y="4" width="15" height="20" rx="3" fill="#1F2937" stroke="#34D399" strokeWidth="1.2" />
        <rect x="6" y="2" width="12" height="3.5" rx="1.2" fill="#D1D5DB" />
        <rect x="7" y="9.5" width="10" height="8" rx="1.5" fill="#D6B88D" />
        <path d="M9.5 14C9.5 12 11 10.8 13 10.8C13 12.8 11.5 14 9.5 14Z" fill="#059669" />
      </svg>
    </div>
  );
}

function GoogleMark() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true" className="shrink-0">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

export function AuthPanel({ onContinue }: { onContinue: () => void }) {
  const [view, setView] = useState<AuthView>("sign-in");
  const [values, setValues] = useState<FormValues>(initialValues);
  const [touched, setTouched] = useState<Partial<Record<FieldName, boolean>>>({});
  const [status, setStatus] = useState<AuthStatus>("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [oauthNotice, setOauthNotice] = useState<string | null>(null);
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const fullNameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  const errors = useMemo(() => validate(values, view), [values, view]);
  const content = copy[view];
  const isLoading = status === "loading";

  const switchView = (nextView: AuthView, options?: { focusFullName?: boolean }) => {
    setView(nextView);
    setStatus("idle");
    setErrorMessage(null);
    setOauthNotice(null);
    setTouched({});
    setShowPassword(false);
    setValues((current) => ({ ...current, fullName: "", password: "" }));
    if (nextView === "sign-up" && options?.focusFullName) {
      requestAnimationFrame(() => fullNameRef.current?.focus());
    }
  };

  const update = (field: FieldName, value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
    setStatus("idle");
    setErrorMessage(null);
    setOauthNotice(null);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setOauthNotice(null);
    const nextTouched: Partial<Record<FieldName, boolean>> = {
      email: true,
      ...(view === "sign-up" ? { fullName: true } : {}),
      ...(view !== "forgot-password" ? { password: true } : {})
    };
    setTouched(nextTouched);

    if (Object.keys(errors).length > 0) {
      if (view === "sign-up" && errors.fullName) fullNameRef.current?.focus();
      else if (errors.email) emailRef.current?.focus();
      else if (errors.password) passwordRef.current?.focus();
      return;
    }

    setStatus("loading");
    setErrorMessage(null);

    try {
      if (view === "forgot-password") {
        const response = await fetch("/api/auth/forgot-password", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: values.email })
        });
        const body = await response.json().catch(() => ({}));
        if (!response.ok) {
          throw new Error(body.error || "Unable to send reset instructions.");
        }
        setStatus("success");
        return;
      }

      const endpoint = view === "sign-up" ? "/api/auth/signup" : "/api/auth/login";
      const payload =
        view === "sign-up"
          ? { fullName: values.fullName, email: values.email, password: values.password }
          : { email: values.email, password: values.password };

      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) {
        if (view === "sign-in" && response.status === 401) {
          throw new Error("Invalid email or password.");
        }
        throw new Error(body.error || "Authentication failed. Please try again.");
      }

      onContinue();
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "We couldn’t complete that request. Please try again."
      );
      setStatus("error");
    }
  };

  const inputBaseClass =
    "w-full rounded-xl bg-[#131A29]/95 border px-3.5 py-2.5 font-body text-sm text-zinc-100 placeholder-zinc-500 focus:border-sky-400 focus:ring-2 focus:ring-sky-400/25 focus:outline-none transition-all duration-150";

  return (
    <main
      className="relative min-h-screen w-full overflow-x-hidden flex flex-col items-center justify-between px-4 py-4 sm:px-6 sm:py-6"
      style={{
        background:
          "radial-gradient(640px circle at 10% 88%, rgba(16, 185, 129, 0.16), transparent 62%), radial-gradient(640px circle at 92% 14%, rgba(99, 102, 241, 0.2), transparent 62%), radial-gradient(120% 100% at 50% 0%, #0E1624 0%, #080C14 100%)"
      }}
    >
      {/* Top Floating Glass Navigation Bar */}
      <header className="w-full max-w-6xl rounded-2xl border border-white/[0.12] bg-[rgba(20,27,41,0.65)] backdrop-blur-[20px] px-3 sm:px-4 py-2.5 flex items-center justify-between gap-2 sm:gap-3 shadow-[0_14px_38px_-14px_rgba(0,0,0,0.78),inset_0_1px_0_rgba(255,255,255,0.1)]">
        <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
          <StudioLogoMark />
          <span className="font-title text-sm sm:text-[15px] font-bold tracking-tight text-white whitespace-nowrap">
            Nutri-Receipt
          </span>
          <span className="inline-flex items-center gap-1.5 px-2 sm:px-2.5 py-0.5 rounded-full bg-emerald-950/60 border border-emerald-400/30 font-label text-xs font-medium text-emerald-300 shrink-0">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#10B981]" />
            Ready
          </span>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            aria-label="Focus email input"
            onClick={() => emailRef.current?.focus()}
            className="hidden sm:inline-flex items-center justify-center w-8 h-8 rounded-lg bg-white/[0.04] border border-white/[0.12] text-zinc-300 hover:text-white hover:border-white/25 transition-colors"
          >
            <Search className="w-4 h-4" />
          </button>
          <button
            type="button"
            aria-label="Account recovery options"
            onClick={() => switchView(view === "forgot-password" ? "sign-in" : "forgot-password")}
            className="hidden sm:inline-flex items-center justify-center w-8 h-8 rounded-lg bg-white/[0.04] border border-white/[0.12] text-zinc-300 hover:text-white hover:border-white/25 transition-colors"
          >
            <Settings className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => switchView("sign-in")}
            className="px-2.5 sm:px-3 py-1.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.14] font-label text-xs font-medium text-zinc-200 whitespace-nowrap transition-colors"
          >
            Back to website
          </button>
        </div>
      </header>

      {/* Main Centered Split-Screen Card */}
      <div className="w-full max-w-5xl my-6 sm:my-8 relative">
        {/* Ambient card edge backlights */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-3 rounded-[28px] bg-gradient-to-tr from-emerald-500/12 via-transparent to-indigo-500/16 blur-2xl"
        />

        <section
          className="relative w-full rounded-3xl border border-white/[0.12] bg-[rgba(20,27,41,0.65)] backdrop-blur-[20px] overflow-hidden grid grid-cols-1 lg:grid-cols-2 shadow-[0_32px_90px_-18px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.12)] animate-stage-enter"
          aria-label="Nutri-Receipt sign in"
        >
          {/* Specular top edge highlight */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-0 left-[12%] right-[12%] h-[1px] bg-gradient-to-r from-transparent via-emerald-300/65 to-transparent"
          />

          {/* Left Panel: Value Proposition & Swap Preview */}
          <aside className="relative border-b lg:border-b-0 lg:border-r border-white/[0.1] p-6 sm:p-9 flex flex-col justify-between gap-7 bg-gradient-to-br from-emerald-500/[0.06] via-transparent to-transparent">
            <div className="space-y-5">
              {/* Brand Pill */}
              <div className="inline-flex items-center gap-2.5">
                <span className="inline-flex items-center justify-center w-8 h-8 rounded-xl bg-emerald-500/15 border border-emerald-400/35 text-emerald-300 shadow-[0_0_18px_rgba(16,185,129,0.28)]">
                  <StudioLogoMark />
                </span>
                <span className="font-title text-sm font-semibold text-white tracking-tight">
                  Nutri-Receipt
                </span>
              </div>

              {/* Tag Pill */}
              <div>
                <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-950/70 border border-emerald-400/35 font-label text-xs uppercase tracking-wider font-semibold text-emerald-300">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#10B981]" />
                  Practical health, made personal
                </span>
              </div>

              {/* Headline & Subcopy */}
              <div className="space-y-3">
                <h2 className="font-headline text-2xl sm:text-[32px] font-bold tracking-tight text-white leading-[1.16]">
                  A better basket starts with{" "}
                  <span className="text-emerald-300">what works for you.</span>
                </h2>
                <p className="font-body text-sm text-slate-300/90 leading-relaxed max-w-md">
                  Thoughtful grocery swaps built around your budget, nutrition goals, and everyday
                  routine.
                </p>
              </div>
            </div>

            {/* Illustrative Example Card */}
            <div
              className="rounded-2xl border border-white/[0.12] bg-slate-950/45 backdrop-blur-md p-4 sm:p-5 space-y-3.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
              aria-label="Illustrative grocery swap example"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-label text-xs uppercase tracking-wider font-semibold text-slate-400">
                  Illustrative example
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/40 font-mono text-xs font-semibold text-emerald-300 tabular-nums shadow-[0_0_14px_rgba(16,185,129,0.22)]">
                  Save $1.50
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] items-center gap-2.5">
                <div className="rounded-xl bg-[#131A29]/90 border border-white/[0.1] p-3 flex items-center justify-between gap-2.5">
                  <div className="min-w-0">
                    <p className="font-title text-xs font-semibold text-zinc-100 truncate">
                      Everyday cereal
                    </p>
                    <p className="font-mono text-xs text-slate-400 tabular-nums mt-0.5">$4.29</p>
                  </div>
                  <CerealThumb />
                </div>

                <ArrowRight className="w-4 h-4 text-slate-400 mx-auto rotate-90 sm:rotate-0 shrink-0" />

                <div className="rounded-xl bg-emerald-500/[0.08] border border-emerald-400/50 p-3 flex items-center justify-between gap-2.5 shadow-[0_0_24px_rgba(16,185,129,0.2)]">
                  <div className="min-w-0">
                    <p className="font-title text-xs font-semibold text-white truncate">
                      Whole grain oats
                    </p>
                    <p className="font-mono text-xs text-emerald-300 font-semibold tabular-nums mt-0.5">
                      $2.79
                    </p>
                  </div>
                  <OatsThumb />
                </div>
              </div>

              <p className="font-body text-xs text-slate-400">
                An example only—your choices stay yours.
              </p>
            </div>

            {/* Footer Trust Note */}
            <div className="flex items-center gap-2 font-body text-xs text-slate-400">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>Private by design · No judgment, just options.</span>
            </div>
          </aside>

          {/* Right Panel: Authentication Form */}
          <div className="p-6 sm:p-9 flex items-center justify-center bg-gradient-to-bl from-indigo-500/[0.07] via-transparent to-transparent">
            <div className="w-full max-w-md space-y-5">
              <div className="space-y-1">
                <p className="font-label text-xs uppercase tracking-wider font-semibold text-slate-400">
                  {content.eyebrow}
                </p>
                <h1 className="font-headline text-2xl sm:text-[26px] font-bold tracking-tight text-white">
                  {content.title}
                </h1>
                <p className="font-body text-sm text-slate-300/90">{content.description}</p>
              </div>

              {status === "success" && view === "forgot-password" ? (
                <div
                  className="rounded-2xl border border-emerald-400/35 bg-slate-950/55 p-6 space-y-4"
                  role="status"
                  aria-live="polite"
                >
                  <div className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-emerald-500/15 border border-emerald-400/35 text-emerald-300">
                    <MailCheck className="w-5 h-5" />
                  </div>
                  <h2 className="font-title text-base font-semibold text-white">
                    Check your inbox
                  </h2>
                  <p className="font-body text-sm text-slate-300">
                    If an account exists for <span className="text-white">{values.email}</span>,
                    we’ve sent instructions to reset your password.
                  </p>
                  <button
                    type="button"
                    onClick={() => switchView("sign-in")}
                    className="w-full h-11 rounded-xl font-label text-sm font-semibold text-white inline-flex items-center justify-center gap-2 border border-white/20 shadow-[0_8px_24px_rgba(99,102,241,0.45),inset_0_1px_0_rgba(255,255,255,0.4)] hover:-translate-y-0.5 transition-all"
                    style={{ background: "linear-gradient(90deg, #3B82F6 0%, #8B5CF6 100%)" }}
                  >
                    <span>Back to sign in</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              ) : (
                <form className="space-y-4" onSubmit={handleSubmit} noValidate aria-busy={isLoading}>
                  <fieldset disabled={isLoading} className="space-y-3.5 border-0 p-0 m-0">
                    {view === "sign-up" && (
                      <div className="flex flex-col gap-1.5">
                        <label
                          htmlFor="auth-full-name"
                          className="font-label text-xs font-medium text-slate-300"
                        >
                          Full name
                        </label>
                        <input
                          ref={fullNameRef}
                          id="auth-full-name"
                          value={values.fullName}
                          onChange={(event) => update("fullName", event.target.value)}
                          onBlur={() => setTouched((current) => ({ ...current, fullName: true }))}
                          aria-invalid={Boolean(touched.fullName && errors.fullName)}
                          aria-describedby={
                            touched.fullName && errors.fullName ? "fullName-error" : undefined
                          }
                          autoComplete="name"
                          placeholder="Your name"
                          className={`${inputBaseClass} ${
                            touched.fullName && errors.fullName
                              ? "border-rose-400"
                              : "border-white/[0.12]"
                          }`}
                        />
                        {touched.fullName && errors.fullName && (
                          <span id="fullName-error" className="font-body text-xs text-rose-400">
                            {errors.fullName}
                          </span>
                        )}
                      </div>
                    )}

                    <div className="flex flex-col gap-1.5">
                      <label
                        htmlFor="auth-email"
                        className="font-label text-xs font-medium text-slate-300"
                      >
                        Email address
                      </label>
                      <div className="relative flex items-center">
                        <Mail
                          className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none"
                          aria-hidden="true"
                        />
                        <input
                          ref={emailRef}
                          id="auth-email"
                          type="email"
                          value={values.email}
                          onChange={(event) => update("email", event.target.value)}
                          onBlur={() => setTouched((current) => ({ ...current, email: true }))}
                          aria-invalid={Boolean(touched.email && errors.email)}
                          aria-describedby={
                            touched.email && errors.email ? "email-error" : undefined
                          }
                          autoComplete="email"
                          autoCapitalize="none"
                          autoCorrect="off"
                          inputMode="email"
                          placeholder="name@example.com"
                          className={`${inputBaseClass} pl-10 ${
                            touched.email && errors.email
                              ? "border-rose-400"
                              : "border-white/[0.12]"
                          }`}
                        />
                      </div>
                      {touched.email && errors.email && (
                        <span id="email-error" className="font-body text-xs text-rose-400">
                          {errors.email}
                        </span>
                      )}
                    </div>

                    {view !== "forgot-password" && (
                      <div className="flex flex-col gap-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <label
                            htmlFor="auth-password"
                            className="font-label text-xs font-medium text-slate-300"
                          >
                            Password
                          </label>
                          {view === "sign-in" && (
                            <button
                              type="button"
                              onMouseDown={(event) => event.preventDefault()}
                              onClick={() => switchView("forgot-password")}
                              className="font-label text-xs text-sky-400 hover:text-sky-300 transition-colors"
                            >
                              Forgot password?
                            </button>
                          )}
                        </div>
                        <div className="relative">
                          <input
                            ref={passwordRef}
                            id="auth-password"
                            type={showPassword ? "text" : "password"}
                            value={values.password}
                            onChange={(event) => update("password", event.target.value)}
                            onBlur={() => setTouched((current) => ({ ...current, password: true }))}
                            aria-invalid={Boolean(touched.password && errors.password)}
                            aria-describedby={
                              touched.password && errors.password ? "password-error" : undefined
                            }
                            autoComplete={view === "sign-up" ? "new-password" : "current-password"}
                            placeholder="••••••••••••"
                            className={`${inputBaseClass} pr-10 ${
                              touched.password && errors.password
                                ? "border-rose-400"
                                : "border-white/[0.12]"
                            }`}
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword((shown) => !shown)}
                            aria-label={showPassword ? "Hide password" : "Show password"}
                            className="absolute inset-y-0 right-0 px-3 inline-flex items-center text-slate-400 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 rounded-lg"
                          >
                            {showPassword ? (
                              <EyeOff className="w-4 h-4" />
                            ) : (
                              <Eye className="w-4 h-4" />
                            )}
                          </button>
                        </div>
                        {touched.password && errors.password && (
                          <span id="password-error" className="font-body text-xs text-rose-400">
                            {errors.password}
                          </span>
                        )}
                      </div>
                    )}

                    {view === "sign-in" && (
                      <label className="inline-flex items-center gap-2.5 cursor-pointer select-none pt-0.5">
                        <button
                          type="button"
                          role="checkbox"
                          aria-checked={rememberMe}
                          onClick={() => setRememberMe((prev) => !prev)}
                          className={`w-4 h-4 rounded border flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                            rememberMe
                              ? "bg-sky-500 border-sky-400 text-slate-950"
                              : "bg-[#131A29] border-white/20 text-transparent hover:border-white/35"
                          }`}
                        >
                          <Check className="w-3 h-3 stroke-[3]" />
                        </button>
                        <span className="font-body text-xs text-slate-300">Remember me</span>
                      </label>
                    )}
                  </fieldset>

                  {status === "error" && (
                    <div
                      role="alert"
                      className="rounded-xl bg-rose-500/15 border border-rose-400/35 p-3.5 space-y-2.5"
                    >
                      <p className="font-body text-xs text-rose-200">
                        {errorMessage ?? "We couldn’t complete that request. Please try again."}
                      </p>
                      {view === "sign-in" && (
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-rose-400/20">
                          <span className="font-body text-xs text-slate-300">
                            New to Nutri-Receipt?
                          </span>
                          <button
                            type="button"
                            onClick={() => switchView("sign-up", { focusFullName: true })}
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/20 border border-emerald-400/40 px-2.5 py-1 font-label text-xs font-semibold text-emerald-300 hover:bg-emerald-500/30 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
                          >
                            <span>Create account</span>
                            <ArrowRight className="w-3 h-3" aria-hidden="true" />
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Primary Glossy Gradient CTA */}
                  <button
                    type="submit"
                    disabled={isLoading}
                    className="relative overflow-hidden w-full h-11 rounded-xl font-label text-sm font-semibold text-white inline-flex items-center justify-center gap-2 border border-white/25 shadow-[0_10px_28px_-4px_rgba(99,102,241,0.65),inset_0_1px_0_rgba(255,255,255,0.45)] hover:-translate-y-0.5 hover:brightness-110 active:translate-y-0 transition-all duration-150 disabled:opacity-60 disabled:pointer-events-none"
                    style={{ background: "linear-gradient(90deg, #3B82F6 0%, #8B5CF6 100%)" }}
                  >
                    {isLoading && <span className="loading-spinner" aria-hidden="true" />}
                    <span>{isLoading ? "Please wait…" : content.submit}</span>
                    {!isLoading && <ArrowRight className="w-4 h-4" aria-hidden="true" />}
                  </button>

                  {view === "sign-in" && (
                    <>
                      <div className="flex items-center gap-3 py-0.5">
                        <div className="h-px flex-1 bg-white/[0.1]" />
                        <span className="font-body text-xs text-slate-400">or continue with</span>
                        <div className="h-px flex-1 bg-white/[0.1]" />
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          setOauthNotice(
                            "Google sign-in is unavailable in local mode—use your email and password above."
                          )
                        }
                        className="w-full h-10 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.12] font-label text-xs font-medium text-zinc-100 inline-flex items-center justify-center gap-2.5 transition-colors shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]"
                      >
                        <GoogleMark />
                        <span>Continue with Google</span>
                      </button>

                      {oauthNotice && (
                        <p className="font-body text-xs text-sky-300 text-center">{oauthNotice}</p>
                      )}
                    </>
                  )}
                </form>
              )}

              {!(status === "success" && view === "forgot-password") &&
                !(status === "error" && view === "sign-in") && (
                  <p className="font-body text-xs text-slate-400 text-center pt-1">
                    {view === "sign-in" ? (
                      <>
                        New to Nutri-Receipt?{" "}
                        <button
                          type="button"
                          disabled={isLoading}
                          onMouseDown={(event) => event.preventDefault()}
                          onClick={() => switchView("sign-up")}
                          className="font-label font-semibold text-[#38BDF8] hover:text-sky-300 transition-colors"
                        >
                          Create account
                        </button>
                      </>
                    ) : view === "sign-up" ? (
                      <>
                        Already have an account?{" "}
                        <button
                          type="button"
                          disabled={isLoading}
                          onMouseDown={(event) => event.preventDefault()}
                          onClick={() => switchView("sign-in")}
                          className="font-label font-semibold text-[#38BDF8] hover:text-sky-300 transition-colors"
                        >
                          Sign in
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        disabled={isLoading}
                        onMouseDown={(event) => event.preventDefault()}
                        onClick={() => switchView("sign-in")}
                        className="font-label font-semibold text-[#38BDF8] hover:text-sky-300 transition-colors"
                      >
                        ← Back to sign in
                      </button>
                    )}
                  </p>
                )}
            </div>
          </div>
        </section>
      </div>

      <div aria-hidden="true" className="h-2" />
    </main>
  );
}
