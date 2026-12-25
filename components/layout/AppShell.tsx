'use client';

import React, { useMemo, useRef, useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Bell,
  BookOpen,
  Bot,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Gauge,
  LayoutDashboard,
  Lightbulb,
  LogOut,
  Menu,
  Moon,
  Search,
  Server,
  Settings,
  Siren,
  Sun,
  User as UserIcon,
  X,
} from 'lucide-react';
import { useLoadMind } from '@/context/LoadMindContext';
import type { Environment } from '@/types/loadmind';

interface NavGroup {
  label: string;
  items: { label: string; href: string; icon: React.ElementType; matchPrefix?: boolean }[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Overview',
    items: [{ label: 'Dashboard', href: '/', icon: LayoutDashboard }],
  },
  {
    label: 'Monitoring',
    items: [
      { label: 'API Monitoring', href: '/monitoring', icon: Activity, matchPrefix: true },
      { label: 'Traffic Analytics', href: '/analytics', icon: BarChart3 },
      { label: 'Infrastructure', href: '/infrastructure', icon: Server },
    ],
  },
  {
    label: 'Intelligence',
    items: [
      { label: 'AI Assistant', href: '/assistant', icon: Bot },
      { label: 'Anomaly Detection', href: '/anomalies', icon: AlertTriangle, matchPrefix: true },
      { label: 'Recommendations', href: '/recommendations', icon: Lightbulb },
    ],
  },
  {
    label: 'Testing',
    items: [
      { label: 'Load Testing', href: '/load-testing', icon: Gauge },
      { label: 'Incidents', href: '/incidents', icon: Siren, matchPrefix: true },
    ],
  },
  {
    label: 'System',
    items: [
      { label: 'Settings', href: '/settings', icon: Settings },
      { label: 'Documentation', href: '/docs', icon: BookOpen },
    ],
  },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    dataMode,
    setDataMode,
    theme,
    setTheme,
    environment,
    setEnvironment,
    projects,
    selectedProject,
    setSelectedProjectId,
    globalSearch,
    setGlobalSearch,
    session,
    logout,
    notifications,
    markAllNotificationsRead,
    markNotificationRead,
    endpoints,
    incidents,
    anomalies,
  } = useLoadMind();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);

  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLDivElement>(null);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) setNotifOpen(false);
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) setProfileOpen(false);
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) setSearchFocused(false);
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const searchResults = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    if (!q) return [];
    const epMatches = endpoints
      .filter((e) => e.path.toLowerCase().includes(q) || e.service.toLowerCase().includes(q))
      .slice(0, 3)
      .map((e) => ({ type: 'Endpoint', title: `${e.method} ${e.path}`, href: `/monitoring/${e.id}` }));
    const incMatches = incidents
      .filter((i) => i.title.toLowerCase().includes(q) || i.id.toLowerCase().includes(q))
      .slice(0, 2)
      .map((i) => ({ type: 'Incident', title: `${i.id} · ${i.title}`, href: `/incidents/${i.id}` }));
    const anMatches = anomalies
      .filter((a) => a.id.toLowerCase().includes(q) || a.metric.toLowerCase().includes(q))
      .slice(0, 2)
      .map((a) => ({ type: 'Anomaly', title: `${a.id} · ${a.metric}`, href: `/anomalies/${a.id}` }));
    return [...epMatches, ...incMatches, ...anMatches];
  }, [globalSearch, endpoints, incidents, anomalies]);

  const isActiveRoute = (href: string, matchPrefix?: boolean) => {
    if (href === '/') return pathname === '/';
    return matchPrefix ? pathname.startsWith(href) : pathname === href;
  };

  const renderSidebarContent = (isMobile = false) => {
    const isNarrow = !isMobile && collapsed;
    return (
      <div className="flex flex-col h-full">
        {/* Brand */}
        <div className={`h-14 flex items-center border-b border-border-subtle px-4 shrink-0 ${isNarrow ? 'justify-center' : 'justify-between'}`}>
          <Link
            href="/"
            onClick={() => setMobileOpen(false)}
            className="flex items-center gap-2.5 text-text-primary hover:opacity-90 transition-opacity min-w-0"
          >
            <div className="w-7 h-7 rounded-md bg-gradient-to-br from-accent to-accent-violet flex items-center justify-center shrink-0">
              <Activity className="w-4 h-4 text-white" strokeWidth={2.2} />
            </div>
            {!isNarrow && (
              <span className="font-semibold tracking-[0.06em] text-sm whitespace-nowrap shrink-0">
                LOADMIND
              </span>
            )}
          </Link>
          {isMobile ? (
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation menu"
              className="p-1.5 rounded-md text-text-muted hover:text-text-primary"
            >
              <X className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setCollapsed((v) => !v)}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className={`p-1 rounded-md text-text-muted hover:text-text-primary hover:bg-surface-hover transition-colors ${isNarrow ? 'hidden' : ''}`}
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Expand button when collapsed */}
        {isNarrow && (
          <div className="flex justify-center pt-2">
            <button
              type="button"
              onClick={() => setCollapsed(false)}
              aria-label="Expand sidebar"
              className="p-1.5 rounded-md text-text-muted hover:text-text-primary hover:bg-surface-hover transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Project selector */}
        {!isNarrow && (
          <div className="px-3 pt-3 pb-2 shrink-0">
            <label htmlFor={isMobile ? 'mobile-project-select' : 'sidebar-project-select'} className="sr-only">
              Select project
            </label>
            <div className="relative">
              <select
                id={isMobile ? 'mobile-project-select' : 'sidebar-project-select'}
                value={selectedProject.id}
                onChange={(e) => setSelectedProjectId(e.target.value)}
                className="w-full appearance-none rounded-md border border-border-subtle bg-surface-elevated px-3 py-2 pr-8 text-xs font-medium text-text-primary focus:border-accent focus:outline-none truncate"
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-text-muted pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2" />
            </div>
            <p className="text-[11px] font-mono text-text-muted mt-1 px-0.5 truncate">
              {selectedProject.region} · {selectedProject.activeEndpoints} endpoints
            </p>
          </div>
        )}

        {/* Navigation groups */}
        <nav className="flex-1 overflow-y-auto px-2.5 py-2 space-y-4" aria-label="Primary navigation">
          {NAV_GROUPS.map((group) => (
            <div key={group.label}>
              {!isNarrow && (
                <div className="px-2.5 pb-1.5 text-[11px] font-medium text-text-muted">
                  {group.label}
                </div>
              )}
              <ul className="space-y-0.5">
                {group.items.map((item) => {
                  const active = isActiveRoute(item.href, item.matchPrefix);
                  const Icon = item.icon;
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        onClick={() => setMobileOpen(false)}
                        title={isNarrow ? item.label : undefined}
                        aria-current={active ? 'page' : undefined}
                        className={`relative flex items-center gap-2.5 rounded-md px-2.5 py-2 text-[13px] font-medium transition-colors whitespace-nowrap ${
                          isNarrow ? 'justify-center' : ''
                        } ${
                          active
                            ? 'bg-accent/12 text-text-primary'
                            : 'text-text-secondary hover:text-text-primary hover:bg-surface-hover'
                        }`}
                      >
                        <Icon
                          className={`w-4 h-4 shrink-0 ${active ? 'text-accent' : 'text-text-muted'}`}
                        />
                        {!isNarrow && <span className="truncate">{item.label}</span>}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        {/* Data mode switch & user profile */}
        <div className="border-t border-border-subtle p-3 space-y-2.5 shrink-0">
          {!isNarrow && (
            <div className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-md bg-surface-elevated border border-border-subtle">
              <span className="text-[11px] font-mono font-medium text-text-secondary whitespace-nowrap">
                {dataMode === 'demo' ? 'DEMO MODE' : 'LIVE API'}
              </span>
              <button
                type="button"
                onClick={() => setDataMode(dataMode === 'demo' ? 'live' : 'demo')}
                className="text-[11px] font-medium text-accent hover:underline whitespace-nowrap shrink-0"
              >
                {dataMode === 'demo' ? 'Use Live' : 'Use Demo'}
              </button>
            </div>
          )}

          <div className={`flex items-center gap-2.5 ${isNarrow ? 'justify-center' : ''}`}>
            <div className="relative w-8 h-8 rounded-full overflow-hidden border border-border-strong shrink-0 bg-surface-elevated">
              <Image
                src={session?.user.avatarUrl || '/images/developer-avatar.jpg'}
                alt={session?.user.name || 'Developer avatar'}
                fill
                sizes="32px"
                className="object-cover"
                referrerPolicy="no-referrer"
              />
            </div>
            {!isNarrow && (
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium text-text-primary truncate">
                  {session?.user.name || 'Guest Developer'}
                </p>
                <p className="text-[11px] text-text-muted truncate">
                  {session?.user.role || 'Signed out'}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen flex bg-canvas text-text-primary">
      {/* Desktop persistent sidebar */}
      <aside
        className={`hidden lg:flex flex-col shrink-0 border-r border-border-subtle bg-surface sticky top-0 h-screen transition-[width] duration-200 ${
          collapsed ? 'w-[68px]' : 'w-[248px]'
        }`}
      >
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="absolute inset-0 bg-black/60"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-[264px] max-w-[85vw] bg-surface border-r border-border-subtle h-full">
            {renderSidebarContent(true)}
          </aside>
        </div>
      )}

      {/* Main viewport */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top bar */}
        <header className="sticky top-0 z-30 h-14 border-b border-border-subtle bg-surface/95 backdrop-blur-sm px-4 lg:px-6 flex items-center justify-between gap-3">
          {/* Left: mobile menu + current project + environment selector */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-1 rounded-md text-text-secondary hover:text-text-primary hover:bg-surface-hover shrink-0"
            >
              <Menu className="w-4 h-4" />
            </button>

            <div className="hidden sm:flex items-center gap-2 min-w-0">
              <span className="text-xs font-medium text-text-primary truncate whitespace-nowrap">
                {selectedProject.name}
              </span>
              <span className="text-text-muted text-xs" aria-hidden="true">/</span>
            </div>

            <div
              className="inline-flex items-center p-0.5 rounded-md border border-border-subtle bg-surface-elevated shrink-0"
              role="group"
              aria-label="Environment selector"
            >
              {(['development', 'production'] as Environment[]).map((env) => {
                const active = environment === env;
                return (
                  <button
                    key={env}
                    type="button"
                    onClick={() => setEnvironment(env)}
                    aria-pressed={active}
                    className={`px-2.5 py-1 text-xs font-medium rounded transition-colors capitalize whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-surface text-text-primary shadow-sm'
                        : 'text-text-muted hover:text-text-primary'
                    }`}
                  >
                    {env === 'development' ? 'Dev' : 'Prod'}
                    <span className="sr-only"> ({env})</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: search + theme + notifications + profile */}
          <div className="flex items-center gap-2 shrink-0">
            <div ref={searchRef} className="relative hidden md:block w-56 lg:w-64">
              <Search className="w-3.5 h-3.5 text-text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={globalSearch}
                onFocus={() => setSearchFocused(true)}
                onChange={(e) => setGlobalSearch(e.target.value)}
                placeholder="Search endpoints, incidents..."
                aria-label="Global search"
                className="w-full h-8 pl-8 pr-3 rounded-md border border-border-subtle bg-surface-elevated text-xs text-text-primary placeholder:text-text-muted focus:border-accent focus:outline-none"
              />
              {searchFocused && globalSearch.trim().length > 0 && (
                <div className="absolute right-0 top-10 w-80 rounded-lg border border-border-strong bg-surface shadow-xl py-1.5 z-50">
                  {searchResults.length === 0 ? (
                    <p className="px-3 py-2 text-xs text-text-muted">No matching items found.</p>
                  ) : (
                    searchResults.map((res) => (
                      <Link
                        key={res.href + res.title}
                        href={res.href}
                        onClick={() => {
                          setSearchFocused(false);
                          setGlobalSearch('');
                        }}
                        className="flex items-center justify-between gap-2 px-3 py-2 hover:bg-surface-hover transition-colors"
                      >
                        <span className="text-xs font-mono text-text-primary truncate">{res.title}</span>
                        <span className="text-[11px] text-text-muted shrink-0">{res.type}</span>
                      </Link>
                    ))
                  )}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
              className="p-2 rounded-md text-text-secondary hover:text-text-primary hover:bg-surface-hover transition-colors shrink-0"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {/* Notifications */}
            <div ref={notifRef} className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((v) => !v)}
                aria-label={`Notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ''}`}
                aria-expanded={notifOpen}
                className="relative p-2 rounded-md text-text-secondary hover:text-text-primary hover:bg-surface-hover transition-colors shrink-0"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-accent" />
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 top-11 w-80 max-w-[calc(100vw-2rem)] rounded-lg border border-border-strong bg-surface shadow-xl overflow-hidden z-50">
                  <div className="flex items-center justify-between px-4 py-2.5 border-b border-border-subtle">
                    <span className="text-xs font-semibold text-text-primary">Notifications</span>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={markAllNotificationsRead}
                        className="text-[11px] font-medium text-accent hover:underline"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div className="divide-y divide-border-subtle max-h-72 overflow-y-auto">
                    {notifications.map((n) => (
                      <Link
                        key={n.id}
                        href={n.href}
                        onClick={() => {
                          markNotificationRead(n.id);
                          setNotifOpen(false);
                        }}
                        className={`block px-4 py-3 hover:bg-surface-hover transition-colors ${
                          n.read ? 'opacity-70' : ''
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-xs font-medium text-text-primary leading-snug">{n.title}</p>
                          <span className="text-[10px] font-mono text-text-muted shrink-0">{n.timestamp}</span>
                        </div>
                        <p className="text-[11px] text-text-secondary mt-0.5 leading-relaxed">{n.detail}</p>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Profile menu */}
            <div ref={profileRef} className="relative">
              <button
                type="button"
                onClick={() => setProfileOpen((v) => !v)}
                aria-label="Open profile menu"
                aria-expanded={profileOpen}
                className="flex items-center gap-2 pl-1 pr-2 py-1 rounded-md hover:bg-surface-hover transition-colors shrink-0"
              >
                <div className="relative w-7 h-7 rounded-full overflow-hidden border border-border-strong bg-surface-elevated">
                  <Image
                    src={session?.user.avatarUrl || '/images/developer-avatar.jpg'}
                    alt={session?.user.name || 'Developer avatar'}
                    fill
                    sizes="28px"
                    className="object-cover"
                    referrerPolicy="no-referrer"
                  />
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-text-muted hidden sm:block" />
              </button>

              {profileOpen && (
                <div className="absolute right-0 top-11 w-56 rounded-lg border border-border-strong bg-surface shadow-xl overflow-hidden z-50">
                  <div className="px-4 py-3 border-b border-border-subtle">
                    <p className="text-xs font-semibold text-text-primary truncate">
                      {session?.user.name || 'Guest'}
                    </p>
                    <p className="text-[11px] text-text-muted truncate">
                      {session?.user.email || 'Not signed in'}
                    </p>
                  </div>
                  <div className="py-1">
                    <Link
                      href="/settings"
                      onClick={() => setProfileOpen(false)}
                      className="flex items-center gap-2 px-4 py-2 text-xs text-text-secondary hover:text-text-primary hover:bg-surface-hover"
                    >
                      <UserIcon className="w-3.5 h-3.5" />
                      Profile & Settings
                    </Link>
                    <Link
                      href="/docs"
                      onClick={() => setProfileOpen(false)}
                      className="flex items-center gap-2 px-4 py-2 text-xs text-text-secondary hover:text-text-primary hover:bg-surface-hover"
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      API Integration Docs
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        logout();
                        router.push('/login');
                      }}
                      className="w-full flex items-center gap-2 px-4 py-2 text-xs text-red-500 hover:bg-surface-hover text-left"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      Sign out
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Subtle transparent Demo Mode banner */}
        {dataMode === 'demo' && (
          <div className="border-b border-border-subtle bg-surface-elevated px-4 lg:px-6 py-1.5 flex items-center justify-between gap-3 text-[11px] text-text-secondary">
            <p className="truncate">
              <span className="font-mono font-semibold text-accent">DEMO MODE</span>
              {' · '}
              <span className="hidden sm:inline">
                Showing isolated synthetic telemetry. Connect your external Python FastAPI backend to stream live data.
              </span>
              <span className="sm:hidden">Synthetic telemetry preview</span>
            </p>
            <button
              type="button"
              onClick={() => setDataMode('live')}
              className="text-accent hover:underline font-medium whitespace-nowrap shrink-0"
            >
              Switch to Live API
            </button>
          </div>
        )}

        {/* Main content */}
        <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
          {children}
        </main>
      </div>
    </div>
  );
}
