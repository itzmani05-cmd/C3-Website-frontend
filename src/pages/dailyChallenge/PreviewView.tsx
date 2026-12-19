import { BarChart3, CheckCircle2, TriangleAlert } from 'lucide-react';
import MathText from '../../components/ui/MathText';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import { LoadingState } from '../../components/ui/Spinner';
import QuestionRenderer from '../../components/QuestionRenderer';
import type { DailyChallenge, DailyChallengeDetail } from '../../types/models';
import { STATUS_BADGE, OPTION_KEYS, correctAnswerKeys } from './shared';
import { BackBar } from './parts';

export default function PreviewView({
  backToDashboard,
  detail,
  detailLoading,
  goToAnalytics,
  goToEdit,
  handlePublish,
}: {
  backToDashboard: () => void; detail: DailyChallengeDetail | null; detailLoading: boolean; goToAnalytics: (id: string) => void; goToEdit: (challenge: DailyChallenge) => void; handlePublish: () => void;
}) {
  return (
    <div className="mx-auto w-full max-w-5xl xl:max-w-6xl 2xl:max-w-7xl">
      <BackBar label="Back to Dashboard" onClick={backToDashboard} />
      {detailLoading || !detail ? (
        <LoadingState message="Loading challenge..." />
      ) : (
        <>
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-heading text-xl font-bold text-slate-900">{detail.title}</h2>
              <p className="text-sm text-slate-500">{detail.description}</p>
            </div>
            <Badge variant={STATUS_BADGE[detail.status]} className="capitalize">
              {detail.status}
            </Badge>
          </div>

          <Card className="mb-6 p-5">
            <div className="flex flex-wrap gap-6 text-sm text-slate-600">
              <span>
                <strong className="text-slate-900">{detail.questionIds.length}</strong> Questions
              </span>
              <span>
                <strong className="text-slate-900">{detail.maxAttempts}</strong> Attempts
              </span>
              <span>
                Available for <strong className="text-slate-900">{detail.availabilityDays}</strong> Days
              </span>
            </div>
          </Card>

          <div className="flex flex-col gap-4">
            {detail.questions.map((q, idx) => {
              const missingExplanation = !q.explanation || !q.explanation.trim();
              const correctKeys = correctAnswerKeys(q.correct_answer);
              return (
                <Card key={q._id} className="p-5">
                  <div className="mb-3 flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-400">Question {idx + 1}</span>
                    {missingExplanation && (
                      <span className="flex items-center gap-1 text-xs font-semibold text-warning-text">
                        <TriangleAlert className="size-3.5" /> Explanation missing
                      </span>
                    )}
                  </div>
                  <div className="mb-3">
                    <QuestionRenderer question={q} />
                  </div>
                  {q.answerType === 'numerical' ? (
                    <p className="text-sm text-slate-600">
                      Correct answer: <strong className="text-success-600">{String(q.correct_answer)}</strong>
                    </p>
                  ) : (
                    <div className="flex flex-col gap-1.5">
                      {OPTION_KEYS.map((key) => {
                        const text = q.options?.[key];
                        if (!text) return null;
                        const isCorrect = correctKeys.includes(key);
                        return (
                          <div
                            key={key}
                            className={[
                              'flex items-center gap-2 rounded-lg border px-3 py-2 text-sm',
                              isCorrect ? 'border-success-500/40 bg-success-soft/40 text-success-700' : 'border-slate-200 text-slate-700',
                            ].join(' ')}
                          >
                            <span className="font-bold">{key.toUpperCase()}.</span> <MathText>{text}</MathText>
                            {isCorrect && <CheckCircle2 className="ml-auto size-3.5 shrink-0" />}
                          </div>
                        );
                      })}
                    </div>
                  )}
                  {q.explanation && <p className="mt-3 rounded-lg bg-slate-50 p-3 text-xs text-slate-600"><MathText>{q.explanation}</MathText></p>}
                </Card>
              );
            })}
          </div>

          <div className="mt-6 flex gap-3">
            {detail.status === 'draft' && (
              <>
                <Button variant="secondary" onClick={() => goToEdit(detail)}>
                  Back to Edit
                </Button>
                <Button onClick={handlePublish}>Publish</Button>
              </>
            )}
            {detail.status !== 'draft' && (
              <Button variant="secondary" icon={<BarChart3 className="size-4" />} onClick={() => goToAnalytics(detail._id)}>
                View Analytics
              </Button>
            )}
          </div>
        </>
      )}
    </div>
  );
}
