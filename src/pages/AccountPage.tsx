import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { Check, LogOut, Mail, ShieldCheck, User as UserIcon } from "lucide-react";
import { sendEmailVerification, updateProfile } from "firebase/auth";
import TextField from "../components/TextField";
import { api } from "../api/apiClient";
import { friendlyAuthError } from "../lib/authErrors";
import { useAuth, type Profile } from "../context/AuthProvider";

const mobileRe = /^(09\d{9}|\+639\d{9})$/;

function ProfileForm({
  initialName,
  initialMobile,
  isNewProfile,
}: {
  initialName: string;
  initialMobile: string;
  isNewProfile: boolean;
}) {
  const { user, refreshProfile } = useAuth();
  const [fullName, setFullName] = useState(initialName);
  const [mobile, setMobile] = useState(initialMobile);
  const [errors, setErrors] = useState<{ fullName?: string; mobile?: string }>(
    {},
  );
  const [serverError, setServerError] = useState("");
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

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
        method: isNewProfile ? "POST" : "PUT",
        body: JSON.stringify({
          fullName: fullName.trim(),
          mobileNumber: cleanMobile,
        }),
      });
      if (user) {
        await updateProfile(user, { displayName: fullName.trim() });
      }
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
          <Check size={16} />
          Your profile details have been saved.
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
        hint="Used for SMS notifications when your order is confirmed, out for delivery, and delivered."
        value={mobile}
        onChange={(e) => setMobile(e.target.value)}
        error={errors.mobile}
      />

      <button
        type="submit"
        disabled={saving}
        className="flex h-12 items-center justify-center rounded-lg bg-brand px-6 text-sm font-semibold text-white hover:bg-brand-deep disabled:opacity-60"
      >
        {saving ? "Saving…" : "Save changes"}
      </button>
    </form>
  );
}

export default function AccountPage() {
  const navigate = useNavigate();
  const { user, profile, signOut } = useAuth();
  const [verifyMsg, setVerifyMsg] = useState("");

  async function handleResendVerification() {
    if (!user) return;
    try {
      await sendEmailVerification(user);
      setVerifyMsg("Verification link sent! Check your inbox.");
    } catch (err) {
      setVerifyMsg(friendlyAuthError(err));
    }
  }

  async function handleSignOut() {
    await signOut();
    navigate("/");
  }

  return (
    <main className="mx-auto max-w-[840px] px-6 py-12">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.2em] text-brand">
            YOUR ACCOUNT
          </p>
          <h1 className="mt-2 text-4xl font-bold tracking-tight">
            {profile?.fullName || user?.displayName || "Welcome to FreshCart"}
          </h1>
        </div>

        <button
          type="button"
          onClick={handleSignOut}
          className="flex h-11 items-center gap-2 rounded-lg border border-line bg-white px-4 text-sm font-semibold text-ink hover:border-brand hover:text-brand"
        >
          <LogOut size={16} />
          Sign out
        </button>
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        <div className="flex items-start gap-3 rounded-2xl border border-line bg-white p-5">
          <Mail size={20} className="mt-0.5 shrink-0 text-brand" />
          <div className="min-w-0 text-sm">
            <p className="font-semibold">Email address</p>
            <p className="mt-1 truncate text-muted">
              {profile?.email ?? user?.email}
            </p>
            {user?.emailVerified ? (
              <span className="mt-2 inline-flex items-center gap-1 rounded-md bg-brand-soft px-2.5 py-1 text-xs font-semibold text-brand">
                <Check size={12} /> Verified
              </span>
            ) : (
              <div className="mt-2">
                <button
                  type="button"
                  onClick={handleResendVerification}
                  className="text-xs font-semibold text-brand hover:underline"
                >
                  Resend verification email
                </button>
                {verifyMsg && (
                  <p className="mt-1 text-xs text-muted">{verifyMsg}</p>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="flex items-start gap-3 rounded-2xl border border-line bg-white p-5">
          <ShieldCheck size={20} className="mt-0.5 shrink-0 text-brand" />
          <div className="text-sm">
            <p className="font-semibold">Account role</p>
            <p className="mt-1 text-muted">{profile?.role ?? "Customer"}</p>
            <span className="mt-2 inline-flex items-center gap-1 rounded-md bg-[#f4f4ec] px-2.5 py-1 text-xs font-medium text-ink">
              <UserIcon size={12} /> Active member
            </span>
          </div>
        </div>
      </div>

      <section className="mt-8 rounded-2xl border border-line bg-white p-6 sm:p-8">
        <h2 className="text-xl font-semibold">Profile details</h2>
        <p className="mt-1 text-sm text-muted">
          Keep your name and Philippine mobile number up to date for deliveries.
        </p>

        <ProfileForm
          key={`${profile?.id ?? "new"}-${profile?.fullName ?? ""}-${profile?.mobileNumber ?? ""}`}
          initialName={profile?.fullName ?? user?.displayName ?? ""}
          initialMobile={profile?.mobileNumber ?? ""}
          isNewProfile={!profile}
        />
      </section>
    </main>
  );
}
