import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import toast from "react-hot-toast";

export const Route = createFileRoute("/auth")({
  head: () => ({ meta: [{ title: "Yönetim Girişi — HANLARÖNÜ" }] }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState<"signin" | "signup">("signin");

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) navigate({ to: "/admin" });
    });
  }, [navigate]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        toast.success("Giriş başarılı");
        navigate({ to: "/admin" });
      } else {
        const { error } = await supabase.auth.signUp({
          email, password,
          options: { emailRedirectTo: window.location.origin + "/admin" },
        });
        if (error) throw error;
        toast.success("Kayıt oluşturuldu. Yönetici rolü verilmesi için sistem yöneticinizle iletişime geçin.");
      }
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen grid place-items-center px-5">
      <div className="card-elevated w-full max-w-sm p-6">
        <Link to="/menu" className="text-xs uppercase tracking-widest text-muted-foreground">← Menüye dön</Link>
        <h1 className="mt-3 font-display text-2xl gold-text">HANLARÖNÜ Yönetim</h1>
        <p className="mt-1 text-xs text-muted-foreground">{mode === "signin" ? "Hesabınıza giriş yapın" : "Yeni yönetim hesabı"}</p>
        <form onSubmit={submit} className="mt-5 space-y-3">
          <div>
            <label className="text-xs text-muted-foreground">E-posta</label>
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)}
              className="mt-1 w-full rounded-lg border border-border bg-input px-3 py-2 outline-none focus:border-primary" />
          </div>
          <div>
            <label className="text-xs text-muted-foreground">Şifre</label>
            <input type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)}
              className="mt-1 w-full rounded-lg border border-border bg-input px-3 py-2 outline-none focus:border-primary" />
          </div>
          <button disabled={loading} className="btn-gold w-full">{loading ? "..." : mode === "signin" ? "Giriş Yap" : "Kayıt Ol"}</button>
        </form>
        <div className="mt-4 text-center text-xs text-muted-foreground">
          {mode === "signin" ? (
            <>Hesabınız yok mu? <button className="gold-text" onClick={() => setMode("signup")}>Kayıt olun</button></>
          ) : (
            <>Zaten hesabınız var mı? <button className="gold-text" onClick={() => setMode("signin")}>Giriş yapın</button></>
          )}
        </div>
      </div>
    </div>
  );
}
