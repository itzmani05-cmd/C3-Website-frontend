import type { usePagination } from '../../components/ui';
import { BarChart3, Copy, Eye, ListChecks, Plus, Trash2 } from 'lucide-react';
import RowMenu from '../../components/ui/RowMenu';
import { Pagination } from '../../components/ui';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import { Input } from '../../components/ui/Field';
import { LoadingState } from '../../components/ui/Spinner';
import EmptyState from '../../components/ui/EmptyState';
import type { DailyChallenge } from '../../types/models';
import { STATUS_BADGE, nowDatetimeLocal } from './shared';
import { BackBar } from './parts';

type Page<T> = ReturnType<typeof usePagination<T>>;

export default function AllChallengesView({
  allChallenges,
  allLoading,
  backToDashboard,
  challengesPage,
  duplicateStartAt,
  duplicatingId,
  goToAnalytics,
  goToCreate,
  goToEdit,
  goToPreview,
  handleDelete,
  handleDuplicateConfirm,
  setDuplicateStartAt,
  setDuplicatingId,
}: {
  allChallenges: DailyChallenge[]; allLoading: boolean; backToDashboard: () => void; challengesPage: Page<DailyChallenge>; duplicateStartAt: string; duplicatingId: string | null; goToAnalytics: (id: string) => void; goToCreate: (date?: Date) => void; goToEdit: (challenge: DailyChallenge) => void; goToPreview: (id: string) => void; handleDelete: (id: string) => void; handleDuplicateConfirm: (id: string) => void; setDuplicateStartAt: (value: string) => void; setDuplicatingId: (id: string | null) => void;
}) {
  return (
    <div className="mx-auto w-full max-w-5xl xl:max-w-6xl 2xl:max-w-7xl">
      <BackBar label="Back to Dashboard" onClick={backToDashboard} />
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-heading text-xl font-bold text-slate-900">All Daily Challenges</h2>
        <Button size="sm" icon={<Plus className="size-4" />} onClick={() => goToCreate()}>
          Create Daily Challenge
        </Button>
      </div>

      {allLoading ? (
        <LoadingState message="Loading challenges..." />
      ) : allChallenges.length === 0 ? (
        <EmptyState title="No Daily Challenges yet." description="Create your first one to get started." />
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50">
                <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500">Date</th>
                <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500">Title</th>
                <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500">Questions</th>
                <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500">Status</th>
                <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500">Actions</th>
              </tr>
            </thead>
            <tbody>
              {challengesPage.pageItems.map((c) => (
                <tr key={c._id} className="border-b border-slate-100 last:border-0 hover:bg-slate-50">
                  <td className="px-4 py-3 font-medium text-slate-800">{new Date(c.startAt).toLocaleDateString()}</td>
                  <td className="max-w-[220px] truncate px-4 py-3 text-slate-600">{c.title}</td>
                  <td className="px-4 py-3 text-slate-600">{c.questionIds.length}</td>
                  <td className="px-4 py-3">
                    <Badge variant={STATUS_BADGE[c.status]} className="capitalize">
                      {c.status}
                    </Badge>
                  </td>
                  <td className="px-4 py-3">
                    {duplicatingId === c._id ? (
                      <div className="flex flex-wrap items-center gap-2">
                        <Input
                          type="datetime-local"
                          value={duplicateStartAt}
                          onChange={(e) => setDuplicateStartAt(e.target.value)}
                          wrapperClassName="w-48"
                        />
                        <Button size="sm" onClick={() => handleDuplicateConfirm(c._id)}>
                          Confirm
                        </Button>
                        <Button size="sm" variant="secondary" onClick={() => setDuplicatingId(null)}>
                          Cancel
                        </Button>
                      </div>
                    ) : (
                      <RowMenu
                        withLabel
                        items={[
                          { label: 'View', icon: Eye, onSelect: () => goToPreview(c._id) },
                          { label: 'Edit questions', icon: ListChecks, hidden: c.status !== 'draft', onSelect: () => goToEdit(c) },
                          {
                            label: 'Duplicate',
                            icon: Copy,
                            onSelect: () => {
                              setDuplicatingId(c._id);
                              setDuplicateStartAt(nowDatetimeLocal());
                            },
                          },
                          { label: 'Analytics', icon: BarChart3, hidden: !(c.status === 'published' || c.status === 'expired'), onSelect: () => goToAnalytics(c._id) },
                          { label: 'Delete', icon: Trash2, danger: true, hidden: c.status !== 'draft', onSelect: () => handleDelete(c._id) },
                        ]}
                      />
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="border-t border-slate-100 px-4">
            <Pagination
              page={challengesPage.page}
              totalPages={challengesPage.totalPages}
              totalItems={challengesPage.totalItems}
              pageSize={challengesPage.pageSize}
              onPageChange={challengesPage.setPage}
            />
          </div>
        </Card>
      )}
    </div>
  );
}
