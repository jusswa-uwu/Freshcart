import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, Truck } from "lucide-react";
import TextField from "../components/TextField";
import PasswordField from "../components/PasswordField";
import { api, ApiError } from "../api/apiClient";
import { friendlyAuthError } from "../lib/authErrors";
import { useAuth, type AuthResponse } from "../context/AuthProvider";

const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const mobileRe = /^(09\d{9}|\+639\d{9})$/;

export default function RiderRegisterPage() {
  const navigate = useNavigate();
  const { setSession } = useAuth();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [mobile, setMobile] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");

  const [errors, setErrors] = useState<{
    fullName?: string;
    email?: string;
    mobile?: string;
    password?: string;
    confirm?: string;
  }>({});
  const [serverError, setServerError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleRegister(e: FormEvent) {
    e.preventDefault();
    setServerError("");

    const cleanMobile = mobile.replace(/[\s-]/g, "");
    const next: typeof errors = {};
    if (fullName.trim().length < 2) next.fullName = "Enter your full name.";
    if (!emailRe.test(email.trim()))
      next.email = "Enter a valid email address.";
    if (!mobileRe.test(cleanMobile)) {
      next.mobile =
        "Use a Philippine mobile number, like 0917 123 4567 or +63 917 123 4567.";
    }
    if (password.length < 8 || !/\d/.test(password)) {
      next.password = "Use at least 8 characters, including a number.";
    }
    if (confirm !== password) next.confirm = "Passwords don’t match.";

    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setLoading(true);
    try {
      const res = await api<AuthResponse>("/rider/register", {
        method: "POST",
        body: JSON.stringify({
          fullName: fullName.trim(),
          email: email.trim(),
          mobileNumber: cleanMobile,
          password,
        }),
      });

      setSession(res.token, res.user, true);
      navigate("/rider", { replace: true });
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setErrors({ email: err.message });
      } else {
        setServerError(friendlyAuthError(err));
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <div className="inline-flex items-center gap-2 rounded-full bg-brand-soft px-3.5 py-1.5 text-xs font-semibold text-brand">
        <Truck size={14} />
        CEBU CITY DELIVERY PARTNER
      </div>
      <h1 className="mt-3 text-4xl font-bold tracking-tight">
        Become a FreshCart Rider.
      </h1>
      <p className="mt-2 text-muted">
        Create your rider account to receive and deliver customer grocery orders.
      </p>

      <form
        onSubmit={handleRegister}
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
          label="Full name"
          autoComplete="name"
          placeholder="Juan Dela Cruz"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          error={errors.fullName}
        />

        <TextField
          label="Email address"
          type="email"
          autoComplete="email"
          placeholder="rider@freshcart.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={errors.email}
        />

        <TextField
          label="Mobile number"
          type="tel"
          autoComplete="tel"
          placeholder="0917 123 4567"
          hint="Customers may contact this number during active deliveries."
          value={mobile}
          onChange={(e) => setMobile(e.target.value)}
          error={errors.mobile}
        />

        <PasswordField
          label="Password"
          autoComplete="new-password"
          placeholder="At least 8 characters, including a number"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={errors.password}
        />

        <PasswordField
          label="Confirm password"
          autoComplete="new-password"
          placeholder="Re-enter your password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          error={errors.confirm}
        />

        <button
          type="submit"
          disabled={loading}
          className="flex h-12 w-full items-center justify-center gap-3 rounded-lg bg-brand text-sm font-semibold text-white hover:bg-brand-deep disabled:opacity-60"
        >
          {loading ? (
            "Creating rider account…"
          ) : (
            <>
              Create Rider Account
              <ArrowRight size={16} />
            </>
          )}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-muted">
        Already registered as a Rider?{" "}
        <Link
          to="/login"
          className="font-semibold text-brand hover:underline"
        >
          Sign in here
        </Link>
      </p>
    </>
  );
}
