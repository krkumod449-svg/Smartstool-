import React, { useState } from 'react';
import {
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  Crown,
  Home,
  LayoutDashboard,
  LogIn,
  LogOut,
  Mail,
  Menu,
  Search,
  Shield,
  Sparkles,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { getCategoryColorTheme } from '../../lib/categoryColors';
import { ToolIcon } from '../../lib/icons';

export function AdSlot({
  slotKey,
  label = 'Sponsored Space',
}: {
  slotKey: 'ad_slot_header' | 'ad_slot_homepage' | 'ad_slot_sidebar' | 'ad_slot_incontent' | 'ad_slot_footer';
  label?: string;
}) {
  const { settings, userPlan } = useApp();
  if (userPlan?.ad_free === 1) return null;
  if (settings.ads_enabled === 'false' || settings[slotKey] === 'false') return null;

  return (
    <aside
      aria-label="Advertisement container"
      className="w-full border border-dashed border-slate-300 bg-slate-100/70 rounded-xl px-4 py-3 text-center"
    >
      <p className="text-xs font-medium text-slate-500">
        {label}
        {settings.adsense_client_id ? ` · AdSense Client ${settings.adsense_client_id}` : ' · AdSense-Ready Placement (Admin Controlled)'}
      </p>
    </aside>
  );
}

export function EmailSupportBar({ compact = false }: { compact?: boolean }) {
  const { settings, showToast } = useApp();
  const [copied, setCopied] = useState(false);
  const email = settings.support_email || 'krkumod449@gmail.com';

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(email);
      setCopied(true);
      showToast(`Copied support email: ${email}`, 'success');
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      showToast(email, 'info');
    }
  };

  return (
    <div className={`flex flex-wrap items-center gap-2 ${compact ? '' : 'p-4 bg-white border border-slate-200 rounded-xl'}`}>
      <a
        href={`mailto:${email}?subject=${encodeURIComponent('Support Request – All-in-One Smart Tools')}`}
        className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
      >
        <Mail className="w-4 h-4" />
        Email Support
      </a>
      <button
        type="button"
        onClick={copyEmail}
        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors whitespace-nowrap shrink-0"
      >
        {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
        {copied ? 'Copied' : email}
      </button>
    </div>
  );
}

export function PageBackBar({
  crumbs,
  fallbackPath = '/',
}: {
  crumbs: Array<{ label: string; path?: string }>;
  fallbackPath?: string;
}) {
  const { goBack, navigate } = useApp();

  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => goBack(fallbackPath)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-100 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>
        <button
          type="button"
          onClick={() => navigate('/')}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-slate-600 bg-white border border-slate-200 rounded-lg hover:bg-slate-100 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
        >
          <Home className="w-4 h-4" />
          Home
        </button>
      </div>

      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
        {crumbs.map((c, idx) => (
          <React.Fragment key={`${c.label}-${idx}`}>
            {idx > 0 && <ChevronRight className="w-3.5 h-3.5 text-slate-400" />}
            {c.path ? (
              <button
                type="button"
                onClick={() => navigate(c.path!)}
                className="hover:text-blue-600 transition-colors font-medium"
              >
                {c.label}
              </button>
            ) : (
              <span className="font-semibold text-slate-800">{c.label}</span>
            )}
          </React.Fragment>
        ))}
      </nav>
    </div>
  );
}

export function TopNavigation() {
  const {
    route,
    navigate,
    categories,
    firebaseUser,
    backendUser,
    signInWithGoogle,
    logoutUser,
    authBusy,
    language,
    setLanguage,
    settings,
  } = useApp();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileCatsOpen, setMobileCatsOpen] = useState(true);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);

  const actualUserName = (
    firebaseUser?.displayName ||
    backendUser?.full_name ||
    firebaseUser?.email?.split('@')[0] ||
    ''
  ).trim();

  const siteName = settings.site_name || 'All-in-One Smart Tools';

  const handleNav = (path: string) => {
    setMobileOpen(false);
    setProfileMenuOpen(false);
    navigate(path);
  };

  return (
    <div className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/90 shadow-xs">
      {/* Subtle Multi-Color Top Brand Hairline */}
      <div className="h-1 w-full bg-gradient-to-r from-rose-500 via-amber-500 via-emerald-500 via-blue-600 to-violet-600" />

      {/* Dynamic Uppercase Bold Rainbow Welcome Banner for Logged-In Google Users */}
      {firebaseUser && actualUserName && (
        <div className="bg-slate-950 px-4 py-2 text-center border-b border-slate-800">
          <p className="welcome-rainbow-text font-display text-sm sm:text-base font-extrabold tracking-wider uppercase">
            WELCOME {actualUserName.toUpperCase()}
          </p>
        </div>
      )}

      {/* Primary Top Bar */}
      <header className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle mobile menu"
            className="lg:hidden p-2 rounded-lg text-slate-700 hover:bg-indigo-50 hover:text-indigo-700"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>

          <button
            type="button"
            onClick={() => handleNav('/')}
            className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0"
          >
            <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-600 via-indigo-600 to-violet-600 text-white flex items-center justify-center shadow-sm shadow-indigo-200">
              <Sparkles className="w-5 h-5" />
            </span>
            <span className="font-display text-base sm:text-lg font-extrabold tracking-tight bg-gradient-to-r from-slate-950 via-indigo-900 to-blue-700 bg-clip-text text-transparent">
              {siteName}
            </span>
          </button>
        </div>

        {/* Center Primary Navigation Links */}
        <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-slate-600">
          <button
            type="button"
            onClick={() => handleNav('/')}
            className={`hover:text-slate-950 transition-colors whitespace-nowrap shrink-0 ${
              route === '/' ? 'text-blue-600 font-semibold' : ''
            }`}
          >
            Home
          </button>
          <button
            type="button"
            onClick={() => handleNav('/all-tools')}
            className={`hover:text-slate-950 transition-colors whitespace-nowrap shrink-0 ${
              route === '/all-tools' ? 'text-blue-600 font-semibold' : ''
            }`}
          >
            All Tools
          </button>
          <button
            type="button"
            onClick={() => handleNav('/premium')}
            className={`hover:text-slate-950 transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1 ${
              route === '/premium' ? 'text-blue-600 font-semibold' : ''
            }`}
          >
            <Crown className="w-4 h-4 text-amber-500" />
            Premium
          </button>
          <button
            type="button"
            onClick={() => handleNav('/blog')}
            className={`hover:text-slate-950 transition-colors whitespace-nowrap shrink-0 ${
              route.startsWith('/blog') ? 'text-blue-600 font-semibold' : ''
            }`}
          >
            Blog
          </button>
          <button
            type="button"
            onClick={() => handleNav('/search')}
            className="inline-flex items-center gap-1.5 hover:text-slate-950 transition-colors whitespace-nowrap shrink-0"
          >
            <Search className="w-4 h-4" />
            Search
          </button>
        </nav>

        {/* Right Actions: Language + Google Login / User Menu */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setLanguage(language === 'en' ? 'hi' : 'en')}
            className="hidden sm:inline-flex px-3 py-1.5 text-xs font-semibold text-indigo-800 bg-indigo-50 border border-indigo-200 rounded-lg hover:bg-indigo-100 transition-colors whitespace-nowrap shrink-0"
            title="Switch Language (English / Hindi)"
          >
            {language === 'en' ? 'हिन्दी' : 'English'}
          </button>

          {firebaseUser ? (
            <div className="relative">
              <button
                type="button"
                onClick={() => setProfileMenuOpen((v) => !v)}
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 transition-colors"
              >
                {firebaseUser.photoURL ? (
                  <img
                    src={firebaseUser.photoURL}
                    alt={actualUserName}
                    referrerPolicy="no-referrer"
                    className="w-6 h-6 rounded-full object-cover"
                  />
                ) : (
                  <span className="w-6 h-6 rounded-full bg-blue-600 text-white text-xs font-bold flex items-center justify-center">
                    {(actualUserName[0] || 'U').toUpperCase()}
                  </span>
                )}
                <span className="hidden sm:inline text-xs font-semibold text-slate-800 max-w-[120px] truncate">
                  {actualUserName}
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
              </button>

              {profileMenuOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-white border border-slate-200 rounded-xl shadow-lg py-1.5 z-50">
                  <div className="px-3.5 py-2 border-b border-slate-100">
                    <p className="text-xs font-bold text-slate-900 truncate">{actualUserName}</p>
                    <p className="text-xs text-slate-500 truncate">{firebaseUser.email}</p>
                    <p className="text-xs font-medium text-blue-600 mt-0.5">
                      {backendUser?.subscription_plan_name || 'Free Plan'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleNav('/dashboard')}
                    className="w-full px-3.5 py-2 text-left text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                  >
                    <LayoutDashboard className="w-4 h-4 text-slate-500" />
                    User Dashboard
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNav('/premium')}
                    className="w-full px-3.5 py-2 text-left text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                  >
                    <Crown className="w-4 h-4 text-amber-500" />
                    Upgrade to Premium
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      logoutUser();
                    }}
                    className="w-full px-3.5 py-2 text-left text-sm font-semibold text-rose-600 hover:bg-rose-50 flex items-center gap-2 border-t border-slate-100 mt-1 pt-2"
                  >
                    <LogOut className="w-4 h-4" />
                    Logout
                  </button>
                </div>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={signInWithGoogle}
              disabled={authBusy}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-indigo-600 rounded-lg hover:from-blue-700 hover:to-indigo-700 shadow-sm shadow-indigo-200 transition-all whitespace-nowrap shrink-0 disabled:opacity-60"
            >
              <LogIn className="w-4 h-4" />
              {authBusy ? 'Signing in...' : 'Continue with Google'}
            </button>
          )}
        </div>
      </header>

      {/* Desktop 10 Main Categories Strip (Color-Coded Per Category) */}
      <div className="hidden lg:block border-t border-slate-100 bg-gradient-to-r from-rose-50/40 via-white to-sky-50/40">
        <div className="max-w-7xl mx-auto px-6 py-2 flex items-center gap-5 overflow-x-auto">
          {categories.map((cat) => {
            const active = route === `/category/${cat.slug}`;
            const theme = getCategoryColorTheme(cat.color_accent || cat.slug);
            return (
              <button
                key={cat.slug}
                type="button"
                onClick={() => handleNav(`/category/${cat.slug}`)}
                className={`text-xs font-semibold transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 ${
                  active ? theme.navActive : `text-slate-700 border-transparent ${theme.navHover}`
                }`}
              >
                {language === 'hi' ? cat.hindi_name : cat.name}
              </button>
            );
          })}
        </div>
      </div>

      {/* Mobile Responsive Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-slate-200 bg-white max-h-[80vh] overflow-y-auto px-4 py-4 space-y-3 shadow-lg">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => handleNav('/')}
              className="px-3 py-2.5 text-sm font-semibold text-slate-800 bg-slate-100 rounded-lg text-left"
            >
              Home
            </button>
            <button
              type="button"
              onClick={() => handleNav('/search')}
              className="px-3 py-2.5 text-sm font-semibold text-slate-800 bg-slate-100 rounded-lg text-left"
            >
              Search Tools
            </button>
            <button
              type="button"
              onClick={() => handleNav('/premium')}
              className="px-3 py-2.5 text-sm font-semibold text-amber-800 bg-amber-50 rounded-lg text-left"
            >
              Premium Plan
            </button>
            <button
              type="button"
              onClick={() => handleNav(firebaseUser ? '/dashboard' : '/all-tools')}
              className="px-3 py-2.5 text-sm font-semibold text-blue-800 bg-blue-50 rounded-lg text-left"
            >
              {firebaseUser ? 'Dashboard' : 'All Tools'}
            </button>
          </div>

          <div className="border-t border-slate-200 pt-3">
            <button
              type="button"
              onClick={() => setMobileCatsOpen((v) => !v)}
              className="w-full flex items-center justify-between py-1.5 text-xs font-bold text-slate-500 uppercase tracking-wider"
            >
              <span>All 10 Main Categories</span>
              <ChevronDown className={`w-4 h-4 transition-transform ${mobileCatsOpen ? 'rotate-180' : ''}`} />
            </button>
            {mobileCatsOpen && (
              <div className="grid grid-cols-2 gap-2 mt-2">
                {categories.map((cat) => {
                  const theme = getCategoryColorTheme(cat.color_accent || cat.slug);
                  return (
                    <button
                      key={cat.slug}
                      type="button"
                      onClick={() => handleNav(`/category/${cat.slug}`)}
                      className={`flex items-center gap-2 px-3 py-2 text-xs font-semibold border rounded-lg text-left transition-colors ${theme.mobileTile}`}
                    >
                      <ToolIcon name={cat.icon_name} className={`w-3.5 h-3.5 shrink-0 ${theme.accentText}`} />
                      <span className="truncate">{language === 'hi' ? cat.hindi_name : cat.name}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="border-t border-slate-200 pt-3 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setLanguage(language === 'en' ? 'hi' : 'en')}
              className="px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 rounded-lg"
            >
              Language: {language === 'en' ? 'English (Switch to हिन्दी)' : 'हिन्दी (Switch to English)'}
            </button>
            {firebaseUser && (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  logoutUser();
                }}
                className="px-3 py-2 text-xs font-semibold text-rose-600 bg-rose-50 rounded-lg"
              >
                Logout
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export function SiteFooter() {
  const { navigate, categories, settings } = useApp();
  const supportEmail = settings.support_email || 'krkumod449@gmail.com';
  const developerCredit = settings.developer_credit || 'Developed by Abhishek Kumar';
  const copyrightText =
    settings.copyright_text || `Copyright © ${new Date().getFullYear()} All-in-One Smart Tools. All Rights Reserved.`;

  const policyLinks = [
    { label: 'About Us', path: '/page/about' },
    { label: 'Contact Us', path: '/contact' },
    { label: 'Feedback', path: '/contact?tab=feedback' },
    { label: 'Help Center', path: '/page/help-center' },
    { label: 'FAQ', path: '/page/faq' },
    { label: 'Privacy Policy', path: '/page/privacy-policy' },
    { label: 'Terms & Conditions', path: '/page/terms' },
    { label: 'Disclaimer', path: '/page/disclaimer' },
    { label: 'Copyright Policy', path: '/page/copyright' },
    { label: 'Cookie Policy', path: '/page/cookie-policy' },
    { label: 'Refund Policy', path: '/page/refund-policy' },
    { label: 'Affiliate Disclosure', path: '/page/affiliate-disclosure' },
    { label: 'Report a Problem', path: '/contact?tab=tool_problem' },
    { label: 'Report Broken Link', path: '/contact?tab=broken_link' },
    { label: 'HTML Sitemap', path: '/sitemap' },
  ];

  return (
    <footer className="bg-gradient-to-b from-slate-950 via-[#0f172a] to-[#0b1120] text-slate-300 mt-16">
      <div className="h-1 w-full bg-gradient-to-r from-rose-500 via-amber-400 via-emerald-500 via-blue-500 to-violet-500" />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-10 pb-8">
        <div className="mb-8">
          <AdSlot slotKey="ad_slot_footer" label="Footer Advertisement Placement" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 pb-10 border-b border-slate-800">
          {/* Brand & Support */}
          <div className="space-y-4">
            <div className="flex items-center gap-2.5">
              <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-600 via-indigo-600 to-violet-600 text-white flex items-center justify-center">
                <Sparkles className="w-5 h-5" />
              </span>
              <span className="font-display text-lg font-extrabold text-white">
                {settings.site_name || 'All-in-One Smart Tools'}
              </span>
            </div>
            <p className="text-sm text-slate-300 leading-relaxed">
              {settings.tagline || 'All Your Digital Tools in One Place – Free, Fast & Smart.'}
            </p>
            <div className="pt-1">
              <a
                href={`mailto:${supportEmail}?subject=${encodeURIComponent('Support – All-in-One Smart Tools')}`}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-indigo-600 rounded-lg hover:from-blue-500 hover:to-indigo-500 transition-colors"
              >
                <Mail className="w-4 h-4" />
                Email Support
              </a>
              <p className="mt-2 text-xs text-sky-300 font-mono">{supportEmail}</p>
            </div>
          </div>

          {/* 10 Main Categories */}
          <div>
            <h3 className="font-display text-sm font-bold text-amber-300 mb-3">All 10 Main Categories</h3>
            <ul className="grid grid-cols-2 gap-x-3 gap-y-2 text-sm">
              {categories.map((cat) => (
                <li key={cat.slug}>
                  <button
                    type="button"
                    onClick={() => navigate(`/category/${cat.slug}`)}
                    className="text-slate-400 hover:text-white transition-colors text-left"
                  >
                    {cat.name}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Legal & Information Pages */}
          <div>
            <h3 className="font-display text-sm font-bold text-emerald-300 mb-3">Information &amp; Policies</h3>
            <ul className="grid grid-cols-2 gap-x-3 gap-y-2 text-sm">
              {policyLinks.map((item) => (
                <li key={item.label}>
                  <button
                    type="button"
                    onClick={() => navigate(item.path)}
                    className="text-slate-300 hover:text-white transition-colors text-left"
                  >
                    {item.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Platform & Admin Access */}
          <div className="space-y-3">
            <h3 className="font-display text-sm font-bold text-sky-300">Platform Links</h3>
            <ul className="space-y-2 text-sm">
              <li>
                <button type="button" onClick={() => navigate('/all-tools')} className="text-slate-400 hover:text-white">
                  Browse All Tools
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('/premium')} className="text-slate-400 hover:text-white">
                  Free &amp; Premium Plans (Manual UPI)
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('/blog')} className="text-slate-400 hover:text-white">
                  Articles &amp; Guides
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('/dashboard')} className="text-slate-400 hover:text-white">
                  User Dashboard
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/admin')}
                  className="inline-flex items-center gap-1.5 text-slate-300 hover:text-white font-semibold pt-1"
                >
                  <Shield className="w-4 h-4 text-blue-400" />
                  Admin Panel Login
                </button>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Copyright + Mandatory Bold Yellow Developer Credit */}
        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
          <p className="text-xs text-slate-400">{copyrightText}</p>
          <p className="font-display text-sm sm:text-base font-bold text-yellow-400 tracking-wide uppercase">
            {developerCredit}
          </p>
        </div>
      </div>
    </footer>
  );
}
