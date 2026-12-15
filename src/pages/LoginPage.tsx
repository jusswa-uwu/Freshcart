import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowRight, Truck } from "lucide-react";
import TextField from "../components/TextField";
import PasswordField from "../components/PasswordField";
import { api } from "../api/apiClient";
import { friendlyAuthError } from "../lib/authErrors";
import { useAuth, type AuthResponse } from "../context/AuthProvider";

const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { setSession } = useAuth();

  const redirectTo = (location.state as { from?: string } | null)?.from;

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isRider, setIsRider] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>(
    {},
  );
  const [serverError, setServerError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const next: typeof errors = {};
    if (!emailRe.test(email.trim()))
      next.email = "Enter a valid email address.";
    if (!password) next.password = "Enter your password.";
    setErrors(next);
    setServerError("");
    if (Object.keys(next).length > 0) return;

    setLoading(true);
    try {
      const res = await api<AuthResponse>("/auth/login", {
        method: "POST",
        body: JSON.stringify({
          email: email.trim(),
          password,
          remember,
          isAdmin,
          isRider,
        }),
      });

      const user = res.user as any;
      setSession(res.token, user, remember);

      if (isAdmin && user.role === "Administrator") {
        navigate("/admin", { replace: true });
      } else if (isRider && user.role === "Rider") {
        navigate("/rider", { replace: true });
      } else {
        navigate(redirectTo || "/", { replace: true });
      }
    } catch (err) {
      setServerError(friendlyAuthError(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <h1 className="text-4xl font-bold tracking-tight">Welcome back.</h1>
      <p className="mt-2 text-muted">
        {isRider
          ? "Sign in to your FreshCart Delivery Rider portal."
          : isAdmin
            ? "Sign in to FreshCart Administration."
            : "Sign in to keep shopping fresh."}
      </p>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="mt-8 space-y-5 rounded-2xl border border-line bg-white p-8"
      >
        {serverError && (
          <div
            role="alert"
            className="rounded-lg bg-[#fdecea] px-4 py-3 text-sm text-[#b42318]"
          >
            {serverError}
          </div>
        )}

        <TextField
          label="Email address"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={errors.email}
        />

        <PasswordField
          label="Password"
          autoComplete="current-password"
          placeholder="Your password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={errors.password}
        />

        <div className="space-y-2.5 border-t border-line pt-4 text-sm">
          <label className="flex cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
              className="size-4 accent-brand"
            />
            Keep me signed in
          </label>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <label className="flex cursor-pointer items-center gap-2 font-semibold text-brand">
              <input
                type="checkbox"
                checked={isRider}
                onChange={(e) => {
                  setIsRider(e.target.checked);
                  if (e.target.checked) setIsAdmin(false);
                }}
                className="size-4 accent-brand"
              />
              Delivery Rider Login
            </label>

            <label className="flex cursor-pointer items-center gap-2 font-semibold text-brand">
              <input
                type="checkbox"
                checked={isAdmin}
                onChange={(e) => {
                  setIsAdmin(e.target.checked);
                  if (e.target.checked) setIsRider(false);
                }}
                className="size-4 accent-brand"
              />
              Admin Login
            </label>
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="flex h-12 w-full items-center justify-center gap-3 rounded-lg bg-brand text-sm font-semibold text-white hover:bg-brand-deep disabled:opacity-60"
        >
          {loading ? (
            "Signing in…"
          ) : (
            <>
              {isRider
                ? "Sign in as Rider"
                : isAdmin
                  ? "Sign in as Admin"
                  : "Sign in"}{" "}
              <ArrowRight size={16} />
            </>
          )}
        </button>
      </form>

      <div className="mt-6 space-y-2 text-center text-sm text-muted">
        <p>
          New customer?{" "}
          <Link
            to="/register"
            className="font-semibold text-brand hover:underline"
          >
            Create a customer account
          </Link>
        </p>
        <p>
          Want to deliver groceries?{" "}
          <Link
            to="/rider-signup"
            className="inline-flex items-center gap-1 font-semibold text-brand hover:underline"
          >
            <Truck size={14} /> Sign up as a Delivery Rider
          </Link>
        </p>
      </div>
    </>
  );
}
