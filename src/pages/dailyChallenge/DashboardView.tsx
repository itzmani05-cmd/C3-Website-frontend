import type { ReactNode } from 'react';
import { BarChart3, CalendarClock, CheckCircle2, Eye, FileText, Plus, Users } from 'lucide-react';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import StatCard from '../../components/ui/StatCard';
import Badge from '../../components/ui/Badge';
import { Select } from '../../components/ui/Field';
import { LoadingState } from '../../components/ui/Spinner';
import EmptyState from '../../components/ui/EmptyState';
import ChallengeCalendar from '../../components/ChallengeCalendar';
import type { DailyChallenge, DailyChallengeDashboard, Exam } from '../../types/models';
import { STATUS_BADGE } from './shared';
import { ChallengeRow } from './parts';

export default function DashboardView({
  allChallenges,
  dashboard,
  dashboardLoading,
  examId,
  exams,
  goToAll,
  goToAnalytics,
  goToCreate,
  goToPreview,
  pageHeader,
  setExamId,
}: {
  allChallenges: DailyChallenge[]; dashboard: DailyChallengeDashboard | null; dashboardLoading: boolean; examId: string; exams: Exam[]; goToAll: () => void; goToAnalytics: (id: string) => void; goToCreate: (date?: Date) => void; goToPreview: (id: string) => void; pageHeader: ReactNode; setExamId: (id: string) => void;
}) {
  return (
    <div className="mx-auto w-full max-w-5xl xl:max-w-6xl 2xl:max-w-7xl">
      {pageHeader}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          {exams.length > 0 && (
            <Select value={examId} onChange={(e) => setExamId(e.target.value)} wrapperClassName="w-full sm:w-72">
              {exams.map((ex) => (
                <option key={ex._id} value={ex._id}>
                  {ex.name}
                </option>
              ))}
            </Select>
          )}
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" size="sm" onClick={goToAll} disabled={!examId}>
            All Challenges
          </Button>
          <Button size="sm" icon={<Plus className="size-4" />} onClick={() => goToCreate()} disabled={!examId}>
            Create Daily Challenge
          </Button>
        </div>
      </div>

      {exams.length === 0 && !dashboardLoading && (
        <p className="mb-6 font-medium text-danger-600">No exams available. Please add one under Manage Exams first.</p>
      )}

      {dashboardLoading ? (
        <LoadingState message="Loading Daily Challenge dashboard..." />
      ) : (
        <>
          <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <StatCard icon={<FileText className="size-4" />} value={dashboard?.draftCount ?? 0} label="Drafts" tone="neutral" />
            <StatCard icon={<CheckCircle2 className="size-4" />} value={dashboard?.stats.totalPublished ?? 0} label="Published (all-time)" tone="success" />
            <StatCard icon={<Users className="size-4" />} value={dashboard?.stats.totalParticipantsAllTime ?? 0} label="Participants (all-time)" />
            <StatCard icon={<CalendarClock className="size-4" />} value={dashboard?.upcoming.length ?? 0} label="Upcoming" tone="warning" />
          </div>

          <div className="grid gap-6 md:grid-cols-2">
          <Card className="h-full p-5">
            <ChallengeCalendar
              challenges={allChallenges}
              onSelect={(c) => (c.status === 'published' || c.status === 'expired' ? goToAnalytics(c._id) : goToPreview(c._id))}
              onCreate={goToCreate}
            />
          </Card>
            <div className="flex min-w-0 flex-col gap-6">
          <Card className="p-4">
            <h3 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-500">Today's Challenge</h3>
            {dashboard?.today ? (
              <div className="flex flex-col gap-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-heading text-base font-bold leading-tight text-slate-900">{new Date(dashboard.today.startAt).toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' })}</p>
                    <p className="truncate text-xs text-slate-500">{dashboard.today.title}</p>
                  </div>
                  <Badge variant={STATUS_BADGE[dashboard.today.status]} className="shrink-0 capitalize">
                    {dashboard.today.status}
                  </Badge>
                </div>
                <div className="grid grid-cols-4 divide-x divide-slate-200 rounded-lg border border-slate-200 bg-slate-50/60 py-1.5 text-center">
                  {[
                    ['Questions', dashboard.today.questionIds.length],
                    ['Started', dashboard.todayStats?.studentsStarted ?? 0],
                    ['Completed', dashboard.todayStats?.studentsCompleted ?? 0],
                    ['Avg score', `${dashboard.todayStats?.averageScore ?? 0}/${dashboard.today.questionIds.length}`],
                  ].map(([label, value]) => (
                    <div key={label} className="px-1">
                      <p className="font-heading text-base font-bold leading-tight text-slate-900">{value}</p>
                      <p className="text-[11px] text-slate-500">{label}</p>
                    </div>
                  ))}
                </div>
                <div className="flex gap-2">
                  <Button size="sm" variant="secondary" icon={<Eye className="size-3.5" />} onClick={() => goToPreview(dashboard.today!._id)}>
                    View
                  </Button>
                  <Button size="sm" variant="secondary" icon={<BarChart3 className="size-3.5" />} onClick={() => goToAnalytics(dashboard.today!._id)}>
                    Analytics
                  </Button>
                </div>
              </div>
            ) : (
              <EmptyState title="No challenge created for today." description="Create one to publish it now, or schedule it for a future date." />
            )}
          </Card>

          <Card className="p-5">
            <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">Upcoming</h3>
            {dashboard?.upcoming.length ? (
              <div className="flex flex-col gap-2">
                {dashboard.upcoming.map((c) => (
                  <ChallengeRow key={c._id} challenge={c} onView={() => goToPreview(c._id)} />
                ))}
              </div>
            ) : (
              <p className="py-4 text-center text-sm text-slate-400">Nothing scheduled or drafted yet.</p>
            )}
          </Card>

            </div>
          </div>
        </>
      )}
    </div>
  );
}
