import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, type User as FirebaseUser } from 'firebase/auth';
import {
  auth,
  signInWithGooglePopup,
  signOutFirebase,
  syncFirestoreUserProfile,
} from '../lib/firebase';
import type {
  BackendUser,
  BlogPostItem,
  CategoryItem,
  ExternalLinkItem,
  OfficialItem,
  PaymentRequestItem,
  SubscriptionPlan,
  ToolItem,
  UserNotificationItem,
  UserSessionItem,
} from '../types/app';

export function isPublicRoute(path: string): boolean {
  const clean = path.split('?')[0].replace(/\/+$/, '') || '/';
  if (clean === '/') return true;
  if (clean === '/admin' || clean.startsWith('/admin/')) return true;
  if (clean.startsWith('/page/')) return true;
  if (
    clean === '/contact' ||
    clean === '/feedback' ||
    clean === '/report-problem' ||
    clean === '/report-broken-link' ||
    clean === '/sitemap'
  ) {
    return true;
  }
  return false;
}

function getFeatureLabelFromPath(path: string): string {
  const clean = path.split('?')[0].replace(/\/+$/, '') || '/';
  if (clean === '/all-tools') return 'All Smart Tools';
  if (clean === '/search') return 'Smart Tool Search';
  if (clean === '/premium') return 'Premium UPI Membership';
  if (clean === '/dashboard') return 'User Dashboard';
  if (clean === '/blog' || clean.startsWith('/blog/')) return 'Guides & Blog';
  if (clean.startsWith('/category/')) {
    const slug = decodeURIComponent(clean.slice('/category/'.length));
    return slug.replace(/-/g, ' ').replace(/\b\w/g, (m) => m.toUpperCase());
  }
  if (clean.startsWith('/tool/')) {
    const slug = decodeURIComponent(clean.slice('/tool/'.length));
    return slug.replace(/-/g, ' ').replace(/\b\w/g, (m) => m.toUpperCase());
  }
  return 'this feature';
}

interface AppContextValue {
  route: string;
  navigate: (path: string) => void;
  goBack: (fallbackPath?: string) => void;
  loading: boolean;
  aiConfigured: boolean;
  settings: Record<string, string>;
  categories: CategoryItem[];
  tools: ToolItem[];
  plans: SubscriptionPlan[];
  officialItems: OfficialItem[];
  externalLinks: ExternalLinkItem[];
  blogPosts: BlogPostItem[];
  refreshBootstrap: () => Promise<void>;

  // Auth & User state
  authReady: boolean;
  firebaseUser: FirebaseUser | null;
  backendUser: BackendUser | null;
  userPlan: SubscriptionPlan | null;
  userPayments: PaymentRequestItem[];
  userNotifications: UserNotificationItem[];
  userSessions: UserSessionItem[];
  sessionId: string | null;
  authError: string;
  authBusy: boolean;
  signInWithGoogle: () => Promise<void>;
  logoutUser: () => Promise<void>;
  refreshUserData: () => Promise<void>;
  trackToolActivity: (toolSlug: string, action: 'open' | 'toggle_save' | 'download', fileName?: string) => Promise<void>;

  // Mandatory Login Gate
  loginPrompt: { featureName: string } | null;
  requireLogin: (featureName: string, onUnlocked?: () => void) => boolean;
  dismissLoginPrompt: () => void;

  // UI state
  language: 'en' | 'hi';
  setLanguage: (lang: 'en' | 'hi') => void;
  aiAssistantOpen: boolean;
  setAiAssistantOpen: (open: boolean) => void;
  recentSearches: string[];
  addRecentSearch: (q: string) => void;
  toast: { message: string; type: 'success' | 'error' | 'info' } | null;
  showToast: (message: string, type?: 'success' | 'error' | 'info') => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [route, setRoute] = useState<string>(() => `${window.location.pathname || '/'}${window.location.search || ''}`);
  const historyDepthRef = useRef<number>(0);

  const [loading, setLoading] = useState(true);
  const [aiConfigured, setAiConfigured] = useState(true);
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [tools, setTools] = useState<ToolItem[]>([]);
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [officialItems, setOfficialItems] = useState<OfficialItem[]>([]);
  const [externalLinks, setExternalLinks] = useState<ExternalLinkItem[]>([]);
  const [blogPosts, setBlogPosts] = useState<BlogPostItem[]>([]);

  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [backendUser, setBackendUser] = useState<BackendUser | null>(null);
  const [userPlan, setUserPlan] = useState<SubscriptionPlan | null>(null);
  const [userPayments, setUserPayments] = useState<PaymentRequestItem[]>([]);
  const [userNotifications, setUserNotifications] = useState<UserNotificationItem[]>([]);
  const [userSessions, setUserSessions] = useState<UserSessionItem[]>([]);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [authError, setAuthError] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  const [loginPrompt, setLoginPrompt] = useState<{ featureName: string } | null>(null);
  const pendingActionRef = useRef<(() => void) | null>(null);

  const [language, setLanguage] = useState<'en' | 'hi'>(() =>
    localStorage.getItem('smart_tools_lang') === 'hi' ? 'hi' : 'en'
  );
  const [aiAssistantOpenState, setAiAssistantOpenState] = useState(false);
  const [recentSearches, setRecentSearches] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('smart_tools_recent_searches') || '[]');
    } catch {
      return [];
    }
  });
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);

  const showToast = useCallback((message: string, type: 'success' | 'error' | 'info' = 'info') => {
    setToast({ message, type });
    window.setTimeout(() => {
      setToast((curr) => (curr?.message === message ? null : curr));
    }, 4200);
  }, []);

  const performNavigate = useCallback((path: string) => {
    const clean = path.startsWith('/') ? path : `/${path}`;
    const currentFull = `${window.location.pathname}${window.location.search}`;
    if (clean !== currentFull) {
      window.history.pushState({}, '', clean);
      historyDepthRef.current += 1;
    }
    setRoute(clean);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const dismissLoginPrompt = useCallback(() => {
    setLoginPrompt(null);
    pendingActionRef.current = null;
  }, []);

  const requireLogin = useCallback(
    (featureName: string, onUnlocked?: () => void): boolean => {
      if (firebaseUser) {
        if (onUnlocked) onUnlocked();
        return true;
      }
      pendingActionRef.current = onUnlocked || null;
      setLoginPrompt({ featureName });
      return false;
    },
    [firebaseUser]
  );

  const navigate = useCallback(
    (path: string) => {
      const clean = path.startsWith('/') ? path : `/${path}`;
      if (!isPublicRoute(clean) && !firebaseUser) {
        pendingActionRef.current = () => performNavigate(clean);
        setLoginPrompt({ featureName: getFeatureLabelFromPath(clean) });
        return;
      }
      performNavigate(clean);
    },
    [firebaseUser, performNavigate]
  );

  const setAiAssistantOpen = useCallback(
    (open: boolean) => {
      if (open && !firebaseUser) {
        pendingActionRef.current = () => setAiAssistantOpenState(true);
        setLoginPrompt({ featureName: 'All-Rounder AI Assistant' });
        return;
      }
      setAiAssistantOpenState(open);
    },
    [firebaseUser]
  );

  const goBack = useCallback(
    (fallbackPath = '/') => {
      if (historyDepthRef.current > 0 && window.history.length > 1) {
        historyDepthRef.current -= 1;
        window.history.back();
      } else {
        performNavigate(fallbackPath);
      }
    },
    [performNavigate]
  );

  useEffect(() => {
    const onPop = () => {
      setRoute(`${window.location.pathname || '/'}${window.location.search || ''}`);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  useEffect(() => {
    localStorage.setItem('smart_tools_lang', language);
  }, [language]);

  const addRecentSearch = useCallback((q: string) => {
    const clean = q.trim();
    if (!clean) return;
    setRecentSearches((prev) => {
      const next = [clean, ...prev.filter((x) => x.toLowerCase() !== clean.toLowerCase())].slice(0, 8);
      localStorage.setItem('smart_tools_recent_searches', JSON.stringify(next));
      return next;
    });
  }, []);

  const refreshBootstrap = useCallback(async () => {
    try {
      const res = await fetch('/api/public/bootstrap');
      if (!res.ok) return;
      const data = await res.json();
      setSettings(data.settings || {});
      setAiConfigured(Boolean(data.aiConfigured));
      setCategories(data.categories || []);
      setTools(data.tools || []);
      setPlans(data.plans || []);
      setOfficialItems(data.officialItems || []);
      setExternalLinks(data.externalLinks || []);
      setBlogPosts(data.blogPosts || []);
    } catch {
      // keep existing state on transient error
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshBootstrap();
  }, [refreshBootstrap]);

  const refreshUserData = useCallback(async (uidOverride?: string) => {
    const uid = uidOverride || auth.currentUser?.uid;
    if (!uid) return;
    try {
      const res = await fetch(`/api/user/me?uid=${encodeURIComponent(uid)}`);
      if (!res.ok) return;
      const data = await res.json();
      setBackendUser(data.user || null);
      setUserPlan(data.plan || null);
      setUserPayments(data.payments || []);
      setUserNotifications(data.notifications || []);
      setUserSessions(data.sessions || []);
    } catch {
      // ignore transient fetch failure
    }
  }, []);

  const startedSessionUidRef = useRef<string | null>(null);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      setFirebaseUser(fbUser);
      setAuthReady(true);

      if (fbUser) {
        setLoginPrompt(null);
        const pending = pendingActionRef.current;
        pendingActionRef.current = null;
        if (pending) {
          window.setTimeout(() => pending(), 50);
        }

        try {
          await syncFirestoreUserProfile(fbUser, language);
        } catch {
          // Firestore profile sync errors are already logged via handleFirestoreError
        }

        if (startedSessionUidRef.current !== fbUser.uid) {
          startedSessionUidRef.current = fbUser.uid;
          try {
            const resp = await fetch('/api/user/session-start', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                uid: fbUser.uid,
                fullName: fbUser.displayName || fbUser.email?.split('@')[0] || 'User',
                email: fbUser.email || '',
                photoURL: fbUser.photoURL || '',
              }),
            });
            const data = await resp.json();
            if (!resp.ok) {
              setAuthError(data.error || 'Could not initialize session.');
              await signOutFirebase();
              return;
            }
            setSessionId(data.sessionId || null);
            setBackendUser(data.user || null);
            setUserPlan(data.plan || null);
            await refreshUserData(fbUser.uid);
          } catch {
            // network retry handled on next refresh
          }
        }
      } else {
        startedSessionUidRef.current = null;
        setAiAssistantOpenState(false);
        setSessionId(null);
        setBackendUser(null);
        setUserPlan(null);
        setUserPayments([]);
        setUserNotifications([]);
        setUserSessions([]);
      }
    });
    return unsub;
  }, [language, refreshUserData]);

  // Periodic heartbeat to track active sessions cleanly (never fakes logout on browser close!)
  useEffect(() => {
    if (!sessionId || !firebaseUser?.uid) return;
    const sendBeat = () => {
      fetch('/api/user/heartbeat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId, uid: firebaseUser.uid }),
      }).catch(() => {});
    };
    const timer = window.setInterval(sendBeat, 60_000);
    return () => window.clearInterval(timer);
  }, [sessionId, firebaseUser?.uid]);

  const signInWithGoogle = useCallback(async () => {
    setAuthError('');
    setAuthBusy(true);
    try {
      const user = await signInWithGooglePopup();
      showToast(`Signed in as ${user.displayName || user.email}`, 'success');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Google Sign-In cancelled or failed.';
      setAuthError(msg);
      showToast(msg, 'error');
    } finally {
      setAuthBusy(false);
    }
  }, [showToast]);

  const logoutUser = useCallback(async () => {
    setAuthBusy(true);
    try {
      if (sessionId && firebaseUser?.uid) {
        await fetch('/api/user/logout', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sessionId, uid: firebaseUser.uid }),
        }).catch(() => {});
      }
      await signOutFirebase();
      startedSessionUidRef.current = null;
      setAiAssistantOpenState(false);
      setSessionId(null);
      setBackendUser(null);
      setUserPlan(null);
      showToast('You have been securely logged out.', 'info');
      performNavigate('/');
    } finally {
      setAuthBusy(false);
    }
  }, [sessionId, firebaseUser?.uid, performNavigate, showToast]);

  const trackToolActivity = useCallback(
    async (toolSlug: string, action: 'open' | 'toggle_save' | 'download', fileName?: string) => {
      if (!firebaseUser?.uid) return;
      try {
        await fetch('/api/user/activity', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            uid: firebaseUser.uid,
            toolSlug,
            action,
            fileName,
          }),
        });
        if (action === 'toggle_save' || action === 'download') {
          await refreshUserData(firebaseUser.uid);
        }
      } catch {
        // non-blocking
      }
    },
    [firebaseUser?.uid, refreshUserData]
  );

  return (
    <AppContext.Provider
      value={{
        route,
        navigate,
        goBack,
        loading,
        aiConfigured,
        settings,
        categories,
        tools,
        plans,
        officialItems,
        externalLinks,
        blogPosts,
        refreshBootstrap,
        authReady,
        firebaseUser,
        backendUser,
        userPlan,
        userPayments,
        userNotifications,
        userSessions,
        sessionId,
        authError,
        authBusy,
        signInWithGoogle,
        logoutUser,
        refreshUserData,
        trackToolActivity,
        loginPrompt,
        requireLogin,
        dismissLoginPrompt,
        language,
        setLanguage,
        aiAssistantOpen: aiAssistantOpenState,
        setAiAssistantOpen,
        recentSearches,
        addRecentSearch,
        toast,
        showToast,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
