"use client";

import { FormEvent, useMemo, useRef, useState } from "react";
import { MaterialIcon, StudioLogoMark } from "@/components/studio/StudioPrimitives";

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

export function AuthPanel({ onContinue }: { onContinue: () => void }) {
  const [view, setView] = useState<AuthView>("sign-in");
  const [values, setValues] = useState<FormValues>(initialValues);
  const [touched, setTouched] = useState<Partial<Record<FieldName, boolean>>>({});
  const [status, setStatus] = useState<AuthStatus>("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const fullNameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  const errors = useMemo(() => validate(values, view), [values, view]);
  const content = copy[view];
  const isLoading = status === "loading";

  const switchView = (nextView: AuthView) => {
    setView(nextView);
    setStatus("idle");
    setErrorMessage(null);
    setTouched({});
    setShowPassword(false);
    setValues((current) => ({ ...current, fullName: "", password: "" }));
  };

  const update = (field: FieldName, value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
    setStatus("idle");
    setErrorMessage(null);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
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
        throw new Error(body.error || "Authentication failed. Please try again.");
      }

      onContinue();
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "We couldn’t complete that request. Please try again."
      );
      setStatus("error");
    }
  };

  const inputBaseClass =
    "w-full rounded bg-surface-container-high border px-gutter-md py-2 font-body text-body-md text-on-surface placeholder-outline focus:border-accent focus:ring-1 focus:ring-accent focus:outline-none transition-colors duration-state-change ease-state-change";

  return (
    <main className="min-h-screen bg-surface canvas-dot-grid grid place-items-center p-gutter-lg sm:p-section">
      <section
        className="w-full max-w-5xl rounded-lg bg-surface-container border border-outline-variant overflow-hidden grid lg:grid-cols-[0.92fr_1.08fr] shadow-[0_24px_64px_rgba(0,0,0,0.6)]"
        aria-label="Nutri-Receipt sign in"
      >
        {/* Left Story Panel */}
        <aside className="bg-surface-container-high border-b lg:border-b-0 lg:border-r border-outline-variant p-gutter-xl sm:p-section flex flex-col justify-between gap-gutter-xl">
          <div className="flex items-center gap-gutter-sm">
            <StudioLogoMark />
            <span className="font-mono text-mono-xs tracking-wider text-on-surface uppercase">
              NUTRI-RECEIPT
            </span>
          </div>

          <div className="space-y-gutter-md">
            <p className="font-label text-label-sm text-accent uppercase tracking-wider">
              Practical health, made personal
            </p>
            <h2 className="font-headline text-2xl sm:text-3xl font-semibold tracking-tight text-on-surface leading-tight">
              A better basket starts with what works for you.
            </h2>
            <p className="font-body text-body-md text-on-surface-variant leading-relaxed">
              Thoughtful grocery swaps built around your budget, nutrition goals, and everyday routine.
            </p>
          </div>

          {/* Illustrative Swap Card matching Stitch node aesthetic */}
          <div
            className="rounded-md bg-surface-container border border-outline-variant border-t-2 border-t-trigger p-gutter-lg space-y-gutter-md"
            aria-label="Illustrative grocery swap example"
          >
            <div className="flex items-center justify-between">
              <span className="font-label text-label-sm text-on-surface-variant uppercase tracking-wider">
                Illustrative example
              </span>
              <span className="px-gutter-sm py-0.5 rounded bg-success/15 border border-success/30 font-mono text-mono-xs text-success tabular-nums">
                -$1.50
              </span>
            </div>

            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-gutter-sm">
              <div className="rounded bg-surface-container-high border border-outline-variant p-gutter-sm">
                <p className="font-title text-title-sm text-on-surface truncate">Everyday cereal</p>
                <p className="font-mono text-mono-xs text-on-surface-variant tabular-nums">$4.29</p>
              </div>
              <MaterialIcon name="arrow_forward" className="text-[16px] text-accent" />
              <div className="rounded bg-surface-container-high border border-trigger/40 p-gutter-sm">
                <p className="font-title text-title-sm text-on-surface truncate">Whole grain oats</p>
                <p className="font-mono text-mono-xs text-trigger tabular-nums">$2.79</p>
              </div>
            </div>

            <p className="font-body text-body-sm text-on-surface-variant">
              An example only—your choices stay yours.
            </p>
          </div>

          <div className="flex items-center gap-gutter-sm font-body text-body-sm text-on-surface-variant">
            <MaterialIcon name="verified_user" className="text-[16px] text-trigger" />
            <span>Private by design · No judgment, just options.</span>
          </div>
        </aside>

        {/* Right Form Panel */}
        <div className="p-gutter-xl sm:p-section flex items-center justify-center bg-surface-container">
          <div className="w-full max-w-md space-y-gutter-xl">
            <div className="space-y-gutter-xs">
              <p className="font-label text-label-sm text-accent uppercase tracking-wider">
                {content.eyebrow}
              </p>
              <h1 className="font-headline text-2xl font-semibold tracking-tight text-on-surface">
                {content.title}
              </h1>
              <p className="font-body text-body-md text-on-surface-variant">
                {content.description}
              </p>
            </div>

            {status === "success" && view === "forgot-password" ? (
              <div
                className="rounded-md bg-surface-container-high border border-success/40 p-gutter-xl space-y-gutter-md"
                role="status"
                aria-live="polite"
              >
                <div className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-success/15 border border-success/30 text-success">
                  <MaterialIcon name="mark_email_read" className="text-[18px]" />
                </div>
                <h2 className="font-title text-title-md text-on-surface">Check your inbox</h2>
                <p className="font-body text-body-md text-on-surface-variant">
                  If an account exists for <span className="text-on-surface">{values.email}</span>, we’ve sent instructions to reset your password.
                </p>
                <button
                  type="button"
                  onClick={() => switchView("sign-in")}
                  className="studio-button-primary w-full h-9"
                >
                  <span>Back to sign in</span>
                  <MaterialIcon name="arrow_forward" className="text-[16px]" />
                </button>
              </div>
            ) : (
              <form className="space-y-gutter-xl" onSubmit={handleSubmit} noValidate aria-busy={isLoading}>
                <fieldset disabled={isLoading} className="space-y-gutter-lg border-0 p-0 m-0">
                  {view === "sign-up" && (
                    <div className="flex flex-col gap-gutter-xs">
                      <label htmlFor="auth-full-name" className="font-label text-label-md text-on-surface-variant">
                        Full name
                      </label>
                      <input
                        ref={fullNameRef}
                        id="auth-full-name"
                        value={values.fullName}
                        onChange={(event) => update("fullName", event.target.value)}
                        onBlur={() => setTouched((current) => ({ ...current, fullName: true }))}
                        aria-invalid={Boolean(touched.fullName && errors.fullName)}
                        aria-describedby={touched.fullName && errors.fullName ? "fullName-error" : undefined}
                        autoComplete="name"
                        placeholder="Your name"
                        className={`${inputBaseClass} ${
                          touched.fullName && errors.fullName ? "border-error" : "border-outline-variant"
                        }`}
                      />
                      {touched.fullName && errors.fullName && (
                        <span id="fullName-error" className="font-body text-body-sm text-error">
                          {errors.fullName}
                        </span>
                      )}
                    </div>
                  )}

                  <div className="flex flex-col gap-gutter-xs">
                    <label htmlFor="auth-email" className="font-label text-label-md text-on-surface-variant">
                      Email address
                    </label>
                    <input
                      ref={emailRef}
                      id="auth-email"
                      type="email"
                      value={values.email}
                      onChange={(event) => update("email", event.target.value)}
                      onBlur={() => setTouched((current) => ({ ...current, email: true }))}
                      aria-invalid={Boolean(touched.email && errors.email)}
                      aria-describedby={touched.email && errors.email ? "email-error" : undefined}
                      autoComplete="email"
                      autoCapitalize="none"
                      autoCorrect="off"
                      inputMode="email"
                      placeholder="you@example.com"
                      className={`${inputBaseClass} ${
                        touched.email && errors.email ? "border-error" : "border-outline-variant"
                      }`}
                    />
                    {touched.email && errors.email && (
                      <span id="email-error" className="font-body text-body-sm text-error">
                        {errors.email}
                      </span>
                    )}
                  </div>

                  {view !== "forgot-password" && (
                    <div className="flex flex-col gap-gutter-xs">
                      <div className="flex items-center justify-between gap-gutter-sm">
                        <label htmlFor="auth-password" className="font-label text-label-md text-on-surface-variant">
                          Password
                        </label>
                        {view === "sign-in" && (
                          <button
                            type="button"
                            onClick={() => switchView("forgot-password")}
                            className="font-label text-label-sm text-accent hover:text-on-surface transition-colors"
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
                          aria-describedby={touched.password && errors.password ? "password-error" : undefined}
                          autoComplete={view === "sign-up" ? "new-password" : "current-password"}
                          placeholder="At least 8 characters"
                          className={`${inputBaseClass} pr-10 ${
                            touched.password && errors.password ? "border-error" : "border-outline-variant"
                          }`}
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((shown) => !shown)}
                          aria-label={showPassword ? "Hide password" : "Show password"}
                          className="absolute inset-y-0 right-0 px-gutter-sm inline-flex items-center text-on-surface-variant hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded"
                        >
                          <MaterialIcon
                            name={showPassword ? "visibility_off" : "visibility"}
                            className="text-[18px]"
                          />
                        </button>
                      </div>
                      {touched.password && errors.password && (
                        <span id="password-error" className="font-body text-body-sm text-error">
                          {errors.password}
                        </span>
                      )}
                    </div>
                  )}
                </fieldset>

                {status === "error" && (
                  <p
                    role="alert"
                    className="rounded bg-error/10 border border-error/30 p-gutter-md font-body text-body-sm text-error"
                  >
                    {errorMessage ?? "We couldn’t complete that request. Please try again."}
                  </p>
                )}

                <button type="submit" disabled={isLoading} className="studio-button-primary w-full h-10">
                  {isLoading && <span className="loading-spinner" aria-hidden="true" />}
                  <span>{isLoading ? "Please wait…" : content.submit}</span>
                  {!isLoading && <MaterialIcon name="arrow_forward" className="text-[16px]" />}
                </button>
              </form>
            )}

            {!(status === "success" && view === "forgot-password") && (
              <p className="font-body text-body-sm text-on-surface-variant">
                {view === "sign-in" ? (
                  <>
                    New to Nutri-Receipt?{" "}
                    <button
                      type="button"
                      disabled={isLoading}
                      onClick={() => switchView("sign-up")}
                      className="font-label text-accent hover:text-on-surface"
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
                      onClick={() => switchView("sign-in")}
                      className="font-label text-accent hover:text-on-surface"
                    >
                      Sign in
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    disabled={isLoading}
                    onClick={() => switchView("sign-in")}
                    className="font-label text-accent hover:text-on-surface"
                  >
                    ← Back to sign in
                  </button>
                )}
              </p>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}
