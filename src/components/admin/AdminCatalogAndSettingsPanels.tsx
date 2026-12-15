import React, { useCallback, useEffect, useState } from 'react';
import {
  Bell,
  BookOpen,
  Download,
  Eye,
  EyeOff,
  FileText,
  Globe,
  KeyRound,
  Mail,
  Plus,
  RefreshCw,
  Save,
  Settings,
  Shield,
  Trash2,
  Upload,
  Wrench,
} from 'lucide-react';
import type {
  BlogPostItem,
  CategoryItem,
  ExternalLinkItem,
  OfficialItem,
  PageContent,
  ToolItem,
} from '../../types/app';
import type { AdminFetchFn } from './AdminCorePanels';
import { getPasswordStrength } from './AdminAuthGate';

export function AdminToolsAndCategoriesPanel({
  adminFetch,
  initialCategory = 'all',
  onToast,
  onRefreshPublic,
}: {
  adminFetch: AdminFetchFn;
  initialCategory?: string;
  onToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
  onRefreshPublic: () => Promise<void>;
}) {
  const [tools, setTools] = useState<ToolItem[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [catFilter, setCatFilter] = useState(initialCategory);
  const [search, setSearch] = useState('');
  const [form, setForm] = useState({
    slug: '',
    name: '',
    category_slug: 'pdf-tools',
    short_desc: '',
    status: 'active',
    is_premium: false,
    external_url: '',
    external_label: '',
    daily_limit: 25,
    max_file_mb: 25,
    is_popular: false,
    is_trending: false,
  });

  useEffect(() => {
    setCatFilter(initialCategory);
  }, [initialCategory]);

  const load = useCallback(async () => {
    const res = await adminFetch('/api/admin/tools');
    if (res.ok) {
      const d = await res.json();
      setTools(d.tools || []);
      setCategories(d.categories || []);
    }
  }, [adminFetch]);

  useEffect(() => {
    load();
  }, [load]);

  const filteredTools = tools.filter((t) => {
    if (catFilter !== 'all' && t.category_slug !== catFilter) return false;
    if (search.trim() && !`${t.name} ${t.slug} ${t.short_desc}`.toLowerCase().includes(search.toLowerCase())) {
      return false;
    }
    return true;
  });

  const saveTool = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await adminFetch('/api/admin/tools', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    });
    const d = await res.json();
    if (!res.ok) {
      onToast(d.error || 'Could not save tool.', 'error');
    } else {
      onToast('Tool saved successfully.', 'success');
      setForm({
        slug: '',
        name: '',
        category_slug: 'pdf-tools',
        short_desc: '',
        status: 'active',
        is_premium: false,
        external_url: '',
        external_label: '',
        daily_limit: 25,
        max_file_mb: 25,
        is_popular: false,
        is_trending: false,
      });
      load();
      onRefreshPublic();
    }
  };

  const quickUpdateTool = async (t: ToolItem, patch: Partial<ToolItem>) => {
    await adminFetch('/api/admin/tools', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...t, ...patch }),
    });
    load();
    onRefreshPublic();
  };

  const toggleCategory = async (c: CategoryItem) => {
    await adminFetch('/api/admin/categories', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...c, is_enabled: c.is_enabled === 1 ? 0 : 1 }),
    });
    onToast(`Category ${c.name} updated.`, 'success');
    load();
    onRefreshPublic();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-xl font-extrabold text-slate-950 flex items-center gap-2">
          <Wrench className="w-5 h-5 text-blue-600" />
          Tools & 10 Categories Manager ({filteredTools.length})
        </h2>
      </div>

      {/* Categories Toggle Strip */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-2">
        <p className="text-xs font-bold text-slate-700">Enable / Disable Categories or Filter Tools by Category:</p>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setCatFilter('all')}
            className={`px-3 py-1.5 text-xs font-bold rounded-xl ${
              catFilter === 'all' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700'
            }`}
          >
            All Categories
          </button>
          {categories.map((c) => (
            <div key={c.slug} className="inline-flex items-center bg-slate-50 border border-slate-200 rounded-xl overflow-hidden">
              <button
                type="button"
                onClick={() => setCatFilter(c.slug)}
                className={`px-2.5 py-1.5 text-xs font-semibold ${
                  catFilter === c.slug ? 'bg-blue-600 text-white' : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                {c.name}
              </button>
              <button
                type="button"
                onClick={() => toggleCategory(c)}
                className={`px-2 py-1.5 text-[10px] font-bold border-l border-slate-200 ${
                  c.is_enabled === 1 ? 'text-emerald-700 bg-emerald-50' : 'text-rose-700 bg-rose-50'
                }`}
              >
                {c.is_enabled === 1 ? 'ON' : 'OFF'}
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Add / Edit Tool Form */}
      <form onSubmit={saveTool} className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
        <h3 className="font-display text-sm font-extrabold text-slate-950 flex items-center gap-1.5">
          <Plus className="w-4 h-4" />
          Add or Edit Tool
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <input
            required
            placeholder="Tool Name"
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            className="px-3 py-2 border border-slate-300 rounded-xl"
          />
          <input
            placeholder="Slug (auto if blank)"
            value={form.slug}
            onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value }))}
            className="px-3 py-2 border border-slate-300 rounded-xl font-mono"
          />
          <select
            value={form.category_slug}
            onChange={(e) => setForm((f) => ({ ...f, category_slug: e.target.value }))}
            className="px-3 py-2 border border-slate-300 rounded-xl bg-white"
          >
            {categories.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>
          <input
            placeholder="Short description"
            value={form.short_desc}
            onChange={(e) => setForm((f) => ({ ...f, short_desc: e.target.value }))}
            className="px-3 py-2 border border-slate-300 rounded-xl sm:col-span-2"
          />
          <select
            value={form.status}
            onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}
            className="px-3 py-2 border border-slate-300 rounded-xl bg-white"
          >
            <option value="active">Active</option>
            <option value="external_redirect">External Redirect</option>
            <option value="service_not_connected">Service Not Connected</option>
            <option value="maintenance">Maintenance</option>
            <option value="inactive">Inactive (Hidden)</option>
          </select>
          <input
            placeholder="Optional External Redirect URL (https://...)"
            value={form.external_url}
            onChange={(e) => setForm((f) => ({ ...f, external_url: e.target.value }))}
            className="px-3 py-2 border border-slate-300 rounded-xl sm:col-span-2"
          />
          <input
            placeholder="External Button Label"
            value={form.external_label}
            onChange={(e) => setForm((f) => ({ ...f, external_label: e.target.value }))}
            className="px-3 py-2 border border-slate-300 rounded-xl"
          />
        </div>
        <div className="flex flex-wrap items-center gap-4 text-xs">
          <label className="inline-flex items-center gap-1.5">
            <input type="checkbox" checked={form.is_premium} onChange={(e) => setForm((f) => ({ ...f, is_premium: e.target.checked }))} />
            Premium Only
          </label>
          <label className="inline-flex items-center gap-1.5">
            <input type="checkbox" checked={form.is_popular} onChange={(e) => setForm((f) => ({ ...f, is_popular: e.target.checked }))} />
            Popular
          </label>
          <label className="inline-flex items-center gap-1.5">
            <input type="checkbox" checked={form.is_trending} onChange={(e) => setForm((f) => ({ ...f, is_trending: e.target.checked }))} />
            Trending
          </label>
          <button type="submit" className="ml-auto px-5 py-2 font-bold bg-blue-600 text-white rounded-xl hover:bg-blue-700">
            Save Tool
          </button>
        </div>
      </form>

      {/* Tool List Table */}
      <div className="space-y-2">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search tools in current list..."
          className="w-full sm:w-80 px-3.5 py-2 text-xs border border-slate-300 rounded-xl bg-white"
        />
        <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <th className="p-3">Tool</th>
                <th className="p-3">Category</th>
                <th className="p-3">Tier</th>
                <th className="p-3">Status</th>
                <th className="p-3">Uses</th>
                <th className="p-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredTools.slice(0, 120).map((t) => (
                <tr key={t.slug}>
                  <td className="p-3">
                    <p className="font-bold text-slate-900">{t.name}</p>
                    <p className="text-[11px] text-slate-500 font-mono">{t.slug}</p>
                  </td>
                  <td className="p-3">{t.category_slug}</td>
                  <td className="p-3">
                    <button
                      type="button"
                      onClick={() => quickUpdateTool(t, { is_premium: t.is_premium === 1 ? 0 : 1 })}
                      className={`px-2 py-1 rounded-lg font-bold text-[11px] ${
                        t.is_premium === 1 ? 'bg-amber-100 text-amber-900' : 'bg-emerald-100 text-emerald-900'
                      }`}
                    >
                      {t.is_premium === 1 ? 'Premium' : 'Free'}
                    </button>
                  </td>
                  <td className="p-3">
                    <select
                      value={t.status}
                      onChange={(e) => quickUpdateTool(t, { status: e.target.value as ToolItem['status'] })}
                      className="px-2 py-1 border border-slate-200 rounded-lg text-[11px] bg-white"
                    >
                      <option value="active">Active</option>
                      <option value="external_redirect">External Redirect</option>
                      <option value="service_not_connected">Not Connected</option>
                      <option value="maintenance">Maintenance</option>
                      <option value="inactive">Hidden</option>
                    </select>
                  </td>
                  <td className="p-3 tabular-nums">{t.usage_count}</td>
                  <td className="p-3 flex gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setForm({
                          slug: t.slug,
                          name: t.name,
                          category_slug: t.category_slug,
                          short_desc: t.short_desc,
                          status: t.status,
                          is_premium: t.is_premium === 1,
                          external_url: t.external_url || '',
                          external_label: t.external_label || '',
                          daily_limit: t.daily_limit,
                          max_file_mb: t.max_file_mb,
                          is_popular: t.is_popular === 1,
                          is_trending: t.is_trending === 1,
                        })
                      }
                      className="px-2.5 py-1 bg-slate-100 rounded-lg font-bold"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await adminFetch(`/api/admin/tools/${encodeURIComponent(t.slug)}`, { method: 'DELETE' });
                        onToast(`Deleted ${t.name}`, 'info');
                        load();
                        onRefreshPublic();
                      }}
                      className="px-2.5 py-1 bg-rose-50 text-rose-700 rounded-lg font-bold"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function AdminOfficialNotificationsPanel({
  adminFetch,
  onToast,
  onRefreshPublic,
}: {
  adminFetch: AdminFetchFn;
  onToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
  onRefreshPublic: () => Promise<void>;
}) {
  const [items, setItems] = useState<OfficialItem[]>([]);
  const [sources, setSources] = useState<Array<{ id: number; name: string; feed_url: string; category: string; is_enabled: number; last_checked_at: string }>>([]);
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending_verification' | 'published' | 'rejected'>('all');
  const [syncing, setSyncing] = useState(false);
  const [newItem, setNewItem] = useState({
    item_type: 'scheme',
    category: 'Central Schemes',
    title: '',
    department: '',
    state_region: 'All India',
    overview: '',
    official_url: '',
    apply_url: '',
    last_date: '',
    status: 'published',
  });
  const [newSource, setNewSource] = useState({ name: '', feed_url: '', category: 'Government Jobs', department: '' });

  const load = useCallback(async () => {
    const res = await adminFetch('/api/admin/official');
    if (res.ok) {
      const d = await res.json();
      setItems(d.items || []);
      setSources(d.sources || []);
    }
  }, [adminFetch]);

  useEffect(() => {
    load();
  }, [load]);

  const runLiveSync = async () => {
    setSyncing(true);
    try {
      const res = await adminFetch('/api/admin/notifications/sync', { method: 'POST' });
      const d = await res.json();
      onToast(
        `Checked ${d.checkedSources ?? 0} official RSS feeds. Added ${d.addedPending ?? 0} pending updates (${d.duplicatesSkipped ?? 0} duplicates skipped).`,
        'success'
      );
      load();
    } finally {
      setSyncing(false);
    }
  };

  const updateItemStatus = async (item: OfficialItem, nextStatus: OfficialItem['status'], isPinned = item.is_pinned) => {
    await adminFetch('/api/admin/official', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...item, status: nextStatus, is_pinned: isPinned }),
    });
    onToast(`Updated "${item.title}" -> ${nextStatus}`, 'success');
    load();
    onRefreshPublic();
  };

  const addItem = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await adminFetch('/api/admin/official', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newItem),
    });
    const d = await res.json();
    if (!res.ok) onToast(d.error || 'Failed to add official item.', 'error');
    else {
      onToast('Official scheme/job/scholarship added.', 'success');
      setNewItem({
        item_type: 'scheme',
        category: 'Central Schemes',
        title: '',
        department: '',
        state_region: 'All India',
        overview: '',
        official_url: '',
        apply_url: '',
        last_date: '',
        status: 'published',
      });
      load();
      onRefreshPublic();
    }
  };

  const addSource = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await adminFetch('/api/admin/notification-sources', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newSource),
    });
    const d = await res.json();
    if (!res.ok) onToast(d.error || 'Could not add RSS source.', 'error');
    else {
      onToast('Verified official RSS source saved.', 'success');
      setNewSource({ name: '', feed_url: '', category: 'Government Jobs', department: '' });
      load();
    }
  };

  const visible = items.filter((i) => statusFilter === 'all' || i.status === statusFilter);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-extrabold text-slate-950 flex items-center gap-2">
            <Bell className="w-5 h-5 text-blue-600" />
            Govt Schemes, Jobs, Scholarships & Official RSS Monitor
          </h2>
          <p className="text-xs text-slate-600">
            Auto-collected updates enter as Pending Verification and only publish after Admin approval.
          </p>
        </div>
        <button
          type="button"
          disabled={syncing}
          onClick={runLiveSync}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold bg-blue-600 text-white rounded-xl hover:bg-blue-700 disabled:opacity-60"
        >
          <RefreshCw className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} />
          {syncing ? 'Checking Official RSS Feeds...' : 'Sync Official Govt Feeds Now'}
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        {(['all', 'pending_verification', 'published', 'rejected'] as const).map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setStatusFilter(f)}
            className={`px-3 py-1.5 text-xs font-bold rounded-xl capitalize ${
              statusFilter === f ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-700'
            }`}
          >
            {f.replace('_', ' ')} ({items.filter((i) => f === 'all' || i.status === f).length})
          </button>
        ))}
      </div>

      <div className="space-y-2.5">
        {visible.slice(0, 60).map((item) => (
          <div key={item.id} className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col lg:flex-row justify-between gap-3 text-xs">
            <div className="space-y-1">
              <p className="font-bold text-slate-950 text-sm">
                {item.title} {item.is_pinned === 1 ? '📌' : ''}
              </p>
              <p className="text-slate-600">
                <span className="uppercase font-semibold">{item.item_type}</span> · {item.department} · {item.state_region} · Status:{' '}
                <strong className="capitalize">{item.status.replace('_', ' ')}</strong>
              </p>
              <a
                href={item.official_url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-600 hover:underline break-all"
              >
                {item.official_url}
              </a>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
              {item.status !== 'published' && (
                <button
                  type="button"
                  onClick={() => updateItemStatus(item, 'published')}
                  className="px-3 py-1.5 bg-emerald-600 text-white font-bold rounded-lg"
                >
                  Approve & Publish
                </button>
              )}
              <button
                type="button"
                onClick={() => updateItemStatus(item, item.status, item.is_pinned === 1 ? 0 : 1)}
                className="px-3 py-1.5 bg-amber-100 text-amber-900 font-bold rounded-lg"
              >
                {item.is_pinned === 1 ? 'Unpin' : 'Pin'}
              </button>
              {item.status !== 'rejected' && (
                <button
                  type="button"
                  onClick={() => updateItemStatus(item, 'rejected')}
                  className="px-3 py-1.5 bg-slate-100 text-slate-700 font-bold rounded-lg"
                >
                  Reject
                </button>
              )}
              <button
                type="button"
                onClick={async () => {
                  await adminFetch(`/api/admin/official/${item.id}`, { method: 'DELETE' });
                  load();
                  onRefreshPublic();
                }}
                className="px-3 py-1.5 bg-rose-50 text-rose-700 font-bold rounded-lg"
              >
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form onSubmit={addItem} className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3 text-xs">
          <h3 className="font-display text-sm font-extrabold text-slate-950">Add Verified Scheme / Job / Scholarship</h3>
          <div className="grid grid-cols-2 gap-2.5">
            <select
              value={newItem.item_type}
              onChange={(e) => setNewItem((x) => ({ ...x, item_type: e.target.value }))}
              className="px-3 py-2 border border-slate-300 rounded-xl bg-white"
            >
              <option value="scheme">Government Scheme</option>
              <option value="job">Government Job</option>
              <option value="scholarship">Scholarship</option>
              <option value="notification">Official Notice</option>
            </select>
            <input
              placeholder="State / Region"
              value={newItem.state_region}
              onChange={(e) => setNewItem((x) => ({ ...x, state_region: e.target.value }))}
              className="px-3 py-2 border border-slate-300 rounded-xl"
            />
          </div>
          <input
            required
            placeholder="Title"
            value={newItem.title}
            onChange={(e) => setNewItem((x) => ({ ...x, title: e.target.value }))}
            className="w-full px-3 py-2 border border-slate-300 rounded-xl"
          />
          <input
            placeholder="Department / Ministry"
            value={newItem.department}
            onChange={(e) => setNewItem((x) => ({ ...x, department: e.target.value }))}
            className="w-full px-3 py-2 border border-slate-300 rounded-xl"
          />
          <input
            required
            placeholder="Official Website URL (https://...gov.in)"
            value={newItem.official_url}
            onChange={(e) => setNewItem((x) => ({ ...x, official_url: e.target.value }))}
            className="w-full px-3 py-2 border border-slate-300 rounded-xl"
          />
          <textarea
            rows={2}
            placeholder="Overview & Eligibility"
            value={newItem.overview}
            onChange={(e) => setNewItem((x) => ({ ...x, overview: e.target.value }))}
            className="w-full px-3 py-2 border border-slate-300 rounded-xl"
          />
          <button type="submit" className="px-4 py-2 font-bold bg-blue-600 text-white rounded-xl">
            Publish Verified Item
          </button>
        </form>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3 text-xs">
          <h3 className="font-display text-sm font-extrabold text-slate-950">Monitored Official RSS Sources ({sources.length})</h3>
          <div className="space-y-1.5 max-h-40 overflow-y-auto">
            {sources.map((s) => (
              <div key={s.id} className="p-2 bg-slate-50 rounded-lg">
                <p className="font-bold text-slate-900">{s.name}</p>
                <p className="text-[11px] text-slate-500 break-all">{s.feed_url}</p>
              </div>
            ))}
          </div>
          <form onSubmit={addSource} className="space-y-2 pt-2 border-t border-slate-100">
            <input
              required
              placeholder="Official Feed Name (e.g., PIB India)"
              value={newSource.name}
              onChange={(e) => setNewSource((s) => ({ ...s, name: e.target.value }))}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl"
            />
            <input
              required
              placeholder="Official .gov.in / .nic.in RSS URL"
              value={newSource.feed_url}
              onChange={(e) => setNewSource((s) => ({ ...s, feed_url: e.target.value }))}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl"
            />
            <button type="submit" className="px-4 py-2 font-bold bg-slate-900 text-white rounded-xl">
              Add Official RSS Source
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

export function AdminExternalLinksPanel({
  adminFetch,
  onToast,
  onRefreshPublic,
}: {
  adminFetch: AdminFetchFn;
  onToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
  onRefreshPublic: () => Promise<void>;
}) {
  const [links, setLinks] = useState<ExternalLinkItem[]>([]);
  const [form, setForm] = useState({
    title: '',
    category: 'Government Services',
    department: '',
    url: '',
    button_label: 'Visit Official Website',
    link_type: 'official_govt',
  });

  const load = useCallback(async () => {
    const res = await adminFetch('/api/admin/external-links');
    if (res.ok) {
      const d = await res.json();
      setLinks(d.links || []);
    }
  }, [adminFetch]);

  useEffect(() => {
    load();
  }, [load]);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await adminFetch('/api/admin/external-links', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    });
    if (res.ok) {
      onToast('External link saved.', 'success');
      setForm({ title: '', category: 'Government Services', department: '', url: '', button_label: 'Visit Official Website', link_type: 'official_govt' });
      load();
      onRefreshPublic();
    }
  };

  return (
    <div className="space-y-6">
      <h2 className="font-display text-xl font-extrabold text-slate-950 flex items-center gap-2">
        <Globe className="w-5 h-5 text-blue-600" />
        External Redirect Links Manager ({links.length})
      </h2>

      <form onSubmit={save} className="bg-white border border-slate-200 rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
        <input required placeholder="Portal Title" value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} className="px-3 py-2 border border-slate-300 rounded-xl" />
        <input placeholder="Department" value={form.department} onChange={(e) => setForm((f) => ({ ...f, department: e.target.value }))} className="px-3 py-2 border border-slate-300 rounded-xl" />
        <input required placeholder="https://..." value={form.url} onChange={(e) => setForm((f) => ({ ...f, url: e.target.value }))} className="px-3 py-2 border border-slate-300 rounded-xl" />
        <input placeholder="Category" value={form.category} onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))} className="px-3 py-2 border border-slate-300 rounded-xl" />
        <select value={form.link_type} onChange={(e) => setForm((f) => ({ ...f, link_type: e.target.value }))} className="px-3 py-2 border border-slate-300 rounded-xl bg-white">
          <option value="official_govt">Official Govt Portal</option>
          <option value="authorized_third_party">Authorized Third-Party</option>
        </select>
        <button type="submit" className="px-4 py-2 font-bold bg-blue-600 text-white rounded-xl">
          Add Redirect Link
        </button>
      </form>

      <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
              <th className="p-3">Portal</th>
              <th className="p-3">URL</th>
              <th className="p-3">Broken Reports</th>
              <th className="p-3">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {links.map((l) => (
              <tr key={l.id}>
                <td className="p-3">
                  <p className="font-bold text-slate-900">{l.title}</p>
                  <p className="text-slate-500">{l.department} · {l.category}</p>
                </td>
                <td className="p-3 break-all text-blue-600">{l.url}</td>
                <td className="p-3 tabular-nums">{l.broken_reports_count}</td>
                <td className="p-3">
                  <button
                    type="button"
                    onClick={async () => {
                      await adminFetch(`/api/admin/external-links/${l.id}`, { method: 'DELETE' });
                      load();
                      onRefreshPublic();
                    }}
                    className="px-2.5 py-1 bg-rose-50 text-rose-700 font-bold rounded-lg"
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AdminContentCmsPanel({
  adminFetch,
  onToast,
  onRefreshPublic,
}: {
  adminFetch: AdminFetchFn;
  onToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
  onRefreshPublic: () => Promise<void>;
}) {
  const [posts, setPosts] = useState<BlogPostItem[]>([]);
  const [pages, setPages] = useState<PageContent[]>([]);
  const [activePage, setActivePage] = useState<PageContent | null>(null);
  const [blogForm, setBlogForm] = useState({ id: 0, title: '', category: 'Guides', excerpt: '', content: '', status: 'published' });

  const load = useCallback(async () => {
    const [bRes, pRes] = await Promise.all([adminFetch('/api/admin/blog'), adminFetch('/api/admin/pages')]);
    if (bRes.ok) setPosts((await bRes.json()).posts || []);
    if (pRes.ok) {
      const list = (await pRes.json()).pages || [];
      setPages(list);
      if (list.length > 0 && !activePage) setActivePage(list[0]);
    }
  }, [adminFetch, activePage]);

  useEffect(() => {
    load();
  }, [load]);

  const saveBlog = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await adminFetch('/api/admin/blog', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...blogForm, id: blogForm.id || undefined }),
    });
    if (res.ok) {
      onToast('Blog article saved.', 'success');
      setBlogForm({ id: 0, title: '', category: 'Guides', excerpt: '', content: '', status: 'published' });
      load();
      onRefreshPublic();
    }
  };

  const savePage = async () => {
    if (!activePage) return;
    const res = await adminFetch('/api/admin/pages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(activePage),
    });
    if (res.ok) {
      onToast(`Updated page: ${activePage.title}`, 'success');
      load();
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Editable Legal & Policy Pages */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
          <h2 className="font-display text-lg font-extrabold text-slate-950 flex items-center gap-2">
            <FileText className="w-5 h-5 text-blue-600" />
            Editable Legal & Info Pages
          </h2>
          <div className="flex flex-wrap gap-1.5">
            {pages.map((p) => (
              <button
                key={p.slug}
                type="button"
                onClick={() => setActivePage(p)}
                className={`px-2.5 py-1.5 text-xs font-bold rounded-lg ${
                  activePage?.slug === p.slug ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700'
                }`}
              >
                {p.title}
              </button>
            ))}
          </div>
          {activePage && (
            <div className="space-y-3 text-xs">
              <input
                value={activePage.title}
                onChange={(e) => setActivePage({ ...activePage, title: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl font-bold"
              />
              <textarea
                rows={10}
                value={activePage.content}
                onChange={(e) => setActivePage({ ...activePage, content: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl"
              />
              <button
                type="button"
                onClick={savePage}
                className="inline-flex items-center gap-1.5 px-4 py-2 font-bold bg-blue-600 text-white rounded-xl"
              >
                <Save className="w-4 h-4" />
                Save Page Content
              </button>
            </div>
          )}
        </div>

        {/* Blog CMS */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
          <h2 className="font-display text-lg font-extrabold text-slate-950 flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-emerald-600" />
            Blog & Articles CMS ({posts.length})
          </h2>
          <form onSubmit={saveBlog} className="space-y-2.5 text-xs">
            <input required placeholder="Article Title" value={blogForm.title} onChange={(e) => setBlogForm((b) => ({ ...b, title: e.target.value }))} className="w-full px-3 py-2 border border-slate-300 rounded-xl" />
            <input placeholder="Category" value={blogForm.category} onChange={(e) => setBlogForm((b) => ({ ...b, category: e.target.value }))} className="w-full px-3 py-2 border border-slate-300 rounded-xl" />
            <input placeholder="Short Excerpt" value={blogForm.excerpt} onChange={(e) => setBlogForm((b) => ({ ...b, excerpt: e.target.value }))} className="w-full px-3 py-2 border border-slate-300 rounded-xl" />
            <textarea rows={4} placeholder="Full Article Content" value={blogForm.content} onChange={(e) => setBlogForm((b) => ({ ...b, content: e.target.value }))} className="w-full px-3 py-2 border border-slate-300 rounded-xl" />
            <button type="submit" className="px-4 py-2 font-bold bg-emerald-600 text-white rounded-xl">
              {blogForm.id ? 'Update Article' : 'Publish Article'}
            </button>
          </form>
          <div className="space-y-2 pt-3 border-t border-slate-100">
            {posts.map((b) => (
              <div key={b.id} className="flex items-center justify-between gap-2 p-2.5 bg-slate-50 rounded-xl text-xs">
                <span className="font-bold text-slate-900 truncate">{b.title}</span>
                <div className="flex gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setBlogForm({ id: b.id, title: b.title, category: b.category, excerpt: b.excerpt, content: b.content, status: b.status })}
                    className="px-2 py-1 bg-white border border-slate-200 rounded-lg font-bold"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await adminFetch(`/api/admin/blog/${b.id}`, { method: 'DELETE' });
                      load();
                      onRefreshPublic();
                    }}
                    className="px-2 py-1 bg-rose-50 text-rose-700 rounded-lg font-bold"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function AdminSettingsPanel({
  adminFetch,
  onToast,
  onRefreshPublic,
}: {
  adminFetch: AdminFetchFn;
  onToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
  onRefreshPublic: () => Promise<void>;
}) {
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    adminFetch('/api/admin/settings')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.settings) setSettings(d.settings);
      });
  }, [adminFetch]);

  const setVal = (key: string, val: string) => setSettings((prev) => ({ ...prev, [key]: val }));

  const handleQrUpload = (file: File | null) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setVal('upi_qr_data_url', String(reader.result || ''));
    reader.readAsDataURL(file);
  };

  const saveAll = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await adminFetch('/api/admin/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ settings }),
      });
      if (res.ok) {
        onToast('Website settings saved and applied live.', 'success');
        await onRefreshPublic();
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={saveAll} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-xl font-extrabold text-slate-950 flex items-center gap-2">
          <Settings className="w-5 h-5 text-blue-600" />
          Website, Manual UPI, AI, Branding & AdSense Settings
        </h2>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-1.5 px-5 py-2.5 text-xs font-bold bg-blue-600 text-white rounded-xl hover:bg-blue-700"
        >
          <Save className="w-4 h-4" />
          {saving ? 'Saving...' : 'Save All Settings'}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 text-xs">
        {/* Manual UPI Settings */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
          <h3 className="font-display text-sm font-extrabold text-slate-950">Manual UPI Payment Settings</h3>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Official UPI ID</label>
            <input value={settings.upi_id || ''} onChange={(e) => setVal('upi_id', e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-xl font-mono" />
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">UPI Payee Name</label>
            <input value={settings.upi_payee_name || ''} onChange={(e) => setVal('upi_payee_name', e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-xl" />
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">UPI Checkout Instructions</label>
            <textarea rows={2} value={settings.upi_instructions || ''} onChange={(e) => setVal('upi_instructions', e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-xl" />
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Custom UPI QR Code Image (optional — auto-generates if blank)</label>
            <div className="flex items-center gap-3">
              <label className="inline-flex items-center gap-1.5 px-3 py-2 bg-slate-100 rounded-xl font-bold cursor-pointer hover:bg-slate-200">
                <Upload className="w-3.5 h-3.5" />
                Upload QR Image
                <input type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={(e) => handleQrUpload(e.target.files?.[0] || null)} />
              </label>
              {settings.upi_qr_data_url && (
                <button type="button" onClick={() => setVal('upi_qr_data_url', '')} className="text-rose-600 font-bold">
                  Clear Custom QR
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Branding, Support & Footer Credit */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
          <h3 className="font-display text-sm font-extrabold text-slate-950">Branding, Support & Footer Credit</h3>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Website Name</label>
            <input value={settings.site_name || ''} onChange={(e) => setVal('site_name', e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-xl" />
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Support Email</label>
            <input value={settings.support_email || ''} onChange={(e) => setVal('support_email', e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-xl" />
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Footer Developer Credit (Bold Yellow Text)</label>
            <input value={settings.developer_credit || ''} onChange={(e) => setVal('developer_credit', e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-xl font-bold" />
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Footer Copyright Text</label>
            <input value={settings.copyright_text || ''} onChange={(e) => setVal('copyright_text', e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-xl" />
          </div>
        </div>

        {/* AI & API Settings */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
          <h3 className="font-display text-sm font-extrabold text-slate-950">AI API & Usage Limits</h3>
          <label className="inline-flex items-center gap-2 font-semibold">
            <input
              type="checkbox"
              checked={settings.ai_provider_enabled !== 'false'}
              onChange={(e) => setVal('ai_provider_enabled', e.target.checked ? 'true' : 'false')}
            />
            Enable Server-Side Gemini AI Provider
          </label>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">External AI Fallback URL</label>
            <input value={settings.ai_external_fallback_url || ''} onChange={(e) => setVal('ai_external_fallback_url', e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-xl" />
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Default Free AI Daily Limit</label>
            <input type="number" value={settings.ai_daily_free_limit || '15'} onChange={(e) => setVal('ai_daily_free_limit', e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-xl" />
          </div>
        </div>

        {/* AdSense & Ads Control */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
          <h3 className="font-display text-sm font-extrabold text-slate-950">Google AdSense & Ad Slot Controls</h3>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">AdSense Client ID (e.g., ca-pub-...)</label>
            <input value={settings.adsense_client_id || ''} onChange={(e) => setVal('adsense_client_id', e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-xl font-mono" />
          </div>
          <div className="grid grid-cols-2 gap-2">
            {[
              ['ads_enabled', 'Global Ads Enabled'],
              ['ad_slot_header', 'Header Slot'],
              ['ad_slot_homepage', 'Homepage Slot'],
              ['ad_slot_sidebar', 'Sidebar Slot'],
              ['ad_slot_incontent', 'In-Content Slot'],
              ['ad_slot_footer', 'Footer Slot'],
            ].map(([k, label]) => (
              <label key={k} className="inline-flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={settings[k] !== 'false'}
                  onChange={(e) => setVal(k, e.target.checked ? 'true' : 'false')}
                />
                {label}
              </label>
            ))}
          </div>
        </div>
      </div>
    </form>
  );
}

export function AdminMessagesAndSecurityPanel({
  mode,
  adminFetch,
  onToast,
  onNewToken,
}: {
  mode: 'messages' | 'security';
  adminFetch: AdminFetchFn;
  onToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
  onNewToken: (token: string) => void;
}) {
  const [messages, setMessages] = useState<Array<{ id: number; type: string; name: string; email: string; subject: string; message: string; tool_or_url: string; status: string; created_at: string }>>([]);
  const [subscribers, setSubscribers] = useState<Array<{ id: number; email: string; created_at: string }>>([]);
  const [auditLogs, setAuditLogs] = useState<Array<{ id: number; admin_email: string; action: string; target_type: string; target_id: string; details: string; created_at: string }>>([]);
  const [errorLogs, setErrorLogs] = useState<Array<{ id: number; route: string; message: string; created_at: string }>>([]);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showPass, setShowPass] = useState(false);

  const load = useCallback(async () => {
    if (mode === 'messages') {
      const res = await adminFetch('/api/admin/messages');
      if (res.ok) {
        const d = await res.json();
        setMessages(d.messages || []);
        setSubscribers(d.subscribers || []);
      }
    } else {
      const res = await adminFetch('/api/admin/logs');
      if (res.ok) {
        const d = await res.json();
        setAuditLogs(d.auditLogs || []);
        setErrorLogs(d.errorLogs || []);
      }
    }
  }, [adminFetch, mode]);

  useEffect(() => {
    load();
  }, [load]);

  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await adminFetch('/api/admin/change-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ currentPassword, newPassword }),
    });
    const d = await res.json();
    if (!res.ok) {
      onToast(d.error || 'Could not change password.', 'error');
    } else {
      onNewToken(d.token);
      setCurrentPassword('');
      setNewPassword('');
      onToast('Admin password updated! All previous sessions were invalidated.', 'success');
      load();
    }
  };

  const downloadBackup = async () => {
    const res = await adminFetch('/api/admin/backup');
    if (!res.ok) return;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `smart_tools_backup_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onToast('Downloaded full JSON database backup.', 'success');
  };

  if (mode === 'messages') {
    return (
      <div className="space-y-6">
        <h2 className="font-display text-xl font-extrabold text-slate-950 flex items-center gap-2">
          <Mail className="w-5 h-5 text-blue-600" />
          Contact Messages, Feedback, Broken Links & Newsletter ({messages.length})
        </h2>

        <div className="space-y-3">
          {messages.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-6 text-xs text-slate-500">No messages yet.</div>
          ) : (
            messages.map((m) => (
              <div key={m.id} className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col sm:flex-row justify-between gap-3 text-xs">
                <div className="space-y-1">
                  <p className="font-bold text-slate-950">
                    [{m.type}] {m.subject || 'Support Inquiry'} — {m.name} ({m.email})
                  </p>
                  <p className="text-slate-700">{m.message}</p>
                  {m.tool_or_url && <p className="text-blue-600 break-all">Ref: {m.tool_or_url}</p>}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="capitalize font-bold text-slate-600">{m.status}</span>
                  {m.status !== 'resolved' && (
                    <button
                      type="button"
                      onClick={async () => {
                        await adminFetch(`/api/admin/messages/${m.id}/resolve`, { method: 'POST' });
                        load();
                      }}
                      className="px-3 py-1.5 bg-emerald-600 text-white font-bold rounded-lg"
                    >
                      Mark Resolved
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-2 text-xs">
          <h3 className="font-display text-sm font-extrabold text-slate-950">
            Newsletter Subscribers ({subscribers.length})
          </h3>
          <div className="flex flex-wrap gap-2">
            {subscribers.map((s) => (
              <span key={s.id} className="px-2.5 py-1 bg-slate-100 rounded-lg font-mono">
                {s.email}
              </span>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const strength = getPasswordStrength(newPassword);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-xl font-extrabold text-slate-950 flex items-center gap-2">
          <Shield className="w-5 h-5 text-blue-600" />
          Security, Change Password, Audit Logs & Backup
        </h2>
        <button
          type="button"
          onClick={downloadBackup}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold bg-slate-900 text-white rounded-xl hover:bg-slate-800"
        >
          <Download className="w-4 h-4" />
          Download JSON Backup
        </button>
      </div>

      <form onSubmit={changePassword} className="bg-white border border-slate-200 rounded-2xl p-5 max-w-lg space-y-3 text-xs">
        <h3 className="font-display text-sm font-extrabold text-slate-950 flex items-center gap-1.5">
          <KeyRound className="w-4 h-4 text-blue-600" />
          Change Admin Password
        </h3>
        <div className="relative">
          <input
            required
            type={showPass ? 'text' : 'password'}
            placeholder="Current Password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            className="w-full px-3 py-2 border border-slate-300 rounded-xl"
          />
          <button type="button" onClick={() => setShowPass((v) => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">
            {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        </div>
        <input
          required
          type={showPass ? 'text' : 'password'}
          placeholder="New Strong Password (min 8 chars)"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          className="w-full px-3 py-2 border border-slate-300 rounded-xl"
        />
        {newPassword && (
          <div className="space-y-1">
            <div className="h-1.5 bg-slate-200 rounded-full overflow-hidden">
              <div className={`h-full ${strength.color}`} style={{ width: `${(strength.score / 5) * 100}%` }} />
            </div>
            <p className="text-[11px] text-slate-500">Strength: {strength.label}</p>
          </div>
        )}
        <button type="submit" className="px-4 py-2 font-bold bg-blue-600 text-white rounded-xl">
          Update Password & Revoke Old Sessions
        </button>
      </form>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-2 text-xs">
          <h3 className="font-display text-sm font-extrabold text-slate-950">Admin Audit Trail ({auditLogs.length})</h3>
          <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
            {auditLogs.map((l) => (
              <div key={l.id} className="py-2">
                <p className="font-bold text-slate-900">
                  {l.action} <span className="font-normal text-slate-500">by {l.admin_email}</span>
                </p>
                <p className="text-slate-600">{l.details || `${l.target_type} ${l.target_id}`}</p>
                <p className="text-[10px] text-slate-400 tabular-nums">{l.created_at.slice(0, 19).replace('T', ' ')}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-2 text-xs">
          <h3 className="font-display text-sm font-extrabold text-slate-950">System Error Logs ({errorLogs.length})</h3>
          <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
            {errorLogs.length === 0 ? (
              <p className="text-slate-500 py-2">Zero server errors recorded.</p>
            ) : (
              errorLogs.map((e) => (
                <div key={e.id} className="py-2">
                  <p className="font-bold text-rose-700">{e.route}</p>
                  <p className="text-slate-700">{e.message}</p>
                  <p className="text-[10px] text-slate-400 tabular-nums">{e.created_at.slice(0, 19).replace('T', ' ')}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
