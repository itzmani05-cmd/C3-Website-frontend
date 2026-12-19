import type { usePagination } from '../../components/ui';
import { Search } from 'lucide-react';
import { Pagination } from '../../components/ui';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import { Input } from '../../components/ui/Field';
import { LoadingState } from '../../components/ui/Spinner';
import type { DailyChallengeAnalytics } from '../../types/models';
import { BackBar, StatTile } from './parts';

type Page<T> = ReturnType<typeof usePagination<T>>;
type StudentRow = NonNullable<DailyChallengeAnalytics['perStudent']>[number];
type NotAttemptedRow = NonNullable<DailyChallengeAnalytics['notAttemptedStudents']>[number];

export default function AnalyticsView({
  analytics,
  analyticsLoading,
  attemptedPage,
  backToDashboard,
  notAttemptedPage,
  setStudentListTab,
  setStudentSearch,
  studentListTab,
  studentSearch,
}: {
  analytics: DailyChallengeAnalytics | null; analyticsLoading: boolean; attemptedPage: Page<StudentRow>; backToDashboard: () => void; notAttemptedPage: Page<NotAttemptedRow>; setStudentListTab: (tab: 'attempted' | 'not-attempted') => void; setStudentSearch: (value: string) => void; studentListTab: 'attempted' | 'not-attempted'; studentSearch: string;
}) {
  return (
    <div className="mx-auto w-full max-w-5xl xl:max-w-6xl 2xl:max-w-7xl">
      <BackBar label="Back to Dashboard" onClick={backToDashboard} />
      {analyticsLoading || !analytics ? (
        <LoadingState message="Loading analytics..." />
      ) : (
        <>
          <div className="mb-6">
            <h2 className="font-heading text-xl font-bold text-slate-900">Daily Challenge Analytics</h2>
            <p className="text-sm text-slate-500">
              {analytics.challenge.title} · {new Date(analytics.challenge.startAt).toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' })}
            </p>
          </div>

          <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <StatTile label="Eligible Students" value={analytics.participation.eligibleStudents} />
            <StatTile label="Started" value={analytics.participation.attemptedStudents} />
            <StatTile label="Completed" value={analytics.participation.completedStudents} />
            <StatTile label="Not Attempted" value={analytics.participation.notAttempted} />
            <StatTile label="Completion Rate" value={`${analytics.participation.completionRate}%`} />
            <StatTile label="Average Score %" value={`${analytics.participation.averagePercentage}%`} />
            <StatTile label="Average Attempts" value={analytics.participation.averageAttempts} />
          </div>

          <Card className="p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div role="tablist" className="inline-flex rounded-lg bg-slate-100 p-1">
                {(
                  [
                    ['attempted', 'Attempted', analytics.perStudent.length],
                    ['not-attempted', 'Not Attempted', analytics.notAttemptedStudents?.length ?? 0],
                  ] as const
                ).map(([key, label, count]) => (
                  <button
                    key={key}
                    type="button"
                    role="tab"
                    aria-selected={studentListTab === key}
                    onClick={() => setStudentListTab(key)}
                    className={[
                      'rounded-md px-3 py-1.5 text-xs font-semibold transition-colors',
                      studentListTab === key ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700',
                    ].join(' ')}
                  >
                    {label} ({count})
                  </button>
                ))}
              </div>
              <Input
                leadingIcon={<Search className="size-4" />}
                placeholder="Search by name or email..."
                value={studentSearch}
                onChange={(e) => setStudentSearch(e.target.value)}
                wrapperClassName="w-full max-w-xs"
              />
            </div>

            {studentListTab === 'attempted' ? (
              attemptedPage.totalItems === 0 ? (
                <p className="py-4 text-center text-sm text-slate-400">{studentSearch ? 'No matching students.' : 'No attempts yet.'}</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[640px] text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-100">
                        <th className="px-3 py-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Student</th>
                        <th className="px-3 py-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Attempts</th>
                        <th className="px-3 py-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Best Score</th>
                        <th className="px-3 py-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Last Attempt</th>
                        <th className="px-3 py-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {attemptedPage.pageItems.map((s) => (
                        <tr key={s.studentEmail} className="border-b border-slate-100 last:border-0">
                          <td className="px-3 py-2">
                            <p className="font-medium text-slate-800">{s.studentName || s.studentEmail}</p>
                            {s.studentName && <p className="text-xs text-slate-400">{s.studentEmail}</p>}
                          </td>
                          <td className="px-3 py-2 text-slate-600">{s.attemptsUsed}</td>
                          <td className="px-3 py-2 text-slate-600">{s.submitted ? `${s.bestPercentage}%` : '—'}</td>
                          <td className="px-3 py-2 text-slate-600">{s.lastAttemptAt ? new Date(s.lastAttemptAt).toLocaleString() : '—'}</td>
                          <td className="px-3 py-2">
                            <Badge variant={s.submitted ? 'success' : 'neutral'}>{s.submitted ? 'Completed' : 'In Progress'}</Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <Pagination
                    page={attemptedPage.page}
                    totalPages={attemptedPage.totalPages}
                    totalItems={attemptedPage.totalItems}
                    pageSize={attemptedPage.pageSize}
                    onPageChange={attemptedPage.setPage}
                  />
                </div>
              )
            ) : notAttemptedPage.totalItems === 0 ? (
              <p className="py-4 text-center text-sm text-slate-400">
                {studentSearch ? 'No matching students.' : 'Every eligible student has attempted this challenge.'}
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[480px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-100">
                      <th className="px-3 py-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Student</th>
                      <th className="px-3 py-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Email</th>
                      <th className="px-3 py-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {notAttemptedPage.pageItems.map((s) => (
                      <tr key={s.studentEmail} className="border-b border-slate-100 last:border-0">
                        <td className="px-3 py-2 font-medium text-slate-800">{s.studentName || '—'}</td>
                        <td className="px-3 py-2 text-slate-600">{s.studentEmail}</td>
                        <td className="px-3 py-2">
                          <Badge variant="danger">Not Attempted</Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <Pagination
                  page={notAttemptedPage.page}
                  totalPages={notAttemptedPage.totalPages}
                  totalItems={notAttemptedPage.totalItems}
                  pageSize={notAttemptedPage.pageSize}
                  onPageChange={notAttemptedPage.setPage}
                />
              </div>
            )}
          </Card>
        </>
      )}
    </div>
  );
}
