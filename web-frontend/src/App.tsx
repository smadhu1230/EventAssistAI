import { useEffect, useState } from 'react';
import { Menu, LogOut } from 'lucide-react';
import { Sidebar } from './components/Sidebar';
import { Dashboard } from './pages/Dashboard';
import { AllQueries } from './pages/AllQueries';
import { ManualReview } from './pages/ManualReview';
import { Analytics } from './pages/Analytics';
import { FAQManagement } from './pages/FAQManagement';
import { About } from './pages/About';
import { api } from './api/apiService';
import { useBackendStatus } from './api/useBackendData';
import type { Account } from './types';
import { Login } from './pages/Login';
import { ParticipantPortal } from './pages/ParticipantPortal';
import type { Page } from './pages/pages';

const PAGE_TITLES: Record<Page, string> = {
  dashboard: 'Dashboard',
  submit: 'Submit Query',
  queries: 'All Queries',
  review: 'Manual Review',
  faq: 'FAQ Management',
  analytics: 'Analytics',
  about: 'About Project',
};

function AdminApp({ account, onLogout }: { account: Account; onLogout: () => Promise<void> }) {
  const [page, setPage] = useState<Page>('dashboard');
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { status, recheck } = useBackendStatus();
  const [reviewingCount, setReviewingCount] = useState(0);

  useEffect(() => {
    let cancelled = false;
    if (status !== 'connected') {
      setReviewingCount(0);
      return;
    }
    const loadCount = () => api.getStats()
      .then((data) => { if (!cancelled) setReviewingCount(data.needsReview); })
      .catch(() => { if (!cancelled) setReviewingCount(0); });
    void loadCount();
    const timer = window.setInterval(loadCount, 10000);
    return () => { cancelled = true; window.clearInterval(timer); };
  }, [status, page]);

  useEffect(() => {
    document.title = `${PAGE_TITLES[page]} · EventAssist AI`;
  }, [page]);

  useEffect(() => {
    const onResize = () => {
      if (window.innerWidth >= 1024) setMobileOpen(false);
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const navigate = (next: Page) => {
    if (next === 'submit') return;
    setPage(next);
    window.scrollTo({ top: 0 });
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <Sidebar
        page={page}
        onNavigate={navigate}
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((c) => !c)}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        backendStatus={status}
        onRecheck={recheck}
        reviewingCount={reviewingCount}
      />

      <div
        className={`flex min-h-screen flex-col transition-[padding] duration-300 ease-in-out ${
          collapsed ? 'lg:pl-20' : 'lg:pl-64'
        }`}
      >
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-slate-200/80 bg-white/80 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <button
            onClick={() => setMobileOpen(true)}
            className="rounded-lg p-2 text-slate-600 transition-colors duration-150 hover:bg-slate-100 lg:hidden"
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-slate-900">
              {PAGE_TITLES[page]}
            </p>
            <p className="hidden text-xs text-slate-400 sm:block">
              EventAssist AI · Intelligent Event Query Management
            </p>
          </div>
          <div className="ml-auto flex items-center gap-2 rounded-full bg-slate-100 px-3.5 py-1.5">
            <span
              className={`h-2 w-2 rounded-full ${
                status === 'connected'
                  ? 'bg-emerald-500'
                  : status === 'offline'
                    ? 'bg-amber-500'
                    : 'bg-slate-400 animate-pulse'
              }`}
            />
            <span className="text-xs font-medium text-slate-600">
              {status === 'connected'
                ? 'Backend connected'
                : status === 'offline'
                  ? 'Backend offline'
                  : 'Checking…'}
            </span>
          </div>
          <span className="hidden text-xs font-medium text-slate-600 sm:block">{account.name} · Admin</span>
          <button onClick={() => void onLogout()} className="rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700 hover:bg-slate-100" aria-label="Sign out">
            <LogOut className="mr-1 inline h-4 w-4" /> Sign out
          </button>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {page === 'dashboard' && <Dashboard onNavigate={navigate} />}
          {page === 'queries' && <AllQueries />}
          {page === 'review' && <ManualReview />}
          {page === 'faq' && <FAQManagement />}
          {page === 'analytics' && <Analytics />}
          {page === 'about' && <About />}
        </main>

        <footer className="border-t border-slate-200/80 py-5 text-center text-xs text-slate-400">
          EventAssist AI · Developed by <span className="font-medium text-slate-500">Madhumitha S.</span>
        </footer>
      </div>
    </div>
  );
}

function App() {
  const [account, setAccount] = useState<Account | null>(null);
  const [checking, setChecking] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    api.me().then((user) => { if (active) setAccount(user); })
      .catch(() => { if (active) setAccount(null); })
      .finally(() => { if (active) setChecking(false); });
    const expire = () => { setAccount(null); setError('Your session expired. Please sign in again.'); };
    window.addEventListener('eventassist-session-expired', expire);
    return () => { active = false; window.removeEventListener('eventassist-session-expired', expire); };
  }, []);

  async function logout() {
    try { await api.logout(); setAccount(null); setError(''); }
    catch { setError('Unable to sign out. Check your Java server and try again.'); }
  }
  if (checking) return <div className="p-10 text-center">Checking session…</div>;
  if (!account) return <Login error={error} onLogin={(user) => { setError(''); setAccount(user); }} />;
  return <>
    {error && <p className="bg-amber-100 p-2 text-center text-sm text-amber-900" role="alert">{error}</p>}
    {account.role === 'ADMIN'
      ? <AdminApp account={account} onLogout={logout} />
      : <ParticipantPortal account={account} onLogout={logout} />}
  </>;
}
export default App;
