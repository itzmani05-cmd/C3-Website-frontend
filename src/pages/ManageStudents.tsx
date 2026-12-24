import { useEffect, useState } from 'react';
import RowMenu from '../components/ui/RowMenu';
import type { FormEvent } from 'react';
import { KeyRound, Pencil, Plus, Search, SlidersHorizontal, Trash2, Users } from 'lucide-react';
import { toast } from 'react-toastify';
import api from '../api';
import { Pagination, useModal, usePagination } from '../components/ui';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import { Input, Select } from '../components/ui/Field';
import Badge from '../components/ui/Badge';
import { LoadingState } from '../components/ui/Spinner';
import EmptyState from '../components/ui/EmptyState';
import type { Exam, StudentUser, UserStatus } from '../types/models';

// Shared by the column headings and every row so they line up.
const ROW_GRID = 'grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_6rem_2.5rem]';

const STATUS_TABS: { value: '' | UserStatus; label: string }[] = [
  { value: '', label: 'All' },
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
  { value: 'blocked', label: 'Blocked' },
];

const getApiConfig = () => ({
  headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
});

export default function ManageStudents() {
  const { showConfirm } = useModal();
  const [students, setStudents] = useState<StudentUser[]>([]);
  const [exams, setExams] = useState<Exam[]>([]);
  const [loading, setLoading] = useState(false);

  const [isAdding, setIsAdding] = useState(false);
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newExamIds, setNewExamIds] = useState<string[]>([]);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editStatus, setEditStatus] = useState<UserStatus>('active');
  const [editExamIds, setEditExamIds] = useState<string[]>([]);
  const [editPassword, setEditPassword] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState<'' | UserStatus>('');
  // An exam id, 'none' for students with no exam, or '' for everyone.
  const [examFilter, setExamFilter] = useState('');

  useEffect(() => {
    fetchStudents();
    fetchExams();
  }, []);

  const fetchStudents = async () => {
    setLoading(true);
    try {
      const response = await api.get<StudentUser[]>('/api/auth/admin/students', getApiConfig());
      setStudents(response.data || []);
    } catch (err) {
      console.error(err);
      toast.error('Failed to fetch students.');
    } finally {
      setLoading(false);
    }
  };

  const fetchExams = async () => {
    try {
      const response = await api.get<Exam[]>('/api/questions/exams');
      setExams(response.data || []);
    } catch (err) {
      console.error(err);
      toast.error('Failed to fetch exams.');
    }
  };

  const toggleExamId = (ids: string[], examId: string) =>
    ids.includes(examId) ? ids.filter((id) => id !== examId) : [...ids, examId];

  const resetAddForm = () => {
    setIsAdding(false);
    setNewName('');
    setNewEmail('');
    setNewPassword('');
    setNewExamIds([]);
  };

  const handleAddStudent = async (e: FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newEmail.trim() || !newPassword.trim()) return;

    try {
      await api.post(
        '/api/auth/admin/students',
        { name: newName.trim(), email: newEmail.trim(), password: newPassword, examIds: newExamIds },
        getApiConfig()
      );
      toast.success('Student added successfully.');
      resetAddForm();
      fetchStudents();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Error adding student.');
    }
  };

  const startEdit = (student: StudentUser) => {
    setEditingId(student._id);
    setEditName(student.name || '');
    setEditEmail(student.email);
    setEditStatus(student.status || 'active');
    setEditExamIds((student.examIds || []).map((exam) => exam._id));
    setEditPassword('');
  };

  const handleEditStudent = async (studentId: string) => {
    if (!editName.trim() || !editEmail.trim()) return;
    if (editPassword && editPassword.length < 6) {
      toast.error('New password must be at least 6 characters.');
      return;
    }
    try {
      await api.put(
        `/api/auth/admin/students/${studentId}`,
        {
          name: editName.trim(),
          email: editEmail.trim(),
          status: editStatus,
          examIds: editExamIds,
          ...(editPassword ? { password: editPassword } : {}),
        },
        getApiConfig()
      );
      toast.success(editPassword ? 'Student updated and password reset.' : 'Student updated successfully.');
      setEditPassword('');
      setEditingId(null);
      fetchStudents();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Error updating student.');
    }
  };

  const handleDeleteStudent = async (studentId: string, studentName: string) => {
    const confirmDelete = await showConfirm(
      `Are you sure you want to delete the student "${studentName}"?\n\nThis will remove their login access. Their exam results will not be deleted.`,
      { title: 'Delete Student', confirmText: 'Delete', variant: 'error' }
    );
    if (!confirmDelete) return;

    try {
      await api.delete(`/api/auth/admin/students/${studentId}`, getApiConfig());
      toast.success('Student deleted successfully.');
      fetchStudents();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Error deleting student.');
    }
  };

  const searchLower = searchTerm.trim().toLowerCase();
  const filteredStudents = students.filter((s) => {
    if (searchLower && !s.name?.toLowerCase().includes(searchLower) && !s.email?.toLowerCase().includes(searchLower)) return false;
    if (statusFilter && (s.status || 'active') !== statusFilter) return false;
    if (examFilter === 'none') return !s.examIds?.length;
    return !examFilter || !!s.examIds?.some((exam) => exam._id === examFilter);
  });
  const clearFilters = () => {
    setSearchTerm('');
    setStatusFilter('');
    setExamFilter('');
  };
  const studentsPage = usePagination(filteredStudents, undefined, [searchTerm, statusFilter, examFilter]);

  return (
    <div className="mx-auto w-full max-w-5xl xl:max-w-6xl 2xl:max-w-7xl">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <span className="hidden size-11 shrink-0 items-center justify-center rounded-2xl bg-brand-100 text-brand-600 sm:flex">
            <Users className="size-5" />
          </span>
          <div>
            <h1 className="font-heading text-2xl font-bold text-slate-900">Manage Students</h1>
            <p className="mt-0.5 text-sm text-slate-500">Add, edit, and delete student accounts</p>
          </div>
        </div>
        <Button onClick={() => setIsAdding(true)} icon={<Plus className="size-4" />}>
          Add Student
        </Button>
      </div>

      {isAdding && (
        <Card className="mb-6 p-5">
          <h3 className="mb-4 text-sm font-semibold text-slate-900">Add New Student</h3>
          <form onSubmit={handleAddStudent} className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Input
              label="Full Name"
              placeholder="Enter student name"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              required
            />
            <Input
              label="Email"
              type="email"
              placeholder="Enter student email"
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              required
            />
            <Input
              label="Password"
              type="password"
              placeholder="Set initial password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
              minLength={6}
            />
            <div className="col-span-full">
              <ExamCheckboxes exams={exams} selectedIds={newExamIds} onToggle={(id) => setNewExamIds(toggleExamId(newExamIds, id))} />
            </div>
            <div className="col-span-full flex justify-end gap-2">
              <Button type="button" variant="secondary" onClick={resetAddForm}>
                Cancel
              </Button>
              <Button type="submit">Add Student</Button>
            </div>
          </form>
        </Card>
      )}

      {!loading && students.length > 0 && (
        <Card className="mb-4">
          <div className="no-scrollbar flex justify-between overflow-x-auto border-b border-slate-200 px-1 sm:justify-start sm:gap-1 sm:px-3" role="group" aria-label="Filter by status">
            {STATUS_TABS.map(({ value, label }) => {
              const active = statusFilter === value;
              const count = value ? students.filter((st) => (st.status || 'active') === value).length : students.length;
              return (
                <button
                  key={label}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setStatusFilter(value)}
                  className={[
                    '-mb-px flex shrink-0 items-center gap-1.5 border-b-2 px-1.5 py-3 text-[13px] font-semibold transition-colors sm:gap-2 sm:px-3 sm:text-sm',
                    active ? 'border-brand-600 text-brand-700' : 'border-transparent text-slate-500 hover:text-slate-800',
                  ].join(' ')}
                >
                  {label}
                  <span className={['rounded-full px-1.5 text-xs tabular-nums sm:px-2', active ? 'bg-brand-100 text-brand-700' : 'bg-slate-100 text-slate-500'].join(' ')}>
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex gap-2 p-3">
            <Input
              leadingIcon={<Search className="size-4" />}
              placeholder="Search by name or email..."
              aria-label="Search students"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              wrapperClassName="min-w-0 flex-1"
            />
            <Button
              variant="secondary"
              onClick={() => setFiltersOpen((open) => !open)}
              aria-expanded={filtersOpen}
              aria-label="Filters"
              icon={<SlidersHorizontal className="size-4" />}
            >
              <span className="max-sm:hidden">Filters</span>
              {examFilter && <span className="rounded-full bg-brand-600 px-1.5 text-[11px] font-bold text-white">1</span>}
            </Button>
          </div>

          {filtersOpen && (
            <div className="border-t border-slate-100 p-3">
              <Select label="Exam" value={examFilter} onChange={(e) => setExamFilter(e.target.value)} wrapperClassName="sm:max-w-sm">
                <option value="">All exams</option>
                {exams.map((exam) => (
                  <option key={exam._id} value={exam._id}>
                    {exam.name}
                  </option>
                ))}
                <option value="none">No exam assigned</option>
              </Select>
            </div>
          )}

          {(searchTerm || statusFilter || examFilter) && (
            <div className="flex items-center justify-between gap-3 border-t border-slate-100 px-4 py-2 text-sm text-slate-500">
              <p>
                {filteredStudents.length} of {students.length} students
              </p>
              <button type="button" onClick={clearFilters} className="font-semibold text-brand-600 hover:text-brand-700">
                Clear filters
              </button>
            </div>
          )}
        </Card>
      )}

      {loading && <LoadingState message="Loading students..." />}

      {!loading && students.length > 0 && filteredStudents.length === 0 && (
        <p className="py-8 text-center text-sm text-slate-500">
          No students match your search or filters.{' '}
          <button type="button" onClick={clearFilters} className="font-semibold text-brand-600 hover:text-brand-700">
            Clear
          </button>
        </p>
      )}

      {!loading && students.length === 0 && (
        <EmptyState title="No students found." description="Add your first student to get started!" />
      )}

      {studentsPage.pageItems.length > 0 && (
        <Card>
          <div className={`${ROW_GRID} hidden rounded-t-xl border-b border-slate-200 bg-slate-50 px-5 py-2.5 text-xs font-semibold uppercase tracking-wide text-slate-500 md:grid`}>
            <span>Student</span>
            <span>Exams</span>
            <span>Status</span>
            <span className="sr-only">Actions</span>
          </div>
          <ul className="divide-y divide-slate-100">
            {studentsPage.pageItems.map((student) => {
              const isEditing = editingId === student._id;
              const isActive = student.status === 'active' || !student.status;
              const initial = (student.name || student.email || '?').trim().charAt(0).toUpperCase();
              const statusBadge = (
                <Badge variant={isActive ? 'success' : 'danger'} className="capitalize">
                  {student.status || 'active'}
                </Badge>
              );

              return (
                <li key={student._id} className="px-4 py-3 transition-colors last:rounded-b-xl hover:bg-slate-50/70 sm:px-5">
              {isEditing ? (
                <div className="flex flex-col gap-3">
                  <div className="flex flex-wrap items-center gap-3">
                    <Input value={editName} onChange={(e) => setEditName(e.target.value)} placeholder="Name" wrapperClassName="min-w-[160px] flex-1" />
                    <Input
                      type="email"
                      value={editEmail}
                      onChange={(e) => setEditEmail(e.target.value)}
                      placeholder="Email"
                      wrapperClassName="min-w-[200px] flex-1"
                    />
                    <Select value={editStatus} onChange={(e) => setEditStatus(e.target.value as UserStatus)} wrapperClassName="w-36">
                      <option value="active">Active</option>
                      <option value="inactive">Inactive</option>
                      <option value="blocked">Blocked</option>
                    </Select>
                    <Button size="sm" onClick={() => handleEditStudent(student._id)}>
                      Save
                    </Button>
                    <Button size="sm" variant="secondary" onClick={() => setEditingId(null)}>
                      Cancel
                    </Button>
                  </div>
                  <Input
                    type="password"
                    leadingIcon={<KeyRound className="size-4" />}
                    value={editPassword}
                    onChange={(e) => setEditPassword(e.target.value)}
                    placeholder="New password (leave blank to keep the current one)"
                    autoComplete="new-password"
                    wrapperClassName="max-w-md"
                  />
                  <ExamCheckboxes exams={exams} selectedIds={editExamIds} onToggle={(id) => setEditExamIds(toggleExamId(editExamIds, id))} />
                </div>
              ) : (
                <div className={`${ROW_GRID} grid`}>
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand-100 text-sm font-bold text-brand-700">
                      {initial}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900">{student.name || 'Unnamed Student'}</p>
                      <p className="truncate text-[13px] text-slate-500" title={student.email}>
                        {student.email}
                      </p>
                    </div>
                  </div>

                  {/* On phones the exams and status sit under the name; from md up they are their own columns. */}
                  <div className="col-span-full row-start-2 flex flex-wrap items-center gap-1.5 pl-12 md:col-span-1 md:col-start-2 md:row-start-1 md:pl-0">
                    <span className="md:hidden">{statusBadge}</span>
                    {(student.examIds || []).map((exam) => (
                      <Badge key={exam._id} variant="brand" className="whitespace-normal!">
                        {exam.name}
                      </Badge>
                    ))}
                    {!student.examIds?.length && <span className="text-xs text-slate-400">No exam</span>}
                  </div>

                  <div className="hidden md:block">{statusBadge}</div>

                  <div className="col-start-2 row-start-1 justify-self-end md:col-start-4">
                    <RowMenu
                      items={[
                        { label: 'Edit student', icon: Pencil, onSelect: () => startEdit(student) },
                        { label: 'Delete student', icon: Trash2, danger: true, onSelect: () => handleDeleteStudent(student._id, student.name || student.email) },
                      ]}
                    />
                  </div>
                </div>
              )}
                </li>
              );
            })}
          </ul>
        </Card>
      )}
      <Pagination
        page={studentsPage.page}
        totalPages={studentsPage.totalPages}
        totalItems={studentsPage.totalItems}
        pageSize={studentsPage.pageSize}
        onPageChange={studentsPage.setPage}
      />
    </div>
  );
}

interface ExamCheckboxesProps {
  exams: Exam[];
  selectedIds: string[];
  onToggle: (examId: string) => void;
}

function ExamCheckboxes({ exams, selectedIds, onToggle }: ExamCheckboxesProps) {
  if (exams.length === 0) {
    return <p className="text-xs text-slate-400">No exams configured yet — add one under Manage Exams.</p>;
  }
  return (
    <div className="flex flex-col gap-2">
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Exams</p>
      <div className="flex flex-wrap gap-3">
        {exams.map((exam) => (
          <label key={exam._id} className="flex items-center gap-2 text-sm font-medium text-slate-700">
            <input
              type="checkbox"
              checked={selectedIds.includes(exam._id)}
              onChange={() => onToggle(exam._id)}
              className="size-4 rounded border-slate-300 accent-brand-600"
            />
            {exam.name}
          </label>
        ))}
      </div>
    </div>
  );
}
