import { NavLink, Route, Routes } from "react-router-dom";
import { ChatbotWidget } from "./components/ChatbotWidget";
import { AuthPanel } from "./components/AuthPanel";
import { AnalyticsDashboardPage } from "./pages/AnalyticsDashboardPage";
import { ChatDashboard } from "./pages/ChatDashboard";
import { FoundFeedPage } from "./pages/FoundFeedPage";
import { LostFeedPage } from "./pages/LostFeedPage";
import { ProfilePage } from "./pages/ProfilePage";
import { useSupabaseSession } from "./hooks/useSupabaseSession";
import { useConversationInbox } from "./hooks/useConversationInbox";
import { hasSupabaseEnv, supabase, supabaseEnvError } from "./lib/supabase";

const navigationItems = [
  { to: "/", label: "Lost Feed" },
  { to: "/found", label: "Found Feed" },
  { to: "/messages", label: "Messages" },
  { to: "/analytics", label: "Analytics" },
  { to: "/profile", label: "Profile" }
];

function ShellSkeleton({ title, description }: { title: string; description: string }) {
  return (
    <section className="rounded-[2rem] border border-white/[0.06] bg-slate-950/40 p-6 shadow-[0_8px_30px_rgb(0,0,0,0.12)] backdrop-blur-2xl">
      <p className="text-[10px] font-semibold uppercase tracking-widest text-emerald-400/80">Setup Required</p>
      <h2 className="mt-2 font-display text-2xl tracking-tight leading-[1.1] text-white">{title}</h2>
      <p className="mt-3 max-w-2xl text-sm leading-6 text-zinc-400">{description}</p>
    </section>
  );
}

export default function App() {
  const { session, loading } = useSupabaseSession();
  const { unreadCount } = useConversationInbox(session?.access_token);
  const userLabel = session?.user.user_metadata?.username ?? session?.user.email ?? "Campus user";
  const userInitial = userLabel[0]?.toUpperCase() ?? "U";

  const handleSignOut = () => {
    if (!supabase) {
      return;
    }

    void supabase.auth.signOut();
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-[linear-gradient(180deg,#020617_0%,#07111c_45%,#04070d_100%)] px-4 py-5 text-white sm:px-6 lg:px-8">
      <div className="pointer-events-none fixed left-[-10%] top-[-10%] h-[32rem] w-[32rem] rounded-full bg-emerald-500/10 blur-[120px]" />
      <div className="pointer-events-none fixed right-[-8%] top-[8%] h-[28rem] w-[28rem] rounded-full bg-cyan-400/10 blur-[120px]" />
      <div className="pointer-events-none fixed bottom-[-12%] left-[20%] h-[24rem] w-[24rem] rounded-full bg-blue-500/10 blur-[140px]" />

      <div className="mx-auto flex w-full max-w-7xl flex-col gap-5">
        <header className="rounded-[2rem] border border-white/[0.06] bg-slate-950/35 px-5 py-4 shadow-[0_8px_30px_rgb(0,0,0,0.12)] backdrop-blur-2xl sm:px-6">
          <div className="flex w-full items-center justify-between gap-4 pb-4">
            <p className="text-[10px] font-semibold uppercase tracking-widest text-emerald-400/80">
              Centralized Digital Campus Operations
            </p>
            <div className="flex items-center gap-2 rounded-full border border-white/[0.06] bg-white/[0.03] px-3 py-1.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-emerald-400 to-cyan-300 text-xs font-bold text-slate-950">
                {userInitial}
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-white">
                  {!hasSupabaseEnv ? "Frontend env missing" : userLabel}
                </p>
                <p className="text-[11px] text-slate-400">{loading ? "Restoring session..." : "Campus account"}</p>
              </div>
              {session ? (
                <button
                  className="ml-1 rounded-full border border-white/[0.06] bg-white/[0.03] px-3 py-1 text-[11px] text-slate-200 transition-all duration-300 hover:bg-white/[0.06]"
                  onClick={handleSignOut}
                  type="button"
                >
                  Sign out
                </button>
              ) : null}
            </div>
          </div>

          <section className="mt-2 flex max-w-3xl flex-col gap-4 pb-2">
            <h1 className="max-w-4xl text-4xl font-semibold tracking-tight leading-[1.05] text-white md:text-5xl">
              Lost-and-found workflows, live reconciliation, and profile-led recovery in one glass control tower.
            </h1>
            <p className="max-w-2xl text-sm font-normal leading-6 text-zinc-400">
              Track campus items, manage your student profile, and monitor active found inventory without the layout
              fighting back.
            </p>
            <nav className="flex w-full items-center gap-8 border-b border-white/10 pb-3">
              {navigationItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === "/"}
                  className={({ isActive }) =>
                    [
                      "relative pb-1 text-sm transition-colors duration-200",
                      isActive
                        ? "text-emerald-400 font-medium after:absolute after:bottom-[-17px] after:left-0 after:h-[2px] after:w-full after:bg-emerald-400"
                        : "text-slate-400 hover:text-white"
                    ].join(" ")
                  }
                  >
                  <span className="inline-flex items-center gap-2">
                    {item.label}
                    {item.to === "/messages" && unreadCount > 0 ? <span className="h-2 w-2 rounded-full bg-emerald-400" /> : null}
                  </span>
                </NavLink>
              ))}
            </nav>
          </section>
        </header>

        <main className="pb-32">
          {!hasSupabaseEnv ? (
            <ShellSkeleton
              title="Frontend environment variables are missing"
              description={`${supabaseEnvError} Create frontend/.env from frontend/.env.example, then restart npm run dev. Use ENV_SETUP.md for the full setup steps.`}
            />
          ) : !session && !loading ? (
            <AuthPanel />
          ) : null}

          {session ? (
            <div className="mt-4">
              <Routes>
                <Route path="/" element={<LostFeedPage session={session} />} />
                <Route path="/found" element={<FoundFeedPage session={session} />} />
                <Route path="/messages" element={<ChatDashboard session={session} />} />
                <Route path="/analytics" element={<AnalyticsDashboardPage session={session} />} />
                <Route path="/profile" element={<ProfilePage session={session} />} />
              </Routes>
            </div>
          ) : loading ? (
            <ShellSkeleton title="Restoring your session" description="Hang tight while we reconnect your campus session and profile." />
          ) : null}
        </main>
      </div>

      <ChatbotWidget />
    </div>
  );
}
