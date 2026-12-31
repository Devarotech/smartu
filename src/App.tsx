import React, { Suspense, useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Compass,
  FileWarning,
  Home,
  Layers,
  LogOut,
  Menu,
  Minimize2,
  Moon,
  Settings,
  ShieldCheck,
  Sun,
  Timer,
  Users,
  X,
} from 'lucide-react';
import { apiFetch, getAuthToken, setAuthToken } from './lib/api';
import { FirebaseErrorBoundary, FirebaseProvider } from './lib/FirebaseContext';
import { UiPreferencesProvider, useUiPreferences } from './lib/uiPreferences';
import { CardListSkeleton, HomeDashboardSkeleton, ToastViewport } from './components/UiPrimitives';
import {
  clearOfflineQueueForLogout,
  listQueuedAttemptsForUser,
  removeQueuedAttempts,
} from './engine/offlineQueue';
import { OfflineBanner, PWAInstallButton, useOnlineStatus } from './hooks/usePWAInstall';
import type { HubSection } from './components/StudyHub';

// Route-level code splitting: keeps initial JS lightweight on 3G/4G networks
const AuthOnboarding = React.lazy(() =>
  import('./components/AuthOnboarding').then((m) => ({ default: m.AuthOnboarding }))
);
const DiagnosticFlow = React.lazy(() =>
  import('./components/DiagnosticFlow').then((m) => ({ default: m.DiagnosticFlow }))
);
const HomeDashboard = React.lazy(() =>
  import('./components/HomeDashboard').then((m) => ({ default: m.HomeDashboard }))
);
const PracticeWorkspace = React.lazy(() =>
  import('./components/PracticeWorkspace').then((m) => ({ default: m.PracticeWorkspace }))
);
const CbtMockRunner = React.lazy(() =>
  import('./components/CbtMockRunner').then((m) => ({ default: m.CbtMockRunner }))
);
const FlashcardsView = React.lazy(() =>
  import('./components/MistakesAndFlashcards').then((m) => ({ default: m.FlashcardsView }))
);
const MistakeNotebook = React.lazy(() =>
  import('./components/MistakesAndFlashcards').then((m) => ({ default: m.MistakeNotebook }))
);
const AdminContentStudio = React.lazy(() =>
  import('./components/ProgressAndGovernance').then((m) => ({ default: m.AdminContentStudio }))
);
const ProgressView = React.lazy(() =>
  import('./components/ProgressAndGovernance').then((m) => ({ default: m.ProgressView }))
);
const ProofAndPilotView = React.lazy(() =>
  import('./components/ProgressAndGovernance').then((m) => ({ default: m.ProofAndPilotView }))
);
const StudyHub = React.lazy(() =>
  import('./components/StudyHub').then((m) => ({ default: m.StudyHub }))
);
const SettingsView = React.lazy(() =>
  import('./components/SettingsView').then((m) => ({ default: m.SettingsView }))
);
const ParentReportView = React.lazy(() =>
  import('./components/ParentReportView').then((m) => ({ default: m.ParentReportView }))
);

type AppTab =
  | 'home'
  | 'hub'
  | 'practice'
  | 'mistakes'
  | 'flashcards'
  | 'progress'
  | 'mock'
  | 'settings'
  | 'admin'
  | 'proof';

interface AuthUser {
  id: number;
  email: string;
  firstName: string;
  role: string;
}

const VALID_HUB_SECTIONS: HubSection[] = [
  'papers',
  'post_utme',
  'essays',
  'labs',
  'passages',
  'weekly',
  'audio_drill',
  'arcade',
  'syllabus',
  'smartboard',
  'formulas',
  'duels',
  'wordlab',
  'novels',
  'brochure',
  'search_ask',
  'ai_studio',
];

interface ParsedRoute {
  tab: AppTab;
  hubSection: HubSection;
  practiceSkillId: string | null;
  duelCode: string | null;
  reportToken: string | null;
}

function parseLocationRoute(pathname: string): ParsedRoute {
  const clean = pathname.replace(/\/+$/, '') || '/';
  const parts = clean.split('/').filter(Boolean);

  if (parts[0] === 'report' && parts[1]) {
    return {
      tab: 'home',
      hubSection: 'papers',
      practiceSkillId: null,
      duelCode: null,
      reportToken: decodeURIComponent(parts[1]),
    };
  }
  if (parts.length === 0 || parts[0] === 'home') {
    return { tab: 'home', hubSection: 'papers', practiceSkillId: null, duelCode: null, reportToken: null };
  }
  if (parts[0] === 'duels' && parts[1]) {
    return {
      tab: 'hub',
      hubSection: 'duels',
      practiceSkillId: null,
      duelCode: decodeURIComponent(parts[1]).toUpperCase(),
      reportToken: null,
    };
  }
  if (parts[0] === 'papers') {
    return { tab: 'hub', hubSection: 'papers', practiceSkillId: null, duelCode: null, reportToken: null };
  }
  if (parts[0] === 'hub') {
    const sec = parts[1] as HubSection | undefined;
    const hubSection = sec && VALID_HUB_SECTIONS.includes(sec) ? sec : 'papers';
    return { tab: 'hub', hubSection, practiceSkillId: null, duelCode: null, reportToken: null };
  }
  if (parts[0] === 'practice') {
    return {
      tab: 'practice',
      hubSection: 'papers',
      practiceSkillId: parts[1] ? decodeURIComponent(parts[1]) : null,
      duelCode: null,
      reportToken: null,
    };
  }
  if (
    ['mistakes', 'flashcards', 'progress', 'mock', 'settings', 'admin', 'proof'].includes(parts[0])
  ) {
    return {
      tab: parts[0] as AppTab,
      hubSection: 'papers',
      practiceSkillId: null,
      duelCode: null,
      reportToken: null,
    };
  }
  return { tab: 'home', hubSection: 'papers', practiceSkillId: null, duelCode: null, reportToken: null };
}

function buildRoutePath(
  tab: AppTab,
  opts?: { hubSection?: HubSection; practiceSkillId?: string | null; duelCode?: string | null }
): string {
  if (tab === 'home') return '/';
  if (tab === 'hub') {
    if (opts?.duelCode) return `/duels/${encodeURIComponent(opts.duelCode)}`;
    const sec = opts?.hubSection || 'papers';
    return sec === 'papers' ? '/hub' : `/hub/${sec}`;
  }
  if (tab === 'practice') {
    return opts?.practiceSkillId
      ? `/practice/${encodeURIComponent(opts.practiceSkillId)}`
      : '/practice';
  }
  return `/${tab}`;
}

function SmartYouAppShell() {
  const isOnline = useOnlineStatus();
  const { theme, toggleTheme, focusMode, setFocusMode, pushToast } = useUiPreferences();

  const initialRoute = parseLocationRoute(window.location.pathname);

  const [bootstrapping, setBootstrapping] = useState(true);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [profile, setProfile] = useState<any>(null);

  const [activeTab, setActiveTab] = useState<AppTab>(initialRoute.tab);
  const [hubSection, setHubSection] = useState<HubSection>(initialRoute.hubSection);
  const [pendingDuelCode, setPendingDuelCode] = useState<string | null>(initialRoute.duelCode);
  const [publicReportToken, setPublicReportToken] = useState<string | null>(initialRoute.reportToken);
  const [diagnosticMode, setDiagnosticMode] = useState<'none' | 'welcome' | 'running'>('none');
  const [practiceSkillId, setPracticeSkillId] = useState<string | null>(initialRoute.practiceSkillId);
  const [practiceKey, setPracticeKey] = useState(0);
  const [homeRefreshKey, setHomeRefreshKey] = useState(0);

  const [pendingOfflineCount, setPendingOfflineCount] = useState(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [moreToolsOpen, setMoreToolsOpen] = useState(false);

  const pushRouteUrl = useCallback(
    (
      tab: AppTab,
      opts?: { hubSection?: HubSection; practiceSkillId?: string | null; duelCode?: string | null }
    ) => {
      const nextPath = buildRoutePath(tab, opts);
      if (window.location.pathname !== nextPath) {
        window.history.pushState({ tab, ...opts }, '', nextPath);
      }
    },
    []
  );

  // Sync browser Back / Forward buttons cleanly with app state
  useEffect(() => {
    const onPopState = () => {
      const parsed = parseLocationRoute(window.location.pathname);
      setPublicReportToken(parsed.reportToken);
      setActiveTab(parsed.tab);
      setHubSection(parsed.hubSection);
      setPracticeSkillId(parsed.practiceSkillId);
      setPendingDuelCode(parsed.duelCode);
      setMobileMenuOpen(false);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const refreshProfile = useCallback(async () => {
    const me = await apiFetch<{ user: AuthUser; profile: any }>('/api/auth/me');
    setUser(me.user);
    setProfile(me.profile);
    return me;
  }, []);

  const refreshPendingOffline = useCallback(async (userId: number) => {
    try {
      const queued = await listQueuedAttemptsForUser(userId);
      setPendingOfflineCount(queued.length);
      return queued;
    } catch {
      return [];
    }
  }, []);

  const syncOfflineNow = useCallback(
    async (userId?: number) => {
      const targetUserId = userId ?? user?.id;
      if (!targetUserId || !navigator.onLine) return;
      try {
        const queued = await listQueuedAttemptsForUser(targetUserId);
        if (queued.length === 0) {
          setPendingOfflineCount(0);
          return;
        }
        const res = await apiFetch<{ syncedCount: number; duplicatesSkippedCount: number }>(
          '/api/sync/attempts',
          {
            method: 'POST',
            body: JSON.stringify({ items: queued }),
          }
        );
        await removeQueuedAttempts(queued.map((q) => q.idempotencyKey));
        setPendingOfflineCount(0);
        setHomeRefreshKey((k) => k + 1);
        pushToast(
          `Synced ${res.syncedCount} offline attempt${res.syncedCount === 1 ? '' : 's'} cleanly.`,
          'success'
        );
      } catch {
        // Keep queued in IndexedDB for next reconnect
      }
    },
    [user?.id, pushToast]
  );

  // Initial bootstrap: restore active HttpOnly cookie or bearer session, OR support ?autostart=1
  useEffect(() => {
    let cancelled = false;

    const bootstrap = async () => {
      try {
        const params = new URLSearchParams(window.location.search);
        const autostart = params.get('autostart') === '1';

        try {
          const me = await refreshProfile();
          if (!cancelled) {
            await refreshPendingOffline(me.user.id);
          }
          return;
        } catch {
          if (getAuthToken()) {
            setAuthToken(null);
          }
        }

        if (autostart) {
          const res = await apiFetch<{ token: string; user: AuthUser; profile: any }>(
            '/api/auth/login',
            {
              method: 'POST',
              body: JSON.stringify({
                email: 'amina@smartyou.ng',
                password: 'SmartYou2026!',
              }),
            }
          );
          if (!cancelled) {
            setAuthToken(res.token);
            setUser(res.user);
            setProfile(res.profile);
            setDiagnosticMode('none');
            await refreshPendingOffline(res.user.id);
          }
        }
      } catch {
        // Fall back to AuthOnboarding
      } finally {
        if (!cancelled) setBootstrapping(false);
      }
    };

    bootstrap();
    return () => {
      cancelled = true;
    };
  }, [refreshProfile, refreshPendingOffline]);

  // Auto-sync offline attempts whenever connection returns
  useEffect(() => {
    if (isOnline && user?.id) {
      syncOfflineNow(user.id);
    }
  }, [isOnline, user?.id, syncOfflineNow]);

  // Exit focus mode cleanly if returning to Home, Progress, Settings, Admin, or Proof
  useEffect(() => {
    if (['home', 'progress', 'settings', 'admin', 'proof'].includes(activeTab) && focusMode) {
      setFocusMode(false);
    }
  }, [activeTab, focusMode, setFocusMode]);

  // Gently prefetch the two most-visited post-login routes while browser is idle
  useEffect(() => {
    if (!user?.id) return;
    const prefetch = () => {
      import('./components/PracticeWorkspace').catch(() => {});
      import('./components/StudyHub').catch(() => {});
    };
    const w = window as unknown as {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (typeof w.requestIdleCallback === 'function') {
      const id = w.requestIdleCallback(prefetch, { timeout: 2500 });
      return () => w.cancelIdleCallback?.(id);
    }
    const timer = window.setTimeout(prefetch, 1400);
    return () => window.clearTimeout(timer);
  }, [user?.id]);

  const handleAuthenticated = async (payload: {
    user: AuthUser;
    profile: any;
    justRegistered?: boolean;
  }) => {
    setUser(payload.user);
    setProfile(payload.profile);
    setMobileMenuOpen(false);
    setFocusMode(false);

    if (pendingDuelCode) {
      setDiagnosticMode('none');
      setActiveTab('hub');
      setHubSection('duels');
      pushRouteUrl('hub', { hubSection: 'duels', duelCode: pendingDuelCode });
    } else if (payload.justRegistered) {
      setDiagnosticMode('welcome');
      setActiveTab('home');
      pushRouteUrl('home');
    } else {
      setDiagnosticMode('none');
      const currentParsed = parseLocationRoute(window.location.pathname);
      setActiveTab(currentParsed.tab);
      setHubSection(currentParsed.hubSection);
      setPracticeSkillId(currentParsed.practiceSkillId);
    }
    await refreshPendingOffline(payload.user.id);
  };

  const handleSignOut = async () => {
    try {
      await apiFetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // continue local cleanup even if offline
    }
    try {
      await clearOfflineQueueForLogout();
    } catch {
      // ignore IndexedDB clear errors
    }
    setAuthToken(null);
    try {
      // Dynamically load firebase auth only during logout so initial bundle stays lean
      const [{ signOut }, { auth }] = await Promise.all([
        import('firebase/auth'),
        import('./lib/firebase'),
      ]);
      await signOut(auth);
    } catch {
      // ignore if user signed in via local email/password
    }
    setUser(null);
    setProfile(null);
    setDiagnosticMode('none');
    setActiveTab('home');
    setPracticeSkillId(null);
    setPendingDuelCode(null);
    setPendingOfflineCount(0);
    setMobileMenuOpen(false);
    setFocusMode(false);
    pushRouteUrl('home');
  };

  const handleSwitchDemoAccount = async (email: string, targetTab: AppTab = 'home') => {
    await handleSignOut();
    try {
      const res = await apiFetch<{ token: string; user: AuthUser; profile: any }>(
        '/api/auth/login',
        {
          method: 'POST',
          body: JSON.stringify({ email, password: 'SmartYou2026!' }),
        }
      );
      setAuthToken(res.token);
      setUser(res.user);
      setProfile(res.profile);
      setDiagnosticMode('none');
      setActiveTab(targetTab);
      pushRouteUrl(targetTab);
      setHomeRefreshKey((k) => k + 1);
      pushToast(`Switched to ${res.user.firstName}'s account.`, 'info');
      await refreshPendingOffline(res.user.id);
    } catch {
      // User lands cleanly on auth screen if login fails
    }
  };

  const navigateToTab = (tab: AppTab, nextHubSection?: HubSection) => {
    if (tab === 'practice') {
      setPracticeSkillId(null);
    }
    if (tab === 'hub') {
      const sec = nextHubSection || hubSection;
      setHubSection(sec);
      setPendingDuelCode(null);
      pushRouteUrl('hub', { hubSection: sec });
    } else {
      pushRouteUrl(tab);
    }
    setActiveTab(tab);
    setMobileMenuOpen(false);
  };

  const navigateToPractice = (skillId: string | null) => {
    setPracticeSkillId(skillId);
    setPracticeKey((k) => k + 1);
    setActiveTab('practice');
    pushRouteUrl('practice', { practiceSkillId: skillId });
    setMobileMenuOpen(false);
  };

  if (publicReportToken) {
    return (
      <>
        <Suspense
          fallback={
            <div className="flex min-h-screen items-center justify-center bg-[#F7F8F6] dark:bg-slate-950">
              <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
                Loading Parent Readiness Report…
              </p>
            </div>
          }
        >
          <ParentReportView
            token={publicReportToken}
            onExitToHome={() => {
              setPublicReportToken(null);
              pushRouteUrl(user ? 'progress' : 'home');
              if (user) setActiveTab('progress');
            }}
          />
        </Suspense>
        <ToastViewport />
      </>
    );
  }

  if (bootstrapping) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F7F8F6] px-4 dark:bg-slate-950">
        <div className="text-center space-y-3">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-[#0B6E4F] text-white font-bold text-lg">
            S
          </div>
          <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
            Loading SmartYou…
          </p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <>
        <Suspense
          fallback={
            <div className="flex min-h-screen items-center justify-center bg-[#F7F8F6] dark:bg-slate-950">
              <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
                Loading SmartYou…
              </p>
            </div>
          }
        >
          <AuthOnboarding
            pendingDuelCode={pendingDuelCode}
            onAuthenticated={handleAuthenticated}
          />
        </Suspense>
        <ToastViewport />
      </>
    );
  }

  if (diagnosticMode !== 'none') {
    return (
      <div className="min-h-screen bg-[#F7F8F6] dark:bg-slate-950">
        <Suspense fallback={<div className="mx-auto max-w-4xl p-6"><CardListSkeleton rows={3} /></div>}>
          <DiagnosticFlow
            firstName={user.firstName}
            initialMode={diagnosticMode === 'welcome' ? 'welcome' : 'running'}
            onFinishToHome={async (recommendedSkillId) => {
              await refreshProfile().catch(() => {});
              setDiagnosticMode('none');
              setHomeRefreshKey((k) => k + 1);
              if (recommendedSkillId) {
                navigateToPractice(recommendedSkillId);
              } else {
                navigateToTab('home');
              }
            }}
            onPausedToHome={async () => {
              await refreshProfile().catch(() => {});
              setDiagnosticMode('none');
              setHomeRefreshKey((k) => k + 1);
              navigateToTab('home');
            }}
          />
        </Suspense>
        <ToastViewport />
      </div>
    );
  }

  const studyNav: Array<{ id: AppTab; label: string; mobileLabel: string; icon: React.ReactNode }> = [
    { id: 'home', label: 'Home', mobileLabel: 'Home', icon: <Home className="h-[18px] w-[18px]" /> },
    { id: 'hub', label: 'Study Hub', mobileLabel: 'Hub', icon: <Compass className="h-[18px] w-[18px]" /> },
    { id: 'practice', label: 'Practice', mobileLabel: 'Practice', icon: <BookOpen className="h-[18px] w-[18px]" /> },
    { id: 'flashcards', label: 'Flashcards', mobileLabel: 'Cards', icon: <Layers className="h-[18px] w-[18px]" /> },
    { id: 'mistakes', label: 'Mistakes', mobileLabel: 'Mistakes', icon: <FileWarning className="h-[18px] w-[18px]" /> },
    { id: 'progress', label: 'Progress', mobileLabel: 'Progress', icon: <BarChart3 className="h-[18px] w-[18px]" /> },
    { id: 'settings', label: 'Settings', mobileLabel: 'Settings', icon: <Settings className="h-[18px] w-[18px]" /> },
  ];

  const isStaff = user.role !== 'student';

  const tabMeta: Record<AppTab, { title: string; group: string }> = {
    home: { title: 'Today’s Briefing', group: 'Workspace' },
    hub: { title: 'Study Hub', group: 'Workspace' },
    practice: { title: 'Guided Practice', group: 'Workspace' },
    flashcards: { title: 'Spaced Flashcards', group: 'Revision' },
    mistakes: { title: 'Mistake Notebook', group: 'Revision' },
    progress: { title: 'Readiness & Progress', group: 'Analytics' },
    mock: { title: 'Timed CBT Mock', group: 'Examination' },
    settings: { title: 'Account & Targets', group: 'Preferences' },
    admin: { title: 'Teacher & Author Studio', group: 'Educator' },
    proof: { title: 'Personalisation & Pilot', group: 'Educator' },
  };
  const currentTabMeta = tabMeta[activeTab] || { title: 'Workspace', group: 'SmartYou' };

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-stone-900 transition-colors dark:bg-[#0A0D10] dark:text-stone-100">
      {/* Focus Mode Slim Floating Bar */}
      {focusMode && (
        <div className="no-print sticky top-0 z-40 border-b border-stone-200/80 bg-[#FAF9F6]/92 backdrop-blur-xl dark:border-white/[0.08] dark:bg-[#0A0D10]/92">
          <div className="mx-auto flex h-12 max-w-5xl items-center justify-between px-4 sm:px-6">
            <div className="flex items-center gap-2.5">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#084C37] font-display text-xs font-semibold text-white">
                S
              </span>
              <span className="font-display text-sm font-semibold tracking-tight text-stone-950 dark:text-stone-50">
                SmartYou Focus
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
                onClick={toggleTheme}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-stone-200 text-stone-700 hover:bg-stone-100 dark:border-white/10 dark:text-stone-200 dark:hover:bg-white/[0.06]"
              >
                {theme === 'dark' ? <Sun className="h-4 w-4 text-[#D4AF6A]" /> : <Moon className="h-4 w-4" />}
              </button>
              <button
                type="button"
                onClick={() => setFocusMode(false)}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-stone-900 px-3 text-xs font-semibold text-white whitespace-nowrap hover:bg-stone-800 dark:bg-stone-100 dark:text-stone-950 dark:hover:bg-white"
              >
                <Minimize2 className="h-3.5 w-3.5" />
                Exit focus
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Compact Mobile Top Bar (48px) — hidden in Focus Mode */}
      {!focusMode && (
        <header className="no-print md:hidden sticky top-0 z-30 flex h-12 items-center justify-between border-b border-stone-200/80 bg-[#FAF9F6]/92 px-4 backdrop-blur-xl dark:border-white/[0.08] dark:bg-[#0A0D10]/92">
          <button
            type="button"
            onClick={() => navigateToTab('home')}
            className="flex items-center gap-2 whitespace-nowrap shrink-0"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#084C37] font-display text-xs font-semibold text-white">
              S
            </span>
            <span className="font-display text-base font-semibold tracking-tight text-stone-950 dark:text-stone-50">
              SmartYou
            </span>
          </button>

          <div className="flex items-center gap-1.5 text-xs">
            <button
              type="button"
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              onClick={toggleTheme}
              className="flex h-10 w-10 items-center justify-center rounded-lg text-stone-600 hover:bg-stone-100 dark:text-stone-300 dark:hover:bg-white/[0.06]"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4 text-[#D4AF6A]" /> : <Moon className="h-4 w-4" />}
            </button>
            <span className="font-semibold text-stone-700 truncate max-w-[96px] dark:text-stone-200">
              {user.firstName}
            </span>
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-stone-300 px-2.5 text-xs font-semibold text-stone-700 whitespace-nowrap dark:border-white/15 dark:text-stone-200"
            >
              <LogOut className="h-3.5 w-3.5" />
              Out
            </button>
          </div>
        </header>
      )}

      <div className="flex min-h-screen">
        {/* Unified Collapsible Desktop Left Sidebar */}
        {!focusMode && (
          <aside
            aria-label="Workspace navigation"
            className={`no-print hidden md:flex md:flex-col md:sticky md:top-0 md:h-screen shrink-0 border-r border-stone-200/80 bg-white transition-all duration-200 dark:border-white/[0.08] dark:bg-[#11161B] ${
              sidebarCollapsed ? 'w-[76px]' : 'w-[248px]'
            }`}
          >
            {/* Brand + Collapse */}
            <div className="flex h-16 items-center justify-between border-b border-stone-200/70 px-4 dark:border-white/[0.07]">
              <button
                type="button"
                onClick={() => navigateToTab('home')}
                className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#084C37] font-display text-sm font-semibold text-white">
                  S
                </span>
                {!sidebarCollapsed && (
                  <span className="font-display text-lg font-semibold tracking-tight text-stone-950 dark:text-stone-50">
                    SmartYou
                  </span>
                )}
              </button>
              <button
                type="button"
                aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                onClick={() => setSidebarCollapsed((c) => !c)}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-stone-500 transition-colors hover:bg-stone-100 hover:text-stone-900 dark:text-stone-400 dark:hover:bg-white/[0.06] dark:hover:text-white"
              >
                {sidebarCollapsed ? (
                  <ChevronRight className="h-4 w-4" />
                ) : (
                  <ChevronLeft className="h-4 w-4" />
                )}
              </button>
            </div>

            {/* Primary Study Navigation */}
            <div className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
              {/* Primary Action: Timed CBT Mock */}
              <button
                type="button"
                onClick={() => navigateToTab('mock')}
                title="Timed CBT Mock"
                className={`flex min-h-[42px] w-full items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap ${
                  activeTab === 'mock'
                    ? 'bg-stone-900 text-white dark:bg-emerald-500 dark:text-stone-950'
                    : 'bg-[#084C37] text-white hover:bg-[#063A2A] dark:bg-emerald-600 dark:hover:bg-emerald-500'
                }`}
              >
                <Timer className="h-4 w-4 shrink-0" />
                {!sidebarCollapsed && <span>Timed CBT Mock</span>}
              </button>

              <nav aria-label="Primary navigation" className="space-y-1">
                {studyNav.map((item) => {
                  const active = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      title={sidebarCollapsed ? item.label : undefined}
                      onClick={() => navigateToTab(item.id)}
                      aria-current={active ? 'page' : undefined}
                      className={`flex min-h-[40px] w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
                        sidebarCollapsed ? 'justify-center' : ''
                      } ${
                        active
                          ? 'bg-[#084C37]/[0.08] font-semibold text-[#084C37] dark:bg-emerald-400/10 dark:text-emerald-300'
                          : 'text-stone-600 hover:bg-stone-100/80 hover:text-stone-950 dark:text-stone-300 dark:hover:bg-white/[0.05] dark:hover:text-white'
                      }`}
                    >
                      <span className="shrink-0">{item.icon}</span>
                      {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                    </button>
                  );
                })}
              </nav>

              {/* Staff / Role & Governance Tools */}
              <div className="border-t border-slate-100 pt-3 dark:border-slate-800/80">
                {isStaff ? (
                  <div className="space-y-1">
                    <button
                      type="button"
                      title="Teacher & Content Studio"
                      onClick={() => navigateToTab('admin')}
                      className={`flex min-h-[40px] w-full items-center gap-3 rounded-xl px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                        sidebarCollapsed ? 'justify-center' : ''
                      } ${
                        activeTab === 'admin'
                          ? 'bg-emerald-50 text-[#0B6E4F] dark:bg-emerald-950/60 dark:text-emerald-300'
                          : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/70'
                      }`}
                    >
                      <ShieldCheck className="h-4 w-4 shrink-0" />
                      {!sidebarCollapsed && <span>Teacher Studio</span>}
                    </button>
                    <button
                      type="button"
                      title="Personalisation Proof & Pilot"
                      onClick={() => navigateToTab('proof')}
                      className={`flex min-h-[40px] w-full items-center gap-3 rounded-xl px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                        sidebarCollapsed ? 'justify-center' : ''
                      } ${
                        activeTab === 'proof'
                          ? 'bg-emerald-50 text-[#0B6E4F] dark:bg-emerald-950/60 dark:text-emerald-300'
                          : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/70'
                      }`}
                    >
                      <Users className="h-4 w-4 shrink-0" />
                      {!sidebarCollapsed && <span>Proof &amp; Pilot</span>}
                    </button>
                  </div>
                ) : (
                  <div className="space-y-1">
                    {!sidebarCollapsed && (
                      <button
                        type="button"
                        aria-expanded={moreToolsOpen}
                        onClick={() => setMoreToolsOpen((v) => !v)}
                        className="flex min-h-[36px] w-full items-center justify-between rounded-lg px-3 text-xs font-semibold text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
                      >
                        <span>Educator &amp; Pilot</span>
                        <ChevronDown
                          className={`h-3.5 w-3.5 transition-transform ${
                            moreToolsOpen ? 'rotate-180' : ''
                          }`}
                        />
                      </button>
                    )}
                    {(moreToolsOpen || sidebarCollapsed || activeTab === 'admin' || activeTab === 'proof') && (
                      <div className="space-y-1">
                        <button
                          type="button"
                          title="Personalisation Proof & Pilot"
                          onClick={() => navigateToTab('proof')}
                          className={`flex min-h-[38px] w-full items-center gap-3 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                            sidebarCollapsed ? 'justify-center' : ''
                          } ${
                            activeTab === 'proof'
                              ? 'bg-emerald-50 text-[#0B6E4F] dark:bg-emerald-950/60 dark:text-emerald-300'
                              : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-slate-200'
                          }`}
                        >
                          <Users className="h-4 w-4 shrink-0" />
                          {!sidebarCollapsed && <span>Proof &amp; Pilot</span>}
                        </button>
                        <button
                          type="button"
                          title="Teacher & Content Studio"
                          onClick={() => navigateToTab('admin')}
                          className={`flex min-h-[38px] w-full items-center gap-3 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                            sidebarCollapsed ? 'justify-center' : ''
                          } ${
                            activeTab === 'admin'
                              ? 'bg-emerald-50 text-[#0B6E4F] dark:bg-emerald-950/60 dark:text-emerald-300'
                              : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-slate-200'
                          }`}
                        >
                          <ShieldCheck className="h-4 w-4 shrink-0" />
                          {!sidebarCollapsed && <span>Teacher Studio</span>}
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Sidebar Footer: Theme Switch, PWA Install & Account */}
            <div className="border-t border-stone-200/70 p-3 space-y-2 dark:border-white/[0.07]">
              {!sidebarCollapsed && (
                <div className="px-1">
                  <PWAInstallButton compact />
                </div>
              )}

              <button
                type="button"
                onClick={toggleTheme}
                title={theme === 'dark' ? 'Switch to light mode' : 'Switch to night study mode'}
                className={`flex min-h-[38px] w-full items-center gap-2.5 rounded-lg border border-stone-200/90 bg-[#FAF9F6] px-3 text-xs font-medium text-stone-700 transition-colors hover:bg-stone-100 dark:border-white/[0.08] dark:bg-[#0A0D10] dark:text-stone-200 dark:hover:bg-white/[0.05] ${
                  sidebarCollapsed ? 'justify-center px-0' : ''
                }`}
              >
                {theme === 'dark' ? (
                  <Sun className="h-4 w-4 shrink-0 text-[#D4AF6A]" />
                ) : (
                  <Moon className="h-4 w-4 shrink-0 text-stone-600" />
                )}
                {!sidebarCollapsed && (
                  <span>{theme === 'dark' ? 'Light mode' : 'Night study mode'}</span>
                )}
              </button>

              <div
                className={`flex items-center gap-2 rounded-lg px-2 py-1.5 ${
                  sidebarCollapsed ? 'justify-center' : 'justify-between'
                }`}
              >
                {!sidebarCollapsed && (
                  <button
                    type="button"
                    onClick={() => navigateToTab('settings')}
                    className="flex min-w-0 items-center gap-2.5 text-left hover:opacity-80"
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-stone-200/90 bg-[#FAF9F6] font-display text-xs font-semibold text-[#084C37] dark:border-white/10 dark:bg-[#0A0D10] dark:text-emerald-300">
                      {(user.firstName || 'S').slice(0, 1).toUpperCase()}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-xs font-semibold text-stone-900 dark:text-stone-100">
                        {user.firstName}
                      </span>
                      <span className="block truncate text-[11px] text-stone-500 dark:text-stone-400">
                        {user.role === 'student' ? 'Student' : user.role}
                      </span>
                    </span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleSignOut}
                  title="Sign out / Switch account"
                  className="inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-lg px-2 text-xs font-medium text-stone-500 transition-colors hover:bg-rose-50 hover:text-rose-700 dark:text-stone-400 dark:hover:bg-rose-950/40 dark:hover:text-rose-300"
                >
                  <LogOut className="h-4 w-4" />
                  {!sidebarCollapsed && <span>Out</span>}
                </button>
              </div>
            </div>
          </aside>
        )}

        {/* Right Content Column */}
        <div className="min-w-0 flex-1 flex flex-col pb-20 md:pb-12">
          {/* Desktop Contextual Workspace Header Bar (Breadcrumb + Quiet Goal Context + 1 Primary Action) */}
          {!focusMode && (
            <div className="no-print hidden md:flex sticky top-0 z-20 h-16 items-center justify-between gap-6 border-b border-stone-200/80 bg-[#FAF9F6]/90 px-6 backdrop-blur-xl dark:border-white/[0.08] dark:bg-[#0A0D10]/90">
              <div className="flex items-center gap-2 text-xs text-stone-500 dark:text-stone-400 min-w-0">
                <span className="whitespace-nowrap">{currentTabMeta.group}</span>
                <span aria-hidden="true">/</span>
                <span className="truncate font-semibold text-stone-900 dark:text-stone-100">
                  {currentTabMeta.title}
                </span>
              </div>

              <div className="flex items-center gap-5 shrink-0">
                <div className="hidden lg:flex items-center gap-2.5 text-xs text-stone-500 dark:text-stone-400 whitespace-nowrap">
                  <span>
                    Target{' '}
                    <strong className="font-mono font-semibold text-stone-900 tabular-nums dark:text-stone-100">
                      {profile?.utmeTarget || 300}/400
                    </strong>
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{(profile?.exams || ['UTME']).join(' + ')}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{(profile?.subjects || []).length} subjects</span>
                </div>

                {activeTab !== 'practice' ? (
                  <button
                    type="button"
                    onClick={() => navigateToPractice(null)}
                    className="inline-flex min-h-[38px] items-center justify-center rounded-lg bg-[#084C37] px-4 py-1.5 text-xs font-semibold text-white whitespace-nowrap transition-colors hover:bg-[#063A2A] dark:bg-emerald-600 dark:hover:bg-emerald-500"
                  >
                    Start Practice
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => navigateToTab('hub', 'papers')}
                    className="inline-flex min-h-[38px] items-center justify-center rounded-lg border border-stone-300 bg-white px-4 py-1.5 text-xs font-semibold text-stone-800 whitespace-nowrap transition-colors hover:border-[#084C37] hover:text-[#084C37] dark:border-white/15 dark:bg-[#11161B] dark:text-stone-100 dark:hover:border-emerald-400"
                  >
                    Exam &amp; Practice Papers
                  </button>
                )}
              </div>
            </div>
          )}

          <OfflineBanner pendingCount={pendingOfflineCount} onSyncNow={() => syncOfflineNow()} />

          <main
            className={`mx-auto w-full flex-1 px-4 py-6 sm:px-6 sm:py-8 ${
              focusMode ? 'max-w-4xl' : 'max-w-6xl'
            }`}
          >
            <Suspense
              fallback={
                activeTab === 'home' ? <HomeDashboardSkeleton /> : <CardListSkeleton rows={4} />
              }
            >
              {activeTab === 'home' && (
                <HomeDashboard
                  key={`home-${user.id}-${homeRefreshKey}`}
                  userId={user.id}
                  userFirstName={user.firstName}
                  profile={profile}
                  onStartPlan={(skillId) => navigateToPractice(skillId)}
                  onReviewMistakes={() => navigateToTab('mistakes')}
                  onOpenCatalogue={() => navigateToTab('hub', 'papers')}
                  onOpenHubSection={(sec) => navigateToTab('hub', sec)}
                  onStartMock={() => navigateToTab('mock')}
                  onResumeDiagnostic={() => setDiagnosticMode('running')}
                  onProfileUpdated={(updatedProfile) => {
                    setProfile(updatedProfile);
                    setHomeRefreshKey((k) => k + 1);
                  }}
                />
              )}

              {activeTab === 'hub' && (
                <StudyHub
                  key={`hub-${user.id}`}
                  profile={profile}
                  initialSection={hubSection}
                  initialDuelCode={pendingDuelCode}
                  onSectionChange={(sec) => {
                    setHubSection(sec);
                    setPendingDuelCode(null);
                    pushRouteUrl('hub', { hubSection: sec });
                  }}
                  onPracticeSkill={(skillId) => navigateToPractice(skillId)}
                  onProfileUpdated={(updatedProfile) => {
                    setProfile(updatedProfile);
                    setHomeRefreshKey((k) => k + 1);
                  }}
                  onAttemptOrMockSaved={() => setHomeRefreshKey((k) => k + 1)}
                />
              )}

              {activeTab === 'practice' && (
                <PracticeWorkspace
                  key={`practice-${user.id}-${practiceSkillId || 'all'}-${practiceKey}`}
                  userId={user.id}
                  initialSkillId={practiceSkillId}
                  onAttemptSaved={() => setHomeRefreshKey((k) => k + 1)}
                  onOfflineQueued={() => refreshPendingOffline(user.id)}
                />
              )}

              {activeTab === 'mistakes' && (
                <MistakeNotebook
                  key={`mistakes-${user.id}-${homeRefreshKey}`}
                  onRetestSaved={() => setHomeRefreshKey((k) => k + 1)}
                />
              )}

              {activeTab === 'flashcards' && (
                <FlashcardsView key={`cards-${user.id}`} userId={user.id} />
              )}

              {activeTab === 'progress' && (
                <ProgressView
                  key={`progress-${user.id}-${homeRefreshKey}`}
                  userFirstName={user.firstName}
                  profile={profile}
                  onPracticeSkill={(skillId) => navigateToPractice(skillId)}
                  onStartMock={() => navigateToTab('mock')}
                />
              )}

              {activeTab === 'mock' && (
                <CbtMockRunner
                  key={`mock-${user.id}`}
                  profile={profile}
                  userFirstName={user.firstName}
                  userId={user.id}
                  onMockSubmitted={() => setHomeRefreshKey((k) => k + 1)}
                />
              )}

              {activeTab === 'settings' && (
                <SettingsView
                  key={`settings-${user.id}`}
                  user={user}
                  profile={profile}
                  onUpdated={(updated) => {
                    setUser(updated.user);
                    setProfile(updated.profile);
                    setHomeRefreshKey((k) => k + 1);
                  }}
                />
              )}

              {activeTab === 'admin' && (
                <AdminContentStudio
                  key={`admin-${user.id}-${user.role}`}
                  userRole={user.role}
                  onSwitchAccount={(email) => handleSwitchDemoAccount(email, 'admin')}
                />
              )}

              {activeTab === 'proof' && (
                <ProofAndPilotView
                  key={`proof-${user.id}`}
                  onSwitchAccount={(email) => handleSwitchDemoAccount(email, 'home')}
                />
              )}
            </Suspense>
          </main>
        </div>
      </div>

      {/* Mobile Bottom Tab Bar (64px; combined with 48px top bar = 112px <= 15% of mobile viewport) */}
      {!focusMode && (
        <nav
          aria-label="Mobile navigation"
          className="no-print md:hidden fixed inset-x-0 bottom-0 z-30 flex h-16 items-center justify-around border-t border-stone-200/80 bg-[#FAF9F6]/95 px-2 backdrop-blur-xl dark:border-white/[0.08] dark:bg-[#0A0D10]/95"
        >
          {studyNav.slice(0, 4).map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateToTab(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`flex min-h-[44px] min-w-[56px] flex-col items-center justify-center gap-0.5 rounded-lg px-2 text-[11px] font-semibold transition-colors ${
                  active
                    ? 'text-[#084C37] dark:text-emerald-300'
                    : 'text-stone-500 dark:text-stone-400'
                }`}
              >
                {item.icon}
                <span>{item.mobileLabel}</span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-expanded={mobileMenuOpen}
            className={`flex min-h-[44px] min-w-[56px] flex-col items-center justify-center gap-0.5 rounded-lg px-2 text-[11px] font-semibold transition-colors ${
              mobileMenuOpen ||
              ['mistakes', 'progress', 'mock', 'settings', 'admin', 'proof'].includes(activeTab)
                ? 'text-[#084C37] dark:text-emerald-300'
                : 'text-stone-500 dark:text-stone-400'
            }`}
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            <span>More</span>
          </button>
        </nav>
      )}

      {/* Mobile Bottom Sheet Drawer */}
      {mobileMenuOpen && !focusMode && (
        <div
          className="md:hidden fixed inset-0 z-40 flex items-end bg-slate-950/50 backdrop-blur-xs"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            className="sy-enter w-full rounded-t-3xl border-t border-slate-200 bg-white p-5 pb-20 space-y-2 dark:border-slate-800 dark:bg-slate-900"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-2 h-1.5 w-10 rounded-full bg-slate-300 dark:bg-slate-700" />
            <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
              <span className="text-sm font-bold text-slate-900 dark:text-white">Study tools</span>
              <button
                type="button"
                aria-label="Close menu"
                onClick={() => setMobileMenuOpen(false)}
                className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 dark:text-slate-400"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => navigateToTab('mock')}
              className="flex w-full min-h-[48px] items-center gap-3 rounded-xl bg-[#0B6E4F] px-3.5 text-sm font-semibold text-white"
            >
              <Timer className="h-5 w-5" />
              Timed CBT Mock Exam
            </button>

            <button
              type="button"
              onClick={() => navigateToTab('mistakes')}
              className="flex w-full min-h-[48px] items-center gap-3 rounded-xl px-3 text-sm font-semibold text-slate-800 hover:bg-slate-50 dark:text-slate-100 dark:hover:bg-slate-800"
            >
              <FileWarning className="h-5 w-5 text-[#0B6E4F] dark:text-emerald-400" />
              Mistake Notebook
            </button>

            <button
              type="button"
              onClick={() => navigateToTab('progress')}
              className="flex w-full min-h-[48px] items-center gap-3 rounded-xl px-3 text-sm font-semibold text-slate-800 hover:bg-slate-50 dark:text-slate-100 dark:hover:bg-slate-800"
            >
              <BarChart3 className="h-5 w-5 text-[#0B6E4F] dark:text-emerald-400" />
              Progress You Can Trust
            </button>

            <button
              type="button"
              onClick={() => navigateToTab('settings')}
              className="flex w-full min-h-[48px] items-center gap-3 rounded-xl px-3 text-sm font-semibold text-slate-800 hover:bg-slate-50 dark:text-slate-100 dark:hover:bg-slate-800"
            >
              <Settings className="h-5 w-5 text-[#0B6E4F] dark:text-emerald-400" />
              Settings &amp; Profile
            </button>

            <button
              type="button"
              onClick={() => navigateToTab('proof')}
              className="flex w-full min-h-[48px] items-center gap-3 rounded-xl px-3 text-sm font-semibold text-slate-800 hover:bg-slate-50 dark:text-slate-100 dark:hover:bg-slate-800"
            >
              <Users className="h-5 w-5 text-[#0B6E4F] dark:text-emerald-400" />
              Personalisation Proof &amp; Pilot
            </button>

            <button
              type="button"
              onClick={() => navigateToTab('admin')}
              className="flex w-full min-h-[48px] items-center gap-3 rounded-xl px-3 text-sm font-semibold text-slate-800 hover:bg-slate-50 dark:text-slate-100 dark:hover:bg-slate-800"
            >
              <ShieldCheck className="h-5 w-5 text-[#0B6E4F] dark:text-emerald-400" />
              Teacher &amp; Content Studio
            </button>

            <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-3 dark:border-slate-800">
              <button
                type="button"
                onClick={toggleTheme}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-200 px-3.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200"
              >
                {theme === 'dark' ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
                {theme === 'dark' ? 'Light' : 'Night'}
              </button>
              <PWAInstallButton compact />
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 text-xs font-semibold text-red-800 dark:border-red-900 dark:bg-red-950/60 dark:text-red-200"
              >
                <LogOut className="h-4 w-4" />
                Sign out
              </button>
            </div>
          </div>
        </div>
      )}

      <ToastViewport />
    </div>
  );
}

export default function App() {
  return (
    <FirebaseErrorBoundary>
      <FirebaseProvider>
        <UiPreferencesProvider>
          <SmartYouAppShell />
        </UiPreferencesProvider>
      </FirebaseProvider>
    </FirebaseErrorBoundary>
  );
}
