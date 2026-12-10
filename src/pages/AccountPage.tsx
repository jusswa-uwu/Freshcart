import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Check, LogOut, Mail, ShieldCheck, User as UserIcon, MapPin } from "lucide-react";
import TextField from "../components/TextField";
import PasswordField from "../components/PasswordField";
import { api } from "../api/apiClient";
import { friendlyAuthError } from "../lib/authErrors";
import { useAuth, type Profile } from "../context/AuthProvider";

function ProfileForm({ profile }: { profile: Profile }) {
  const { refreshProfile } = useAuth();
  const [fullName, setFullName] = useState(profile.fullName);
  const [mobile, setMobile] = useState(profile.mobileNumber);
  const [errors, setErrors] = useState<{ fullName?: string; mobile?: string }>({});
  const [serverError, setServerError] = useState("");
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  
  const mobileRe = /^(09\d{9}|\+639\d{9})$/;

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setServerError("");
    setSaved(false);

    const cleanMobile = mobile.replace(/[\s-]/g, "");
    const next: typeof errors = {};
    if (fullName.trim().length < 2) next.fullName = "Enter your full name.";
    if (!mobileRe.test(cleanMobile)) {
      next.mobile = "Use a Philippine mobile number, like 0917 123 4567 or +63 917 123 4567.";
    }
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setSaving(true);
    try {
      await api<Profile>("/auth/profile", {
        method: "PUT",
        body: JSON.stringify({ fullName: fullName.trim(), mobileNumber: cleanMobile }),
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
      {serverError && <div role="alert" className="rounded-lg bg-[#fdecea] px-4 py-3 text-sm text-[#b42318]">{serverError}</div>}
      {saved && <div role="status" className="flex items-center gap-2 rounded-lg bg-brand-soft px-4 py-3 text-sm font-medium text-brand"><Check size={16} /> Profile saved!</div>}
      <TextField label="Full name" autoComplete="name" placeholder="Alex Reyes" value={fullName} onChange={(e) => setFullName(e.target.value)} error={errors.fullName} />
      <TextField label="Mobile number" type="tel" autoComplete="tel" placeholder="0917 123 4567" hint="Used for SMS notifications." value={mobile} onChange={(e) => setMobile(e.target.value)} error={errors.mobile} />
      <button type="submit" disabled={saving} className="h-12 bg-brand text-white font-semibold rounded-lg px-6">{saving ? "Saving…" : "Save changes"}</button>
    </form>
  );
}

function PasswordForm() {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (next !== confirm) { setError("Passwords don't match."); return; }
    setSaving(true);
    try {
      await api("/auth/change-password", { method: "POST", body: JSON.stringify({ currentPassword: current, newPassword: next }) });
      setSaved(true);
      setCurrent(""); setNext(""); setConfirm("");
    } catch (err) { setError(friendlyAuthError(err)); } finally { setSaving(false); }
  }

  return (
    <form onSubmit={handleSubmit} className="mt-6 space-y-5">
      {error && <div className="text-red-600 text-sm">{error}</div>}
      {saved && <div className="text-brand text-sm">Password updated!</div>}
      <PasswordField label="Current password" value={current} onChange={(e) => setCurrent(e.target.value)} />
      <PasswordField label="New password" value={next} onChange={(e) => setNext(e.target.value)} />
      <PasswordField label="Confirm password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
      <button type="submit" className="h-12 border border-brand text-brand font-semibold rounded-lg px-6">{saving ? "Updating..." : "Update password"}</button>
    </form>
  );
}

export default function AccountPage() {
  const { profile, signOut } = useAuth();
  const navigate = useNavigate();
  if (!profile) return null;

  return (
    <main className="max-w-2xl mx-auto p-8 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.2em] text-brand uppercase">Your account</p>
          <h1 className="mt-2 text-4xl font-bold tracking-tight">{profile.fullName}</h1>
        </div>
        <button onClick={() => { signOut(); navigate("/"); }} className="flex h-11 items-center gap-2 rounded-lg border border-line bg-white px-4 text-sm font-semibold text-ink hover:border-brand hover:text-brand">
          <LogOut size={16} /> Sign out
        </button>
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        <div className="flex items-start gap-3 rounded-2xl border border-line bg-white p-5">
            <Mail size={20} className="shrink-0 text-brand" />
            <div className="text-sm"><p className="font-semibold">Email address</p><p className="text-muted">{profile.email}</p></div>
        </div>
        <div className="flex items-start gap-3 rounded-2xl border border-line bg-white p-5">
            <MapPin size={20} className="shrink-0 text-brand" />
            <div className="text-sm">
                <p className="font-semibold">Delivery location</p>
                <Link to="/set-location" className="text-brand font-semibold hover:underline">Edit location</Link>
            </div>
        </div>
      </div>

      <section className="mt-8 rounded-2xl border border-line bg-white p-6 sm:p-8">
        <h2 className="text-xl font-semibold">Profile details</h2>
        <ProfileForm key={profile.id} profile={profile} />
      </section>

      <section className="mt-8 rounded-2xl border border-line bg-white p-6 sm:p-8">
        <h2 className="text-xl font-semibold">Change password</h2>
        <PasswordForm />
      </section>
    </main>
  );
}
