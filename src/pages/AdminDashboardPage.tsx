import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Bell,
  BookOpen,
  CreditCard,
  Crown,
  Globe,
  History,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  Search,
  Settings,
  Shield,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { AdminAuthGate, type AdminProfile } from '../components/admin/AdminAuthGate';
import {
  AdminOverviewPanel,
  AdminPaymentsPanel,
  AdminPlansPanel,
  AdminSessionsPanel,
  AdminUsersPanel,
} from '../components/admin/AdminCorePanels';
import {
  AdminContentCmsPanel,
  AdminExternalLinksPanel,
  AdminMessagesAndSecurityPanel,
  AdminOfficialNotificationsPanel,
  AdminSettingsPanel,
  AdminToolsAndCategoriesPanel,
} from '../components/admin/AdminCatalogAndSettingsPanels';

interface AdminNavItem {
  id: string;
  label: string;
  group: string;
  toolCategory?: string;
  icon: React.ComponentType<{ className?: string }>;
}

const ADMIN_NAV_ITEMS: AdminNavItem[] = [
  { id: 'overview', label: 'Dashboard Overview & QA', group: 'Core', icon: LayoutDashboard },
  { id: 'users', label: 'User & Subscription Control', group: 'Users & Revenue', icon: Users },
  { id: 'sessions', label: 'Login, Logout & Active Sessions', group: 'Users & Revenue', icon: History },
  { id: 'payments', label: 'Manual UPI Verification', group: 'Users & Revenue', icon: CreditCard },
  { id: 'plans', label: 'Subscription Plans', group: 'Users & Revenue', icon: Crown },
  { id: 'tools', label: 'All Tools & Categories', group: 'Tools & Hubs', toolCategory: 'all', icon: Wrench },
  { id: 'tools-pdf', label: 'PDF Tools Manager', group: 'Tools & Hubs', toolCategory: 'pdf-tools', icon: Wrench },
  { id: 'tools-ai', label: 'AI Tools & Creator Manager', group: 'Tools & Hubs', toolCategory: 'ai-tools', icon: Wrench },
  { id: 'tools-calc', label: 'Calculators Manager', group: 'Tools & Hubs', toolCategory: 'calculators', icon: Wrench },
  { id: 'tools-resume', label: 'Resume Builder Manager', group: 'Tools & Hubs', toolCategory: 'resume-builder', icon: Wrench },
  { id: 'tools-image', label: 'Image Tools Manager', group: 'Tools & Hubs', toolCategory: 'image-tools', icon: Wrench },
  { id: 'tools-youtube', label: 'YouTube Tools Manager', group: 'Tools & Hubs', toolCategory: 'youtube-tools', icon: Wrench },
  { id: 'tools-edu', label: 'Education Hub Manager', group: 'Tools & Hubs', toolCategory: 'education', icon: Wrench },
  { id: 'tools-travel', label: 'Travel Planner Manager', group: 'Tools & Hubs', toolCategory: 'travel-planner', icon: Wrench },
  { id: 'official', label: 'Schemes, Jobs & RSS Monitor', group: 'Portals & Content', icon: Bell },
  { id: 'external', label: 'External Redirect Links', group: 'Portals & Content', icon: Globe },
  { id: 'content', label: 'Blog CMS & Legal Pages', group: 'Portals & Content', icon: BookOpen },
  { id: 'messages', label: 'Contact, Reports & Newsletter', group: 'System', icon: Mail },
  { id: 'settings', label: 'UPI, AdSense, Branding & AI', group: 'System', icon: Settings },
  { id: 'security', label: 'Password, Audit Logs & Backup', group: 'System', icon: Shield },
];

export function AdminDashboardPage() {
  const { plans, navigate, refreshBootstrap, showToast } = useApp();

  // Strictly kept in React state memory only (NEVER stored in localStorage/sessionStorage)
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [admin, setAdmin] = useState<AdminProfile | null>(null);
  const [statusLoading, setStatusLoading] = useState(true);
  const [requiresInitialSetup, setRequiresInitialSetup] = useState(false);

  const [activeNavId, setActiveNavId] = useState('overview');
  const [navQuery, setNavQuery] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    fetch('/api/admin/status')
      .then((r) => (r.ok ? r.json() : { requiresInitialSetup: false }))
      .then((d) => setRequiresInitialSetup(Boolean(d.requiresInitialSetup)))
      .catch(() => setRequiresInitialSetup(false))
      .finally(() => setStatusLoading(false));
  }, []);

  const adminFetch = useCallback(
    async (path: string, init?: RequestInit) => {
      const headers = new Headers(init?.headers || {});
      if (adminToken) headers.set('Authorization', `Bearer ${adminToken}`);
      const res = await fetch(path, { ...init, headers });
      if (res.status === 401) {
        setAdminToken(null);
        setAdmin(null);
        showToast('Admin session expired. Please sign in again.', 'error');
      }
      return res;
    },
    [adminToken, showToast]
  );

  const handleLogout = async () => {
    if (adminToken) {
      await fetch('/api/admin/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}` },
      }).catch(() => {});
    }
    setAdminToken(null);
    setAdmin(null);
    showToast('Signed out from Admin Panel.', 'info');
  };

  const filteredNav = useMemo(() => {
    const q = navQuery.trim().toLowerCase();
    if (!q) return ADMIN_NAV_ITEMS;
    return ADMIN_NAV_ITEMS.filter((i) => i.label.toLowerCase().includes(q) || i.group.toLowerCase().includes(q));
  }, [navQuery]);

  if (statusLoading) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-300 flex items-center justify-center text-sm">
        Checking Admin security status...
      </div>
    );
  }

  if (!adminToken || !admin) {
    return (
      <AdminAuthGate
        requiresInitialSetup={requiresInitialSetup}
        onAuthenticated={(token, profile) => {
          setAdminToken(token);
          setAdmin(profile);
          setRequiresInitialSetup(false);
          showToast(`Welcome to Admin Control Panel, ${profile.username}`, 'success');
        }}
        onGoHome={() => navigate('/')}
      />
    );
  }

  const activeItem = ADMIN_NAV_ITEMS.find((i) => i.id === activeNavId) || ADMIN_NAV_ITEMS[0];

  const SidebarContent = (
    <div className="flex flex-col h-full bg-slate-950 text-slate-100">
      <div className="p-4 border-b border-slate-800 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <p className="font-display text-sm font-extrabold text-white">Smart Tools Admin</p>
            <p className="text-[11px] text-slate-400 truncate max-w-[180px]">{admin.email}</p>
          </div>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden p-1.5 text-slate-400 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={navQuery}
            onChange={(e) => setNavQuery(e.target.value)}
            placeholder="Search admin sections..."
            className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-900 border border-slate-800 rounded-lg text-slate-100 placeholder:text-slate-500"
          />
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto p-3 space-y-1">
        {filteredNav.map((item) => {
          const Icon = item.icon;
          const active = item.id === activeNavId;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveNavId(item.id);
                setMobileMenuOpen(false);
              }}
              className={`w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold rounded-xl transition-colors text-left ${
                active ? 'bg-blue-600 text-white' : 'text-slate-300 hover:bg-slate-900 hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="p-3 border-t border-slate-800 space-y-1.5">
        <button
          type="button"
          onClick={() => navigate('/')}
          className="w-full flex items-center gap-2 px-3 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-900 rounded-xl"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Public Site
        </button>
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center gap-2 px-3 py-2 text-xs font-bold text-rose-300 bg-rose-950/50 hover:bg-rose-900/60 rounded-xl"
        >
          <LogOut className="w-4 h-4" />
          Admin Logout
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">{SidebarContent}</aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-72 h-full shadow-2xl">{SidebarContent}</div>
          <div className="flex-1 bg-slate-950/60" onClick={() => setMobileMenuOpen(false)} />
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-slate-200 text-slate-700"
            >
              <Menu className="w-4 h-4" />
            </button>
            <h1 className="font-display text-sm sm:text-base font-extrabold text-slate-950 truncate">
              {activeItem.label}
            </h1>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200"
            >
              View Website
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="px-3 py-1.5 text-xs font-bold text-white bg-rose-600 rounded-lg hover:bg-rose-700"
            >
              Logout
            </button>
          </div>
        </header>

        {admin.must_change_password === 1 && (
          <div className="bg-amber-50 border-b border-amber-200 px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-950">
            <p className="flex items-center gap-2 font-semibold">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              Security Notice: You are using an initial Admin password. Please change your password immediately.
            </p>
            <button
              type="button"
              onClick={() => setActiveNavId('security')}
              className="px-3 py-1.5 font-bold bg-amber-600 text-white rounded-lg hover:bg-amber-700"
            >
              Change Password Now
            </button>
          </div>
        )}

        <main className="p-4 sm:p-6 max-w-7xl w-full mx-auto">
          {activeNavId === 'overview' && (
            <AdminOverviewPanel adminFetch={adminFetch} onSwitchTab={(t) => setActiveNavId(t)} />
          )}
          {activeNavId === 'users' && (
            <AdminUsersPanel adminFetch={adminFetch} plans={plans} onToast={showToast} />
          )}
          {activeNavId === 'sessions' && (
            <AdminSessionsPanel adminFetch={adminFetch} onToast={showToast} />
          )}
          {activeNavId === 'payments' && (
            <AdminPaymentsPanel adminFetch={adminFetch} onToast={showToast} />
          )}
          {activeNavId === 'plans' && (
            <AdminPlansPanel adminFetch={adminFetch} onToast={showToast} onRefreshPublic={refreshBootstrap} />
          )}
          {activeItem.toolCategory && (
            <AdminToolsAndCategoriesPanel
              adminFetch={adminFetch}
              initialCategory={activeItem.toolCategory}
              onToast={showToast}
              onRefreshPublic={refreshBootstrap}
            />
          )}
          {activeNavId === 'official' && (
            <AdminOfficialNotificationsPanel
              adminFetch={adminFetch}
              onToast={showToast}
              onRefreshPublic={refreshBootstrap}
            />
          )}
          {activeNavId === 'external' && (
            <AdminExternalLinksPanel
              adminFetch={adminFetch}
              onToast={showToast}
              onRefreshPublic={refreshBootstrap}
            />
          )}
          {activeNavId === 'content' && (
            <AdminContentCmsPanel
              adminFetch={adminFetch}
              onToast={showToast}
              onRefreshPublic={refreshBootstrap}
            />
          )}
          {activeNavId === 'settings' && (
            <AdminSettingsPanel
              adminFetch={adminFetch}
              onToast={showToast}
              onRefreshPublic={refreshBootstrap}
            />
          )}
          {(activeNavId === 'messages' || activeNavId === 'security') && (
            <AdminMessagesAndSecurityPanel
              mode={activeNavId}
              adminFetch={adminFetch}
              onToast={showToast}
              onNewToken={(tok) => {
                setAdminToken(tok);
                setAdmin((prev) => (prev ? { ...prev, must_change_password: 0 } : prev));
              }}
            />
          )}
        </main>
      </div>
    </div>
  );
}
