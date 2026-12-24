import { lazy, Suspense, useEffect, useState } from 'react';
import type { ComponentType } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, m } from 'framer-motion';
import {
  ChevronRight,
  GraduationCap,
  ClipboardList,
  Lightbulb,
  BookCheck,
  Library,
  LogOut,
  Menu,
  Megaphone,
  MessageSquare,
  PanelLeftClose,
  PanelLeftOpen,
  Sparkles,
  Trophy,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import api from '../api';
import { AppFooter, LoadingState } from '../components/ui';

// Each tab is downloaded the first time it is opened.
const AIGenerator = lazy(() => import('./AIGenerator'));
const PromptLibrary = lazy(() => import('./PromptLibrary'));
const QuestionFix = lazy(() => import('./QuestionFix'));
const ManageExams = lazy(() => import('./ManageExams'));
const ManageTests = lazy(() => import('./ManageTests'));
const DailyChallengeAdmin = lazy(() => import('./DailyChallenge'));
const ManageStudents = lazy(() => import('./ManageStudents'));
const QuestionBank = lazy(() => import('./QuestionBank'));
const PracticeQuestions = lazy(() => import('./PracticeQuestions'));
const Feedback = lazy(() => import('./Feedback'));
const Announcements = lazy(() => import('./Announcements'));

interface AdminPanelProps {
  onLogout: () => void;
}

type Section = 'Content tools' | 'Management';

interface Tab {
  /** URL segment: /admin/<slug>. */
  slug: string;
  label: string;
  icon: ComponentType<{ className?: string }>;
  Component: ComponentType;
  section: Section;
}

const TABS: Tab[] = [
  { slug: 'exams', label: 'Manage Exams', icon: GraduationCap, Component: ManageExams, section: 'Management' },
  { slug: 'tests', label: 'Tests & Results', icon: ClipboardList, Component: ManageTests, section: 'Management' },
  { slug: 'daily-challenge', label: 'Daily Challenge', icon: Trophy, Component: DailyChallengeAdmin, section: 'Management' },
  { slug: 'question-bank', label: 'Question Bank', icon: Library, Component: QuestionBank, section: 'Management' },
  { slug: 'practice-questions', label: 'Practice Questions', icon: BookCheck, Component: PracticeQuestions, section: 'Management' },
  { slug: 'students', label: 'Manage Students', icon: Users, Component: ManageStudents, section: 'Management' },
  { slug: 'announcements', label: 'Announcements', icon: Megaphone, Component: Announcements, section: 'Management' },
  { slug: 'feedback', label: 'Feedback', icon: MessageSquare, Component: Feedback, section: 'Management' },
  { slug: 'extractor', label: 'Extractor', icon: Lightbulb, Component: AIGenerator, section: 'Content tools' },
  { slug: 'prompts', label: 'Prompts', icon: Sparkles, Component: PromptLibrary, section: 'Content tools' },
  { slug: 'question-fix', label: 'Question Fix', icon: Wrench, Component: QuestionFix, section: 'Content tools' },
];

const SECTIONS: Section[] = ['Management', 'Content tools'];

export default function AdminPanel({ onLogout }: AdminPanelProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  // Desktop sidebar can shrink to an icon-only rail; the choice is remembered.
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('c3_sidebar_collapsed') === '1');
  const toggleCollapsed = () =>
    setCollapsed((v) => {
      localStorage.setItem('c3_sidebar_collapsed', v ? '0' : '1');
      return !v;
    });
  // Feedback still waiting to be looked at, shown next to the Feedback tab.
  const [openFeedback, setOpenFeedback] = useState(0);

  // The active page lives in the URL so refresh and the back button keep it.
  const slug = location.pathname.split('/')[2] || '';
  const activeTab = TABS.find((t) => t.slug === slug) ?? TABS[0];
  const ActiveComponent = activeTab.Component;

  useEffect(() => {
    // Results used to be its own page; it now lives inside each test on the Tests & Results page.
    if (slug === 'results') navigate('/admin/tests', { replace: true });
    else if (slug !== activeTab.slug) navigate(`/admin/${activeTab.slug}`, { replace: true });
  }, [slug, activeTab.slug, navigate]);

  // Refreshed whenever the admin moves between tabs, so it is up to date after reviewing messages.
  useEffect(() => {
    let cancelled = false;
    api
      .get('/api/feedback', { params: { pageSize: 1 } })
      .then((response) => !cancelled && setOpenFeedback(response.data?.counts?.open ?? 0))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [slug]);

  useEffect(() => {
    document.title = `${activeTab.label} · C³ Institute Admin`;
  }, [activeTab.label]);

  useEffect(() => {
    if (!mobileOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => e.key === 'Escape' && setMobileOpen(false);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [mobileOpen]);

  const goTo = (tab: Tab) => {
    navigate(`/admin/${tab.slug}`);
    setMobileOpen(false);
  };

  const renderBrand = (compact: boolean) => (
    <div className={['flex h-14 shrink-0 items-center gap-2.5 border-b border-white/10', compact ? 'justify-center px-2' : 'px-4'].join(' ')}>
      <span className="flex size-8 items-center justify-center rounded-md bg-white">
        <img src="/C3AppLogo-128.png" alt="" className="size-6 object-contain" />
      </span>
      <div className={['min-w-0 leading-tight', compact ? 'hidden' : ''].join(' ')}>
        <p className="truncate font-heading text-sm font-bold text-white">C³ Institute</p>
        <p className="truncate text-[11px] text-slate-400">Admin console</p>
      </div>
    </div>
  );

  const renderNav = (compact: boolean) => (
    <nav className={['flex flex-1 flex-col gap-5 overflow-y-auto py-4', compact ? 'items-stretch px-2' : 'px-2.5'].join(' ')} aria-label="Admin">
      {SECTIONS.map((section) => (
        <div key={section}>
          {compact ? (
            <div className="mx-2 mb-2 border-t border-white/10" aria-hidden="true" />
          ) : (
            <p className="px-2.5 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500">{section}</p>
          )}
          <ul className="flex flex-col gap-px">
            {TABS.filter((tab) => tab.section === section).map((tab) => {
              const isActive = tab.slug === activeTab.slug;
              const Icon = tab.icon;
              return (
                <li key={tab.slug}>
                  <button
                    type="button"
                    onClick={() => goTo(tab)}
                    title={compact ? tab.label : undefined}
                    aria-label={compact ? tab.label : undefined}
                    aria-current={isActive ? 'page' : undefined}
                    className={[
                      'group relative flex h-9 w-full items-center rounded-lg text-left text-[13px] font-medium transition-colors',
                      compact ? 'justify-center' : 'gap-2.5 px-2.5',
                      isActive ? 'bg-white/10 text-white shadow-[inset_0_0_0_1px_rgba(255,255,255,0.06)]' : 'text-slate-400 hover:bg-white/5 hover:text-slate-100',
                    ].join(' ')}
                  >
                    {isActive && <span className="absolute inset-y-1.5 left-0 w-0.5 rounded-full bg-brand-400" aria-hidden="true" />}
                    <Icon className={['size-4 shrink-0', isActive ? 'text-brand-300' : 'text-slate-500 group-hover:text-slate-300'].join(' ')} />
                    {!compact && <span className="truncate">{tab.label}</span>}
                    {tab.slug === 'feedback' && openFeedback > 0 && (
                      <span
                        className={compact ? 'absolute right-1.5 top-1.5 size-2 rounded-full bg-brand-400' : 'ml-auto rounded-full bg-brand-600 px-1.5 text-[10px] font-semibold leading-4 text-white'}
                        aria-label={`${openFeedback} open`}
                      >
                        {!compact && (openFeedback > 99 ? '99+' : openFeedback)}
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );

  /** Bottom of the desktop sidebar: just the collapse toggle (the account lives in the top bar). */
  const renderFooter = (compact: boolean) => (
    <div className="shrink-0 border-t border-white/10 p-2.5">
      <button
        type="button"
        onClick={toggleCollapsed}
        aria-label={compact ? 'Expand sidebar' : 'Collapse sidebar'}
        aria-pressed={compact}
        title={compact ? 'Expand sidebar' : 'Collapse sidebar'}
        className={['flex h-9 w-full items-center rounded-lg text-[13px] font-medium text-slate-400 transition-colors hover:bg-white/10 hover:text-white', compact ? 'justify-center' : 'gap-2.5 px-2.5'].join(' ')}
      >
        {compact ? <PanelLeftOpen className="size-4" /> : <PanelLeftClose className="size-4" />}
        {!compact && 'Collapse'}
      </button>
    </div>
  );

  return (
    <div className="flex h-screen overflow-hidden bg-[#f6f7fb]">
      {/* Desktop sidebar */}
      <aside className={['hidden shrink-0 flex-col bg-gradient-to-b from-ink-900 to-ink-950 transition-[width] duration-200 lg:flex', collapsed ? 'w-[68px]' : 'w-64'].join(' ')}>
        {renderBrand(collapsed)}
        {renderNav(collapsed)}
        {renderFooter(collapsed)}
      </aside>

      {/* Mobile / tablet drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <m.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-[2px] lg:hidden"
            />
            <m.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              role="dialog"
              aria-modal="true"
              aria-label="Navigation"
              className="fixed inset-y-0 left-0 z-50 flex w-[min(16rem,85vw)] flex-col bg-ink-900 shadow-soft-lg lg:hidden"
            >
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close menu"
                className="absolute right-2.5 top-3 rounded-md p-1.5 text-slate-400 transition-colors hover:bg-white/10 hover:text-white"
              >
                <X className="size-5" />
              </button>
              {renderBrand(false)}
              {renderNav(false)}
            </m.aside>
          </>
        )}
      </AnimatePresence>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-10 flex h-14 shrink-0 items-center gap-3 border-b border-slate-200 bg-white/85 px-4 backdrop-blur sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open menu"
            className="-ml-1.5 rounded-lg p-2 text-slate-600 transition-colors hover:bg-slate-100 lg:hidden"
          >
            <Menu className="size-5" />
          </button>
          <img src="/C3AppLogo-128.png" alt="" className="size-7 rounded-md object-contain lg:hidden" />
          <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-[13px]">
            <span className="hidden text-slate-500 sm:inline">Admin</span>
            <ChevronRight className="hidden size-3.5 shrink-0 text-slate-300 sm:block" />
            <span className="hidden text-slate-500 sm:inline">{activeTab.section}</span>
            <ChevronRight className="hidden size-3.5 shrink-0 text-slate-300 sm:block" />
            <span className="truncate font-medium text-slate-900">{activeTab.label}</span>
          </nav>
          <div className="ml-auto flex items-center gap-3">
            <button
              type="button"
              onClick={onLogout}
              aria-label="Sign out"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-[13px] font-medium text-slate-700 shadow-soft-sm transition-colors hover:border-danger-300 hover:bg-danger-50 hover:text-danger-700"
            >
              <LogOut className="size-4" />
              <span className="hidden sm:inline">Sign out</span>
            </button>
          </div>
        </header>

        <main id="main" className="flex flex-1 flex-col overflow-y-auto overflow-x-hidden px-4 pt-6 sm:px-6 lg:px-8 lg:pt-7">
          <div className="flex-1 pb-8">
            <Suspense fallback={<LoadingState message={`Loading ${activeTab.label}...`} />}>
              <ActiveComponent key={activeTab.slug} />
            </Suspense>
          </div>
          <AppFooter compact area="Admin console" className="-mx-4 sm:-mx-6 lg:-mx-8" />
        </main>
      </div>
    </div>
  );
}
