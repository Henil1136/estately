import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Eye, EyeOff } from "lucide-react";
import { useApp } from "../context/AppContext";

const API_BASE = import.meta.env.VITE_API_URL || "";

export default function AuthPage({ mode }) {
  const reg = mode === "register";
  const { login } = useApp();
  const nav = useNavigate();
  const [f, setF] = useState({ name: "", email: "", password: "", phone: "", profile_role: "buyer" });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const response = await fetch(`${API_BASE}/api/auth/${reg ? "register" : "login"}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: f.name,
          email: f.email,
          password: f.password,
          phone: f.phone,
          profile_role: f.profile_role,
        }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || "Authentication failed");

      await login(data.user, data.token);
      nav("/dashboard");
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  };
  return (
    <div className="auth-page page-enter bg-[radial-gradient(ellipse_at_10%_0%,rgba(245,232,201,.65),transparent_45%),linear-gradient(145deg,#fbf9f5,#f5eee4)] px-5 py-10 sm:py-14"><div className="container-x grid min-h-[70vh] max-w-5xl items-center gap-8 md:grid-cols-[1fr_.9fr] md:gap-14">
      <aside className="hidden md:block"><Link to="/" className="inline-flex items-center gap-2 text-sm font-semibold text-forest-800">Estately <span aria-hidden="true">/</span> {reg ? 'Create account' : 'Sign in'}</Link><h2 className="mt-6 max-w-lg text-4xl font-semibold leading-tight">A better place to begin your next chapter.</h2><p className="mt-4 max-w-md leading-7 text-stone-600">Keep the homes you love, arrange viewings and stay in touch with owners from one calm, easy-to-use space.</p><div className="relative mt-8 h-64 overflow-hidden rounded-3xl shadow-xl"><img src="https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1000&q=80" alt="Warm modern home with garden" className="h-full w-full object-cover"/><div className="absolute inset-0 bg-gradient-to-t from-stone-950/55 to-transparent"/><p className="absolute bottom-5 left-5 text-sm font-medium text-white">Find a home that feels like yours.</p></div></aside>
      <form
        onSubmit={submit}
        className="mx-auto w-full max-w-md space-y-4 rounded-3xl border border-white bg-white/95 p-6 shadow-[0_30px_80px_-45px_rgba(124,45,18,.35)] ring-1 ring-stone-200/80 backdrop-blur-sm sm:p-8"
      >
        <h1 className="text-2xl font-bold">
          {reg ? "Create your account" : "Welcome back"}
        </h1>
        <p className="text-sm text-stone-500">
          {reg
            ? "Save homes, book viewings and list properties."
            : "Sign in to see your saved homes and viewings."}
        </p>
        {error && (
          <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        )}
        {reg && (
          <div>
            <label className="label" htmlFor="n">
              Full name
            </label>
            <input
              id="n"
              required
              className="input"
              value={f.name}
              onChange={(e) => setF({ ...f, name: e.target.value })}
            />
          </div>
        )}
        {reg && <div><label className="label" htmlFor="profile_role">I am registering as</label><select id="profile_role" className="input" value={f.profile_role} onChange={(e)=>setF({...f,profile_role:e.target.value})}><option value="buyer">Buyer</option><option value="seller">Seller</option><option value="agent">Agent</option></select></div>}
        {reg && <div><label className="label" htmlFor="phone">Phone</label><input id="phone" type="tel" className="input" value={f.phone} onChange={(e)=>setF({...f,phone:e.target.value})} /></div>}
        <div>
          <label className="label" htmlFor="e">
            Email
          </label>
          <input
            id="e"
            required
            type="email"
            autoComplete="email"
            className="input"
            value={f.email}
            onChange={(e) => setF({ ...f, email: e.target.value })}
          />
        </div>
        <div>
          <label className="label" htmlFor="p">
            Password
          </label>
          <div className="relative"><input
            id="p"
            required
            minLength={6}
            type={showPassword ? "text" : "password"}
            autoComplete={reg ? "new-password" : "current-password"}
            className="input pr-12"
            value={f.password}
            onChange={(e) => setF({ ...f, password: e.target.value })}
          /><button type="button" className="absolute inset-y-0 right-2 grid min-h-10 min-w-10 place-items-center rounded-md text-stone-500 hover:bg-stone-50" aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword} onClick={()=>setShowPassword((shown)=>!shown)}>{showPassword?<EyeOff size={18}/>:<Eye size={18}/>}</button></div>
        </div>
        <button className="btn-primary w-full" disabled={submitting}>
          {submitting ? "Please wait..." : reg ? "Create account" : "Sign in"}
        </button>
        <p className="text-center text-sm text-stone-500">
          {reg ? "Already registered? " : "New here? "}
          <Link
            className="font-semibold text-forest-600"
            to={reg ? "/login" : "/register"}
          >
            {reg ? "Sign in" : "Create an account"}
          </Link>
        </p>
      </form>
    </div></div>
  );
}
