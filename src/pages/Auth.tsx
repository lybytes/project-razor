import { useState, useEffect, useRef } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { PageShell } from "@/components/PageShell";
import { Field } from "@/components/razor/Field";
import { toast } from "sonner";
import { z } from "zod";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { track } from "@/lib/analytics";
import { consumePostAuthRedirect } from "@/lib/postAuthRedirect";
import { Turnstile, isTurnstileEnabled } from "@/components/Turnstile";
import { LegalModal, type LegalDoc } from "@/components/legal/LegalModal";

const signUpSchema = z
  .object({
    email: z.string().email("Please enter a valid email address"),
    password: z.string().min(8, "Password must be at least 8 characters"),
    confirmPassword: z.string().min(1, "Please re-enter your password"),
    name: z
      .string()
      .min(2, "Name must be at least 2 characters")
      .max(30, "Name must be 30 characters or fewer")
      .regex(
        /^[A-Za-z0-9'’_\- ]+$/,
        "Name can only contain letters, numbers, spaces, hyphens, underscores, and apostrophes"
      ),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords don't match",
    path: ["confirmPassword"],
  });

const signInSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

const Auth = () => {
  const [searchParams] = useSearchParams();
  const [isSignUp, setIsSignUp] = useState(() => searchParams.get("mode") === "signup");
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [name, setName] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [captchaKey, setCaptchaKey] = useState(0);
  const [legalDoc, setLegalDoc] = useState<LegalDoc | null>(null);
  // A prominent in-card message after a signup attempt. The corner toast is
  // easy to miss, and this is the one signal the user gets — signup always
  // returns the same neutral message whether the email is new or already
  // registered (anti-enumeration), so this must be clearly visible.
  const [notice, setNotice] = useState<string | null>(null);
  const navigate = useNavigate();
  const { hasSession, login, signup, requestPasswordReset } = useAuth();
  const signupStartedRef = useRef(false);

  // Turnstile tokens are single-use and short-lived. After any auth call the
  // token is spent, so re-mount the widget (new key) to mint a fresh one for
  // the next attempt — otherwise a retry sends a stale/empty token and
  // Supabase rejects it with "no captcha_token found".
  const resetCaptcha = () => {
    setCaptchaToken(null);
    setCaptchaKey((k) => k + 1);
  };

  // A confirmed new account lands back here via the email link, whose hash
  // carries type=signup. That is the only honest signal of a verified new
  // account — signup_completed is never inferred from an error-free signUp().
  useEffect(() => {
    if (window.location.hash.includes("type=signup")) {
      track({ name: "signup_completed" });
    }
  }, []);

  useEffect(() => {
    if (hasSession) {
      const target = consumePostAuthRedirect();
      navigate(target || "/account", { replace: true });
    }
  }, [hasSession, navigate]);

  // Fire once per signup attempt on the first deliberate form interaction.
  const markSignupStarted = () => {
    if (isSignUp && !signupStartedRef.current) {
      signupStartedRef.current = true;
      track({ name: "signup_started" });
    }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});

    const result = signUpSchema.safeParse({ email, password, confirmPassword, name });

    if (!result.success) {
      const newErrors: Record<string, string> = {};
      result.error.issues.forEach((issue) => {
        newErrors[issue.path[0]] = issue.message;
      });
      setErrors(newErrors);
      return;
    }

    if (isTurnstileEnabled() && !captchaToken) {
      toast.error("Please complete the verification challenge.");
      return;
    }

    setLoading(true);

    try {
      const { session } = await signup(email, password, name, captchaToken ?? undefined);

      // With email confirmation enabled, Supabase intentionally returns the
      // same success response for both new signups and existing emails to avoid
      // leaking account existence. We can't distinguish them client-side.
      if (session) {
        // Email confirmation is disabled and a new account was created.
        await supabase.auth.signOut();
        toast.success("Account created — sign in to start training.");
        setNotice("Account created — sign in below to start training.");
      } else {
        const msg = "Check your inbox to confirm your account. Can't find the email? Check your spam or junk folder. If this email is already registered, sign in instead.";
        toast.success(msg, { duration: 10000 });
        setNotice(msg);
      }

      setIsSignUp(false);
      setPassword("");
      setConfirmPassword("");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Something went wrong";
      if (message.toLowerCase().includes("already registered") || message.toLowerCase().includes("user already registered")) {
        toast.error("This email is already registered. Please sign in instead.");
      } else {
        toast.error(message);
      }
    }

    if (isTurnstileEnabled()) resetCaptcha();
    setLoading(false);
  };

  const handleForgotPassword = async () => {
    setErrors({});

    const result = z.string().email().safeParse(email);
    if (!result.success) {
      setErrors({ email: "Enter your email first, then tap Forgot password" });
      return;
    }

    if (isTurnstileEnabled() && !captchaToken) {
      toast.error("Please complete the verification challenge.");
      return;
    }

    setLoading(true);
    try {
      await requestPasswordReset(email, captchaToken ?? undefined);
      const msg = "If an account exists for that email, a reset link has been sent. Check your inbox, and your spam or junk folder if it isn't there.";
      toast.success(msg, { duration: 10000 });
      setNotice(msg);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't send the reset link");
    }
    if (isTurnstileEnabled()) resetCaptcha();
    setLoading(false);
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});

    const result = signInSchema.safeParse({ email, password });

    if (!result.success) {
      const newErrors: Record<string, string> = {};
      result.error.issues.forEach((issue) => {
        newErrors[issue.path[0]] = issue.message;
      });
      setErrors(newErrors);
      return;
    }

    if (isTurnstileEnabled() && !captchaToken) {
      toast.error("Please complete the verification challenge.");
      return;
    }

    setLoading(true);

    try {
      await login(email, password, captchaToken ?? undefined);
      toast.success("Welcome back!");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Something went wrong";
      if (message.includes("Invalid")) {
        toast.error("Invalid email or password. Please try again.");
      } else if (message.includes("Email not confirmed")) {
        toast.error("Please confirm your email before signing in.");
      } else {
        toast.error(message);
      }
    }

    if (isTurnstileEnabled()) resetCaptcha();
    setLoading(false);
  };

  return (
    <PageShell showStart={false}>
      <div className="pg-form-page">
        <div>
          <h1>{isSignUp ? "Create Account" : "Welcome Back"}</h1>
          <p className="pg-lede">
            {isSignUp ? "Join to track your reasoning progress" : "Sign in to continue your streak"}
          </p>
        </div>

        <div className="pg-panel">
          {notice && <div role="status" className="pg-notice">{notice}</div>}

          <form onSubmit={isSignUp ? handleSignUp : handleSignIn}>
            <Field
              id="email"
              label="Email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => { markSignupStarted(); setNotice(null); setEmail(e.target.value); }}
              placeholder="you@example.com"
              error={errors.email}
            />
            <Field
              id="password"
              label="Password"
              type="password"
              autoComplete={isSignUp ? "new-password" : "current-password"}
              value={password}
              onChange={(e) => { markSignupStarted(); setPassword(e.target.value); }}
              placeholder="••••••••"
              error={errors.password}
            />
            {!isSignUp && (
              <div className="pg-forgot">
                <button type="button" className="rz-textlink" onClick={handleForgotPassword} disabled={loading}>
                  Forgot password?
                </button>
              </div>
            )}

            {isSignUp && (
              <>
                <Field
                  id="confirmPassword"
                  label="Re-enter password"
                  type="password"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => { markSignupStarted(); setConfirmPassword(e.target.value); }}
                  placeholder="••••••••"
                  error={errors.confirmPassword}
                />
                <Field
                  id="name"
                  label="Display Name"
                  autoComplete="nickname"
                  value={name}
                  onChange={(e) => { markSignupStarted(); setName(e.target.value); }}
                  placeholder="Your name"
                  maxLength={30}
                  error={errors.name}
                />
              </>
            )}

            {isTurnstileEnabled() && <Turnstile key={captchaKey} onToken={setCaptchaToken} />}

            <button type="submit" className="rz-btn rz-btn-solid" disabled={loading}>
              {loading ? "Loading..." : isSignUp ? "Create Account" : "Sign In"}
            </button>

            {isSignUp && (
              <p className="pg-legal">
                By creating an account you agree to our{" "}
                <button type="button" onClick={() => setLegalDoc("terms")}>Terms</button>{" "}
                and{" "}
                <button type="button" onClick={() => setLegalDoc("privacy")}>Privacy Policy</button>.
              </p>
            )}
          </form>

          <div className="pg-switch">
            <button
              type="button"
              className="rz-textlink"
              onClick={() => {
                setIsSignUp(!isSignUp);
                setErrors({});
                setNotice(null);
                signupStartedRef.current = false;
              }}
            >
              {isSignUp ? "Already have an account? Sign in" : "Don't have an account? Sign up"}
            </button>
          </div>
        </div>
      </div>

      <LegalModal doc={legalDoc} onOpenChange={(open) => { if (!open) setLegalDoc(null); }} />
    </PageShell>
  );
};

export default Auth;
