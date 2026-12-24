import { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, BookCheck, Library, Plus, Sparkles, X } from 'lucide-react';
import { toast } from 'react-toastify';
import api from '../api';
import { detectQuestionType } from '../lib/helpers';
import { normalizeChatOutput, parseLineByLine, parseOneQuestionPerLine, parseQuestionBlock, splitQuestionBlocks } from '../lib/questionParser';
import type { DraftQuestion } from '../lib/questionParser';
import QuestionForm from './QuestionForm';
import BankQuestionBrowser from './BankQuestionBrowser';
import { QUESTION_SOURCES } from '../lib/bank';
import type { BankQuestionSummary, QuestionSource } from '../lib/bank';
import Card from './ui/Card';
import Badge from './ui/Badge';
import Button from './ui/Button';
import { Select, Textarea } from './ui/Field';
import type { CurriculumTree, Question } from '../types/models';

interface DailyChallengeQuestionPickerProps {
  examId: string;
  selected: string[];
  onChange: (ids: string[]) => void;
  /** Upper limit on how many can be picked; no limit when omitted. */
  max?: number;
}

interface DraftSelection {
  unitId: string;
  topicId: string;
  subtopicId: string;
}

export default function DailyChallengeQuestionPicker({ examId, selected, onChange, max }: DailyChallengeQuestionPickerProps) {
  const [curriculum, setCurriculum] = useState<CurriculumTree>([]);
  const [unitId, setUnitId] = useState('');
  const [topicId, setTopicId] = useState('');
  const [subtopicId, setSubtopicId] = useState('');

  const [questionsById, setQuestionsById] = useState<Record<string, Question>>({});

  // Questions are added from the Question Bank, from the Practice Questions, or by extracting them from pasted text.
  const [source, setSource] = useState<QuestionSource | 'extract'>('bank');
  // Source question id -> the challenge copy made from it, kept per source, so re-adding a question reuses its copy
  // instead of duplicating it.
  const libraryCopies = useRef<Record<QuestionSource, Record<string, string>>>({ bank: {}, practice: {} });
  const [addingBankId, setAddingBankId] = useState<string | null>(null);

  const [pastedContent, setPastedContent] = useState('');
  const [drafts, setDrafts] = useState<DraftQuestion[]>([]);
  const [draftSelections, setDraftSelections] = useState<Record<number, DraftSelection>>({});
  const [savingDraftId, setSavingDraftId] = useState<number | null>(null);

  useEffect(() => {
    if (!examId) return;
    api.get<CurriculumTree>('/api/questions/curriculum', { params: { examId } }).then((res) => {
      const data = res.data || [];
      setCurriculum(data);
      setUnitId(data[0]?._id || '');
      setTopicId('');
      setSubtopicId('');
    });
  }, [examId]);

  useEffect(() => {
    const missing = selected.filter((id) => !questionsById[id]);
    if (missing.length === 0) return;
    Promise.all(
      missing.map((id) =>
        api
          .get<Question>(`/api/questions/${id}`)
          .then((res) => res.data)
          .catch(() => null)
      )
    ).then((results) => {
      setQuestionsById((prev) => {
        const next = { ...prev };
        results.forEach((q) => {
          if (q) next[q._id] = q;
        });
        return next;
      });
    });
  }, [selected]);

  const selectedUnit = curriculum.find((u) => u._id === unitId);
  const topics = selectedUnit ? selectedUnit.topics : [];
  const selectedTopic = topics.find((t) => t._id === topicId);
  const subtopics = selectedTopic ? selectedTopic.subtopics : [];

  const isFull = max !== undefined && selected.length >= max;

  const removeQuestion = (id: string) => {
    onChange(selected.filter((qId) => qId !== id));
  };

  const moveQuestion = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= selected.length) return;
    const next = [...selected];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  };

  // A challenge holds copies of questions (like extracted ones), so adding from the Question Bank or the Practice
  // Questions saves an unpublished copy.
  const addLibraryQuestion = async (item: BankQuestionSummary) => {
    if (source === 'extract') return;
    const origin: QuestionSource = source;
    const { label, endpoint } = QUESTION_SOURCES[origin];
    if (isFull) {
      toast.warning('This challenge already has the maximum number of questions.');
      return;
    }
    const existing = libraryCopies.current[origin][item._id];
    if (existing) {
      if (!selected.includes(existing)) onChange([...selected, existing]);
      return;
    }
    setAddingBankId(item._id);
    try {
      // The list leaves images out, so fetch the whole question first.
      const { data: full } = await api.get<BankQuestionSummary & Record<string, any>>(`${endpoint}/${item._id}`);
      const res = await api.post<Question>('/api/questions', {
        unitId: full.unitId,
        topicId: full.topicId || null,
        subtopicId: null,
        type: full.type ?? detectQuestionType(full.question),
        answerType: full.answerType || 'single',
        question: full.question,
        questionImage: full.questionImage,
        options: full.options,
        optionImages: full.optionImages,
        correct_answer: full.correct_answer,
        answerMin: full.answerMin ?? null,
        answerMax: full.answerMax ?? null,
        explanation: full.explanation,
        explanationImage: full.explanationImage,
        status: 'accepted',
        is_published: false,
        // Remember where the copy came from, so the pickers can show what a challenge already uses.
        ...(origin === 'bank' ? { bankQuestionId: item._id } : { practiceQuestionId: item._id }),
      });
      libraryCopies.current[origin][item._id] = res.data._id;
      setQuestionsById((prev) => ({ ...prev, [res.data._id]: res.data }));
      onChange([...selected, res.data._id]);
      if (!full.explanation?.trim()) toast.warning('Added — but it needs an explanation before the challenge can be published.');
      else toast.success(`Added from the ${label}.`);
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to add this question.');
    } finally {
      setAddingBankId(null);
    }
  };

  // Which of the listed questions are already in this challenge (for the source being browsed).
  const addedBankIds = new Set(
    Object.entries(libraryCopies.current[source === 'practice' ? 'practice' : 'bank'])
      .filter(([, copyId]) => selected.includes(copyId))
      .map(([sourceId]) => sourceId)
  );

  const handleExtract = () => {
    if (!pastedContent.trim()) {
      toast.warning('Please paste some content first!');
      return;
    }
    const subcategory = subtopicId || topicId;
    const content = normalizeChatOutput(pastedContent);
    const blockQuestions = splitQuestionBlocks(content)
      .map((block, idx) => parseQuestionBlock(block, idx, subcategory))
      .filter((v): v is DraftQuestion => v !== null);

    const lineByLineQuestions = blockQuestions.length > 0 ? [] : parseLineByLine(content, subcategory);
    const extracted =
      blockQuestions.length > 0
        ? blockQuestions
        : lineByLineQuestions.length > 0
          ? lineByLineQuestions
          : parseOneQuestionPerLine(content, subcategory);

    if (extracted.length === 0) {
      toast.error('Could not find any questions in the pasted content. Please ensure questions are numbered and options are labeled (a, b, c, d).');
      return;
    }

    setDrafts([...drafts, ...extracted]);
    setDraftSelections((prev) => {
      const next = { ...prev };
      extracted.forEach((d) => {
        next[d.id] = { unitId, topicId, subtopicId };
      });
      return next;
    });
    setPastedContent('');
    toast.success(`Extracted ${extracted.length} question(s). Review and add them below.`);
  };

  const discardDraft = (id: number) => {
    setDrafts(drafts.filter((d) => d.id !== id));
    setDraftSelections((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
  };

  const updateDraftSelection = (draftId: number, patch: Partial<DraftSelection>) => {
    setDraftSelections((prev) => ({
      ...prev,
      [draftId]: { ...(prev[draftId] || { unitId, topicId, subtopicId }), ...patch },
    }));
  };

  const addDraftToChallenge = async (draft: DraftQuestion) => {
    if (isFull) {
      toast.warning('This challenge already has the maximum number of questions.');
      return;
    }
    const sel = draftSelections[draft.id] || { unitId, topicId, subtopicId };
    const selUnitTopics = curriculum.find((u) => u._id === sel.unitId)?.topics || [];
    if (!sel.unitId) {
      toast.warning('Select a Unit for this question so it has somewhere to be saved.');
      return;
    }
    if (selUnitTopics.length > 0 && !sel.topicId) {
      toast.warning('Select a Topic for this question so it has somewhere to be saved.');
      return;
    }
    setSavingDraftId(draft.id);
    try {
      const payload = {
        unitId: sel.unitId,
        topicId: sel.topicId || null,
        subtopicId: sel.subtopicId || null,
        type: draft.questionType ?? detectQuestionType(draft.question),
        answerType: draft.answerType || 'single',
        question: draft.question,
        questionImage: draft.questionImage,
        options: draft.options,
        optionImages: draft.optionImages,
        correct_answer: draft.correct_answer,
        explanation: draft.explanation,
        explanationImage: draft.explanationImage,
        status: 'accepted',
        is_published: false,
      };
      const res = await api.post<Question>('/api/questions', payload);
      setQuestionsById((prev) => ({ ...prev, [res.data._id]: res.data }));
      onChange([...selected, res.data._id]);
      setDrafts((prev) => prev.filter((d) => d.id !== draft.id));
      toast.success('Question saved to the bank and added to the challenge.');
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to save this question.');
    } finally {
      setSavingDraftId(null);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-semibold text-slate-900">Challenge Questions</h4>
        <Badge variant={selected.length > 0 ? 'success' : 'brand'}>
          {selected.length} {selected.length === 1 ? 'Question' : 'Questions'} Selected
        </Badge>
      </div>

      {selected.length > 0 && (
        <Card className="p-4">
          <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500">Selected (in order)</p>
          <div className="flex flex-col gap-2">
            {selected.map((id, idx) => {
              const q = questionsById[id];
              const unitName = q ? curriculum.find((u) => u._id === q.unitId)?.name : undefined;
              return (
                <div key={id} className="flex items-center gap-2 rounded-lg border border-slate-100 bg-slate-50/60 px-3 py-2">
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-brand-100 text-xs font-bold text-brand-700">
                    {idx + 1}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-sm text-slate-700">{q ? q.question : 'Loading…'}</span>
                  {unitName && (
                    <Badge variant="neutral" className="shrink-0">
                      {unitName}
                    </Badge>
                  )}
                  <div className="flex shrink-0 items-center gap-1">
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      disabled={idx === 0}
                      onClick={() => moveQuestion(idx, -1)}
                      aria-label="Move up"
                    >
                      <ArrowUp className="size-3.5" />
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      disabled={idx === selected.length - 1}
                      onClick={() => moveQuestion(idx, 1)}
                      aria-label="Move down"
                    >
                      <ArrowDown className="size-3.5" />
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => removeQuestion(id)}
                      className="text-danger-600 hover:bg-danger-50"
                      aria-label="Remove"
                    >
                      <X className="size-3.5" />
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      )}

      <div role="tablist" aria-label="Where to add questions from" className="flex w-full rounded-lg sm:w-auto sm:self-start border border-slate-200 bg-slate-50 p-1">
        {(
          [
            ['bank', 'From Question Bank', Library],
            ['practice', 'From Practice Questions', BookCheck],
            ['extract', 'Extract from text', Sparkles],
          ] as const
        ).map(([value, label, Icon]) => (
          <button
            key={value}
            type="button"
            role="tab"
            aria-selected={source === value}
            onClick={() => setSource(value)}
            className={[
              'inline-flex flex-1 items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-[13px] font-semibold transition-colors sm:flex-none sm:px-3.5 sm:text-sm',
              source === value ? 'bg-white text-brand-700 shadow-soft-sm' : 'text-slate-500 hover:text-slate-700',
            ].join(' ')}
          >
            <Icon className="size-3.5 max-sm:hidden" /> {label}
          </button>
        ))}
      </div>

      {(source === 'bank' || source === 'practice') && (
        <Card className="p-4">
          {/* `key` gives each source a fresh search, topic and page. */}
          <BankQuestionBrowser
            key={source}
            source={source}
            examId={examId}
            curriculum={curriculum}
            addedBankIds={addedBankIds}
            isFull={isFull}
            addingId={addingBankId}
            onAdd={addLibraryQuestion}
            fullMessage="This challenge already has its maximum number of questions. Remove one to add another."
          />
        </Card>
      )}

      {source === 'extract' && (
      <Card className="p-4">
        <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Select label="Unit" value={unitId} onChange={(e) => { setUnitId(e.target.value); setTopicId(''); setSubtopicId(''); }}>
            {curriculum.map((u) => (
              <option key={u._id} value={u._id}>
                {u.name}
              </option>
            ))}
          </Select>
          <Select
            label="Topic"
            value={topicId}
            onChange={(e) => { setTopicId(e.target.value); setSubtopicId(''); }}
            disabled={topics.length === 0}
          >
            <option value="">{topics.length === 0 ? 'No Topics' : 'Select Topic'}</option>
            {topics.map((t) => (
              <option key={t._id} value={t._id}>
                {t.name}
              </option>
            ))}
          </Select>
          <Select label="Subtopic" value={subtopicId} onChange={(e) => setSubtopicId(e.target.value)} disabled={subtopics.length === 0}>
            <option value="">All Subtopics</option>
            {subtopics.map((st) => (
              <option key={st._id} value={st._id}>
                {st.name}
              </option>
            ))}
          </Select>
        </div>

        <div className="flex flex-col gap-4">
          {topics.length > 0 && !topicId && (
            <p className="rounded-lg bg-warning-soft px-3 py-2 text-xs font-medium text-warning-text">
              Select a specific Topic above — extracted questions are saved into the question bank under that Topic.
            </p>
          )}
          {unitId && topics.length === 0 && (
            <p className="rounded-lg bg-brand-50 px-3 py-2 text-xs font-medium text-brand-700">
              This unit has no topics — extracted questions will be saved directly under the unit.
            </p>
          )}
          <div>
            <Textarea
              placeholder="Paste raw question content here…"
              rows={5}
              value={pastedContent}
              onChange={(e) => setPastedContent(e.target.value)}
            />
            <div className="mt-2 flex justify-end">
              <Button
                type="button"
                size="sm"
                icon={<Sparkles className="size-3.5" />}
                onClick={handleExtract}
                disabled={!unitId || (topics.length > 0 && !topicId)}
              >
                Extract Questions
              </Button>
            </div>
          </div>

          {drafts.length > 0 && (
            <div className="flex flex-col gap-4">
              <p className="text-xs text-slate-500">
                Each question below can be filed under its own Unit / Topic / Subtopic — handy when a single day's
                challenge mixes questions from different units.
              </p>
              {drafts.map((draft, idx) => {
                const sel = draftSelections[draft.id] || { unitId, topicId, subtopicId };
                const draftUnit = curriculum.find((u) => u._id === sel.unitId);
                const draftTopics = draftUnit ? draftUnit.topics : [];
                const draftTopic = draftTopics.find((t) => t._id === sel.topicId);
                const draftSubtopics = draftTopic ? draftTopic.subtopics : [];

                return (
                  <Card key={draft.id} className="border-brand-200 bg-brand-50/30 p-4">
                    <div className="mb-2 flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-500">Extracted Question {idx + 1}</span>
                      <Button type="button" size="sm" variant="ghost" onClick={() => discardDraft(draft.id)} className="text-danger-600 hover:bg-danger-50">
                        Discard
                      </Button>
                    </div>

                    <div className="mb-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <Select
                        label="Unit"
                        value={sel.unitId}
                        onChange={(e) => updateDraftSelection(draft.id, { unitId: e.target.value, topicId: '', subtopicId: '' })}
                      >
                        <option value="">Select Unit</option>
                        {curriculum.map((u) => (
                          <option key={u._id} value={u._id}>
                            {u.name}
                          </option>
                        ))}
                      </Select>
                      <Select
                        label="Topic"
                        value={sel.topicId}
                        onChange={(e) => updateDraftSelection(draft.id, { topicId: e.target.value, subtopicId: '' })}
                        disabled={!sel.unitId || draftTopics.length === 0}
                      >
                        <option value="">{draftTopics.length === 0 ? 'No Topics' : 'Select Topic'}</option>
                        {draftTopics.map((t) => (
                          <option key={t._id} value={t._id}>
                            {t.name}
                          </option>
                        ))}
                      </Select>
                      <Select
                        label="Subtopic"
                        value={sel.subtopicId}
                        onChange={(e) => updateDraftSelection(draft.id, { subtopicId: e.target.value })}
                        disabled={draftSubtopics.length === 0}
                      >
                        <option value="">All Subtopics</option>
                        {draftSubtopics.map((st) => (
                          <option key={st._id} value={st._id}>
                            {st.name}
                          </option>
                        ))}
                      </Select>
                    </div>

                    <QuestionForm
                      question={draft}
                      onChange={(updated) => setDrafts(drafts.map((d) => (d.id === draft.id ? { ...d, ...updated } : d)))}
                      variant="fixer"
                    />
                    <div className="mt-4">
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => addDraftToChallenge(draft)}
                        loading={savingDraftId === draft.id}
                        disabled={isFull || !sel.unitId || (draftTopics.length > 0 && !sel.topicId)}
                        icon={<Plus className="size-3.5" />}
                      >
                        Add to Challenge
                      </Button>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      </Card>
      )}
    </div>
  );
}
