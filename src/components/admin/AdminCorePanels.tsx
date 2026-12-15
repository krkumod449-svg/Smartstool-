import React, { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  CreditCard,
  Crown,
  Download,
  Eye,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  Trash2,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import type { BackendUser, PaymentRequestItem, SubscriptionPlan, UserSessionItem } from '../../types/app';

export type AdminFetchFn = (path: string, init?: RequestInit) => Promise<Response>;

function formatDuration(sec: number) {
  if (!sec || sec < 60) return `${sec || 0}s`;
  const m = Math.floor(sec / 60);
  if (m < 60) return `${m}m ${sec % 60}s`;
  return `${Math.floor(m / 60)}h ${m % 60}m`;
}

export function AdminOverviewPanel({
  adminFetch,
  onSwitchTab,
}: {
  adminFetch: AdminFetchFn;
  onSwitchTab: (tab: string) => void;
}) {
  const [stats, setStats] = useState<Record<string, number>>({});
  const [topTools, setTopTools] = useState<Array<{ slug: string; name: string; category_slug: string; usage_count: number; status: string }>>([]);
  const [aiConfigured, setAiConfigured] = useState(false);
  const [qaChecks, setQaChecks] = useState<
    Array<{ feature: string; status: string; requiredConfig: string; errorDetails: string; lastTestedDate: string }>
  >([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [ovRes, qaRes] = await Promise.all([adminFetch('/api/admin/overview'), adminFetch('/api/admin/qa-report')]);
      if (ovRes.ok) {
        const d = await ovRes.json();
        setStats(d.stats || {});
        setTopTools(d.topTools || []);
        setAiConfigured(Boolean(d.aiConfigured));
      }
      if (qaRes.ok) {
        const q = await qaRes.json();
        setQaChecks(q.checks || []);
      }
    } finally {
      setLoading(false);
    }
  }, [adminFetch]);

  useEffect(() => {
    load();
  }, [load]);

  const cards = [
    { label: 'Total Users', value: stats.totalUsers ?? 0, tab: 'users' },
    { label: 'Active Premium', value: stats.premiumUsers ?? 0, tab: 'users' },
    { label: 'Active Sessions', value: stats.activeSessions ?? 0, tab: 'sessions' },
    { label: 'Pending UPI Proofs', value: stats.pendingPayments ?? 0, tab: 'payments' },
    { label: 'Approved Revenue', value: `₹${stats.approvedRevenue ?? 0}`, tab: 'payments' },
    { label: 'Pending Notifications', value: stats.pendingNotifications ?? 0, tab: 'official' },
    { label: 'Total Tool Uses', value: stats.totalToolUsage ?? 0, tab: 'tools' },
    { label: 'Open Support Tickets', value: stats.openMessages ?? 0, tab: 'messages' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-display text-xl font-extrabold text-slate-950">Dashboard Overview & Live QA Report</h2>
          <p className="text-xs text-slate-600">
            AI Service: <strong>{aiConfigured ? 'Connected' : 'Not Connected / Disabled'}</strong> · Total Active Tools:{' '}
            <strong className="tabular-nums">{stats.totalTools ?? 0}</strong>
          </p>
        </div>
        <button
          type="button"
          onClick={load}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold bg-white border border-slate-200 rounded-xl hover:bg-slate-100"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* Square KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {cards.map((c) => (
          <button
            key={c.label}
            type="button"
            onClick={() => onSwitchTab(c.tab)}
            className="text-left bg-white border border-slate-200 rounded-2xl p-4 hover:border-blue-400 transition-colors flex flex-col justify-between min-h-[112px]"
          >
            <p className="text-xs font-semibold text-slate-500">{c.label}</p>
            <p className="font-display text-2xl sm:text-3xl font-extrabold text-slate-950 tabular-nums">{c.value}</p>
          </button>
        ))}
      </div>

      {/* Top Tools */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
        <h3 className="font-display text-base font-extrabold text-slate-950">Top Used Tools</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2 pr-3">Tool Name</th>
                <th className="py-2 pr-3">Category</th>
                <th className="py-2 pr-3">Status</th>
                <th className="py-2">Uses</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {topTools.map((t) => (
                <tr key={t.slug}>
                  <td className="py-2 pr-3 font-semibold text-slate-900">{t.name}</td>
                  <td className="py-2 pr-3 text-slate-600">{t.category_slug}</td>
                  <td className="py-2 pr-3 capitalize">{t.status}</td>
                  <td className="py-2 font-bold tabular-nums">{t.usage_count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* System QA Readiness Report */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
        <h3 className="font-display text-base font-extrabold text-slate-950">System QA & Readiness Report</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2 pr-3">Feature / Module</th>
                <th className="py-2 pr-3">Status</th>
                <th className="py-2 pr-3">Configuration</th>
                <th className="py-2">Checked</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {qaChecks.map((chk) => (
                <tr key={chk.feature}>
                  <td className="py-2 pr-3 font-semibold text-slate-900">{chk.feature}</td>
                  <td className="py-2 pr-3 font-bold text-emerald-700">{chk.status}</td>
                  <td className="py-2 pr-3 text-slate-600">{chk.requiredConfig}</td>
                  <td className="py-2 tabular-nums text-slate-500">{chk.lastTestedDate}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function AdminUsersPanel({
  adminFetch,
  plans,
  onToast,
}: {
  adminFetch: AdminFetchFn;
  plans: SubscriptionPlan[];
  onToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}) {
  const [users, setUsers] = useState<BackendUser[]>([]);
  const [filter, setFilter] = useState<'all' | 'premium' | 'free' | 'expired' | 'blocked'>('all');
  const [q, setQ] = useState('');
  const [selectedPlanId, setSelectedPlanId] = useState<number>(plans.find((p) => p.price_inr > 0)?.id || 0);
  const [confirmDeleteUid, setConfirmDeleteUid] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await adminFetch(`/api/admin/users?filter=${filter}&q=${encodeURIComponent(q)}`);
    if (res.ok) {
      const d = await res.json();
      setUsers(d.users || []);
    }
  }, [adminFetch, filter, q]);

  useEffect(() => {
    load();
  }, [load]);

  const runAction = async (uid: string, action: string, extra?: Record<string, unknown>) => {
    const res = await adminFetch(`/api/admin/users/${encodeURIComponent(uid)}/action`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, planId: selectedPlanId || undefined, ...extra }),
    });
    const d = await res.json();
    if (!res.ok) {
      onToast(d.error || 'Action failed.', 'error');
    } else {
      onToast(`User updated (${action.replace(/_/g, ' ')}).`, 'success');
      setConfirmDeleteUid(null);
      load();
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-xl font-extrabold text-slate-950 flex items-center gap-2">
          <Users className="w-5 h-5 text-blue-600" />
          User & Subscription Management ({users.length})
        </h2>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedPlanId}
            onChange={(e) => setSelectedPlanId(Number(e.target.value))}
            className="px-3 py-2 text-xs border border-slate-300 rounded-xl bg-white"
          >
            <option value={0}>Default Paid Plan</option>
            {plans
              .filter((p) => p.price_inr > 0)
              .map((p) => (
                <option key={p.id} value={p.id}>
                  Grant: {p.name} (₹{p.price_inr})
                </option>
              ))}
          </select>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {(['all', 'premium', 'free', 'expired', 'blocked'] as const).map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            className={`px-3 py-1.5 text-xs font-bold rounded-xl capitalize ${
              filter === f ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-700'
            }`}
          >
            {f}
          </button>
        ))}
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search name, email, or UID..."
            className="w-full pl-9 pr-3 py-1.5 text-xs border border-slate-300 rounded-xl bg-white"
          />
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
              <th className="p-3">User</th>
              <th className="p-3">Plan & Expiry</th>
              <th className="p-3">Account</th>
              <th className="p-3">AI Today</th>
              <th className="p-3">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {users.length === 0 ? (
              <tr>
                <td colSpan={5} className="p-6 text-center text-slate-500">
                  No users found for this filter.
                </td>
              </tr>
            ) : (
              users.map((u) => (
                <tr key={u.uid}>
                  <td className="p-3">
                    <p className="font-bold text-slate-900">{u.full_name}</p>
                    <p className="text-slate-500">{u.email}</p>
                    <p className="text-[10px] font-mono text-slate-400">{u.uid.slice(0, 14)}...</p>
                  </td>
                  <td className="p-3">
                    <p className="font-bold text-slate-900">{u.subscription_plan_name}</p>
                    <p className="text-slate-500 capitalize">
                      {u.subscription_status}
                      {u.subscription_expires_at ? ` · ${u.subscription_expires_at.slice(0, 10)}` : ''}
                    </p>
                  </td>
                  <td className="p-3 font-bold capitalize">{u.account_status}</td>
                  <td className="p-3 tabular-nums">{u.ai_requests_today}</td>
                  <td className="p-3">
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => runAction(u.uid, 'assign_plan')}
                        className="px-2 py-1 text-[11px] font-bold bg-emerald-600 text-white rounded-lg hover:bg-emerald-700"
                      >
                        Grant Premium
                      </button>
                      <button
                        type="button"
                        onClick={() => runAction(u.uid, 'extend', { durationDays: 30 })}
                        className="px-2 py-1 text-[11px] font-bold bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                      >
                        +30d
                      </button>
                      <button
                        type="button"
                        onClick={() => runAction(u.uid, 'revoke_premium')}
                        className="px-2 py-1 text-[11px] font-bold bg-amber-100 text-amber-900 rounded-lg hover:bg-amber-200"
                      >
                        Revoke Plan
                      </button>
                      <button
                        type="button"
                        onClick={() => runAction(u.uid, u.account_status === 'blocked' ? 'activate' : 'block')}
                        className="px-2 py-1 text-[11px] font-bold bg-slate-200 text-slate-800 rounded-lg hover:bg-slate-300"
                      >
                        {u.account_status === 'blocked' ? 'Unblock' : 'Block'}
                      </button>
                      <button
                        type="button"
                        onClick={() => runAction(u.uid, 'revoke_sessions')}
                        className="px-2 py-1 text-[11px] font-bold bg-slate-100 text-slate-700 rounded-lg hover:bg-slate-200"
                      >
                        End Sessions
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteUid(u.uid)}
                        className="px-2 py-1 text-[11px] font-bold bg-rose-100 text-rose-700 rounded-lg hover:bg-rose-200"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {confirmDeleteUid && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 space-y-4 shadow-xl">
            <h3 className="font-display text-lg font-extrabold text-slate-950 flex items-center gap-2">
              <ShieldAlert className="w-5 h-5 text-rose-600" />
              Confirm User Deletion
            </h3>
            <p className="text-xs text-slate-600">
              This will permanently remove the user record and session history from the database. Are you sure?
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteUid(null)}
                className="px-4 py-2 text-xs font-bold bg-slate-100 rounded-xl"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => runAction(confirmDeleteUid, 'delete_user')}
                className="px-4 py-2 text-xs font-bold bg-rose-600 text-white rounded-xl"
              >
                Delete Permanently
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function AdminSessionsPanel({
  adminFetch,
  onToast,
}: {
  adminFetch: AdminFetchFn;
  onToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}) {
  const [sessions, setSessions] = useState<UserSessionItem[]>([]);
  const [range, setRange] = useState('all');
  const [status, setStatus] = useState('all');
  const [plan, setPlan] = useState('all');
  const [q, setQ] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  const load = useCallback(async () => {
    const params = new URLSearchParams();
    if (range !== 'all') params.set('range', range);
    if (status !== 'all') params.set('status', status);
    if (plan !== 'all') params.set('plan', plan);
    if (q.trim()) params.set('q', q.trim());
    if (range === 'custom' && from && to) {
      params.set('from', from);
      params.set('to', to);
    }
    const res = await adminFetch(`/api/admin/sessions?${params.toString()}`);
    if (res.ok) {
      const d = await res.json();
      setSessions(d.sessions || []);
    }
  }, [adminFetch, range, status, plan, q, from, to]);

  useEffect(() => {
    load();
  }, [load]);

  const exportCsv = async () => {
    const res = await adminFetch('/api/admin/sessions/export.csv');
    if (!res.ok) {
      onToast('Could not export CSV.', 'error');
      return;
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'user_login_logout_history.csv';
    a.click();
    URL.revokeObjectURL(url);
    onToast('Exported login/logout activity CSV.', 'success');
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-display text-xl font-extrabold text-slate-950">
            User Login, Logout & Active Sessions ({sessions.length})
          </h2>
          <p className="text-xs text-slate-600">
            Tracks exact login date, time, day of week, explicit logout time, duration, and interrupted sessions.
          </p>
        </div>
        <button
          type="button"
          onClick={exportCsv}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold bg-slate-900 text-white rounded-xl hover:bg-slate-800"
        >
          <Download className="w-4 h-4" />
          Export CSV
        </button>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <select value={range} onChange={(e) => setRange(e.target.value)} className="px-3 py-2 text-xs border border-slate-300 rounded-xl">
          <option value="all">All Dates</option>
          <option value="today">Today</option>
          <option value="yesterday">Yesterday</option>
          <option value="7d">Last 7 Days</option>
          <option value="30d">Last 30 Days</option>
          <option value="custom">Custom Range</option>
        </select>
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="px-3 py-2 text-xs border border-slate-300 rounded-xl">
          <option value="all">All Session Statuses</option>
          <option value="active">Active Now</option>
          <option value="logged_out">Logged Out</option>
          <option value="interrupted">Interrupted</option>
          <option value="expired">Expired</option>
        </select>
        <select value={plan} onChange={(e) => setPlan(e.target.value)} className="px-3 py-2 text-xs border border-slate-300 rounded-xl">
          <option value="all">All Plans</option>
          <option value="free">Free Plan</option>
          <option value="premium">Premium Plans</option>
        </select>
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search user name or email..."
          className="px-3 py-2 text-xs border border-slate-300 rounded-xl lg:col-span-2"
        />
        {range === 'custom' && (
          <>
            <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="px-3 py-2 text-xs border border-slate-300 rounded-xl" />
            <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="px-3 py-2 text-xs border border-slate-300 rounded-xl" />
          </>
        )}
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
              <th className="p-3">User</th>
              <th className="p-3">Login Date & Day</th>
              <th className="p-3">Login Time</th>
              <th className="p-3">Logout Date & Time</th>
              <th className="p-3">Duration</th>
              <th className="p-3">Plan</th>
              <th className="p-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {sessions.length === 0 ? (
              <tr>
                <td colSpan={7} className="p-6 text-center text-slate-500">
                  No session records match your filters.
                </td>
              </tr>
            ) : (
              sessions.map((s) => (
                <tr key={s.id}>
                  <td className="p-3">
                    <p className="font-bold text-slate-900">{s.full_name}</p>
                    <p className="text-slate-500">{s.email}</p>
                  </td>
                  <td className="p-3 tabular-nums">
                    {s.login_date} · <span className="text-slate-500">{s.day_of_week}</span>
                  </td>
                  <td className="p-3 tabular-nums">{s.login_time}</td>
                  <td className="p-3 tabular-nums">
                    {s.logout_time ? `${s.logout_date} ${s.logout_time}` : '—'}
                  </td>
                  <td className="p-3 tabular-nums">{formatDuration(s.duration_seconds)}</td>
                  <td className="p-3">{s.subscription_plan}</td>
                  <td className="p-3 font-bold capitalize">{s.status}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AdminPaymentsPanel({
  adminFetch,
  onToast,
}: {
  adminFetch: AdminFetchFn;
  onToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}) {
  const [payments, setPayments] = useState<PaymentRequestItem[]>([]);
  const [statusFilter, setStatusFilter] = useState<'pending' | 'approved' | 'rejected' | 'all'>('pending');
  const [notesById, setNotesById] = useState<Record<number, string>>({});
  const [previewImg, setPreviewImg] = useState<string>('');

  const load = useCallback(async () => {
    const res = await adminFetch(`/api/admin/payments?status=${statusFilter}`);
    if (res.ok) {
      const d = await res.json();
      setPayments(d.payments || []);
    }
  }, [adminFetch, statusFilter]);

  useEffect(() => {
    load();
  }, [load]);

  const decide = async (id: number, decision: 'approved' | 'rejected') => {
    const res = await adminFetch(`/api/admin/payments/${id}/decision`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ decision, adminNote: notesById[id] || '' }),
    });
    const d = await res.json();
    if (!res.ok) {
      onToast(d.error || 'Could not update payment.', 'error');
    } else {
      onToast(
        decision === 'approved'
          ? 'Payment approved and user Premium membership activated!'
          : 'Payment request rejected and user notified.',
        decision === 'approved' ? 'success' : 'info'
      );
      load();
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-xl font-extrabold text-slate-950 flex items-center gap-2">
          <CreditCard className="w-5 h-5 text-emerald-600" />
          Manual UPI Payment Verification ({payments.length})
        </h2>
        <div className="flex gap-2">
          {(['pending', 'approved', 'rejected', 'all'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 text-xs font-bold rounded-xl capitalize ${
                statusFilter === st ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-700'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-3">
        {payments.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-sm text-slate-500">
            No {statusFilter} UPI payment requests found.
          </div>
        ) : (
          payments.map((p) => (
            <div key={p.id} className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col lg:flex-row gap-4 justify-between">
              <div className="space-y-1.5 text-xs">
                <p className="font-bold text-sm text-slate-950">
                  {p.user_name} <span className="text-slate-500 font-normal">({p.user_email})</span>
                </p>
                <p>
                  Plan: <strong>{p.plan_name}</strong> · Amount: <strong className="tabular-nums text-emerald-700">₹{p.amount_inr}</strong> · App: {p.upi_app_used}
                </p>
                <p>
                  UTR Number: <code className="px-2 py-0.5 bg-slate-100 rounded font-mono font-bold">{p.utr_number}</code> · Submitted:{' '}
                  <span className="tabular-nums">{p.created_at.slice(0, 16).replace('T', ' ')}</span>
                </p>
                <p className="capitalize">
                  Status: <strong>{p.status}</strong>
                  {p.reviewed_by ? ` · Reviewed by ${p.reviewed_by}` : ''}
                </p>
                {p.screenshot_data_url && (
                  <button
                    type="button"
                    onClick={() => setPreviewImg(p.screenshot_data_url)}
                    className="inline-flex items-center gap-1.5 mt-1 px-3 py-1.5 text-xs font-bold text-blue-700 bg-blue-50 rounded-lg hover:bg-blue-100"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    Inspect Payment Screenshot
                  </button>
                )}
              </div>

              <div className="flex flex-col justify-between gap-2 min-w-[260px]">
                <input
                  value={notesById[p.id] ?? p.admin_note ?? ''}
                  onChange={(e) => setNotesById((prev) => ({ ...prev, [p.id]: e.target.value }))}
                  placeholder="Optional Admin verification note..."
                  className="px-3 py-2 text-xs border border-slate-300 rounded-xl"
                />
                {p.status === 'pending' && (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => decide(p.id, 'approved')}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 text-xs font-bold bg-emerald-600 text-white rounded-xl hover:bg-emerald-700"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      Approve & Activate
                    </button>
                    <button
                      type="button"
                      onClick={() => decide(p.id, 'rejected')}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 text-xs font-bold bg-rose-600 text-white rounded-xl hover:bg-rose-700"
                    >
                      <XCircle className="w-4 h-4" />
                      Reject
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {previewImg && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 flex items-center justify-center p-4" onClick={() => setPreviewImg('')}>
          <div className="bg-white rounded-2xl p-4 max-w-2xl w-full space-y-3" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <p className="font-display font-bold text-slate-950">Uploaded UPI Payment Proof</p>
              <button type="button" onClick={() => setPreviewImg('')} className="p-1.5 rounded-lg hover:bg-slate-100">
                <X className="w-4 h-4" />
              </button>
            </div>
            <img src={previewImg} alt="UPI screenshot proof" className="max-h-[70vh] mx-auto rounded-xl object-contain" />
          </div>
        </div>
      )}
    </div>
  );
}

export function AdminPlansPanel({
  adminFetch,
  onToast,
  onRefreshPublic,
}: {
  adminFetch: AdminFetchFn;
  onToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
  onRefreshPublic: () => Promise<void>;
}) {
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [form, setForm] = useState({
    id: 0,
    name: '',
    description: '',
    price_inr: 99,
    duration_days: 30,
    billing_cycle: 'monthly',
    ai_daily_limit: 100,
    pdf_daily_limit: 100,
    image_daily_limit: 100,
    max_file_size_mb: 50,
    premium_tools_access: true,
    ad_free: true,
    is_active: true,
    featuresText: 'Priority AI Creator\nAd-Free Experience\nHigher File Limits',
  });

  const load = useCallback(async () => {
    const res = await adminFetch('/api/admin/plans');
    if (res.ok) {
      const d = await res.json();
      setPlans(d.plans || []);
    }
  }, [adminFetch]);

  useEffect(() => {
    load();
  }, [load]);

  const savePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await adminFetch('/api/admin/plans', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...form,
        id: form.id || undefined,
        features: form.featuresText
          .split('\n')
          .map((x) => x.trim())
          .filter(Boolean),
      }),
    });
    if (res.ok) {
      onToast('Subscription plan saved.', 'success');
      setForm({
        id: 0,
        name: '',
        description: '',
        price_inr: 99,
        duration_days: 30,
        billing_cycle: 'monthly',
        ai_daily_limit: 100,
        pdf_daily_limit: 100,
        image_daily_limit: 100,
        max_file_size_mb: 50,
        premium_tools_access: true,
        ad_free: true,
        is_active: true,
        featuresText: '',
      });
      load();
      onRefreshPublic();
    }
  };

  const deletePlan = async (id: number) => {
    await adminFetch(`/api/admin/plans/${id}`, { method: 'DELETE' });
    onToast('Plan deleted.', 'info');
    load();
    onRefreshPublic();
  };

  return (
    <div className="space-y-6">
      <h2 className="font-display text-xl font-extrabold text-slate-950 flex items-center gap-2">
        <Crown className="w-5 h-5 text-amber-500" />
        Subscription Plans Management
      </h2>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {plans.map((p) => (
          <div key={p.id} className="bg-white border border-slate-200 rounded-2xl p-4 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <strong className="text-sm text-slate-950">{p.name}</strong>
              <span className="font-bold tabular-nums text-emerald-700">₹{p.price_inr}</span>
            </div>
            <p className="text-slate-600">{p.description}</p>
            <p className="text-slate-500 tabular-nums">
              {p.duration_days}d · AI {p.ai_daily_limit}/d · {p.max_file_size_mb}MB
            </p>
            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  let feats = '';
                  try {
                    feats = (JSON.parse(p.features_json || '[]') as string[]).join('\n');
                  } catch {
                    feats = '';
                  }
                  setForm({
                    id: p.id,
                    name: p.name,
                    description: p.description,
                    price_inr: p.price_inr,
                    duration_days: p.duration_days,
                    billing_cycle: p.billing_cycle,
                    ai_daily_limit: p.ai_daily_limit,
                    pdf_daily_limit: p.pdf_daily_limit,
                    image_daily_limit: p.image_daily_limit,
                    max_file_size_mb: p.max_file_size_mb,
                    premium_tools_access: p.premium_tools_access === 1,
                    ad_free: p.ad_free === 1,
                    is_active: p.is_active === 1,
                    featuresText: feats,
                  });
                }}
                className="px-3 py-1 bg-slate-100 rounded-lg font-bold"
              >
                Edit
              </button>
              {p.slug !== 'free' && (
                <button
                  type="button"
                  onClick={() => deletePlan(p.id)}
                  className="px-3 py-1 bg-rose-50 text-rose-700 rounded-lg font-bold inline-flex items-center gap-1"
                >
                  <Trash2 className="w-3 h-3" />
                  Delete
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      <form onSubmit={savePlan} className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
        <h3 className="font-display text-base font-extrabold text-slate-950 flex items-center gap-1.5">
          <Plus className="w-4 h-4" />
          {form.id ? 'Edit Subscription Plan' : 'Create New Plan'}
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <input
            required
            placeholder="Plan Name"
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            className="px-3 py-2 border border-slate-300 rounded-xl"
          />
          <input
            type="number"
            min={0}
            placeholder="Price INR"
            value={form.price_inr}
            onChange={(e) => setForm((f) => ({ ...f, price_inr: Number(e.target.value) }))}
            className="px-3 py-2 border border-slate-300 rounded-xl"
          />
          <input
            type="number"
            min={1}
            placeholder="Duration Days"
            value={form.duration_days}
            onChange={(e) => setForm((f) => ({ ...f, duration_days: Number(e.target.value) }))}
            className="px-3 py-2 border border-slate-300 rounded-xl"
          />
          <input
            placeholder="Short Description"
            value={form.description}
            onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            className="px-3 py-2 border border-slate-300 rounded-xl sm:col-span-2"
          />
          <input
            type="number"
            placeholder="AI Daily Limit"
            value={form.ai_daily_limit}
            onChange={(e) => setForm((f) => ({ ...f, ai_daily_limit: Number(e.target.value) }))}
            className="px-3 py-2 border border-slate-300 rounded-xl"
          />
        </div>
        <textarea
          rows={3}
          placeholder="Features (one per line)"
          value={form.featuresText}
          onChange={(e) => setForm((f) => ({ ...f, featuresText: e.target.value }))}
          className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl"
        />
        <div className="flex flex-wrap items-center gap-4 text-xs">
          <label className="inline-flex items-center gap-1.5">
            <input
              type="checkbox"
              checked={form.premium_tools_access}
              onChange={(e) => setForm((f) => ({ ...f, premium_tools_access: e.target.checked }))}
            />
            Unlock Premium Tools
          </label>
          <label className="inline-flex items-center gap-1.5">
            <input
              type="checkbox"
              checked={form.ad_free}
              onChange={(e) => setForm((f) => ({ ...f, ad_free: e.target.checked }))}
            />
            Ad-Free Experience
          </label>
          <label className="inline-flex items-center gap-1.5">
            <input
              type="checkbox"
              checked={form.is_active}
              onChange={(e) => setForm((f) => ({ ...f, is_active: e.target.checked }))}
            />
            Active on Pricing Page
          </label>
        </div>
        <button type="submit" className="px-5 py-2.5 text-xs font-bold bg-blue-600 text-white rounded-xl hover:bg-blue-700">
          Save Plan
        </button>
      </form>
    </div>
  );
}
