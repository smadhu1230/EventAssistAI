import {
  BarChart3,
  BookOpen,
  Bot,
  ClipboardList,
  LayoutDashboard,
  RefreshCw,
  ShieldQuestion,
  Info,
  X,
} from 'lucide-react';
import type { BackendStatus } from '../api/useBackendData';
import type { Page } from '../pages/pages';

interface SidebarProps {
  page: Page;
  onNavigate: (page: Page) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  backendStatus: BackendStatus;
  onRecheck: () => void;
  reviewingCount: number;
}

const NAV_ITEMS: { page: Page; label: string; icon: typeof LayoutDashboard }[] = [
  { page: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { page: 'queries', label: 'All Queries', icon: ClipboardList },
  { page: 'review', label: 'Manual Review', icon: ShieldQuestion },
  { page: 'faq', label: 'FAQ Management', icon: BookOpen },
  { page: 'analytics', label: 'Analytics', icon: BarChart3 },
  { page: 'about', label: 'About Project', icon: Info },
];

export function Sidebar({
  page,
  onNavigate,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  backendStatus,
  onRecheck,
  reviewingCount,
}: SidebarProps) {

  const statusDot =
    backendStatus === 'connected'
      ? 'bg-emerald-400'
      : backendStatus === 'offline'
        ? 'bg-amber-400'
        : 'bg-slate-400 animate-pulse';

  const statusLabel =
    backendStatus === 'connected'
      ? 'Backend connected'
      : backendStatus === 'offline'
        ? 'Backend offline'
        : 'Checking backend…';

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/60 backdrop-blur-sm lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex flex-col bg-[#0B1F3A] text-slate-300 transition-all duration-300 ease-in-out
          ${collapsed ? 'w-20' : 'w-64'}
          ${mobileOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0`}
      >
        <div className="flex items-center gap-3 border-b border-white/10 px-4 py-5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-600 shadow-lg shadow-blue-600/30">
            <Bot className="h-6 w-6 text-white" />
          </div>
          {!collapsed && (
            <div className="min-w-0 flex-1">
              <p className="truncate text-base font-semibold text-white">EventAssist AI</p>
              <p className="truncate text-xs text-slate-400">Intelligent Event Query Management</p>
            </div>
          )}
          {!collapsed && (
            <button
              onClick={onCloseMobile}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white lg:hidden"
              aria-label="Close menu"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {NAV_ITEMS.map((item) => {
            const active = page === item.page;
            const Icon = item.icon;
            return (
              <button
                key={item.page}
                onClick={() => {
                  onNavigate(item.page);
                  onCloseMobile();
                }}
                className={`group relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors duration-200
                  ${
                    active
                      ? 'bg-blue-600 text-white shadow-md shadow-blue-600/25'
                      : 'text-slate-300 hover:bg-white/10 hover:text-white'
                  }`}
                title={collapsed ? item.label : undefined}
              >
                <Icon className="h-5 w-5 shrink-0" />
                {!collapsed && <span className="truncate">{item.label}</span>}
                {!collapsed && item.page === 'review' && reviewingCount > 0 && (
                  <span className="ml-auto rounded-full bg-purple-500 px-2 py-0.5 text-xs font-semibold text-white">
                    {reviewingCount}
                  </span>
                )}
                {collapsed && item.page === 'review' && reviewingCount > 0 && (
                  <span className="absolute right-2 top-2 h-2.5 w-2.5 rounded-full bg-purple-500" />
                )}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-white/10 px-3 py-4">
          <button
            onClick={onRecheck}
            className="flex w-full items-center gap-3 rounded-xl bg-white/5 px-3 py-2.5 text-left text-xs text-slate-300 transition-colors duration-200 hover:bg-white/10"
            title={collapsed ? statusLabel : undefined}
          >
            <span className="relative flex h-2.5 w-2.5 shrink-0">
              <span className={`inline-flex h-2.5 w-2.5 rounded-full ${statusDot}`} />
            </span>
            {!collapsed && (
              <span className="flex-1 truncate">
                <RefreshCw className="mr-1.5 inline h-3 w-3 align-[-2px]" />
                {statusLabel}
              </span>
            )}
          </button>
          {!collapsed && (
            <p className="mt-3 px-3 text-[11px] leading-relaxed text-slate-500">
              Developed by <span className="text-slate-300">Madhumitha S.</span>
            </p>
          )}
        </div>

        <button
          onClick={onToggleCollapse}
          className="absolute -right-3 top-16 hidden h-6 w-6 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 shadow-md transition-colors duration-200 hover:text-blue-600 lg:flex"
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <ChevronRightIcon /> : <ChevronLeftIcon />}
        </button>
      </aside>
    </>
  );
}

function ChevronLeftIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="m15 18-6-6 6-6" />
    </svg>
  );
}

function ChevronRightIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="m9 18 6-6-6-6" />
    </svg>
  );
}
