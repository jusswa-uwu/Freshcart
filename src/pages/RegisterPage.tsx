import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { FirebaseError } from "firebase/app";
import {
  createUserWithEmailAndPassword,
  deleteUser,
  sendEmailVerification,
  updateProfile,
} from "firebase/auth";
import TextField from "../components/TextField";
import PasswordField from "../components/PasswordField";
import { auth } from "../lib/Firebase";
import { api } from "../api/apiClient";
import { friendlyAuthError } from "../lib/authErrors";
import { useAuth, type Profile } from "../context/AuthProvider";

const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const mobileRe = /^(09\d{9}|\+639\d{9})$/; // 09xx xxx xxxx or +639xx xxx xxxx

type Field = "fullName" | "email" | "mobile" | "password" | "confirm" | "agree";
type Errors = Partial<Record<Field, string>>;

function passwordScore(pw: string) {
  return [
    pw.length >= 8,
    /\d/.test(pw),
    /[A-Z]/.test(pw),
    /[^A-Za-z0-9]/.test(pw),
  ].filter(Boolean).length;
}

export default function RegisterPage() {
  const navigate = useNavigate();
  const { refreshProfile } = useAuth();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [mobile, setMobile] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [agree, setAgree] = useState(false);

  const [errors, setErrors] = useState<Errors>({});
  const [serverError, setServerError] = useState("");
  const [loading, setLoading] = useState(false);

  const score = passwordScore(password);

  async function handleRegister(e: FormEvent) {
    e.preventDefault();
    setServerError("");

    const cleanMobile = mobile.replace(/[\s-]/g, "");
    const next: Errors = {};
    if (fullName.trim().length < 2) next.fullName = "Enter your full name.";
    if (!emailRe.test(email.trim())) next.email = "Enter a valid email address.";
    if (!mobileRe.test(cleanMobile))
      next.mobile =
        "Use a Philippine mobile number, like 0917 123 4567 or +63 917 123 4567.";
    if (password.length < 8 || !/\d/.test(password))
      next.password = "Use at least 8 characters, including a number.";
    if (confirm !== password) next.confirm = "Passwords don’t match.";
    if (!agree)
      next.agree = "Please accept the Terms & Conditions to continue.";

    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setLoading(true);
    try {
      // 1. Create the login in Firebase Authentication.
      const credential = await createUserWithEmailAndPassword(
        auth,
        email.trim(),
        password,
      );
      await updateProfile(credential.user, { displayName: fullName.trim() });

      // 2. Create the FreshCart profile (name, mobile, role = Customer) in PostgreSQL.
      try {
        await api<Profile>("/auth/profile", {
          method: "POST",
          body: JSON.stringify({
            fullName: fullName.trim(),
            mobileNumber: cleanMobile,
          }),
        });
      } catch (err) {
        // Roll back so the person can try again with the same email.
        await deleteUser(credential.user);
        throw err;
      }

      // 3. Ask Firebase to email a verification link, then load the profile and continue.
      await sendEmailVerification(credential.user);
      await refreshProfile();
      navigate("/");
    } catch (err) {
      if (
        err instanceof FirebaseError &&
        err.code === "auth/email-already-in-use"
      ) {
        setErrors({ email: friendlyAuthError(err) });
      } else {
        setServerError(friendlyAuthError(err));
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <h1 className="text-4xl font-bold tracking-tight">
        Create your account.
      </h1>
      <p className="mt-2 text-muted">
        Fresh groceries, delivered when it suits you.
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
          placeholder="Alex Reyes"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          error={errors.fullName}
        />

        <TextField
          label="Email address"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          hint="We’ll email you a link to verify it."
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={errors.email}
        />

        <TextField
          label="Mobile number"
          type="tel"
          autoComplete="tel"
          placeholder="0917 123 4567"
          hint="Used for order updates by SMS."
          value={mobile}
          onChange={(e) => setMobile(e.target.value)}
          error={errors.mobile}
        />

        <div>
          <PasswordField
            label="Password"
            autoComplete="new-password"
            placeholder="At least 8 characters"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={errors.password}
          />
          {password && (
            <div
              className="mt-2 flex items-center gap-3"
              aria-live="polite"
            >
              <div className="flex flex-1 gap-1">
                {[1, 2, 3, 4].map((i) => (
                  <span
                    key={i}
                    className={`h-1.5 flex-1 rounded-full ${
                      i <= score ? "bg-brand" : "bg-line"
                    }`}
                  />
                ))}
              </div>
              <span className="w-12 text-xs text-muted">
                {["", "Weak", "Fair", "Good", "Strong"][score]}
              </span>
            </div>
          )}
        </div>

        <PasswordField
          label="Confirm password"
          autoComplete="new-password"
          placeholder="Re-enter your password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          error={errors.confirm}
        />

        <div>
          <label className="flex cursor-pointer items-start gap-2 text-sm">
            <input
              type="checkbox"
              checked={agree}
              onChange={(e) => setAgree(e.target.checked)}
              className="mt-0.5 size-4 accent-brand"
            />
            <span>
              I agree to the{" "}
              <a
                href="#"
                className="font-semibold text-brand hover:underline"
              >
                Terms &amp; Conditions
              </a>{" "}
              and{" "}
              <a
                href="#"
                className="font-semibold text-brand hover:underline"
              >
                Privacy Policy
              </a>
              .
            </span>
          </label>
          {errors.agree && (
            <p className="mt-1.5 text-xs text-[#b42318]">{errors.agree}</p>
          )}
        </div>

        <button
          type="submit"
          disabled={loading}
          className="flex h-12 w-full items-center justify-center gap-3 rounded-lg bg-brand text-sm font-semibold text-white hover:bg-brand-deep disabled:opacity-60"
        >
          {loading ? (
            "Creating account…"
          ) : (
            <>
              Create account
              <ArrowRight size={16} />
            </>
          )}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-muted">
        Already have an account?{" "}
        <Link
          to="/login"
          className="font-semibold text-brand hover:underline"
        >
          Sign in
        </Link>
      </p>
    </>
  );
}
