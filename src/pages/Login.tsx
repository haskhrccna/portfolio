import { FormEvent, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { ArrowLeft, Eye, EyeOff, Lock, Mail } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

const Login = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Already signed in as the admin? Go straight to the dashboard.
  useEffect(() => {
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (!session?.user) return;
      const { data: isAdmin } = await supabase.rpc("is_admin", { user_id: session.user.id });
      if (isAdmin) navigate("/admin", { replace: true });
    });
  }, [navigate]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const { data, error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (signInError || !data.user) {
        setError("That email and password don't match. Please try again.");
        return;
      }

      const { data: isAdmin, error: adminError } = await supabase.rpc("is_admin", {
        user_id: data.user.id,
      });

      if (adminError || !isAdmin) {
        await supabase.auth.signOut();
        setError("This account doesn't have access to the dashboard.");
        return;
      }

      toast.success("Welcome back, Hassan");
      navigate("/admin", { replace: true });
    } catch {
      setError("Something went wrong. Please check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative z-10 grid min-h-screen lg:grid-cols-2">
      {/* Brand panel */}
      <div className="relative hidden overflow-hidden border-r border-gold/10 bg-navy lg:flex lg:flex-col lg:justify-between lg:p-12">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(198,164,106,0.18),transparent_55%)]"
        />
        <Link to="/" className="relative flex items-center gap-2 text-sm text-stone hover:text-ivory">
          <ArrowLeft className="h-4 w-4" />
          Back to portfolio
        </Link>
        <div className="relative">
          <img
            src="/images/profile.jpg"
            alt=""
            className="mb-8 h-20 w-20 rounded-full border border-gold/40 object-cover"
          />
          <p className="eyebrow">Portfolio admin</p>
          <h1 className="mt-3 font-display text-5xl leading-tight text-ivory">Hassan Adam</h1>
          <div className="gold-rule mt-6 !origin-left" />
          <p className="mt-6 max-w-sm text-stone">
            Track visits, read messages and keep your portfolio up to date, all in one place.
          </p>
        </div>
        <p className="relative font-mono text-[11px] uppercase tracking-[0.18em] text-stone/70">
          profile.haskhr.us
        </p>
      </div>

      {/* Sign-in form */}
      <div className="flex items-center justify-center px-6 py-16">
        <div className="w-full max-w-sm">
          <Link
            to="/"
            className="mb-10 flex items-center gap-2 text-sm text-stone hover:text-ivory lg:hidden"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to portfolio
          </Link>

          <p className="eyebrow">Sign in</p>
          <h2 className="mt-3 font-display text-3xl text-ivory">Welcome back</h2>
          <p className="mt-2 text-sm text-stone">Sign in to open your dashboard.</p>

          <form onSubmit={handleSubmit} className="mt-8 space-y-5" noValidate>
            <div>
              <label htmlFor="email" className="mb-2 block text-sm text-ivory">
                Email
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone" />
                <input
                  id="email"
                  type="email"
                  autoComplete="username"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-lg border border-gold/20 bg-navy/60 py-2.5 pl-10 pr-3 text-ivory placeholder:text-stone/60 focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/30"
                  placeholder="you@example.com"
                />
              </div>
            </div>

            <div>
              <label htmlFor="password" className="mb-2 block text-sm text-ivory">
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone" />
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-lg border border-gold/20 bg-navy/60 py-2.5 pl-10 pr-10 text-ivory placeholder:text-stone/60 focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/30"
                  placeholder="Your password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-stone hover:text-ivory"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {error && (
              <p role="alert" className="rounded-lg border border-rose-400/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-200">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting || !email || !password}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-gold py-2.5 font-medium text-ink transition-colors hover:bg-gold-soft disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting && (
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-ink border-t-transparent" />
              )}
              {submitting ? "Signing in…" : "Sign in"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Login;
