"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, LockKeyhole, RadioTower } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => { fetch("/api/auth/me").then((r) => { if (r.ok) router.replace("/"); }); }, [router]);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError("");
    const form = new FormData(event.currentTarget);
    const response = await fetch("/api/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: form.get("email"), password: form.get("password") }) });
    const result = await response.json();
    setBusy(false);
    if (!response.ok) { setError(result.error || "No se pudo iniciar sesión."); return; }
    router.replace("/");
  }
  return <main className="login-shell">
    <section className="login-aside">
      <div className="brand-mark"><span className="brand-symbol"><RadioTower size={20}/></span> BRANDIA <span className="brand-divider">/</span> PROYECTO MARTE</div>
      <div className="login-copy"><span className="eyebrow light">INTELIGENCIA DE MEDIOS</span><h1>La radio<br/>también deja<br/><em>huella.</em></h1><p>Monitorea cada emisión. Entiende cada marca. Todo en un solo lugar.</p></div>
      <div className="aside-bottom"><span className="signal-line"><i/><i/><i/><i/><i/><i/><i/></span><span>RADIO MONITORING · PERÚ</span></div>
    </section>
    <section className="login-main"><form className="login-card" onSubmit={submit}>
      <div className="mobile-brand"><span className="brand-symbol"><RadioTower size={18}/></span> BRANDIA <span className="brand-divider">/</span> PROYECTO MARTE</div>
      <span className="eyebrow">PLATAFORMA DE MONITOREO</span><h2>Bienvenido</h2><p className="muted">Ingresa con tus credenciales para continuar.</p>
      <label>Correo electrónico<input name="email" type="email" placeholder="nombre@brandia.pe" autoComplete="username" required/></label>
      <label>Contraseña<input name="password" type="password" placeholder="••••••••••••" autoComplete="current-password" required/></label>
      {error && <div className="form-error">{error}</div>}
      <button className="primary-button login-button" disabled={busy}>{busy ? "Ingresando…" : <>Ingresar <ArrowRight size={17}/></>}</button>
      <div className="secure-note"><LockKeyhole size={13}/> Acceso privado de Brandia</div>
    </form><div className="login-foot">© 2026 BRANDIA <span>PROYECTO MARTE v0.1</span></div></section>
  </main>;
}
