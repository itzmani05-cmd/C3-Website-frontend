import { useEffect, useState } from 'react';
import { CheckCircle2, FileText, XCircle } from 'lucide-react';
import api from '../api';
import MathText from '../components/ui/MathText';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import EmptyState from '../components/ui/EmptyState';
import { LoadingState } from '../components/ui/Spinner';
import QuestionRenderer from '../components/QuestionRenderer';
import { toOptionKeys } from '../lib/grading';
import type { ExamQuestion, OptionKey } from '../types/models';

/** Read-only list of the questions in one test, with the correct answers marked. */
export default function TestQuestions({ testId, onCount }: { testId: string; onCount?: (count: number) => void }) {
  const [questions, setQuestions] = useState<ExamQuestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await api.get<ExamQuestion[]>('/api/questions/exam', { params: { testId } });
      const data = response.data || [];
      setQuestions(data);
      onCount?.(data.length);
    } catch (err) {
      console.error(err);
      setError('Failed to load the questions of this test.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [testId]);

  if (loading) return <LoadingState message="Loading questions..." />;
  if (error) {
    return (
      <div className="flex flex-col items-center gap-3 py-16 text-center">
        <p className="flex items-center gap-2 text-sm font-medium text-danger-600">
          <XCircle className="size-4" /> {error}
        </p>
        <Button variant="secondary" size="sm" onClick={load}>
          Retry
        </Button>
      </div>
    );
  }
  if (questions.length === 0) {
    return <EmptyState icon={<FileText className="size-8" />} title="No questions in this test yet." description="Add questions to this test from the extractor or question tools." />;
  }

  return (
    <div className="flex flex-col gap-4">
      {questions.map((q, idx) => {
        const correct = toOptionKeys(q.correct_answer);
        return (
          <div key={q._id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-soft-sm">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-400">
                Question {idx + 1} of {questions.length}
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                {q.part && <Badge variant="neutral">{q.part}</Badge>}
                {q.section && <Badge variant="neutral">{q.section}</Badge>}
                {typeof q.marks === 'number' && <Badge variant="brand">{q.marks} {q.marks === 1 ? 'mark' : 'marks'}</Badge>}
              </div>
            </div>

            <div className="mb-3 text-sm font-medium text-slate-800">
              <QuestionRenderer question={q} />
            </div>
            {q.questionImage && (
              <img loading="lazy" decoding="async" src={q.questionImage} alt={`Question ${idx + 1}`} className="mb-3 max-h-64 rounded-lg border border-slate-100 object-contain" />
            )}

            {q.answerType === 'numerical' ? (
              <p className="rounded-lg border border-success-500/40 bg-success-soft/40 px-3 py-2.5 text-sm text-slate-700">
                <span className="font-semibold text-success-600">Correct answer: </span>
                {String(q.correct_answer)}
                {typeof q.answerMin === 'number' && typeof q.answerMax === 'number' && ` (range ${q.answerMin} to ${q.answerMax})`}
              </p>
            ) : (
              <div className="flex flex-col gap-2">
                {(['a', 'b', 'c', 'd'] as OptionKey[]).map((key) => {
                  const text = q.options?.[key];
                  const img = q.optionImages?.[key];
                  if (!text && !img) return null;
                  const isCorrect = correct.includes(key);
                  return (
                    <div
                      key={key}
                      className={['flex items-start gap-3 rounded-lg border px-3 py-2.5', isCorrect ? 'border-success-500/40 bg-success-soft/40' : 'border-slate-200'].join(' ')}
                    >
                      <div className="flex size-6 shrink-0 items-center justify-center rounded-md bg-slate-100 text-xs font-bold text-slate-600">{key.toUpperCase()}</div>
                      <div className="flex-1">
                        {text && (
                          <p className="text-sm text-slate-700">
                            <MathText>{text}</MathText>
                          </p>
                        )}
                        {img && <img loading="lazy" decoding="async" src={img} alt={`Option ${key.toUpperCase()}`} className="mt-1.5 max-h-32 rounded-md border border-slate-100" />}
                      </div>
                      {isCorrect && (
                        <span className="flex shrink-0 items-center gap-1 text-xs font-semibold text-success-600">
                          <CheckCircle2 className="size-3.5" /> Correct
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {(q.explanation || q.explanationImage) && (
              <div className="mt-3 rounded-lg bg-slate-50 p-3.5">
                <h5 className="mb-1 text-xs font-semibold text-slate-600">Explanation:</h5>
                {q.explanation && (
                  <p className="text-sm text-slate-600">
                    <MathText>{q.explanation}</MathText>
                  </p>
                )}
                {q.explanationImage && <img loading="lazy" decoding="async" src={q.explanationImage} alt="Explanation" className="mt-2 max-h-64 rounded-lg" />}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
