import { useEffect, useState } from 'react';
import RowMenu from '../components/ui/RowMenu';
import type { FormEvent } from 'react';
import { ChevronDown, ChevronRight, ClipboardList, Eye, GraduationCap, Pencil, Plus, Trash2 } from 'lucide-react';
import { toast } from 'react-toastify';
import api from '../api';
import { useModal } from '../components/ui';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import StatCard from '../components/ui/StatCard';
import { Input } from '../components/ui/Field';
import Badge from '../components/ui/Badge';
import { LoadingState } from '../components/ui/Spinner';
import EmptyState from '../components/ui/EmptyState';
import TestPatternEditor, { genKey } from '../components/TestPatternEditor';
import TestDetail from './TestDetail';
import type { Exam, Test, TestPatternPart } from '../types/models';

const backfillPatternKeys = (pattern: TestPatternPart[]): TestPatternPart[] =>
  pattern.map((part) => ({
    ...part,
    key: part.key || genKey(),
    sections: part.sections.map((section) => ({ ...section, key: section.key || genKey() })),
  }));

/** A saved ISO time as the local value a datetime-local input expects. */
const toLocalInput = (iso?: string) => {
  if (!iso) return '';
  const date = new Date(iso);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};

const toIso = (local: string) => (local ? new Date(local).toISOString() : null);

const DAY_MS = 24 * 60 * 60 * 1000;

/** Whole days left until the closing time; empty when there is none or it has passed. */
const toDaysLeft = (local: string) => {
  const left = local ? new Date(local).getTime() - Date.now() : 0;
  return left > 0 ? String(Math.ceil(left / DAY_MS)) : '';
};

/** The closing time that many days from now; empty (never closes) for a blank or zero entry. */
const fromDays = (days: string) => (Number(days) > 0 ? toLocalInput(new Date(Date.now() + Number(days) * DAY_MS).toISOString()) : '');

interface ExamTestStats {
  total: number;
  published: number;
}

export default function ManageTests() {
  const [exams, setExams] = useState<Exam[]>([]);
  const [examStats, setExamStats] = useState<Record<string, ExamTestStats>>({});
  const [loading, setLoading] = useState(false);
  const [expandedExamId, setExpandedExamId] = useState<string | null>(null);
  const [openTest, setOpenTest] = useState<Test | null>(null);

  useEffect(() => {
    fetchExams();
  }, []);

  const fetchExamStats = async (examList: Exam[]) => {
    const entries = await Promise.all(
      examList.map(async (ex) => {
        try {
          const res = await api.get<Test[]>('/api/questions/tests', { params: { examId: ex._id } });
          const tests = res.data || [];
          return [ex._id, { total: tests.length, published: tests.filter((t) => t.publishToStudent).length }] as const;
        } catch {
          return [ex._id, { total: 0, published: 0 }] as const;
        }
      })
    );
    setExamStats(Object.fromEntries(entries));
  };

  const refreshExamStats = async (examId: string) => {
    const exam = exams.find((ex) => ex._id === examId);
    if (exam) await fetchExamStats([exam]);
  };

  const fetchExams = async () => {
    setLoading(true);
    try {
      const response = await api.get<Exam[]>('/api/questions/exams');
      const data = response.data || [];
      setExams(data);
      fetchExamStats(data);
    } catch (err) {
      console.error(err);
      toast.error('Failed to fetch exams.');
    } finally {
      setLoading(false);
    }
  };

  const totalTests = Object.values(examStats).reduce((sum, s) => sum + s.total, 0);
  const totalPublished = Object.values(examStats).reduce((sum, s) => sum + s.published, 0);

  if (openTest) return <TestDetail test={openTest} onBack={() => setOpenTest(null)} />;

  return (
    <div className="mx-auto w-full max-w-5xl xl:max-w-6xl 2xl:max-w-7xl">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <span className="hidden size-11 shrink-0 items-center justify-center rounded-2xl bg-brand-100 text-brand-600 sm:flex">
            <ClipboardList className="size-5" />
          </span>
          <div>
            <h1 className="font-heading text-2xl font-bold text-slate-900">Tests &amp; Results</h1>
            <p className="mt-0.5 text-sm text-slate-500">Pick an exam, then open a test to see its questions and every student&apos;s results</p>
          </div>
        </div>
      </div>

      {!loading && exams.length > 0 && (
        <div className="mb-6 grid grid-cols-3 gap-2 sm:gap-3">
          <StatCard icon={<GraduationCap className="size-4" />} value={exams.length} label="Total exams" />
          <StatCard icon={<ClipboardList className="size-4" />} value={totalTests} label="Total tests" />
          <StatCard icon={<ClipboardList className="size-4" />} value={totalPublished} label="Published" tone="success" />
        </div>
      )}

      {loading && <LoadingState message="Loading exams..." />}

      {!loading && exams.length === 0 && (
        <EmptyState title="No exams found." description="Add an exam under Manage Exams first." />
      )}

      <div className="flex flex-col gap-3">
        {exams.map((exam) => {
          const isExpanded = expandedExamId === exam._id;
          const stats = examStats[exam._id];

          return (
            <div
              key={exam._id}
              className={[
                'overflow-hidden rounded-2xl border bg-white transition-shadow',
                isExpanded ? 'border-brand-200 shadow-soft-md' : 'border-slate-200 shadow-soft-sm hover:shadow-soft-md',
              ].join(' ')}
            >
              <button
                type="button"
                onClick={() => setExpandedExamId(isExpanded ? null : exam._id)}
                className={['flex w-full flex-wrap items-center justify-between gap-4 px-5 py-4 text-left', isExpanded ? 'bg-brand-50/40' : ''].join(' ')}
              >
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-md text-slate-400">
                    {isExpanded ? <ChevronDown className="size-4" /> : <ChevronRight className="size-4" />}
                  </span>
                  <span className={['flex size-10 shrink-0 items-center justify-center rounded-xl', isExpanded ? 'bg-brand-600 text-white' : 'bg-brand-100 text-brand-600'].join(' ')}>
                    <GraduationCap className="size-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="break-words font-heading text-base font-bold text-slate-900">{exam.name}</p>
                    <p className="text-xs text-slate-500">
                      {stats
                        ? `${stats.total} ${stats.total === 1 ? 'Test' : 'Tests'} · ${stats.published} Published`
                        : 'Loading stats…'}
                    </p>
                  </div>
                </div>
                <Badge variant={isExpanded ? 'brand' : 'neutral'} className="max-sm:hidden">{isExpanded ? 'Hide Tests' : 'Manage Tests'}</Badge>
              </button>

              {isExpanded && <ExamTests examId={exam._id} onChanged={() => refreshExamStats(exam._id)} onOpenTest={setOpenTest} />}
            </div>
          );
        })}
      </div>
    </div>
  );
}

interface ExamTestsProps {
  examId: string;
  onChanged: () => void;
  onOpenTest: (test: Test) => void;
}

function ExamTests({ examId, onChanged, onOpenTest }: ExamTestsProps) {
  const { showConfirm } = useModal();
  const [tests, setTests] = useState<Test[]>([]);
  const [loading, setLoading] = useState(false);

  const [isAdding, setIsAdding] = useState(false);
  const [newName, setNewName] = useState('');
  const [newPublish, setNewPublish] = useState(false);
  const [newUsePattern, setNewUsePattern] = useState(false);
  const [newPattern, setNewPattern] = useState<TestPatternPart[]>([]);
  const [newDuration, setNewDuration] = useState('180');
  const [newClosesAt, setNewClosesAt] = useState('');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editPublish, setEditPublish] = useState(false);
  const [editUsePattern, setEditUsePattern] = useState(false);
  const [editPattern, setEditPattern] = useState<TestPatternPart[]>([]);
  const [editDuration, setEditDuration] = useState('180');
  const [editClosesAt, setEditClosesAt] = useState('');

  useEffect(() => {
    fetchTests();
  }, [examId]);

  const fetchTests = async () => {
    setLoading(true);
    try {
      const response = await api.get<Test[]>('/api/questions/tests', { params: { examId } });
      setTests(response.data || []);
    } catch (err) {
      console.error(err);
      toast.error('Failed to fetch tests.');
    } finally {
      setLoading(false);
    }
  };

  const resetAddForm = () => {
    setIsAdding(false);
    setNewName('');
    setNewPublish(false);
    setNewUsePattern(false);
    setNewPattern([]);
    setNewDuration('180');
    setNewClosesAt('');
  };

  const handleAddTest = async (e: FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;

    try {
      await api.post('/api/questions/tests', {
        name: newName.trim(),
        publishToStudent: newPublish,
        examId,
        pattern: newUsePattern ? newPattern : undefined,
        durationMinutes: Number(newDuration) || 180,
        availableUntil: toIso(newClosesAt),
      });
      toast.success('Test added successfully.');
      resetAddForm();
      fetchTests();
      onChanged();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Error adding test.');
    }
  };

  const startEdit = (test: Test) => {
    setEditingId(test._id);
    setEditName(test.name);
    setEditPublish(!!test.publishToStudent);
    setEditUsePattern(!!test.pattern && test.pattern.length > 0);
    setEditPattern(test.pattern ? backfillPatternKeys(test.pattern) : []);
    setEditDuration(String(test.durationMinutes || 180));
    setEditClosesAt(toLocalInput(test.availableUntil));
  };

  const handleEditTest = async (testId: string) => {
    if (!editName.trim()) return;
    try {
      await api.put(`/api/questions/tests/${testId}`, {
        name: editName.trim(),
        publishToStudent: editPublish,
        pattern: editUsePattern ? editPattern : [],
        durationMinutes: Number(editDuration) || 180,
        availableUntil: toIso(editClosesAt),
      });
      toast.success('Test updated successfully.');
      setEditingId(null);
      fetchTests();
      onChanged();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Error updating test.');
    }
  };

  const handleDeleteTest = async (testId: string, testName: string) => {
    const confirmDelete = await showConfirm(
      `Are you sure you want to delete the Test: "${testName}"?\n\nThis will permanently delete ALL exam questions and student attempts belonging to this test.`,
      { title: 'Delete Test', confirmText: 'Delete', variant: 'error' }
    );
    if (!confirmDelete) return;

    try {
      await api.delete(`/api/questions/tests/${testId}`);
      toast.success('Test deleted successfully.');
      fetchTests();
      onChanged();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Error deleting test.');
    }
  };

  return (
    <div className="border-t border-slate-100 bg-[#fafbfc] p-5">
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <ClipboardList className="size-3.5 text-slate-400" />
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Tests for this exam</p>
          {!loading && tests.length > 0 && (
            <span className="rounded-full bg-black/5 px-2 py-0.5 text-[11px] font-semibold text-slate-500">{tests.length}</span>
          )}
        </div>
        <Button size="sm" aria-label="Add Test" onClick={() => setIsAdding(true)}>
          <Plus className="size-3.5" />
        </Button>
      </div>

      {isAdding && (
        <div className="mb-4 rounded-2xl border border-brand-200 bg-brand-50/40 p-4">
          <div className="mb-3 flex items-center gap-2.5">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand-100 text-brand-600">
              <Plus className="size-4" />
            </span>
            <h3 className="text-sm font-semibold text-slate-900">Add New Test</h3>
          </div>
          <form onSubmit={handleAddTest} className="flex flex-col gap-4">
            <div className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-end">
              <Input
                label="Test Name"
                placeholder="Enter test name"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                autoFocus
                required
                wrapperClassName="flex-1"
              />
              <Input
                label="Duration (minutes)"
                type="number"
                min={1}
                value={newDuration}
                onChange={(e) => setNewDuration(e.target.value)}
                wrapperClassName="w-40"
              />
              <Input
                label="Availability (days)"
                type="number"
                min={1}
                step={1}
                placeholder="No limit"
                value={toDaysLeft(newClosesAt)}
                onChange={(e) => setNewClosesAt(fromDays(e.target.value))}
                wrapperClassName="w-40"
              />
              <Input
                label="Closes at (optional)"
                type="datetime-local"
                value={newClosesAt}
                onChange={(e) => setNewClosesAt(e.target.value)}
                wrapperClassName="w-56"
              />
              <label className="flex items-center gap-2 pb-2.5 text-sm font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={newPublish}
                  onChange={(e) => setNewPublish(e.target.checked)}
                  className="size-4 rounded border-slate-300 accent-brand-600"
                />
                Publish to students
              </label>
            </div>

            <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
              <input
                type="checkbox"
                checked={newUsePattern}
                onChange={(e) => setNewUsePattern(e.target.checked)}
                className="size-4 rounded border-slate-300 accent-brand-600"
              />
              Structured pattern (parts, sections &amp; marks — e.g. GATE)
            </label>
            {newUsePattern && <TestPatternEditor pattern={newPattern} onChange={setNewPattern} />}

            <div className="flex justify-end gap-2">
              <Button type="button" variant="secondary" onClick={resetAddForm}>
                Cancel
              </Button>
              <Button type="submit">Add Test</Button>
            </div>
          </form>
        </div>
      )}

      {loading && <LoadingState message="Loading tests..." />}

      {!loading && tests.length === 0 && (
        <EmptyState title="No tests found." description="Add the first test for this exam." />
      )}

      <div className="flex flex-col gap-3">
        {tests.map((test) => {
          const isEditing = editingId === test._id;

          const questionCount = test.pattern?.reduce((sum, p) => sum + p.sections.reduce((s, sec) => s + sec.numQuestions, 0), 0);
          const markTotal = test.pattern?.reduce(
            (sum, p) => sum + p.sections.reduce((s, sec) => s + sec.numQuestions * sec.marksPerQuestion, 0),
            0
          );

          return (
            <Card key={test._id} className="px-4 py-3 transition-shadow hover:shadow-soft-md">
              {isEditing ? (
                <div className="flex w-full flex-col gap-4">
                  <div className="flex flex-wrap items-center gap-3">
                    <Input
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      wrapperClassName="min-w-[180px] flex-1"
                      autoFocus
                    />
                    <Input
                      label="Duration (min)"
                      type="number"
                      min={1}
                      value={editDuration}
                      onChange={(e) => setEditDuration(e.target.value)}
                      wrapperClassName="w-32"
                    />
                    <Input
                      label="Availability (days)"
                      type="number"
                      min={1}
                      step={1}
                      placeholder="No limit"
                      value={toDaysLeft(editClosesAt)}
                      onChange={(e) => setEditClosesAt(fromDays(e.target.value))}
                      wrapperClassName="w-36"
                    />
                    <Input
                      label="Closes at (optional)"
                      type="datetime-local"
                      value={editClosesAt}
                      onChange={(e) => setEditClosesAt(e.target.value)}
                      wrapperClassName="w-56"
                    />
                    <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                      <input
                        type="checkbox"
                        checked={editPublish}
                        onChange={(e) => setEditPublish(e.target.checked)}
                        className="size-4 rounded border-slate-300 accent-brand-600"
                      />
                      Publish
                    </label>
                  </div>

                  <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                    <input
                      type="checkbox"
                      checked={editUsePattern}
                      onChange={(e) => setEditUsePattern(e.target.checked)}
                      className="size-4 rounded border-slate-300 accent-brand-600"
                    />
                    Structured pattern (parts, sections &amp; marks — e.g. GATE)
                  </label>
                  {editUsePattern && <TestPatternEditor pattern={editPattern} onChange={setEditPattern} />}

                  <div className="flex justify-end gap-2">
                    <Button size="sm" onClick={() => handleEditTest(test._id)}>
                      Save
                    </Button>
                    <Button size="sm" variant="secondary" onClick={() => setEditingId(null)}>
                      Cancel
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => onOpenTest(test)}
                      className="text-left text-sm font-semibold text-slate-900 hover:text-brand-600 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 rounded"
                    >
                      {test.name}
                    </button>
                    <Badge variant={test.publishToStudent ? 'success' : 'neutral'}>
                      {test.publishToStudent ? 'Published' : 'Draft'}
                    </Badge>
                    {questionCount !== undefined && (
                      <Badge variant="brand">
                        {questionCount} Q &middot; {markTotal} marks
                      </Badge>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <RowMenu
                      withLabel
                      items={[
                        { label: 'Questions & results', icon: Eye, onSelect: () => onOpenTest(test) },
                        { label: 'Edit test', icon: Pencil, onSelect: () => startEdit(test) },
                        { label: 'Delete test', icon: Trash2, danger: true, onSelect: () => handleDeleteTest(test._id, test.name) },
                      ]}
                    />
                  </div>
                </div>
              )}
            </Card>
          );
        })}
      </div>
    </div>
  );
}
