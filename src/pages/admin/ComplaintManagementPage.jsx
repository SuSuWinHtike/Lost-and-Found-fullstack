import React, { useEffect, useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext';
import {
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Eye,
  FileText,
  Flag,
  Mail,
  MessageSquareText,
  RefreshCw,
  Search,
  ShieldAlert,
  UserRound,
  X,
} from 'lucide-react';

const STATUS_FILTERS = [
  { value: 'all', label: 'All Complaints' },
  { value: 'pending', label: 'Pending' },
  { value: 'in_review', label: 'Investigating' },
  { value: 'resolved', label: 'Resolved' },
  { value: 'dismissed', label: 'Dismissed' },
];

const STATUS_LABELS = {
  pending: 'Pending',
  in_review: 'Investigating',
  resolved: 'Resolved',
  dismissed: 'Dismissed',
};

const STATUS_STYLES = {
  pending: 'border-amber-200 bg-amber-50 text-amber-800',
  in_review: 'border-sky-200 bg-sky-50 text-sky-800',
  resolved: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  dismissed: 'border-stone-200 bg-stone-100 text-stone-700',
};

const ComplaintManagementPage = () => {
  const { complaints = [], refreshComplaints, updateComplaint } = useApp();
  const [selectedComplaint, setSelectedComplaint] = useState(null);
  const [resolutionNote, setResolutionNote] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    refreshComplaints()
      .then(() => {
        if (active) setError('');
      })
      .catch((err) => {
        if (active) {
          setError(err.response?.data?.message || 'Could not load complaints. Please try again.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [refreshComplaints]);

  const filtered = useMemo(() => complaints.filter((complaint) => {
    if (filterStatus !== 'all' && complaint.status !== filterStatus) return false;
    if (!searchTerm.trim()) return true;

    const query = searchTerm.toLowerCase();
    return [
      complaint.complainantName,
      complaint.complainantEmail,
      complaint.reportedUserName,
      complaint.reason,
      complaint.description,
      complaint.date,
      complaint.reportId,
      complaint.reportedUserId,
      String(complaint.id),
    ].some((value) => String(value ?? '').toLowerCase().includes(query));
  }), [complaints, filterStatus, searchTerm]);

  const counts = useMemo(() => ({
    all: complaints.length,
    pending: complaints.filter((complaint) => complaint.status === 'pending').length,
    in_review: complaints.filter((complaint) => complaint.status === 'in_review').length,
    resolved: complaints.filter((complaint) => complaint.status === 'resolved').length,
    dismissed: complaints.filter((complaint) => complaint.status === 'dismissed').length,
  }), [complaints]);

  const reload = async () => {
    setLoading(true);
    setError('');
    try {
      await refreshComplaints();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not load complaints. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdate = async (status) => {
    if (!selectedComplaint || saving) return;
    setSaving(true);
    setError('');

    try {
      const updated = await updateComplaint(selectedComplaint.id, {
        status,
        admin_notes: resolutionNote.trim(),
      });
      setSelectedComplaint(updated);
      setResolutionNote(updated.resolutionNote);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not update this complaint. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-7 pb-16">
      <header className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-rose-700">
            <ShieldAlert className="h-3.5 w-3.5" />
            Safety &amp; Compliance
          </span>
          <h1 className="mt-3 text-2xl font-black tracking-tight text-stone-900 sm:text-3xl">
            Complaint cases
          </h1>
          <p className="mt-1 max-w-2xl text-sm leading-6 text-stone-500">
            Review reports from the community, investigate concerns, and record the outcome.
          </p>
        </div>
        <button
          type="button"
          onClick={reload}
          disabled={loading}
          className="inline-flex min-h-11 items-center justify-center gap-2 self-start rounded-xl border border-stone-200 bg-white px-4 text-sm font-bold text-stone-700 shadow-sm transition hover:bg-stone-50 disabled:cursor-not-allowed disabled:opacity-60 sm:self-auto"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh cases
        </button>
      </header>

      <section aria-label="Complaint summary" className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {[
          { label: 'Total cases', value: counts.all, note: 'All reports received', icon: ClipboardList, color: 'text-stone-700 bg-stone-100' },
          { label: 'Needs review', value: counts.pending, note: 'Waiting for an admin', icon: Flag, color: 'text-amber-700 bg-amber-100' },
          { label: 'Investigating', value: counts.in_review, note: 'Currently being reviewed', icon: Eye, color: 'text-sky-700 bg-sky-100' },
          { label: 'Resolved', value: counts.resolved + counts.dismissed, note: 'Resolved or dismissed', icon: CheckCircle2, color: 'text-emerald-700 bg-emerald-100' },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.label} className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm sm:p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-bold text-stone-500">{item.label}</p>
                  <p className="mt-2 text-2xl font-black tracking-tight text-stone-900">{loading ? '—' : item.value}</p>
                  <p className="mt-1 text-[11px] text-stone-400">{item.note}</p>
                </div>
                <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${item.color}`}>
                  <Icon className="h-5 w-5" />
                </span>
              </div>
            </div>
          );
        })}
      </section>

      {selectedComplaint && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-stone-950/60 p-4 backdrop-blur-sm">
          <div role="dialog" aria-modal="true" aria-labelledby="complaint-review-title" className="my-auto w-full max-w-2xl space-y-6 rounded-3xl border border-stone-200 bg-white p-5 shadow-2xl sm:p-7">
            <div className="flex items-start justify-between gap-4 border-b border-stone-100 pb-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-rose-600">Case #{selectedComplaint.id}</p>
                <h2 id="complaint-review-title" className="mt-1 text-xl font-black text-stone-900">Review complaint</h2>
                <p className="mt-1 text-sm text-stone-500">{selectedComplaint.date}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedComplaint(null)}
                aria-label="Close complaint review"
                className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-stone-400 transition hover:bg-stone-100 hover:text-stone-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="rounded-2xl border border-rose-200 bg-rose-50/70 p-5">
              <p className="text-xs font-bold uppercase tracking-wider text-rose-700">Reported concern</p>
              <h3 className="mt-1 text-base font-extrabold text-stone-900">{selectedComplaint.reason}</h3>
              <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-stone-700">{selectedComplaint.description}</p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-stone-200 p-4">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-stone-500">
                  <UserRound className="h-4 w-4" /> Filed by
                </div>
                <p className="mt-2 font-extrabold text-stone-900">{selectedComplaint.complainantName}</p>
                <p className="mt-1 flex items-center gap-1.5 break-all text-xs text-stone-500">
                  <Mail className="h-3.5 w-3.5 shrink-0" /> {selectedComplaint.complainantEmail || 'No email provided'}
                </p>
              </div>
              <div className="rounded-2xl border border-stone-200 p-4">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-stone-500">
                  <UserRound className="h-4 w-4" /> Reported party
                </div>
                <p className="mt-2 font-extrabold text-rose-700">{selectedComplaint.reportedUserName}</p>
                <p className="mt-1 flex items-center gap-1.5 text-xs text-stone-500">
                  <FileText className="h-3.5 w-3.5" /> Pet post: {selectedComplaint.reportId ? `#${selectedComplaint.reportId}` : 'Not linked'}
                </p>
              </div>
            </div>

            <div>
              <label htmlFor="complaint-admin-note" className="mb-2 block text-sm font-bold text-stone-800">
                Resolution note
              </label>
              <textarea
                id="complaint-admin-note"
                rows={4}
                value={resolutionNote}
                onChange={(event) => setResolutionNote(event.target.value)}
                placeholder="Describe what you reviewed and the action taken. Required to resolve or dismiss this case."
                className="w-full resize-y rounded-xl border border-stone-300 p-3 text-sm leading-6 text-stone-800 placeholder:text-stone-400 focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-200"
              />
            </div>

            {error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}

            <div className="flex flex-col-reverse gap-2 border-t border-stone-100 pt-4 sm:flex-row sm:justify-between">
              <button
                type="button"
                onClick={() => setSelectedComplaint(null)}
                className="min-h-11 rounded-xl border border-stone-200 px-4 text-sm font-bold text-stone-600 transition hover:bg-stone-50"
              >
                Close
              </button>
              {['pending', 'in_review'].includes(selectedComplaint.status) ? (
                <div className="grid gap-2 sm:flex sm:flex-wrap sm:justify-end">
                  {selectedComplaint.status === 'pending' && (
                    <button
                      type="button"
                      onClick={() => handleUpdate('in_review')}
                      disabled={saving}
                      className="min-h-11 rounded-xl bg-amber-100 px-4 text-sm font-bold text-amber-900 transition hover:bg-amber-200 disabled:opacity-60"
                    >
                      {saving ? 'Saving…' : 'Start investigation'}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleUpdate('dismissed')}
                    disabled={saving || !resolutionNote.trim()}
                    className="min-h-11 rounded-xl border border-rose-200 px-4 text-sm font-bold text-rose-700 transition hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Dismiss case
                  </button>
                  <button
                    type="button"
                    onClick={() => handleUpdate('resolved')}
                    disabled={saving || !resolutionNote.trim()}
                    className="min-h-11 rounded-xl bg-emerald-600 px-4 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {saving ? 'Saving…' : 'Mark resolved'}
                  </button>
                </div>
              ) : (
                <div className="rounded-xl bg-stone-50 px-4 py-3 text-sm text-stone-600 sm:max-w-sm">
                  <span className="font-bold">{STATUS_LABELS[selectedComplaint.status] || selectedComplaint.status}.</span>
                  {selectedComplaint.resolutionNote && <span> {selectedComplaint.resolutionNote}</span>}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <section aria-label="Complaint list" className="overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-sm">
        <div className="space-y-4 border-b border-stone-200 p-4 sm:p-5">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="text-base font-extrabold text-stone-900">Case inbox</h2>
              <p className="mt-1 text-xs text-stone-500">
                {loading ? 'Loading cases…' : `${filtered.length} ${filtered.length === 1 ? 'case' : 'cases'} shown`}
              </p>
            </div>
            <div className="relative w-full lg:max-w-sm">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
              <input
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder="Search by case, person, reason, or post"
                aria-label="Search complaints"
                className="min-h-11 w-full rounded-xl border border-stone-300 bg-white pl-10 pr-3 text-sm text-stone-800 placeholder:text-stone-400 focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-100"
              />
            </div>
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Filter complaints by status">
            {STATUS_FILTERS.map((status) => (
              <button
                key={status.value}
                type="button"
                onClick={() => setFilterStatus(status.value)}
                aria-pressed={filterStatus === status.value}
                className={`inline-flex min-h-10 shrink-0 items-center gap-2 rounded-xl border px-3.5 text-xs font-bold transition ${
                  filterStatus === status.value
                    ? 'border-stone-900 bg-stone-900 text-white shadow-sm'
                    : 'border-stone-200 bg-white text-stone-600 hover:border-stone-300 hover:bg-stone-50'
                }`}
              >
                {status.label}
                <span className={`rounded-md px-1.5 py-0.5 text-[10px] ${
                  filterStatus === status.value ? 'bg-white/15 text-white' : 'bg-stone-100 text-stone-500'
                }`}>
                  {counts[status.value]}
                </span>
              </button>
            ))}
          </div>
        </div>

        {error && (
          <div role="alert" className="m-4 flex flex-col gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800 sm:m-5 sm:flex-row sm:items-center sm:justify-between">
            <span>{error}</span>
            <button type="button" onClick={reload} className="font-bold underline underline-offset-2">Try again</button>
          </div>
        )}

        {loading ? (
          <div className="flex min-h-56 flex-col items-center justify-center gap-3 px-5 text-center">
            <RefreshCw className="h-7 w-7 animate-spin text-amber-500" />
            <p className="text-sm font-medium text-stone-500">Loading complaint cases…</p>
          </div>
        ) : filtered.length > 0 ? (
          <div className="grid gap-4 p-4 sm:p-5 xl:grid-cols-2">
            {filtered.map((complaint) => (
              <article key={complaint.id} className="flex min-w-0 flex-col rounded-2xl border border-stone-200 bg-white p-4 transition hover:border-stone-300 hover:shadow-md sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span className="rounded-lg bg-stone-100 px-2.5 py-1 text-xs font-extrabold text-stone-700">Case #{complaint.id}</span>
                    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold ${STATUS_STYLES[complaint.status] || STATUS_STYLES.pending}`}>
                      <span className="h-1.5 w-1.5 rounded-full bg-current" />
                      {STATUS_LABELS[complaint.status] || complaint.status}
                    </span>
                  </div>
                  <span className="flex items-center gap-1.5 text-xs text-stone-500">
                    <CalendarDays className="h-3.5 w-3.5" />
                    {complaint.date || 'Date unavailable'}
                  </span>
                </div>

                <h3 className="mt-4 text-base font-extrabold leading-snug text-stone-900">{complaint.reason}</h3>
                <p className="mt-2 line-clamp-2 min-h-10 text-sm leading-5 text-stone-600">
                  {complaint.description || 'No complaint details provided.'}
                </p>

                <div className="mt-4 grid gap-3 rounded-xl bg-stone-50 p-3 sm:grid-cols-2">
                  <div className="min-w-0">
                    <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wide text-stone-400">
                      <UserRound className="h-3.5 w-3.5" /> Filed by
                    </p>
                    <p className="mt-1 truncate text-sm font-bold text-stone-800">{complaint.complainantName}</p>
                    <p className="truncate text-xs text-stone-500">{complaint.complainantEmail || 'No email provided'}</p>
                  </div>
                  <div className="min-w-0">
                    <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wide text-stone-400">
                      <Flag className="h-3.5 w-3.5" /> Reported party
                    </p>
                    <p className="mt-1 truncate text-sm font-bold text-rose-700">{complaint.reportedUserName}</p>
                    <p className="truncate text-xs text-stone-500">
                      {complaint.reportId ? `Pet post #${complaint.reportId}` : 'No pet post linked'}
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex justify-end border-t border-stone-100 pt-3">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedComplaint(complaint);
                      setResolutionNote(complaint.resolutionNote || '');
                      setError('');
                    }}
                    className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-amber-500 px-4 text-sm font-bold text-white transition hover:bg-amber-600 focus:outline-none focus:ring-2 focus:ring-amber-300 focus:ring-offset-2"
                  >
                    <MessageSquareText className="h-4 w-4" />
                    Review case
                  </button>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="flex min-h-64 flex-col items-center justify-center px-6 py-12 text-center">
            <span className="grid h-14 w-14 place-items-center rounded-2xl bg-stone-100 text-stone-400">
              <AlertTriangle className="h-7 w-7" />
            </span>
            <h3 className="mt-4 text-base font-extrabold text-stone-800">
              {error ? 'Complaint data is unavailable' : complaints.length ? 'No matching cases' : 'No complaints yet'}
            </h3>
            <p className="mt-1 max-w-sm text-sm leading-6 text-stone-500">
              {error
                ? 'Try refreshing the complaint inbox.'
                : complaints.length
                  ? 'Try a different status filter or search term.'
                  : 'New community complaints will appear here for review.'}
            </p>
            {!error && (filterStatus !== 'all' || searchTerm) && (
              <button
                type="button"
                onClick={() => {
                  setFilterStatus('all');
                  setSearchTerm('');
                }}
                className="mt-4 rounded-xl border border-stone-200 px-4 py-2 text-sm font-bold text-stone-700 transition hover:bg-stone-50"
              >
                Clear filters
              </button>
            )}
          </div>
        )}
      </section>

    </div>
  );
};

export default ComplaintManagementPage;
