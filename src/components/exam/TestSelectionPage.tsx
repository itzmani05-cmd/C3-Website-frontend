import { useState } from 'react';
import { CheckCircle2, ChevronRight, Clock, FileEdit, FileText, LogOut, PlayCircle } from 'lucide-react';
import InstructionsModal from './InstructionsModal';
import AppFooter from '../ui/AppFooter';
import type { AvailableTest } from '../../types/models';

interface TestSelectionPageProps {
  availableTests: AvailableTest[];
  studentName: string;
  onStartExam: (testId: string, testName: string) => void;
  onLogout: () => void;
}

type FilterId = 'all' | 'todo' | 'done';
const FILTERS: { id: FilterId; label: string }[] = [
  { id: 'all', label: 'All tests' },
  { id: 'todo', label: 'To do' },
  { id: 'done', label: 'Completed' },
];

export default function TestSelectionPage({ availableTests, studentName, onStartExam, onLogout }: TestSelectionPageProps) {
  const [pendingTest, setPendingTest] = useState<AvailableTest | null>(null);

  const [filter, setFilter] = useState<FilterId>('all');
  const todo = availableTests.filter((t) => !t.submitted && !t.inProgress && !t.closed).length;
  const inProgress = availableTests.filter((t) => !t.submitted && t.inProgress).length;
  const done = availableTests.filter((t) => t.submitted).length;
  const pending = todo + inProgress;
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const visibleTests = availableTests.filter((t) =>
    filter === 'all' ? true : filter === 'done' ? t.submitted : filter === 'todo' ? !t.submitted && (!t.closed || t.inProgress) : false
  );

  const handleOpen = (test: AvailableTest) => {
    if (test.submitted || test.inProgress) onStartExam(test._id, test.name);
    else setPendingTest(test);
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#f6f7fb]">
      <header className="sticky top-0 z-20 bg-ink-900/95 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex size-8 items-center justify-center rounded-md bg-white">
              <img src="/C3AppLogo-128.png" alt="" className="size-6 object-contain" />
            </span>
            <div className="min-w-0 leading-tight">
              <p className="truncate font-heading text-sm font-bold text-white">C³ Institute</p>
              <p className="truncate text-[11px] text-slate-400">Exam portal</p>
            </div>
          </div>
          <button
            onClick={onLogout}
            className="flex min-h-8 items-center gap-1.5 rounded-md px-2.5 text-[13px] font-medium text-slate-300 transition-colors hover:bg-white/10 hover:text-white"
          >
            <LogOut className="size-4" /> <span className="hidden sm:inline">Sign out</span>
          </button>
        </div>
      </header>

      <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        <section className="mb-6 overflow-hidden rounded-2xl bg-gradient-to-br from-ink-900 via-ink-800 to-brand-800 p-6 text-white shadow-soft-md sm:mb-8 sm:p-8">
          <p className="text-sm text-brand-200">{greeting}</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">{studentName}</h1>
          <p className="mt-2 max-w-xl text-sm text-slate-300">
            {pending > 0
              ? `You have ${pending} test${pending === 1 ? '' : 's'} waiting. Pick one below to begin or resume.`
              : availableTests.length > 0
                ? 'You are all caught up. Review your results any time.'
                : 'No tests have been assigned yet.'}
          </p>
          <div className="mt-5 grid grid-cols-3 gap-3 sm:max-w-md">
            {[
              { label: 'To do', value: todo },
              { label: 'In progress', value: inProgress },
              { label: 'Completed', value: done },
            ].map((stat) => (
              <div key={stat.label} className="rounded-xl bg-white/10 px-3 py-2.5 ring-1 ring-inset ring-white/10">
                <p className="font-heading text-2xl font-bold tabular-nums">{stat.value}</p>
                <p className="text-[11px] text-slate-300">{stat.label}</p>
              </div>
            ))}
          </div>
        </section>

        {availableTests.length > 0 && (
          <div role="tablist" aria-label="Filter tests" className="no-scrollbar mb-5 flex gap-2 overflow-x-auto">
            {FILTERS.map((f) => (
              <button
                key={f.id}
                role="tab"
                aria-selected={filter === f.id}
                onClick={() => setFilter(f.id)}
                className={[
                  'min-h-9 shrink-0 rounded-full px-4 text-sm font-medium transition-colors',
                  filter === f.id ? 'bg-brand-600 text-white shadow-soft-sm' : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50',
                ].join(' ')}
              >
                {f.label}
              </button>
            ))}
          </div>
        )}

        {visibleTests.length > 0 ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
            {visibleTests.map((test) => (
              <div key={test._id} className="hover-lift flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-soft-sm sm:p-6">
                <div>
                  {test.submitted ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-success-50 px-2.5 py-0.5 text-xs font-medium text-success-700 ring-1 ring-inset ring-success-600/20">
                      <CheckCircle2 className="size-3" /> Completed
                    </span>
                  ) : test.closed && !test.inProgress ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
                      <Clock className="size-3" /> Closed
                    </span>
                  ) : test.inProgress ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-warning-soft/60 px-2.5 py-0.5 text-xs font-medium text-warning-text ring-1 ring-inset ring-warning-500/30">
                      <PlayCircle className="size-3" /> In progress
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-medium text-brand-700 ring-1 ring-inset ring-brand-600/20">
                      <FileEdit className="size-3" /> Not started
                    </span>
                  )}
                  <h3 className="mt-3 text-base font-semibold leading-snug text-slate-900 sm:text-lg">{test.name}</h3>
                  {!test.submitted && test.availableUntil && (
                    <p className="mt-2 text-xs text-slate-500">
                      {test.closed ? 'Closed on' : 'Closes on'} {new Date(test.availableUntil).toLocaleString()}
                    </p>
                  )}
                  {test.submitted && test.resultsPending && (
                    <p className="mt-3 text-sm text-slate-500">Submitted. Results are not released yet.</p>
                  )}
                  {!test.submitted && (
                    <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs font-medium text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="size-3.5" /> {test.durationMinutes} min
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <FileText className="size-3.5" /> {test.questionCount} questions
                      </span>
                    </div>
                  )}
                  {test.submitted && !test.resultsPending && (
                    <div className="mt-3">
                      <div className="flex items-baseline justify-between text-sm">
                        <span className="text-slate-500">
                          Score {test.score}/{test.maxScore && test.maxScore > 0 ? test.maxScore : test.totalQuestions}
                        </span>
                        <strong className="font-heading text-lg text-slate-900">{test.percentage}%</strong>
                      </div>
                      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-100" role="progressbar" aria-valuenow={Number(test.percentage) || 0} aria-valuemin={0} aria-valuemax={100}>
                        <div className="h-full rounded-full bg-success-500" style={{ width: `${Math.min(100, Number(test.percentage) || 0)}%` }} />
                      </div>
                      {test.rank && (
                        <p className="mt-2 text-sm font-semibold text-brand-700">
                          Rank {test.rank} out of {test.totalRanked} students
                        </p>
                      )}
                    </div>
                  )}
                </div>
                <button
                  onClick={() => handleOpen(test)}
                  disabled={test.submitted ? test.resultsPending : test.closed && !test.inProgress}
                  className={[
                    'disabled:pointer-events-none disabled:opacity-50',
                    'mt-5 flex min-h-11 items-center justify-center gap-1.5 rounded-lg text-sm font-semibold transition active:scale-[0.98]',
                    test.submitted ? 'border border-slate-300 bg-white text-slate-700 shadow-soft-sm hover:bg-slate-50' : 'bg-gradient-to-b from-brand-500 to-brand-600 text-white shadow-soft-sm hover:from-brand-600 hover:to-brand-700',
                  ].join(' ')}
                >
                  {test.submitted
                    ? test.resultsPending ? 'Awaiting results' : 'View result'
                    : test.inProgress ? 'Resume test' : test.closed ? 'Test closed' : 'Start test'} <ChevronRight className="size-4" />
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
            <span className="mx-auto mb-3 flex size-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
              <FileText className="size-6" />
            </span>
            <h3 className="font-semibold text-slate-700">{availableTests.length > 0 ? 'Nothing in this view' : 'No tests yet'}</h3>
            <p className="mt-1 text-sm text-slate-500">
              {availableTests.length > 0 ? 'Try a different filter above.' : 'There are no tests available right now. Please check back later.'}
            </p>
          </div>
        )}
      </main>

      <AppFooter area="Exam portal" help="Trouble signing in or starting a test? Contact your institute admin." />

      {pendingTest && (
        <InstructionsModal
          test={pendingTest}
          onCancel={() => setPendingTest(null)}
          onConfirm={() => {
            const test = pendingTest;
            setPendingTest(null);
            onStartExam(test._id, test.name);
          }}
        />
      )}
    </div>
  );
}
