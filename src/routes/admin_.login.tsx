import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Loader2, LogIn } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { getSupabaseConfigError, supabase } from "@/lib/supabase";

export const Route = createFileRoute("/admin_/login")({
  head: () => ({ meta: [{ title: "Yönetim Girişi - HANLARÖNÜ" }] }),
  component: AdminLoginPage,
});

function AdminLoginPage() {
  const navigate = useNavigate();
  const configError = useMemo(() => getSupabaseConfigError(), []);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);

  useEffect(() => {
    if (configError) {
      setCheckingSession(false);
      return;
    }

    supabase.auth.getSession()
      .then(({ data }) => {
        if (data.session) navigate({ to: "/admin" });
      })
      .finally(() => setCheckingSession(false));
  }, [configError, navigate]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (configError) {
      toast.error(configError);
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) throw error;
      toast.success("Giriş başarılı");
      navigate({ to: "/admin" });
    } catch {
      toast.error("E-posta veya şifre hatalı. Lütfen tekrar deneyin.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid min-h-screen place-items-center px-5 py-10">
      <div className="card-elevated w-full max-w-sm p-6">
        <Link to="/menu" className="text-xs uppercase tracking-widest text-muted-foreground hover:text-foreground">
          Menüye dön
        </Link>
        <h1 className="mt-4 font-display text-2xl gold-text">HANLARÖNÜ Yönetim</h1>
        <p className="mt-1 text-sm text-muted-foreground">Restoran menüsünü düzenlemek için giriş yapın.</p>

        {configError && (
          <div className="mt-4 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-200">
            {configError}
          </div>
        )}

        <form onSubmit={submit} className="mt-5 space-y-3">
          <label className="block">
            <span className="text-xs text-muted-foreground">E-posta</span>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="mt-1 w-full rounded-lg border border-border bg-input px-3 py-2 outline-none focus:border-primary"
            />
          </label>
          <label className="block">
            <span className="text-xs text-muted-foreground">Şifre</span>
            <input
              type="password"
              required
              minLength={6}
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="mt-1 w-full rounded-lg border border-border bg-input px-3 py-2 outline-none focus:border-primary"
            />
          </label>
          <button
            type="submit"
            disabled={loading || checkingSession || Boolean(configError)}
            className="btn-gold inline-flex w-full items-center justify-center gap-2 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading || checkingSession ? <Loader2 size={16} className="animate-spin" /> : <LogIn size={16} />}
            Giriş Yap
          </button>
        </form>
      </div>
    </div>
  );
}
