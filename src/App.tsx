import React from 'react';
import { AppProvider, isPublicRoute, useApp } from './context/AppContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { SiteFooter, TopNavigation } from './components/layout/NavbarAndFooter';
import { FloatingAiAssistant } from './components/ai/FloatingAiAssistant';
import { LoginRequiredLockScreen, LoginRequiredModal } from './components/auth/LoginRequiredModal';
import { HomePage } from './pages/HomePage';
import { AllToolsAndSearchPage, CategoryPage, ToolDetailPage } from './pages/CategoryAndToolPages';
import { PremiumUpiPage } from './pages/PremiumUpiPage';
import { UserDashboardPage } from './pages/UserDashboardPage';
import { BlogPage, ContactSupportPage, DynamicInfoPage, SitemapPage } from './pages/ContentAndSupportPages';
import { AdminDashboardPage } from './pages/AdminDashboardPage';

function ToastBanner() {
  const { toast } = useApp();
  if (!toast) return null;

  const toneClass =
    toast.type === 'success'
      ? 'bg-emerald-950 text-emerald-50 border-emerald-700'
      : toast.type === 'error'
        ? 'bg-rose-950 text-rose-50 border-rose-700'
        : 'bg-slate-900 text-slate-50 border-slate-700';

  return (
    <div
      role="status"
      className={`fixed bottom-5 left-5 z-50 max-w-sm px-4 py-3 text-xs font-semibold border rounded-xl shadow-lg ${toneClass}`}
    >
      {toast.message}
    </div>
  );
}

function AppRouter() {
  const { route, firebaseUser, authReady } = useApp();
  const cleanPath = route.split('?')[0].replace(/\/+$/, '') || '/';

  // Dedicated Admin Panel layout (separate User ID / Password auth)
  if (cleanPath === '/admin' || cleanPath.startsWith('/admin/')) {
    return (
      <>
        <AdminDashboardPage />
        <ToastBanner />
      </>
    );
  }

  // Hard route-level Login Gate: no tool, category, AI hub, dashboard, or premium page opens without login!
  const needsUserLogin = !isPublicRoute(cleanPath);

  let content: React.ReactNode;
  if (needsUserLogin && !firebaseUser) {
    content = authReady ? (
      <LoginRequiredLockScreen />
    ) : (
      <div className="max-w-lg mx-auto px-4 py-20 text-center text-sm text-slate-500">
        Checking your login session...
      </div>
    );
  } else if (cleanPath === '/') {
    content = <HomePage />;
  } else if (cleanPath === '/all-tools') {
    content = <AllToolsAndSearchPage />;
  } else if (cleanPath === '/search') {
    content = <AllToolsAndSearchPage initialSearchMode />;
  } else if (cleanPath.startsWith('/category/')) {
    content = <CategoryPage slug={decodeURIComponent(cleanPath.slice('/category/'.length))} />;
  } else if (cleanPath.startsWith('/tool/')) {
    content = <ToolDetailPage slug={decodeURIComponent(cleanPath.slice('/tool/'.length))} />;
  } else if (cleanPath === '/premium') {
    content = <PremiumUpiPage />;
  } else if (cleanPath === '/dashboard') {
    content = <UserDashboardPage />;
  } else if (cleanPath === '/blog') {
    content = <BlogPage />;
  } else if (cleanPath.startsWith('/blog/')) {
    content = <BlogPage slug={decodeURIComponent(cleanPath.slice('/blog/'.length))} />;
  } else if (cleanPath.startsWith('/page/')) {
    content = <DynamicInfoPage slug={decodeURIComponent(cleanPath.slice('/page/'.length))} />;
  } else if (cleanPath === '/contact') {
    content = <ContactSupportPage initialType="contact" />;
  } else if (cleanPath === '/feedback') {
    content = <ContactSupportPage initialType="feedback" />;
  } else if (cleanPath === '/report-problem') {
    content = <ContactSupportPage initialType="tool_problem" />;
  } else if (cleanPath === '/report-broken-link') {
    content = <ContactSupportPage initialType="broken_link" />;
  } else if (cleanPath === '/sitemap') {
    content = <SitemapPage />;
  } else {
    content = <HomePage />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <TopNavigation />
      <main className="flex-1">{content}</main>
      <SiteFooter />
      <FloatingAiAssistant />
      <LoginRequiredModal />
      <ToastBanner />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <AppRouter />
      </AppProvider>
    </ErrorBoundary>
  );
}
