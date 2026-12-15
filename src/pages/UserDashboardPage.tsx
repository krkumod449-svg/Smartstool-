import React, { useEffect, useMemo, useState } from 'react';
import {
  Bell,
  Bookmark,
  CheckCheck,
  Clock,
  Crown,
  Download,
  FileText,
  History,
  LogIn,
  LogOut,
  Sparkles,
  Trash2,
  User as UserIcon,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { deleteUserResumeFromFirestore, listUserResumes } from '../lib/firebase';
import { EmailSupportBar, PageBackBar } from '../components/layout/NavbarAndFooter';
import { ToolSquareCard } from '../components/ui/SquareCard';
import type { SavedResumeRecord } from '../types/app';

function formatDuration(sec: number) {
  if (!sec || sec < 60) return `${sec || 0}s`;
  const mins = Math.floor(sec / 60);
  const rem = sec % 60;
  if (mins < 60) return `${mins}m ${rem}s`;
  const hrs = Math.floor(mins / 60);
  return `${hrs}h ${mins % 60}m`;
}

export function UserDashboardPage() {
  const {
    firebaseUser,
    backendUser,
    userPlan,
    userPayments,
    userNotifications,
    userSessions,
    tools,
    signInWithGoogle,
    logoutUser,
    refreshUserData,
    setAiAssistantOpen,
    navigate,
    showToast,
  } = useApp();

  const [activeTab, setActiveTab] = useState<
    'overview' | 'saved' | 'recent' | 'resumes' | 'payments' | 'notifications' | 'sessions'
  >('overview');
  const [savedResumes, setSavedResumes] = useState<SavedResumeRecord[]>([]);
  const [loadingResumes, setLoadingResumes] = useState(false);

  useEffect(() => {
    if (!firebaseUser?.uid) {
      setSavedResumes([]);
      return;
    }
    setLoadingResumes(true);
    listUserResumes(firebaseUser.uid)
      .then((list) => setSavedResumes(list))
      .catch(() => setSavedResumes([]))
      .finally(() => setLoadingResumes(false));
  }, [firebaseUser?.uid]);

  const savedToolSlugs: string[] = useMemo(() => {
    try {
      return JSON.parse(backendUser?.saved_tools_json || '[]');
    } catch {
      return [];
    }
  }, [backendUser?.saved_tools_json]);

  const recentToolSlugs: string[] = useMemo(() => {
    try {
      return JSON.parse(backendUser?.recent_tools_json || '[]');
    } catch {
      return [];
    }
  }, [backendUser?.recent_tools_json]);

  const downloadsHistory: Array<{ fileName: string; toolSlug: string; date: string }> = useMemo(() => {
    try {
      return JSON.parse(backendUser?.downloads_json || '[]');
    } catch {
      return [];
    }
  }, [backendUser?.downloads_json]);

  const savedTools = useMemo(() => tools.filter((t) => savedToolSlugs.includes(t.slug)), [tools, savedToolSlugs]);
  const recentTools = useMemo(
    () =>
      recentToolSlugs
        .map((s) => tools.find((t) => t.slug === s))
        .filter((x): x is NonNullable<typeof x> => Boolean(x)),
    [tools, recentToolSlugs]
  );

  const unreadCount = userNotifications.filter((n) => n.is_read === 0).length;

  const markNotificationsRead = async () => {
    if (!firebaseUser?.uid) return;
    await fetch('/api/user/notifications/read', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ uid: firebaseUser.uid }),
    });
    await refreshUserData();
    showToast('All notifications marked as read.', 'success');
  };

  const handleDeleteResume = async (resumeId: string) => {
    if (!firebaseUser?.uid) return;
    try {
      await deleteUserResumeFromFirestore(firebaseUser.uid, resumeId);
      setSavedResumes((prev) => prev.filter((r) => r.id !== resumeId));
      showToast('Resume removed from your cloud storage.', 'info');
    } catch {
      showToast('Could not delete resume.', 'error');
    }
  };

  if (!firebaseUser) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10">
        <PageBackBar crumbs={[{ label: 'Home', path: '/' }, { label: 'User Dashboard' }]} />
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-4">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <UserIcon className="w-7 h-7" />
          </div>
          <h1 className="font-display text-2xl font-extrabold text-slate-950">Sign in to Your User Dashboard</h1>
          <p className="text-sm text-slate-600 max-w-lg mx-auto">
            Access your saved tools, recently used tools, cloud-saved resumes, manual UPI subscription status,
            notifications, and login history with Google Login.
          </p>
          <button
            type="button"
            onClick={signInWithGoogle}
            className="inline-flex items-center gap-2 px-6 py-3 text-sm font-bold text-white bg-blue-600 rounded-xl hover:bg-blue-700 transition-colors"
          >
            <LogIn className="w-4 h-4" />
            Sign in with Google
          </button>
        </div>
      </div>
    );
  }

  const displayName = (backendUser?.full_name || firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'USER')
    .trim()
    .toUpperCase();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <PageBackBar crumbs={[{ label: 'Home', path: '/' }, { label: 'User Dashboard' }]} />

      {/* Profile Header + Dynamic Rainbow Welcome */}
      <section className="bg-slate-950 text-white rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          {firebaseUser.photoURL ? (
            <img
              src={firebaseUser.photoURL}
              alt={displayName}
              referrerPolicy="no-referrer"
              className="w-14 h-14 rounded-2xl border-2 border-slate-700 object-cover shrink-0"
            />
          ) : (
            <div className="w-14 h-14 rounded-2xl bg-blue-600 flex items-center justify-center font-display text-xl font-extrabold shrink-0">
              {displayName.slice(0, 1)}
            </div>
          )}
          <div>
            <p className="welcome-rainbow-text font-display text-lg sm:text-2xl font-black tracking-wide uppercase">
              WELCOME {displayName}
            </p>
            <p className="text-xs text-slate-300 mt-0.5">
              {firebaseUser.email} · Plan:{' '}
              <strong className="text-amber-300">{backendUser?.subscription_plan_name || 'Free Plan'}</strong>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setAiAssistantOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold bg-blue-600 text-white rounded-xl hover:bg-blue-500 transition-colors"
          >
            <Sparkles className="w-4 h-4" />
            AI Creator
          </button>
          <button
            type="button"
            onClick={() => navigate('/premium')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold bg-amber-400 text-slate-950 rounded-xl hover:bg-amber-300 transition-colors"
          >
            <Crown className="w-4 h-4" />
            Upgrade via UPI
          </button>
          <button
            type="button"
            onClick={logoutUser}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold bg-rose-600 text-white rounded-xl hover:bg-rose-500 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            Logout
          </button>
        </div>
      </section>

      {/* Square Dashboard Metric Widgets */}
      <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-4 aspect-square sm:aspect-auto flex flex-col justify-between">
          <Crown className="w-6 h-6 text-amber-500" />
          <div className="mt-3">
            <p className="text-xs text-slate-500">Membership</p>
            <p className="font-display text-base font-extrabold text-slate-950">
              {backendUser?.subscription_plan_name || 'Free Plan'}
            </p>
            <p className="text-[11px] text-slate-500 capitalize">
              {backendUser?.subscription_status || 'free'}
              {backendUser?.subscription_expires_at && backendUser.subscription_status === 'active'
                ? ` · till ${backendUser.subscription_expires_at.slice(0, 10)}`
                : ''}
            </p>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 aspect-square sm:aspect-auto flex flex-col justify-between">
          <Sparkles className="w-6 h-6 text-blue-600" />
          <div className="mt-3">
            <p className="text-xs text-slate-500">AI Requests Today</p>
            <p className="font-display text-2xl font-extrabold text-slate-950 tabular-nums">
              {backendUser?.ai_requests_today || 0} / {userPlan?.ai_daily_limit || 15}
            </p>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 aspect-square sm:aspect-auto flex flex-col justify-between">
          <Bookmark className="w-6 h-6 text-emerald-600" />
          <div className="mt-3">
            <p className="text-xs text-slate-500">Saved Tools</p>
            <p className="font-display text-2xl font-extrabold text-slate-950 tabular-nums">{savedTools.length}</p>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 aspect-square sm:aspect-auto flex flex-col justify-between">
          <FileText className="w-6 h-6 text-indigo-600" />
          <div className="mt-3">
            <p className="text-xs text-slate-500">Cloud Resumes</p>
            <p className="font-display text-2xl font-extrabold text-slate-950 tabular-nums">{savedResumes.length}</p>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 aspect-square sm:aspect-auto flex flex-col justify-between">
          <Bell className="w-6 h-6 text-rose-600" />
          <div className="mt-3">
            <p className="text-xs text-slate-500">Notifications</p>
            <p className="font-display text-2xl font-extrabold text-slate-950 tabular-nums">
              {unreadCount} unread
            </p>
          </div>
        </div>
      </section>

      {/* Dashboard Navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {(
          [
            ['overview', 'Overview & Downloads'],
            ['saved', `Saved Tools (${savedTools.length})`],
            ['recent', `Recently Used (${recentTools.length})`],
            ['resumes', `Saved Resumes (${savedResumes.length})`],
            ['payments', `UPI Payments (${userPayments.length})`],
            ['notifications', `Notifications (${userNotifications.length})`],
            ['sessions', `Login History (${userSessions.length})`],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setActiveTab(key)}
            className={`px-3.5 py-2 text-xs font-bold rounded-xl transition-colors ${
              activeTab === key
                ? 'bg-slate-900 text-white'
                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
            <h2 className="font-display text-base font-extrabold text-slate-950 flex items-center gap-2">
              <Download className="w-4 h-4 text-blue-600" />
              Recent Downloads History
            </h2>
            {downloadsHistory.length === 0 ? (
              <p className="text-sm text-slate-500">Files you process and download from PDF, Image, or Resume tools will appear here.</p>
            ) : (
              <ul className="divide-y divide-slate-100 text-xs">
                {downloadsHistory.slice(0, 12).map((d, idx) => (
                  <li key={`${d.fileName}-${idx}`} className="py-2 flex items-center justify-between gap-2">
                    <span className="font-semibold text-slate-800 truncate">{d.fileName}</span>
                    <span className="text-slate-500 tabular-nums shrink-0">{d.date.slice(0, 10)}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
            <h2 className="font-display text-base font-extrabold text-slate-950 flex items-center gap-2">
              <Bell className="w-4 h-4 text-amber-600" />
              Latest Account Notifications
            </h2>
            {userNotifications.length === 0 ? (
              <p className="text-sm text-slate-500">No notifications yet.</p>
            ) : (
              <ul className="space-y-2.5">
                {userNotifications.slice(0, 5).map((n) => (
                  <li key={n.id} className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs">
                    <p className="font-bold text-slate-900">{n.title}</p>
                    <p className="text-slate-600 mt-0.5">{n.message}</p>
                    <p className="text-[11px] text-slate-400 mt-1 tabular-nums">{n.created_at.slice(0, 16).replace('T', ' ')}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {activeTab === 'saved' && (
        <div>
          {savedTools.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-sm text-slate-500">
              You have not bookmarked any tools yet. Tap the bookmark icon on any tool card to save it here.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
              {savedTools.map((tool) => (
                <ToolSquareCard key={tool.slug} tool={tool} />
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'recent' && (
        <div>
          {recentTools.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-sm text-slate-500">
              Tools you open will automatically appear here for quick access.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
              {recentTools.map((tool) => (
                <ToolSquareCard key={tool.slug} tool={tool} />
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'resumes' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-lg font-extrabold text-slate-950">Cloud-Saved Resumes (Firestore)</h2>
            <button
              type="button"
              onClick={() => navigate('/category/resume-builder')}
              className="px-4 py-2 text-xs font-bold text-white bg-blue-600 rounded-xl hover:bg-blue-700"
            >
              Open Resume Builder
            </button>
          </div>
          {loadingResumes ? (
            <p className="text-sm text-slate-500">Loading saved resumes...</p>
          ) : savedResumes.length === 0 ? (
            <p className="text-sm text-slate-500">No resumes saved to cloud yet. Create one in the Resume Builder!</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {savedResumes.map((r) => (
                <div key={r.id} className="border border-slate-200 rounded-xl p-4 flex flex-col justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold uppercase text-blue-600">{r.template} template</p>
                    <h3 className="font-display text-base font-bold text-slate-950 mt-0.5">{r.title}</h3>
                    <p className="text-xs text-slate-600 mt-1">{r.fullName} · {r.email}</p>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => navigate('/category/resume-builder')}
                      className="text-xs font-bold text-blue-600 hover:underline"
                    >
                      Edit in Builder
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteResume(r.id)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:underline"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'payments' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-lg font-extrabold text-slate-950">Manual UPI Payment History</h2>
            <button
              type="button"
              onClick={() => navigate('/premium')}
              className="px-4 py-2 text-xs font-bold text-white bg-blue-600 rounded-xl hover:bg-blue-700"
            >
              Submit New UPI Payment
            </button>
          </div>
          {userPayments.length === 0 ? (
            <p className="text-sm text-slate-500">No payment requests found.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2 pr-3">Date</th>
                    <th className="py-2 pr-3">Plan</th>
                    <th className="py-2 pr-3">Amount</th>
                    <th className="py-2 pr-3">UTR</th>
                    <th className="py-2 pr-3">Status</th>
                    <th className="py-2">Admin Note</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {userPayments.map((p) => (
                    <tr key={p.id}>
                      <td className="py-2.5 pr-3 tabular-nums">{p.created_at.slice(0, 10)}</td>
                      <td className="py-2.5 pr-3 font-semibold">{p.plan_name}</td>
                      <td className="py-2.5 pr-3 tabular-nums font-bold">₹{p.amount_inr}</td>
                      <td className="py-2.5 pr-3 font-mono">{p.utr_number}</td>
                      <td className="py-2.5 pr-3 font-bold capitalize">{p.status}</td>
                      <td className="py-2.5 text-slate-600">{p.admin_note || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {activeTab === 'notifications' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-lg font-extrabold text-slate-950">All Notifications</h2>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={markNotificationsRead}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-slate-700 bg-slate-100 rounded-xl hover:bg-slate-200"
              >
                <CheckCheck className="w-4 h-4 text-emerald-600" />
                Mark All Read
              </button>
            )}
          </div>
          {userNotifications.length === 0 ? (
            <p className="text-sm text-slate-500">You have no notifications yet.</p>
          ) : (
            <div className="space-y-2.5">
              {userNotifications.map((n) => (
                <div
                  key={n.id}
                  className={`p-4 rounded-xl border text-xs ${
                    n.is_read === 0 ? 'bg-blue-50/60 border-blue-200' : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-bold text-slate-950">{n.title}</p>
                    <span className="text-[11px] text-slate-400 tabular-nums">
                      {n.created_at.slice(0, 16).replace('T', ' ')}
                    </span>
                  </div>
                  <p className="text-slate-700 mt-1">{n.message}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'sessions' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <h2 className="font-display text-lg font-extrabold text-slate-950 flex items-center gap-2">
            <History className="w-5 h-5 text-blue-600" />
            Your Login & Logout Activity
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 pr-3">Login Date</th>
                  <th className="py-2 pr-3">Day</th>
                  <th className="py-2 pr-3">Login Time</th>
                  <th className="py-2 pr-3">Logout Time</th>
                  <th className="py-2 pr-3">Duration</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {userSessions.map((s) => (
                  <tr key={s.id}>
                    <td className="py-2.5 pr-3 tabular-nums">{s.login_date}</td>
                    <td className="py-2.5 pr-3">{s.day_of_week}</td>
                    <td className="py-2.5 pr-3 tabular-nums">{s.login_time}</td>
                    <td className="py-2.5 pr-3 tabular-nums">
                      {s.logout_time ? `${s.logout_date} ${s.logout_time}` : '—'}
                    </td>
                    <td className="py-2.5 pr-3 tabular-nums">{formatDuration(s.duration_seconds)}</td>
                    <td className="py-2.5 font-bold capitalize flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                      {s.status}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <EmailSupportBar />
    </div>
  );
}
