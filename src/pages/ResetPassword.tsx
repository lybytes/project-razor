import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { PageShell } from "@/components/PageShell";
import { Field } from "@/components/razor/Field";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

type LinkState = "checking" | "valid" | "invalid";

const ResetPassword = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { updatePassword } = useAuth();
  const [linkState, setLinkState] = useState<LinkState>("checking");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let mounted = true;
    const code = searchParams.get("code");

    // PKCE recovery flow: the email link lands with `?code=...` (usually with
    // `&type=recovery`). Any code arriving on this page is a recovery code, so
    // exchange it whenever one is present rather than depending on the exact
    // `type` param, which some link/template variants omit.
    if (code) {
      supabase.auth
        .exchangeCodeForSession(code)
        .then(({ error }) => {
          if (mounted) {
            if (error) {
              console.error("exchangeCodeForSession error:", error);
              setLinkState("invalid");
            } else {
              setLinkState("valid");
            }
          }
        });
      return () => {
        mounted = false;
      };
    }

    // Fallback for implicit/token-based recovery links.
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY" || session) setLinkState("valid");
    });

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (mounted) {
        setLinkState((prev) => (prev === "valid" ? prev : session ? "valid" : "invalid"));
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [searchParams]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (password.length < 8) {
      setError("Password must be at least 8 characters");
      return;
    }
    if (password !== confirm) {
      setError("Passwords don't match");
      return;
    }

    setLoading(true);
    try {
      await updatePassword(password);
      toast.success("Password updated.");
      navigate("/account");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't update your password");
    }
    setLoading(false);
  };

  return (
    <PageShell showStart={false}>
      <div className="pg-form-page">
        <h1>Set a new password</h1>

        <div className="pg-panel">
          {linkState === "checking" && <p role="status">Checking your reset link…</p>}

          {linkState === "invalid" && (
            <>
              <p>This reset link is invalid or has expired.</p>
              <p>Reset links can only be used once and expire after a short time. Request a new one and try again.</p>
              <Link className="rz-btn rz-btn-solid" to="/auth">Request a new link</Link>
            </>
          )}

          {linkState === "valid" && (
            <form onSubmit={handleSubmit}>
              <Field
                id="password"
                label="New password"
                type="password"
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
              />
              <Field
                id="confirm"
                label="Confirm password"
                type="password"
                autoComplete="new-password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                placeholder="••••••••"
              />
              {error && <p role="alert" className="pg-notice">{error}</p>}
              <button type="submit" className="rz-btn rz-btn-solid" disabled={loading}>
                {loading ? "Saving..." : "Update password"}
              </button>
            </form>
          )}
        </div>
      </div>
    </PageShell>
  );
};

export default ResetPassword;
