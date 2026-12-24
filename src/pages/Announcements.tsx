import { useCallback, useEffect, useState } from 'react';
import { Bell, Megaphone, RotateCcw, Send, Trash2, EyeOff } from 'lucide-react';
import { toast } from 'react-toastify';
import api from '../api';
import { useModal } from '../components/ui';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import EmptyState from '../components/ui/EmptyState';
import { Select, Input, Textarea } from '../components/ui/Field';
import PageHeader from '../components/ui/PageHeader';
import { LoadingState } from '../components/ui/Spinner';
import type { Announcement, Exam } from '../types/models';

const TITLE_MAX = 100;
const MESSAGE_MAX = 1000;

const formatDateTime = (value: string) =>
  new Date(value).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });

export default function Announcements() {
  const { showConfirm } = useModal();
  const [exams, setExams] = useState<Exam[]>([]);
  const [items, setItems] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);

  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [audience, setAudience] = useState<'all' | 'exam'>('all');
  const [examId, setExamId] = useState('');
  const [recipients, setRecipients] = useState<number | null>(null);
  const [publishing, setPublishing] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await api.get<Announcement[]>('/api/announcements');
      setItems(res.data);
    } catch {
      toast.error('Failed to load announcements.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    api.get<Exam[]>('/api/questions/exams').then((res) => setExams(res.data || [])).catch(() => {});
  }, [load]);

  // Recipient count for the preview.
  useEffect(() => {
    if (audience === 'exam' && !examId) {
      setRecipients(null);
      return;
    }
    let cancelled = false;
    setRecipients(null);
    api
      .get<{ count: number }>('/api/announcements/audience-count', { params: audience === 'exam' ? { examId } : {} })
      .then((res) => !cancelled && setRecipients(res.data.count))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [audience, examId]);

  const trimmedTitle = title.trim();
  const trimmedMessage = message.trim();
  const canPublish = Boolean(trimmedTitle && trimmedMessage && (audience === 'all' || examId)) && !publishing;
  const examName = exams.find((e) => e._id === examId)?.name;

  const publish = async () => {
    const target = audience === 'all' ? 'all active students' : `active students of ${examName}`;
    const confirmed = await showConfirm(
      `Send "${trimmedTitle}" to ${target}${recipients != null ? ` (${recipients} students)` : ''}?\n\nIt is sent immediately and cannot be edited afterwards.`,
      { title: 'Publish Announcement', confirmText: 'Publish' }
    );
    if (!confirmed) return;

    setPublishing(true);
    try {
      const res = await api.post<Announcement>('/api/announcements', {
        title: trimmedTitle,
        message: trimmedMessage,
        audience: audience === 'all' ? { type: 'all' } : { type: 'exam', examId },
      });
      if (res.data.notifyStatus === 'sent') toast.success(`Sent to ${res.data.stats.created} students.`);
      else toast.warn('Saved, but sending failed. Use "Resend" in the history below.');
      setTitle('');
      setMessage('');
      await load();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Error publishing announcement.');
    } finally {
      setPublishing(false);
    }
  };

  const act = async (item: Announcement, action: 'resend' | 'deactivate' | 'delete') => {
    if (action !== 'resend') {
      const confirmed = await showConfirm(
        action === 'delete'
          ? `Delete "${item.title}"?\n\nIt is also removed from students' notification lists.`
          : `Deactivate "${item.title}"?\n\nIt is removed from students' notification lists.`,
        { title: action === 'delete' ? 'Delete Announcement' : 'Deactivate Announcement', confirmText: action === 'delete' ? 'Delete' : 'Deactivate', variant: 'error' }
      );
      if (!confirmed) return;
    }
    setBusyId(item._id);
    try {
      if (action === 'resend') await api.post(`/api/announcements/${item._id}/resend`);
      else if (action === 'deactivate') await api.patch(`/api/announcements/${item._id}/deactivate`);
      else await api.delete(`/api/announcements/${item._id}`);
      toast.success(action === 'resend' ? 'Resent.' : action === 'delete' ? 'Announcement deleted.' : 'Announcement deactivated.');
      await load();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Action failed.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="mx-auto w-full max-w-5xl xl:max-w-6xl">
      <PageHeader icon={<Megaphone />} title="Announcements" description="Send a notification to students' phones and their in-app notification list" />

      <div className="mb-8 grid gap-4 lg:grid-cols-2">
        <Card className="flex flex-col gap-4 p-5">
          <Input label="Title" value={title} maxLength={TITLE_MAX} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Schedule change for Sunday's test" />
          <Textarea label="Message" rows={5} value={message} maxLength={MESSAGE_MAX} onChange={(e) => setMessage(e.target.value)} placeholder="Write the announcement..." />
          <p className="-mt-2 text-right text-xs text-slate-400">{message.length}/{MESSAGE_MAX}</p>
          <Select label="Send to" value={audience} onChange={(e) => setAudience(e.target.value as 'all' | 'exam')}>
            <option value="all">All active students</option>
            <option value="exam">Students of a specific exam</option>
          </Select>
          {audience === 'exam' && (
            <Select label="Exam" value={examId} onChange={(e) => setExamId(e.target.value)}>
              <option value="">Select an exam…</option>
              {exams.map((e) => (
                <option key={e._id} value={e._id}>{e.name}</option>
              ))}
            </Select>
          )}
          <Button icon={<Send className="size-4" />} onClick={publish} disabled={!canPublish} loading={publishing}>
            Publish now
          </Button>
        </Card>

        <div>
          <p className="mb-2 text-[13px] font-semibold text-slate-700">Preview</p>
          <Card className="p-4">
            <div className="flex gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-100 text-brand-600">
                <Bell className="size-5" />
              </span>
              <div className="min-w-0">
                <p className="break-words font-semibold text-slate-900">{trimmedTitle || 'Announcement title'}</p>
                <p className="mt-1 whitespace-pre-wrap break-words text-sm text-slate-600">{trimmedMessage || 'Your message will appear here.'}</p>
              </div>
            </div>
          </Card>
          <p className="mt-3 text-sm text-slate-500">
            {audience === 'all' ? 'All active students' : examName ? `Active students of ${examName}` : 'Choose an exam'}
            {recipients != null && ` · ${recipients} recipient${recipients === 1 ? '' : 's'}`}
          </p>
          <p className="mt-1 text-xs text-slate-400">Students without push notifications still see it in the app's notification list.</p>
        </div>
      </div>

      <h2 className="mb-3 text-lg font-bold text-slate-900">History</h2>
      {loading && <LoadingState message="Loading announcements..." />}
      {!loading && items.length === 0 && (
        <EmptyState icon={<Megaphone className="size-8" />} title="No announcements yet." description="Published announcements will appear here." />
      )}
      <div className="flex flex-col gap-3">
        {items.map((item) => {
          const busy = busyId === item._id;
          return (
            <Card key={item._id} className="p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold text-slate-900">{item.title}</p>
                    <Badge variant={item.status === 'published' ? 'success' : 'neutral'}>{item.status === 'published' ? 'Active' : 'Inactive'}</Badge>
                    {item.notifyStatus === 'failed' && <Badge variant="danger">Send failed</Badge>}
                  </div>
                  <p className="mt-1 whitespace-pre-wrap break-words text-sm text-slate-600">{item.message}</p>
                  <p className="mt-2 text-xs text-slate-500">
                    {item.audience.type === 'all' ? 'All active students' : item.audience.type === 'students' ? `Students who took ${item.audience.testName}` : item.audience.examName} · {formatDateTime(item.publishedAt)}
                    {item.notifyStatus === 'sent' && ` · delivered to ${item.stats.created}${item.stats.duplicates ? ` (${item.stats.duplicates} already had it)` : ''}`}
                  </p>
                </div>
                <div className="flex gap-2">
                  {item.status === 'published' && item.notifyStatus === 'failed' && (
                    <Button size="sm" variant="secondary" icon={<RotateCcw className="size-4" />} disabled={busy} onClick={() => act(item, 'resend')}>Resend</Button>
                  )}
                  {item.status === 'published' && (
                    <Button size="sm" variant="secondary" icon={<EyeOff className="size-4" />} disabled={busy} onClick={() => act(item, 'deactivate')}>Deactivate</Button>
                  )}
                  <Button size="sm" variant="secondary" icon={<Trash2 className="size-4" />} disabled={busy} onClick={() => act(item, 'delete')}>Delete</Button>
                </div>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
