import { lazy, Suspense, useState } from 'react';
import { ArrowLeft, ClipboardList, FileCheck2, HelpCircle, Send } from 'lucide-react';
import { toast } from 'react-toastify';
import api from '../api';
import { useModal } from '../components/ui';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import { LoadingState } from '../components/ui/Spinner';
import type { Test } from '../types/models';
import TestQuestions from './TestQuestions';

const AdminResults = lazy(() => import('./AdminResults'));

type View = 'questions' | 'results';

/** One test: its questions on one tab and every student's result on the other. */
export default function TestDetail({ test, onBack }: { test: Test; onBack: () => void }) {
  const [view, setView] = useState<View>('questions');
  const [questionCount, setQuestionCount] = useState<number | null>(null);
  const { showConfirm } = useModal();
  const [releasedAt, setReleasedAt] = useState(test.resultsReleasedAt);
  const [releasing, setReleasing] = useState(false);
  const closesAt = test.availableUntil ? new Date(test.availableUntil) : null;
  const closed = !!closesAt && closesAt.getTime() <= Date.now();

  const releaseResults = async () => {
    const confirmed = await showConfirm(
      `Release results for "${test.name}"?\n\nEvery student who took it will see their marks, answers and rank, and will get an announcement in the app.`,
      { title: 'Release Results', confirmText: 'Release' }
    );
    if (!confirmed) return;
    setReleasing(true);
    try {
      const { data } = await api.post(`/api/exam/admin/tests/${test._id}/release`);
      setReleasedAt(data.resultsReleasedAt);
      toast.success(`Results released to ${data.studentsRanked} student${data.studentsRanked === 1 ? '' : 's'}.`);
      if (data.announcementSent === false) toast.warn('The announcement was not sent. Check Announcements and use "Resend".');
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to release results.');
    } finally {
      setReleasing(false);
    }
  };

  const tabs: { key: View; label: string; icon: typeof HelpCircle }[] = [
    { key: 'questions', label: questionCount === null ? 'Questions' : `Questions (${questionCount})`, icon: HelpCircle },
    { key: 'results', label: 'Student results', icon: FileCheck2 },
  ];

  return (
    <div className="mx-auto w-full max-w-5xl xl:max-w-6xl 2xl:max-w-7xl">
      <div className="mb-4 flex items-center gap-2 text-sm">
        <button type="button" onClick={onBack} className="flex items-center gap-1.5 font-medium text-brand-600 hover:text-brand-700">
          <ArrowLeft className="size-3.5" /> Back to Tests
        </button>
        <span className="text-slate-300">/</span>
        <span className="font-medium text-slate-500">{test.name}</span>
      </div>

      <div className="mb-6 flex flex-wrap items-center gap-3.5">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-brand-100 text-brand-600">
          <ClipboardList className="size-5" />
        </span>
        <div>
          <h1 className="font-heading text-2xl font-bold text-slate-900">{test.name}</h1>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <Badge variant={test.publishToStudent ? 'success' : 'neutral'}>{test.publishToStudent ? 'Published' : 'Draft'}</Badge>
            {test.examId?.name && <span className="text-sm text-slate-500">{test.examId.name}</span>}
            {test.durationMinutes ? <span className="text-sm text-slate-500">&middot; {test.durationMinutes} min</span> : null}
          </div>
        </div>
      </div>

      {closesAt && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-soft-sm">
          <p className="text-sm text-slate-600">
            {releasedAt
              ? `Results released on ${new Date(releasedAt).toLocaleString()}. Students can see their marks and rank.`
              : closed
                ? `Test closed on ${closesAt.toLocaleString()}. Students cannot see results until you release them.`
                : `Test closes on ${closesAt.toLocaleString()}. You can release results after that.`}
          </p>
          {!releasedAt && (
            <Button onClick={releaseResults} disabled={!closed || releasing} icon={<Send className="size-3.5" />}>
              Release results
            </Button>
          )}
        </div>
      )}

      <div role="tablist" aria-label="Test details" className="mb-6 inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-soft-sm">
        {tabs.map(({ key, label, icon: Icon }) => {
          const active = view === key;
          return (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setView(key)}
              className={[
                'inline-flex h-9 items-center gap-2 rounded-lg px-4 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500',
                active ? 'bg-brand-600 text-white shadow-soft-sm' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
              ].join(' ')}
            >
              <Icon className="size-4" />
              {label}
            </button>
          );
        })}
      </div>

      {view === 'questions' ? (
        <TestQuestions testId={test._id} onCount={setQuestionCount} />
      ) : (
        <Suspense fallback={<LoadingState message="Loading results..." />}>
          <AdminResults test={{ testId: test._id, testName: test.name }} />
        </Suspense>
      )}
    </div>
  );
}
