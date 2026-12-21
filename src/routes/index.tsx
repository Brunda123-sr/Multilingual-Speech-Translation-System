import { useState, type FormEvent } from "react";

import {
  createFileRoute,
  Link,
  Navigate,
} from "@tanstack/react-router";

import {
  Languages,
  Mic,
  ShieldCheck,
  Sparkles,
  Waves,
  Loader2,
  Eye,
  EyeOff,
  Mail,
  LockKeyhole,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAppState } from "@/lib/app-state";

/* ==================================================
   ROUTE CONFIGURATION
================================================== */

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      {
        title: "Multilingual Speech Translation System",
      },
      {
        name: "description",
        content:
          "Start a two-way speech translation session across 25 major Indian languages.",
      },
      {
        property: "og:title",
        content: "Multilingual Speech Translation System",
      },
      {
        property: "og:description",
        content:
          "Two-way translation across 25 major Indian languages.",
      },
      {
        property: "og:type",
        content: "website",
      },
      {
        name: "twitter:card",
        content: "summary_large_image",
      },
    ],
  }),
  component: LoginPage,
});

/* ==================================================
   AUTHENTICATION TYPES
================================================== */

type AuthMode = "login" | "register" | "reset";

type LoadingAction =
  | "email"
  | "google"
  | "register"
  | "reset"
  | "verification"
  | null;

/* ==================================================
   GOOGLE LOGO
================================================== */

function GoogleLogo() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 48 48"
      aria-hidden="true"
    >
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6C44.4 38.04 46.98 31.9 46.98 24.55z"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59a14.41 14.41 0 0 1 0-9.18l-7.98-6.19a24 24 0 0 0 0 21.56l7.98-6.19z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.9-5.8l-7.73-6C30.02 37.65 27.25 38.5 24 38.5c-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </svg>
  );
}

/* ==================================================
   AUTHENTICATION ERROR HANDLER
================================================== */

function getAuthErrorMessage(error: unknown): string {
  const authError = error as {
    code?: string;
    message?: string;
  };

  switch (authError?.code) {
    case "auth/invalid-email":
      return "Please enter a valid email address.";

    case "auth/missing-password":
      return "Please enter your password.";

    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return "Incorrect email address or password.";

    case "auth/email-already-in-use":
      return "Unable to create this account. Try signing in or resetting your password.";

    case "auth/weak-password":
      return "Please choose a stronger password.";

    case "auth/password-does-not-meet-requirements":
      return "Your password does not meet the required security rules.";

    case "auth/too-many-requests":
      return "Too many attempts. Please wait and try again later.";

    case "auth/network-request-failed":
      return "Please check your internet connection and try again.";

    case "auth/popup-closed-by-user":
      return "Google Sign-In was cancelled. Please try again.";

    case "auth/popup-blocked":
      return "Please allow pop-ups in your browser and try again.";

    case "auth/unauthorized-domain":
      return "This domain is not authorized in Firebase Authentication.";

    case "auth/operation-not-allowed":
      return "This authentication method is not enabled in Firebase.";

    case "auth/cancelled-popup-request":
      return "Another sign-in request is already open.";

    case "auth/user-disabled":
      return "This account has been disabled.";

    case "auth/account-exists-with-different-credential":
      return "Please sign in using the authentication method originally associated with your account.";

    default:
      if (
        authError?.message
          ?.toLowerCase()
          .includes("verify your email")
      ) {
        return "Please verify your email address before signing in. Check your inbox or spam folder.";
      }

      if (
        authError?.message
          ?.toLowerCase()
          .includes("already verified")
      ) {
        return "Your email is already verified. Please sign in.";
      }

      return "Something went wrong. Please try again.";
  }
}

/* ==================================================
   LOGIN PAGE
================================================== */

function LoginPage() {
  const {
    hydrated,
    user,
    loginWithGoogle,
    loginWithEmail,
    registerWithEmail,
    resetPassword,
    resendVerificationEmail,
  } = useAppState();

  /* ---------------- Authentication state ---------------- */

  const [mode, setMode] = useState<AuthMode>("login");

  const [email, setEmail] = useState("");

  const [password, setPassword] = useState("");

  const [confirmPassword, setConfirmPassword] =
    useState("");

  const [showPassword, setShowPassword] =
    useState(false);

  const [showConfirmPassword, setShowConfirmPassword] =
    useState(false);

  const [loading, setLoading] =
    useState<LoadingAction>(null);

  const [error, setError] = useState("");

  const [success, setSuccess] = useState("");

  const [
    showResendVerification,
    setShowResendVerification,
  ] = useState(false);

  const isLoading = loading !== null;

  /* ==================================================
     SWITCH AUTHENTICATION MODE
  ================================================== */

  const changeMode = (nextMode: AuthMode) => {
    if (isLoading) return;

    setMode(nextMode);
    setError("");
    setSuccess("");
    setPassword("");
    setConfirmPassword("");
    setShowPassword(false);
    setShowConfirmPassword(false);
    setShowResendVerification(false);
  };

  /* ==================================================
     AUTHENTICATION LOADING
  ================================================== */

  if (!hydrated) {
    return (
      <div className="surface-aurora flex min-h-screen items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />

          <p className="text-sm text-muted-foreground">
            Loading your account...
          </p>
        </div>
      </div>
    );
  }

  /* ==================================================
     AUTHENTICATED USER REDIRECT
  ================================================== */

  if (user?.avatar) {
    return <Navigate to="/home" />;
  }

  if (user) {
    return <Navigate to="/avatar" />;
  }

  /* ==================================================
     GOOGLE SIGN-IN
  ================================================== */

  const handleGoogleSignIn = async () => {
    if (isLoading) return;

    setLoading("google");
    setError("");
    setSuccess("");
    setShowResendVerification(false);

    try {
      await loginWithGoogle();
    } catch (err) {
      console.error("Google Sign-In failed:", err);

      setError(getAuthErrorMessage(err));
    } finally {
      setLoading(null);
    }
  };

  /* ==================================================
     EMAIL AND PASSWORD SIGN-IN
  ================================================== */

  const handleEmailSignIn = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    if (isLoading) return;

    setError("");
    setSuccess("");
    setShowResendVerification(false);

    if (!email.trim() || !password) {
      setError(
        "Please enter your email address and password."
      );
      return;
    }

    setLoading("email");

    try {
      await loginWithEmail(email.trim(), password);
    } catch (err) {
      console.error("Email Sign-In failed:", err);

      const message = getAuthErrorMessage(err);

      setError(message);

      if (
        message.toLowerCase().includes("verify your email")
      ) {
        setShowResendVerification(true);
      }
    } finally {
      setLoading(null);
    }
  };

  /* ==================================================
     CREATE NEW ACCOUNT
  ================================================== */

  const handleRegistration = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    if (isLoading) return;

    setError("");
    setSuccess("");

    if (!email.trim()) {
      setError("Please enter your email address.");
      return;
    }

    if (password.length < 8) {
      setError(
        "Password must contain at least 8 characters."
      );
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading("register");

    try {
      await registerWithEmail(email.trim(), password);

      setMode("login");
      setPassword("");
      setConfirmPassword("");
      setShowPassword(false);
      setShowConfirmPassword(false);
      setShowResendVerification(true);

      setSuccess(
        "Account created successfully! A verification link has been sent to your email. Please verify your email before signing in."
      );
    } catch (err) {
      console.error("Registration failed:", err);

      setError(getAuthErrorMessage(err));
    } finally {
      setLoading(null);
    }
  };

  /* ==================================================
     FORGOT PASSWORD
  ================================================== */

  const handlePasswordReset = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    if (isLoading) return;

    setError("");
    setSuccess("");

    if (!email.trim()) {
      setError("Please enter your email address.");
      return;
    }

    setLoading("reset");

    try {
      await resetPassword(email.trim());

      setSuccess(
        "If an account exists for this email address, a password reset link will be sent. Please check your inbox and spam folder."
      );
    } catch (err) {
      const code = (err as { code?: string })?.code;

      if (code === "auth/user-not-found") {
        setSuccess(
          "If an account exists for this email address, a password reset link will be sent. Please check your inbox and spam folder."
        );
      } else {
        console.error("Password reset failed:", err);

        setError(getAuthErrorMessage(err));
      }
    } finally {
      setLoading(null);
    }
  };

  /* ==================================================
     RESEND VERIFICATION EMAIL
  ================================================== */

  const handleResendVerification = async () => {
    if (isLoading) return;

    setError("");
    setSuccess("");

    if (!email.trim() || !password) {
      setError(
        "Enter your registered email address and password to resend the verification link."
      );
      return;
    }

    setLoading("verification");

    try {
      await resendVerificationEmail(
        email.trim(),
        password
      );

      setSuccess(
        "Verification email sent successfully. Please check your inbox or spam folder."
      );

      setPassword("");
      setShowPassword(false);
    } catch (err) {
      console.error("Verification email failed:", err);

      setError(getAuthErrorMessage(err));
    } finally {
      setLoading(null);
    }
  };

  /* ==================================================
     LOGIN PAGE INTERFACE
  ================================================== */

  return (
    <main className="surface-aurora min-h-screen px-4 py-4 sm:px-6 lg:px-8">

      <div className="mx-auto flex min-h-[calc(100dvh-2rem)] w-full max-w-6xl flex-col">

        {/* ---------------- Header ---------------- */}

        <header className="flex shrink-0 items-center gap-3">

          <span className="rounded-xl bg-primary p-2.5 text-primary-foreground">
            <Waves className="h-5 w-5" />
          </span>

          <span className="max-w-64 text-sm font-bold leading-tight text-navy">
            Multilingual Speech Translation System
          </span>

        </header>

        {/* ==================================================
            MAIN CONTENT
        ================================================== */}

        <section className="grid flex-1 content-center items-center gap-8 py-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,440px)] lg:gap-14">

          {/* ==================================================
              LEFT SIDE INTRODUCTION
          ================================================== */}

          <div className="min-w-0 max-w-2xl">

            <p className="mb-4 text-sm font-semibold text-primary">
              25 MAJOR INDIAN LANGUAGES
            </p>

            <h1 className="text-4xl font-bold leading-[1.15] text-navy md:text-5xl xl:text-6xl">
              Conversations that understand everyone.
            </h1>

            <p className="mt-5 max-w-xl text-base leading-7 text-muted-foreground md:text-lg">
              Speak naturally, detect the source language
              automatically, and hear a clear translation
              in seconds.
            </p>

            {/* ---------------- Existing features ---------------- */}

            <div className="mt-6 grid gap-3 sm:grid-cols-3">

              {[
                {
                  icon: Mic,
                  text: "Live speech",
                },
                {
                  icon: Languages,
                  text: "Auto detection",
                },
                {
                  icon: ShieldCheck,
                  text: "Secure Sign-In",
                },
              ].map(({ icon: Icon, text }) => (

                <div
                  key={text}
                  className="flex items-center gap-2 border-l-2 border-primary pl-3 text-sm font-medium text-navy"
                >
                  <Icon className="h-4 w-4 shrink-0 text-primary" />

                  {text}
                </div>

              ))}

            </div>

          </div>

          {/* ==================================================
              COMPACT AUTHENTICATION CARD
          ================================================== */}

          <div className="glass-panel mx-auto w-full min-w-0 max-w-[440px] rounded-2xl p-4 sm:p-5">

            {/* ---------------- Compact card heading ---------------- */}

            <div className="flex items-center gap-3">

              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-secondary text-primary">

                {mode === "reset" ? (
                  <LockKeyhole className="h-4 w-4" />
                ) : (
                  <Sparkles className="h-4 w-4" />
                )}

              </div>

              <h2 className="text-xl font-bold text-navy">

                {mode === "login"
                  ? "Welcome"
                  : mode === "register"
                    ? "Create Account"
                    : "Reset Password"}

              </h2>

            </div>

            {/* ---------------- Card description ---------------- */}

            <p className="mt-2 text-sm leading-5 text-muted-foreground">

              {mode === "login"
                ? "Sign in to start translating and access your saved conversations on this device."
                : mode === "register"
                  ? "Create your account to start translating."
                  : "Enter your registered email to receive a password reset link."}

            </p>

            {/* ==================================================
                SUCCESS MESSAGE
            ================================================== */}

            {success && (

              <div
                role="status"
                className="mt-2 flex items-start gap-2 rounded-lg border border-green-200 bg-green-50 p-2.5 text-xs leading-5 text-green-700"
              >

                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />

                <span>{success}</span>

              </div>

            )}

            {/* ==================================================
                ERROR MESSAGE
            ================================================== */}

            {error && (

              <div
                role="alert"
                className="mt-2 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-2.5 text-xs leading-5 text-red-700"
              >

                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />

                <span>{error}</span>

              </div>

            )}

            {/* ==================================================
                AUTHENTICATION FORM
            ================================================== */}

            <form
              onSubmit={
                mode === "login"
                  ? handleEmailSignIn
                  : mode === "register"
                    ? handleRegistration
                    : handlePasswordReset
              }
              className="mt-3 space-y-2.5"
            >

              {/* ---------------- Email address ---------------- */}

              <div className="space-y-1">

                <Label
                  htmlFor="email"
                  className="text-sm font-medium text-navy"
                >
                  Email address
                </Label>

                <div className="relative">

                  <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

                  <Input
                    id="email"
                    name="email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    disabled={isLoading}
                    onChange={(event) =>
                      setEmail(event.target.value)
                    }
                    placeholder="Enter your email address"
                    className="h-10 rounded-xl pl-10 text-sm"
                  />

                </div>

              </div>

              {/* ==================================================
                  PASSWORD FIELD
              ================================================== */}

              {mode !== "reset" && (

                <div className="space-y-1">

                  <div className="flex items-center justify-between gap-2">

                    <Label
                      htmlFor="password"
                      className="text-sm font-medium text-navy"
                    >
                      Password
                    </Label>

                    {/* Forgot password beside the label */}

                    {mode === "login" && (

                      <button
                        type="button"
                        disabled={isLoading}
                        onClick={() => changeMode("reset")}
                        className="text-xs font-medium text-primary hover:underline disabled:opacity-50"
                      >
                        Forgot password?
                      </button>

                    )}

                  </div>

                  <div className="relative">

                    <LockKeyhole className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

                    <Input
                      id="password"
                      name="password"
                      type={showPassword ? "text" : "password"}
                      required
                      minLength={
                        mode === "register" ? 8 : undefined
                      }
                      autoComplete={
                        mode === "register"
                          ? "new-password"
                          : "current-password"
                      }
                      value={password}
                      disabled={isLoading}
                      onChange={(event) =>
                        setPassword(event.target.value)
                      }
                      placeholder="Enter your password"
                      className="h-10 rounded-xl pl-10 pr-11 text-sm"
                    />

                    <button
                      type="button"
                      disabled={isLoading}
                      onClick={() =>
                        setShowPassword(
                          (previous) => !previous
                        )
                      }
                      className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center text-muted-foreground hover:text-primary"
                      aria-label={
                        showPassword
                          ? "Hide password"
                          : "Show password"
                      }
                    >

                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}

                    </button>

                  </div>

                  {mode === "register" && (

                    <p className="text-xs text-muted-foreground">
                      Use at least 8 characters.
                    </p>

                  )}

                </div>

              )}

              {/* ==================================================
                  CONFIRM PASSWORD
              ================================================== */}

              {mode === "register" && (

                <div className="space-y-1">

                  <Label
                    htmlFor="confirm-password"
                    className="text-sm font-medium text-navy"
                  >
                    Confirm Password
                  </Label>

                  <div className="relative">

                    <LockKeyhole className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

                    <Input
                      id="confirm-password"
                      name="confirm-password"
                      type={
                        showConfirmPassword
                          ? "text"
                          : "password"
                      }
                      required
                      minLength={8}
                      autoComplete="new-password"
                      value={confirmPassword}
                      disabled={isLoading}
                      onChange={(event) =>
                        setConfirmPassword(event.target.value)
                      }
                      placeholder="Confirm your password"
                      className="h-10 rounded-xl pl-10 pr-11 text-sm"
                    />

                    <button
                      type="button"
                      disabled={isLoading}
                      onClick={() =>
                        setShowConfirmPassword(
                          (previous) => !previous
                        )
                      }
                      className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center text-muted-foreground hover:text-primary"
                      aria-label={
                        showConfirmPassword
                          ? "Hide confirmed password"
                          : "Show confirmed password"
                      }
                    >

                      {showConfirmPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}

                    </button>

                  </div>

                </div>

              )}

              {/* ==================================================
                  MAIN SUBMIT BUTTON
              ================================================== */}

              <Button
                type="submit"
                size="default"
                disabled={isLoading}
                className="flex h-[42px] w-full items-center justify-center gap-2 rounded-xl text-sm font-semibold"
              >

                {loading === "email" ||
                loading === "register" ||
                loading === "reset" ? (

                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />

                    {loading === "email"
                      ? "Signing in..."
                      : loading === "register"
                        ? "Creating account..."
                        : "Sending reset link..."}
                  </>

                ) : (

                  <>
                    {mode === "login"
                      ? "Sign In"
                      : mode === "register"
                        ? "Create Account"
                        : "Send Reset Link"}

                    <ArrowRight className="h-4 w-4" />
                  </>

                )}

              </Button>

            </form>

            {/* ==================================================
                RESEND VERIFICATION EMAIL
            ================================================== */}

            {mode === "login" &&
              showResendVerification && (

                <Button
                  type="button"
                  variant="outline"
                  disabled={isLoading}
                  onClick={handleResendVerification}
                  className="mt-2 min-h-9 w-full whitespace-normal rounded-xl text-xs text-primary"
                >

                  {loading === "verification" ? (

                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Sending verification email...
                    </>

                  ) : (

                    <>
                      <Mail className="h-4 w-4" />
                      Resend verification email
                    </>

                  )}

                </Button>

              )}

            {/* ==================================================
                CREATE ACCOUNT / SIGN IN
            ================================================== */}

            {mode === "login" && (

              <p className="mt-2.5 text-center text-xs text-muted-foreground">

                Don't have an account?{" "}

                <button
                  type="button"
                  disabled={isLoading}
                  onClick={() => changeMode("register")}
                  className="font-semibold text-primary hover:underline disabled:opacity-50"
                >
                  Create Account
                </button>

              </p>

            )}

            {mode === "register" && (

              <p className="mt-2.5 text-center text-xs text-muted-foreground">

                Already have an account?{" "}

                <button
                  type="button"
                  disabled={isLoading}
                  onClick={() => changeMode("login")}
                  className="font-semibold text-primary hover:underline disabled:opacity-50"
                >
                  Sign In
                </button>

              </p>

            )}

            {/* ==================================================
                BACK TO LOGIN
            ================================================== */}

            {mode === "reset" && (

              <Button
                type="button"
                variant="ghost"
                disabled={isLoading}
                onClick={() => changeMode("login")}
                className="mt-2 h-8 w-full text-sm text-primary"
              >

                <ArrowLeft className="h-4 w-4" />

                Back to Sign In

              </Button>

            )}

            {/* ==================================================
                GOOGLE AUTHENTICATION
            ================================================== */}

            {mode !== "reset" && (

              <>

                {/* ---------------- Compact OR divider ---------------- */}

                <div className="my-2.5 flex items-center gap-3">

                  <div className="h-px flex-1 bg-border" />

                  <span className="text-[11px] font-medium text-muted-foreground">
                    OR
                  </span>

                  <div className="h-px flex-1 bg-border" />

                </div>

                {/* ---------------- Google Sign-In ---------------- */}

                <Button
                  type="button"
                  size="default"
                  variant="outline"
                  disabled={isLoading}
                  onClick={handleGoogleSignIn}
                  className="flex h-[42px] w-full items-center justify-center gap-2 rounded-xl bg-white text-sm font-semibold text-gray-700 hover:bg-gray-50 hover:text-gray-900"
                >

                  {loading === "google" ? (

                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Signing in...
                    </>

                  ) : (

                    <>
                      <GoogleLogo />
                      Continue with Google
                    </>

                  )}

                </Button>

              </>

            )}

            {/* ==================================================
                FIREBASE INFORMATION
            ================================================== */}

            <div className="mt-2.5 flex items-center justify-center gap-1.5 text-[11px] text-muted-foreground">

              <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-primary" />

              Powered by Firebase Authentication

            </div>

            {/* ---------------- How it works ---------------- */}

            <Button
              asChild
              type="button"
              variant="ghost"
              className="mt-0.5 h-7 w-full text-xs"
            >

              <Link to="/how-it-works">
                See how it works
              </Link>

            </Button>

          </div>

        </section>

        {/* ==================================================
            FOOTER
        ================================================== */}

        <footer className="shrink-0 pb-1 pt-2">

          <p className="text-xs text-muted-foreground">
            Designed for accessible, two-way multilingual
            conversation.
          </p>

        </footer>

      </div>

    </main>
  );
}