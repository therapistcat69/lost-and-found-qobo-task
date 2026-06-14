import { Session } from "@supabase/supabase-js";
import { useProfile } from "../hooks/useProfile";

interface ProfilePageProps {
  session: Session;
}

export function ProfilePage({ session }: ProfilePageProps) {
  const { profile, form, updateField, loading, saving, error, message, saveProfile } = useProfile(session);
  const initials = (session.user.email ?? "U")
    .split("@")[0]
    .split(/[._-]/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");

  return (
    <div className="grid gap-8 xl:grid-cols-12">
      <section className="rounded-[2rem] border border-white/[0.06] bg-slate-950/40 p-6 shadow-[0_8px_30px_rgb(0,0,0,0.12)] backdrop-blur-2xl xl:col-span-4">
        <p className="text-[10px] font-semibold uppercase tracking-widest text-emerald-400/80">Profile</p>
        <h2 className="mt-3 font-display text-3xl tracking-tight leading-[1.1] text-white">Your campus identity</h2>
        <div className="mt-6 rounded-[1.75rem] border border-white/[0.06] bg-white/[0.03] p-5">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-400 to-cyan-300 text-lg font-bold text-slate-950">
              {initials || "U"}
            </div>
            <div>
              <p className="text-sm text-zinc-400">Signed in as</p>
              <p className="mt-1 text-lg font-semibold text-white">{session.user.email}</p>
            </div>
          </div>
          <dl className="mt-5 space-y-3 text-sm">
            <div className="flex items-center justify-between gap-4">
              <dt className="text-zinc-400">Auth ID</dt>
              <dd className="max-w-[60%] truncate text-right text-white">{session.user.id}</dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="text-zinc-400">Profile row</dt>
              <dd className="text-white">{profile ? "Synced" : "Not created yet"}</dd>
            </div>
          </dl>
        </div>
      </section>

      <section className="rounded-[2rem] border border-white/[0.06] bg-slate-950/40 p-6 shadow-[0_8px_30px_rgb(0,0,0,0.12)] backdrop-blur-2xl xl:col-span-8">
        <p className="text-[10px] font-semibold uppercase tracking-widest text-emerald-400/80">Account Details</p>
        <h2 className="mt-3 font-display text-3xl tracking-tight leading-[1.1] text-white">Manage your student profile</h2>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-zinc-400">
          This profile powers your campus account in the lost-and-found system. Keep it current so profile lookup,
          contact preferences, and item ownership all stay aligned.
        </p>

        <form className="mt-8 grid gap-4 md:grid-cols-2" onSubmit={saveProfile}>
          <label className="md:col-span-2">
            <span className="mb-2 block text-sm font-medium text-zinc-300">Student ID</span>
            <input
              className="w-full rounded-2xl border border-white/[0.06] bg-white/[0.03] px-4 py-3 text-white placeholder:text-slate-500 transition-all duration-300 focus:bg-white/[0.05] focus:outline-none focus:ring-1 focus:ring-emerald-500/50"
              value={form.studentId}
              onChange={(event) => updateField("studentId", event.target.value)}
              placeholder="e.g. CSE24-014"
              required
            />
          </label>
          <label>
            <span className="mb-2 block text-sm font-medium text-zinc-300">Campus location</span>
            <input
              className="w-full rounded-2xl border border-white/[0.06] bg-white/[0.03] px-4 py-3 text-white placeholder:text-slate-500 transition-all duration-300 focus:bg-white/[0.05] focus:outline-none focus:ring-1 focus:ring-emerald-500/50"
              value={form.campusLocation}
              onChange={(event) => updateField("campusLocation", event.target.value)}
              placeholder="Main Campus"
              required
            />
          </label>
          <label>
            <span className="mb-2 block text-sm font-medium text-zinc-300">Contact preference</span>
            <select
              className="w-full rounded-2xl border border-white/[0.06] bg-white/[0.03] px-4 py-3 text-white transition-all duration-300 focus:bg-white/[0.05] focus:outline-none focus:ring-1 focus:ring-emerald-500/50"
              value={form.contactPreference}
              onChange={(event) => updateField("contactPreference", event.target.value as typeof form.contactPreference)}
            >
              <option value="email">Email</option>
              <option value="phone">Phone</option>
              <option value="in_app">In-app message</option>
            </select>
          </label>

          {error ? <p className="md:col-span-2 text-sm text-rose-200">{error}</p> : null}
          {message ? <p className="md:col-span-2 text-sm text-emerald-300">{message}</p> : null}

          <div className="md:col-span-2 flex flex-wrap items-center gap-3">
            <button
              className="rounded-full bg-white px-5 py-3 text-sm font-semibold text-slate-950 transition-all duration-300 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-60"
              type="submit"
              disabled={saving || loading}
            >
              {saving ? "Saving profile..." : "Save profile"}
            </button>
            <p className="text-sm text-slate-500">{loading ? "Loading profile..." : "Updates save to your Supabase profile row."}</p>
          </div>
        </form>
      </section>
    </div>
  );
}

