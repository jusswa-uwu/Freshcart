import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Check,
  LayoutDashboard,
  LogOut,
  Mail,
  MapPin,
  ShieldCheck,
} from "lucide-react";
import TextField from "../components/TextField";
import PasswordField from "../components/PasswordField";
import { api } from "../api/apiClient";
import { friendlyAuthError } from "../lib/authErrors";
import { useAuth, type Profile } from "../context/AuthProvider";

function ProfileForm({ profile }: { profile: Profile }) {
  const { refreshProfile } = useAuth();
  const [fullName, setFullName] = useState(profile.fullName);
  const [mobile, setMobile] = useState(profile.mobileNumber);
  const [errors, setErrors] = useState<{ fullName?: string; mobile?: string }>(
    {},
  );
  const [serverError, setServerError] = useState("");
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  const mobileRe = /^(09\d{9}|\+639\d{9})$/;

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setServerError("");
    setSaved(false);

    const cleanMobile = mobile.replace(/[\s-]/g, "");
    const next: typeof errors = {};
    if (fullName.trim().length < 2) next.fullName = "Enter your full name.";
    if (!mobileRe.test(cleanMobile)) {
      next.mobile =
        "Use a Philippine mobile number, like 0917 123 4567 or +63 917 123 4567.";
    }
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setSaving(true);
    try {
      await api<Profile>("/auth/profile", {
        method: "PUT",
        body: JSON.stringify({
          fullName: fullName.trim(),
          mobileNumber: cleanMobile,
        }),
      });
      await refreshProfile();
      setSaved(true);
    } catch (err) {
      setServerError(friendlyAuthError(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSave} noValidate className="mt-6 space-y-5">
      {serverError && (
        <div
          role="alert"
          className="rounded-lg bg-[#fdecea] px-4 py-3 text-sm text-[#b42318]"
        >
          {serverError}
        </div>
      )}
      {saved && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-lg bg-brand-soft px-4 py-3 text-sm font-medium text-brand"
        >
          <Check size={16} /> Profile saved!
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
        label="Mobile number"
        type="tel"
        autoComplete="tel"
        placeholder="0917 123 4567"
        hint="Used for system and SMS notifications."
        value={mobile}
        onChange={(e) => setMobile(e.target.value)}
        error={errors.mobile}
      />
      <button
        type="submit"
        disabled={saving}
        className="h-12 rounded-lg bg-brand px-6 font-semibold text-white hover:bg-brand-deep disabled:opacity-60"
      >
        {saving ? "Saving…" : "Save changes"}
      </button>
    </form>
  );
}

function PasswordForm({ isAdmin }: { isAdmin: boolean }) {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setSaved(false);
    if (next.length < 8 || !/\d/.test(next)) {
      setError("Use at least 8 characters, including a number.");
      return;
    }
    if (next !== confirm) {
      setError("Passwords don't match.");
      return;
    }
    setSaving(true);
    try {
      await api("/auth/change-password", {
        method: "POST",
        body: JSON.stringify({ currentPassword: current, newPassword: next }),
      });
      setSaved(true);
      setCurrent("");
      setNext("");
      setConfirm("");
    } catch (err) {
      setError(friendlyAuthError(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="mt-6 space-y-5">
      {error && (
        <div className="rounded-lg bg-[#fdecea] px-4 py-3 text-sm text-[#b42318]">
          {error}
        </div>
      )}
      {saved && (
        <div className="flex items-center gap-2 rounded-lg bg-brand-soft px-4 py-3 text-sm font-medium text-brand">
          <Check size={16} /> Password updated!
        </div>
      )}
      {!isAdmin && (
        <PasswordField
          label="Current password"
          value={current}
          onChange={(e) => setCurrent(e.target.value)}
        />
      )}
      <PasswordField
        label="New password"
        value={next}
        onChange={(e) => setNext(e.target.value)}
      />
      <PasswordField
        label="Confirm password"
        value={confirm}
        onChange={(e) => setConfirm(e.target.value)}
      />
      <button
        type="submit"
        disabled={saving}
        className="h-12 rounded-lg border border-brand px-6 font-semibold text-brand hover:bg-brand-soft disabled:opacity-60"
      >
        {saving ? "Updating..." : "Update password"}
      </button>
    </form>
  );
}

export default function AccountPage() {
  const { profile, signOut } = useAuth();
  const navigate = useNavigate();
  if (!profile) return null;

  const isAdmin = profile.role === "Administrator";

  return (
    <main className="mx-auto max-w-2xl space-y-8 p-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-brand">
            {isAdmin ? "Administrator Account" : "Your Account"}
          </p>
          <h1 className="mt-2 text-4xl font-bold tracking-tight">
            {profile.fullName}
          </h1>
        </div>
        <div className="flex items-center gap-2">
          {isAdmin && (
            <Link
              to="/admin"
              className="flex h-11 items-center gap-2 rounded-lg bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-deep"
            >
              <LayoutDashboard size={16} /> Admin Panel
            </Link>
          )}
          <button
            onClick={() => {
              signOut();
              navigate("/");
            }}
            className="flex h-11 items-center gap-2 rounded-lg border border-line bg-white px-4 text-sm font-semibold text-ink hover:border-brand hover:text-brand"
          >
            <LogOut size={16} /> Sign out
          </button>
        </div>
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        <div className="flex items-start gap-3 rounded-2xl border border-line bg-white p-5">
          <Mail size={20} className="shrink-0 text-brand" />
          <div className="text-sm">
            <p className="font-semibold">Email address</p>
            <p className="text-muted">{profile.email}</p>
          </div>
        </div>

        {isAdmin ? (
          <div className="flex items-start gap-3 rounded-2xl border border-line bg-white p-5">
            <ShieldCheck size={20} className="shrink-0 text-brand" />
            <div className="text-sm">
              <p className="font-semibold">Role permissions</p>
              <p className="text-muted">Administrator (Ordering disabled)</p>
            </div>
          </div>
        ) : (
          <div className="flex items-start gap-3 rounded-2xl border border-line bg-white p-5">
            <MapPin size={20} className="shrink-0 text-brand" />
            <div className="text-sm">
              <p className="font-semibold">Delivery location</p>
              <Link
                to="/set-location"
                className="font-semibold text-brand hover:underline"
              >
                Edit location
              </Link>
            </div>
          </div>
        )}
      </div>

      <section className="mt-8 rounded-2xl border border-line bg-white p-6 sm:p-8">
        <h2 className="text-xl font-semibold">
          {isAdmin ? "Edit Admin Account Details" : "Profile details"}
        </h2>
        <ProfileForm
          key={`${profile.id}-${profile.fullName}-${profile.mobileNumber}`}
          profile={profile}
        />
      </section>

      <section className="mt-8 rounded-2xl border border-line bg-white p-6 sm:p-8">
        <h2 className="text-xl font-semibold">Change password</h2>
        <PasswordForm isAdmin={isAdmin} />
      </section>
    </main>
  );
}
