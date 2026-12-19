import { useCallback, useEffect, useState } from 'react';
import { Trophy } from 'lucide-react';
import api from '../api';
import { toast } from 'react-toastify';
import { useModal, usePagination } from '../components/ui';
import type { DailyChallenge, DailyChallengeAnalytics, DailyChallengeDashboard, DailyChallengeDetail, Exam } from '../types/models';
import type { ChallengeFormState, View } from './dailyChallenge/shared';
import { emptyForm, getApiConfig, nowDatetimeLocal, toDatetimeLocal } from './dailyChallenge/shared';
import DashboardView from './dailyChallenge/DashboardView';
import ChallengeFormView from './dailyChallenge/ChallengeFormView';
import PreviewView from './dailyChallenge/PreviewView';
import AllChallengesView from './dailyChallenge/AllChallengesView';
import AnalyticsView from './dailyChallenge/AnalyticsView';

export default function DailyChallengeAdmin() {
  const { showConfirm } = useModal();

  const [view, setView] = useState<View>('dashboard');
  const [editingId, setEditingId] = useState<string | null>(null);

  const [exams, setExams] = useState<Exam[]>([]);
  const [examId, setExamId] = useState('');

  const [dashboard, setDashboard] = useState<DailyChallengeDashboard | null>(null);
  const [dashboardLoading, setDashboardLoading] = useState(true);

  const [allChallenges, setAllChallenges] = useState<DailyChallenge[]>([]);
  const [allLoading, setAllLoading] = useState(false);

  const [detail, setDetail] = useState<DailyChallengeDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const [analytics, setAnalytics] = useState<DailyChallengeAnalytics | null>(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);
  const [studentListTab, setStudentListTab] = useState<'attempted' | 'not-attempted'>('attempted');
  const [studentSearch, setStudentSearch] = useState('');

  const [form, setForm] = useState<ChallengeFormState>(emptyForm);
  const [saving, setSaving] = useState(false);

  const [duplicatingId, setDuplicatingId] = useState<string | null>(null);
  const [duplicateStartAt, setDuplicateStartAt] = useState(nowDatetimeLocal());

  const loadDashboard = useCallback(async () => {
    if (!examId) return;
    setDashboardLoading(true);
    try {
      const res = await api.get<DailyChallengeDashboard>('/api/daily-challenges/dashboard', {
        ...getApiConfig(),
        params: { examId },
      });
      setDashboard(res.data);
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to load Daily Challenge dashboard.');
    } finally {
      setDashboardLoading(false);
    }
  }, [examId]);

  const loadAll = useCallback(async () => {
    if (!examId) return;
    setAllLoading(true);
    try {
      const res = await api.get<DailyChallenge[]>('/api/daily-challenges', {
        ...getApiConfig(),
        params: { examId },
      });
      setAllChallenges(res.data || []);
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to load challenges.');
    } finally {
      setAllLoading(false);
    }
  }, [examId]);

  const loadDetail = useCallback(async (id: string) => {
    setDetailLoading(true);
    try {
      const res = await api.get<DailyChallengeDetail>(`/api/daily-challenges/${id}`, getApiConfig());
      setDetail(res.data);
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to load challenge.');
    } finally {
      setDetailLoading(false);
    }
  }, []);

  const loadAnalytics = useCallback(async (id: string) => {
    setAnalyticsLoading(true);
    try {
      const res = await api.get<DailyChallengeAnalytics>(`/api/daily-challenges/${id}/analytics`, getApiConfig());
      setAnalytics(res.data);
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to load analytics.');
    } finally {
      setAnalyticsLoading(false);
    }
  }, []);

  useEffect(() => {
    api.get<Exam[]>('/api/questions/exams', getApiConfig()).then((res) => {
      const data = res.data || [];
      setExams(data);
      if (data.length > 0) setExamId(data[0]._id);
      else setDashboardLoading(false);
    });
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  // The calendar needs every challenge of the exam, not just the recent ones the dashboard lists.
  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const goToCreate = (date?: Date) => {
    // A day picked on the calendar becomes the challenge's date (9:00 am), otherwise it starts now.
    const startAt = date
      ? `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}T09:00`
      : nowDatetimeLocal();
    setForm({ ...emptyForm, examId, startAt });
    setEditingId(null);
    setView('create');
  };

  const goToEdit = async (challenge: DailyChallenge) => {
    if (challenge.status === 'published' || challenge.status === 'expired') {
      const confirmed = await showConfirm(
        'This challenge has already been published and students may have attempted it. Changing questions can affect existing results.',
        { title: 'Edit Published Challenge', confirmText: 'Edit Anyway', variant: 'warning' }
      );
      if (!confirmed) return;
    }
    setDetailLoading(true);
    try {
      const res = await api.get<DailyChallengeDetail>(`/api/daily-challenges/${challenge._id}`, getApiConfig());
      setForm({
        examId: res.data.examId,
        title: res.data.title,
        description: res.data.description,
        startAt: toDatetimeLocal(res.data.startAt),
        maxAttempts: res.data.maxAttempts,
        availabilityDays: res.data.availabilityDays,
        questionIds: res.data.questionIds,
      });
      setEditingId(challenge._id);
      setView('edit');
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to load challenge for editing.');
    } finally {
      setDetailLoading(false);
    }
  };

  const goToPreview = (id: string) => {
    setView('preview');
    loadDetail(id);
  };

  const goToAnalytics = (id: string) => {
    setView('analytics');
    setStudentListTab('attempted');
    setStudentSearch('');
    loadAnalytics(id);
  };

  const goToAll = () => {
    setView('all');
    loadAll();
  };

  const handleSaveDraft = async () => {
    if (!form.title.trim()) {
      toast.warning('Title is required.');
      return;
    }
    if (!form.examId) {
      toast.warning('An exam must be selected.');
      return;
    }
    if (!form.startAt) {
      toast.warning('Start date/time is required.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        examId: form.examId,
        title: form.title.trim(),
        description: form.description,
        startAt: new Date(form.startAt).toISOString(),
        maxAttempts: form.maxAttempts,
        availabilityDays: form.availabilityDays,
        questionIds: form.questionIds,
      };
      let id = editingId;
      if (editingId) {
        await api.put(`/api/daily-challenges/${editingId}`, payload, getApiConfig());
      } else {
        const res = await api.post('/api/daily-challenges', payload, getApiConfig());
        id = res.data._id;
        setEditingId(id);
      }
      toast.success('Daily Challenge saved as draft.');
      if (id) goToPreview(id);
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Error saving Daily Challenge.');
    } finally {
      setSaving(false);
    }
  };

  const handlePublish = async () => {
    if (!detail) return;
    const confirmed = await showConfirm(
      `Publish this Daily Challenge?\n\nDate: ${new Date(detail.startAt).toLocaleString()}\nQuestions: ${detail.questionIds.length}\nMaximum Attempts: ${detail.maxAttempts}\n\nStudents will be able to attempt it once it goes live.`,
      { title: 'Publish Daily Challenge?', confirmText: 'Confirm Publish', variant: 'warning' }
    );
    if (!confirmed) return;

    try {
      await api.post(`/api/daily-challenges/${detail._id}/publish`, {}, getApiConfig());
      toast.success('Daily Challenge published!');
      loadDetail(detail._id);
      loadDashboard();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Error publishing challenge.');
    }
  };

  const handleDelete = async (id: string) => {
    const confirmed = await showConfirm('Are you sure you want to delete this draft Daily Challenge?', {
      title: 'Delete Draft',
      confirmText: 'Delete',
      variant: 'error',
    });
    if (!confirmed) return;
    try {
      await api.delete(`/api/daily-challenges/${id}`, getApiConfig());
      toast.success('Draft deleted.');
      loadAll();
      loadDashboard();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Error deleting draft.');
    }
  };

  const handleDuplicateConfirm = async (id: string) => {
    if (!duplicateStartAt) {
      toast.warning('Pick a date for the new challenge.');
      return;
    }
    try {
      const res = await api.post(
        `/api/daily-challenges/${id}/duplicate`,
        { startAt: new Date(duplicateStartAt).toISOString() },
        getApiConfig()
      );
      toast.success('Duplicated as a new draft.');
      setDuplicatingId(null);
      goToEditById(res.data._id);
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Error duplicating challenge.');
    }
  };

  const goToEditById = async (id: string) => {
    setDetailLoading(true);
    try {
      const res = await api.get<DailyChallengeDetail>(`/api/daily-challenges/${id}`, getApiConfig());
      setForm({
        examId: res.data.examId,
        title: res.data.title,
        description: res.data.description,
        startAt: toDatetimeLocal(res.data.startAt),
        maxAttempts: res.data.maxAttempts,
        availabilityDays: res.data.availabilityDays,
        questionIds: res.data.questionIds,
      });
      setEditingId(id);
      setView('edit');
    } finally {
      setDetailLoading(false);
    }
  };

  const pageHeader = (
    <div className="mb-6 flex items-center gap-3.5">
      <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-brand-100 text-brand-600">
        <Trophy className="size-5" />
      </span>
      <div>
        <h1 className="font-heading text-2xl font-bold text-slate-900">C3 Daily Challenge</h1>
        <p className="mt-0.5 text-sm text-slate-500">Curate the 5-question daily challenge for the mobile app</p>
      </div>
    </div>
  );

  const backToDashboard = () => {
    setView('dashboard');
    loadDashboard();
    loadAll();
  };

  const challengesPage = usePagination(allChallenges);

  const matchesStudentSearch = (s: { studentName: string; studentEmail: string }) => {
    const q = studentSearch.trim().toLowerCase();
    return !q || s.studentName?.toLowerCase().includes(q) || s.studentEmail?.toLowerCase().includes(q);
  };
  const attemptedPage = usePagination((analytics?.perStudent ?? []).filter(matchesStudentSearch), 10, [analytics, studentSearch]);
  const notAttemptedPage = usePagination((analytics?.notAttemptedStudents ?? []).filter(matchesStudentSearch), 10, [
    analytics,
    studentSearch,
  ]);

  if (view === 'dashboard') {
    return (
      <DashboardView
        allChallenges={allChallenges}
        dashboard={dashboard}
        dashboardLoading={dashboardLoading}
        examId={examId}
        exams={exams}
        goToAll={goToAll}
        goToAnalytics={goToAnalytics}
        goToCreate={goToCreate}
        goToPreview={goToPreview}
        pageHeader={pageHeader}
        setExamId={setExamId}
      />
    );
  }

  if (view === 'create' || view === 'edit') {
    return (
      <ChallengeFormView
        backToDashboard={backToDashboard}
        editingId={editingId}
        exams={exams}
        form={form}
        handleSaveDraft={handleSaveDraft}
        saving={saving}
        setForm={setForm}
      />
    );
  }

  if (view === 'preview') {
    return (
      <PreviewView
        backToDashboard={backToDashboard}
        detail={detail}
        detailLoading={detailLoading}
        goToAnalytics={goToAnalytics}
        goToEdit={goToEdit}
        handlePublish={handlePublish}
      />
    );
  }

  if (view === 'all') {
    return (
      <AllChallengesView
        allChallenges={allChallenges}
        allLoading={allLoading}
        backToDashboard={backToDashboard}
        challengesPage={challengesPage}
        duplicateStartAt={duplicateStartAt}
        duplicatingId={duplicatingId}
        goToAnalytics={goToAnalytics}
        goToCreate={goToCreate}
        goToEdit={goToEdit}
        goToPreview={goToPreview}
        handleDelete={handleDelete}
        handleDuplicateConfirm={handleDuplicateConfirm}
        setDuplicateStartAt={setDuplicateStartAt}
        setDuplicatingId={setDuplicatingId}
      />
    );
  }

  if (view === 'analytics') {
    return (
      <AnalyticsView
        analytics={analytics}
        analyticsLoading={analyticsLoading}
        attemptedPage={attemptedPage}
        backToDashboard={backToDashboard}
        notAttemptedPage={notAttemptedPage}
        setStudentListTab={setStudentListTab}
        setStudentSearch={setStudentSearch}
        studentListTab={studentListTab}
        studentSearch={studentSearch}
      />
    );
  }

  return null;
}
