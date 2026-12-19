import type { DailyChallengeStatus, OptionKey } from '../../types/models';
import type { BadgeVariant } from '../../components/ui/Badge';

export type View = 'dashboard' | 'create' | 'edit' | 'preview' | 'all' | 'analytics';

export const OPTION_KEYS: OptionKey[] = ['a', 'b', 'c', 'd'];

export const STATUS_BADGE: Record<DailyChallengeStatus, BadgeVariant> = {
  draft: 'neutral',
  scheduled: 'warning',
  published: 'success',
  expired: 'danger',
};

export const getApiConfig = () => ({
  headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
});

export const toDatetimeLocal = (iso: string | null | undefined) => (iso ? iso.slice(0, 16) : '');

export const nowDatetimeLocal = () => new Date().toISOString().slice(0, 16);

export interface ChallengeFormState {
  examId: string;
  title: string;
  description: string;
  startAt: string;
  maxAttempts: number;
  availabilityDays: number;
  questionIds: string[];
}

export const emptyForm: ChallengeFormState = {
  examId: '',
  title: '',
  description: '',
  startAt: nowDatetimeLocal(),
  maxAttempts: 3,
  availabilityDays: 3,
  questionIds: [],
};

export const correctAnswerKeys = (value: unknown): string[] => {
  if (Array.isArray(value)) return value as string[];
  if (typeof value === 'string') return [value];
  return [];
};
