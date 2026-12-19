import { ArrowLeft, CalendarClock } from 'lucide-react';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import type { DailyChallenge } from '../../types/models';
import { STATUS_BADGE } from './shared';

export function BackBar({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="mb-4 flex items-center gap-1.5 text-sm font-medium text-brand-600 hover:text-brand-700"
    >
      <ArrowLeft className="size-3.5" /> {label}
    </button>
  );
}

export function StatTile({ label, value, compact = false }: { label: string; value: string | number; compact?: boolean }) {
  return (
    <Card className={compact ? 'px-3 py-2.5' : 'px-4 py-3.5'}>
      <p className="font-heading text-lg font-bold leading-tight text-slate-900">{value}</p>
      <p className="text-xs text-slate-500">{label}</p>
    </Card>
  );
}

export function ChallengeRow({ challenge, onView }: { challenge: DailyChallenge; onView: () => void }) {
  return (
    <button
      type="button"
      onClick={onView}
      className="flex w-full items-center justify-between gap-3 rounded-lg border border-slate-100 px-3.5 py-2.5 text-left transition-colors hover:border-slate-200 hover:bg-slate-50/60"
    >
      <div className="flex items-center gap-3">
        <CalendarClock className="size-4 text-slate-400" />
        <span className="text-sm font-medium text-slate-800">{new Date(challenge.startAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</span>
        <span className="text-xs text-slate-400">{challenge.questionIds.length} Questions</span>
      </div>
      <Badge variant={STATUS_BADGE[challenge.status]} className="capitalize">
        {challenge.status}
      </Badge>
    </button>
  );
}
