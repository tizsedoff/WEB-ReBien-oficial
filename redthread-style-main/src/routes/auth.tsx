import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { toast } from "sonner";
import { z } from "zod";
import { useServerFn } from "@tanstack/react-start";
import { redeemManagerCode, managerQuickLogin } from "@/lib/auth.functions";
import { Logo } from "@/components/Logo";

export const Route = createFileRoute("/auth")({
  validateSearch: z.object({ redirect: z.string().optional() }),
  head: () => ({ meta: [{ title: "Acceder — ReBien" }] }),
  component: Auth,
});

function Auth() {
  const navigate = useNavigate();
  const { redirect } = Route.useSearch();
  const redeem = useServerFn(redeemManagerCode);
  const managerLogin = useServerFn(managerQuickLogin);
  const [mode, setMode] = useState<"login" | "register" | "manager">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [managerCode, setManagerCode] = useState("");
  const [mgrName, setMgrName] = useState("");
  const [mgrCode, setMgrCode] = useState("");
  const [mgrPassword, setMgrPassword] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) navigate({ to: (redirect as any) ?? "/account" });
    });
  }, [navigate, redirect]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (mode === "login") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        toast.success("¡Bienvenida/o de vuelta!");
        navigate({ to: (redirect as any) ?? "/account" });
      } else {
        const { error, data } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: window.location.origin,
            data: { full_name: fullName },
          },
        });
        if (error) throw error;
        if (managerCode && data.user) {
          try {
            const r = await redeem({ data: { code: managerCode } });
            if (r.ok) toast.success("Código aplicado: ahora sos manager.");
            else toast.error("El código no es válido.");
          } catch {}
        }
        toast.success("Cuenta creada. Ya podés entrar sin confirmar email.");
        navigate({ to: (redirect as any) ?? "/account" });
      }
    } catch (err: any) {
      toast.error(err.message ?? "Algo salió mal");
    } finally {
      setLoading(false);
    }
  };

  const google = async () => {
    const r = await lovable.auth.signInWithOAuth("google", { redirect_uri: window.location.origin });
    if (r.error) toast.error("No pudimos iniciar con Google");
    if (r.redirected) return;
  };

  const submitManager = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const r = await managerLogin({
        data: { name: mgrName.trim(), code: mgrCode.trim(), password: mgrPassword },
      });
      if (!r.ok) {
        toast.error(r.error ?? "Acceso denegado");
        return;
      }
      const { error } = await supabase.auth.signInWithPassword({
        email: r.email,
        password: r.password,
      });
      if (error) throw error;
      try {
        localStorage.setItem("rebien.manager.name", mgrName.trim());
      } catch {}
      toast.success(`Bienvenida/o, ${mgrName.trim()}`);
      window.location.href = "/admin";
    } catch (err: any) {
      toast.error(err.message ?? "No se pudo ingresar");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      <div className="hidden lg:flex bg-ink text-bone p-16 flex-col justify-between">
        <Link to="/" aria-label="ReBien" className="bg-bone/10 p-3 inline-block w-fit rounded-sm">
          <Logo className="h-12 w-auto" />
        </Link>
        <div>
          <p className="eyebrow text-gold">Comunidad</p>
          <h2 className="font-display text-5xl mt-4 leading-tight max-w-md">
            Tu cuenta es la puerta a beneficios, eventos privados y guardarropa digital.
          </h2>
        </div>
        <p className="text-bone/50 text-xs">© ReBien · Argentina</p>
      </div>

      <div className="flex items-center justify-center px-6 py-16">
        <div className="w-full max-w-sm">
          <Link to="/" aria-label="ReBien" className="lg:hidden mb-8 inline-block">
            <Logo className="h-10 w-auto" />
          </Link>

          <div className="flex gap-1 mb-8 text-[10px] uppercase tracking-widest border border-border">
            <button
              onClick={() => setMode("login")}
              className={`flex-1 py-2.5 ${mode === "login" ? "bg-ink text-bone" : "text-muted-foreground"}`}
            >
              Cliente
            </button>
            <button
              onClick={() => setMode("register")}
              className={`flex-1 py-2.5 ${mode === "register" ? "bg-ink text-bone" : "text-muted-foreground"}`}
            >
              Registro
            </button>
            <button
              onClick={() => setMode("manager")}
              className={`flex-1 py-2.5 ${mode === "manager" ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}
            >
              Manager
            </button>
          </div>

          {mode === "manager" ? (
            <>
              <p className="eyebrow text-primary">Acceso interno</p>
              <h1 className="font-display text-4xl mt-3 mb-8">Panel ReBien</h1>
              <form onSubmit={submitManager} className="space-y-4">
                <div>
                  <label className="eyebrow block mb-2">Nombre</label>
                  <input
                    value={mgrName}
                    onChange={(e) => setMgrName(e.target.value)}
                    required
                    minLength={2}
                    className="w-full bg-secondary border border-border px-3 py-3 text-sm focus:outline-none focus:border-ink"
                  />
                </div>
                <div>
                  <label className="eyebrow block mb-2">Código</label>
                  <input
                    value={mgrCode}
                    onChange={(e) => setMgrCode(e.target.value)}
                    required
                    inputMode="numeric"
                    className="w-full bg-secondary border border-border px-3 py-3 text-sm focus:outline-none focus:border-ink font-mono tracking-widest"
                  />
                </div>
                <div>
                  <label className="eyebrow block mb-2">Contraseña</label>
                  <input
                    type="password"
                    value={mgrPassword}
                    onChange={(e) => setMgrPassword(e.target.value)}
                    required
                    className="w-full bg-secondary border border-border px-3 py-3 text-sm focus:outline-none focus:border-ink"
                  />
                </div>
                <button
                  disabled={loading}
                  className="w-full bg-primary text-primary-foreground py-4 text-xs uppercase tracking-widest hover:bg-primary/90 disabled:opacity-50"
                >
                  {loading ? "Verificando…" : "Entrar al panel"}
                </button>
              </form>
            </>
          ) : (
            <>
              <p className="eyebrow">{mode === "login" ? "Acceder" : "Crear cuenta"}</p>
              <h1 className="font-display text-4xl mt-3 mb-8">
                {mode === "login" ? "Ingresá a tu cuenta" : "Sumate a ReBien"}
              </h1>

              <button
                onClick={google}
                className="w-full border border-border py-3 text-sm flex items-center justify-center gap-2 hover:bg-secondary mb-6"
              >
                Continuar con Google
              </button>
              <div className="flex items-center gap-3 mb-6 text-xs text-muted-foreground">
                <div className="flex-1 border-t border-border" /> o con email <div className="flex-1 border-t border-border" />
              </div>

              <form onSubmit={submit} className="space-y-4">
                {mode === "register" && (
                  <div>
                    <label className="eyebrow block mb-2">Nombre</label>
                    <input value={fullName} onChange={(e) => setFullName(e.target.value)} required className="w-full bg-secondary border border-border px-3 py-3 text-sm focus:outline-none focus:border-ink" />
                  </div>
                )}
                <div>
                  <label className="eyebrow block mb-2">Email</label>
                  <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required className="w-full bg-secondary border border-border px-3 py-3 text-sm focus:outline-none focus:border-ink" />
                </div>
                <div>
                  <label className="eyebrow block mb-2">Contraseña</label>
                  <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} className="w-full bg-secondary border border-border px-3 py-3 text-sm focus:outline-none focus:border-ink" />
                </div>
                {mode === "register" && (
                  <details className="text-sm">
                    <summary className="cursor-pointer eyebrow">¿Tenés código de manager?</summary>
                    <input
                      value={managerCode}
                      onChange={(e) => setManagerCode(e.target.value.toUpperCase())}
                      placeholder="BTQ-XXXXXX-XXXX"
                      className="mt-3 w-full bg-secondary border border-border px-3 py-3 text-sm focus:outline-none focus:border-ink font-mono"
                    />
                  </details>
                )}

                <button disabled={loading} className="w-full bg-primary text-primary-foreground py-4 text-xs uppercase tracking-widest hover:bg-primary/90 disabled:opacity-50">
                  {loading ? "Cargando…" : mode === "login" ? "Ingresar" : "Crear cuenta"}
                </button>
              </form>

              <p className="text-sm text-muted-foreground mt-6 text-center">
                {mode === "login" ? "¿No tenés cuenta?" : "¿Ya tenés cuenta?"}{" "}
                <button onClick={() => setMode(mode === "login" ? "register" : "login")} className="underline text-foreground">
                  {mode === "login" ? "Crear una" : "Iniciar sesión"}
                </button>
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
