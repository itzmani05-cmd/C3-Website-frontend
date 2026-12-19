import type { Dispatch, SetStateAction } from 'react';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import { Input, Select, Textarea } from '../../components/ui/Field';
import DailyChallengeQuestionPicker from '../../components/DailyChallengeQuestionPicker';
import type { Exam } from '../../types/models';
import type { ChallengeFormState } from './shared';
import { BackBar } from './parts';

export default function ChallengeFormView({
  backToDashboard,
  editingId,
  exams,
  form,
  handleSaveDraft,
  saving,
  setForm,
}: {
  backToDashboard: () => void; editingId: string | null; exams: Exam[]; form: ChallengeFormState; handleSaveDraft: () => void; saving: boolean; setForm: Dispatch<SetStateAction<ChallengeFormState>>;
}) {
  return (
    <div className="mx-auto w-full max-w-5xl xl:max-w-6xl 2xl:max-w-7xl">
      <BackBar label="Back to Dashboard" onClick={backToDashboard} />
      <h2 className="font-heading mb-6 text-xl font-bold text-slate-900">{editingId ? 'Edit Daily Challenge' : 'Create Daily Challenge'}</h2>

      <Card className="mb-6 p-6">
        <Select
          label="Exam"
          value={form.examId}
          onChange={(e) => setForm({ ...form, examId: e.target.value })}
          wrapperClassName="mb-4 sm:max-w-sm"
        >
          {exams.map((ex) => (
            <option key={ex._id} value={ex._id}>
              {ex.name}
            </option>
          ))}
        </Select>
        <div className="mb-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label="Date & Time"
            type="datetime-local"
            value={form.startAt}
            onChange={(e) => setForm({ ...form, startAt: e.target.value })}
          />
          <Input
            label="Title"
            placeholder="C3 Daily Challenge - September 1"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
          />
        </div>
        <Textarea
          label="Description"
          placeholder="Complete today's 5 questions"
          rows={2}
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
          wrapperClassName="mb-4"
        />
        <div className="grid grid-cols-2 gap-4 sm:max-w-sm">
          <Input
            label="Maximum Attempts"
            type="number"
            min={1}
            value={form.maxAttempts}
            onChange={(e) => setForm({ ...form, maxAttempts: Number(e.target.value) || 1 })}
          />
          <Input
            label="Availability (days)"
            type="number"
            min={1}
            value={form.availabilityDays}
            onChange={(e) => setForm({ ...form, availabilityDays: Number(e.target.value) || 1 })}
          />
        </div>
      </Card>

      <Card className="mb-6 p-6">
        <DailyChallengeQuestionPicker
          examId={form.examId}
          selected={form.questionIds}
          onChange={(ids) => setForm({ ...form, questionIds: ids })}
          max={5}
        />
      </Card>

      <div className="flex gap-3">
        <Button onClick={handleSaveDraft} loading={saving}>
          Save Draft
        </Button>
        <Button variant="secondary" onClick={backToDashboard}>
          Cancel
        </Button>
      </div>
    </div>
  );
}
