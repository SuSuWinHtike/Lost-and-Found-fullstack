import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle, Ban, CheckCircle2, ChevronLeft, ChevronRight, ClipboardList,
  Eye, FileText, Flag, RefreshCw, Search, ShieldAlert, Trash2, UserRound, X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import complaintService from '../../services/complaintService';

const CATEGORIES = [
  'Misleading Information',
  'Fake Pet Post',
  'Duplicate Post',
  'Scam / Fraud',
  'Inappropriate Content',
  'Wrong Contact Information',
  'Other',
];

const STATUSES = [
  { value: 'all', label: 'All statuses' },
  { value: 'pending', label: 'Pending' },
  { value: 'under_review', label: 'Under Review' },
  { value: 'need_more_information', label: 'Need More Information' },
  { value: 'resolved', label: 'Resolved' },
  { value: 'rejected', label: 'Rejected' },
];

const STATUS_LABELS = {
  pending: 'Pending',
  under_review: 'Under Review',
  in_review: 'Under Review',
  need_more_information: 'Need More Information',
  resolved: 'Resolved',
  rejected: 'Rejected',
  dismissed: 'Rejected',
};

const STATUS_STYLES = {
  pending: 'border-amber-200 bg-amber-50 text-amber-800',
  under_review: 'border-sky-200 bg-sky-50 text-sky-800',
  in_review: 'border-sky-200 bg-sky-50 text-sky-800',
  need_more_information: 'border-violet-200 bg-violet-50 text-violet-800',
  resolved: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  rejected: 'border-stone-200 bg-stone-100 text-stone-700',
  dismissed: 'border-stone-200 bg-stone-100 text-stone-700',
};

const formatComplaint = (complaint) => ({
  ...complaint,
  reporter: complaint.user,
  reportedUser: complaint.reported_user || complaint.pet_report?.user,
  post: complaint.pet_report,
  category: complaint.subject,
  created: complaint.created_at ? new Date(complaint.created_at).toLocaleString() : '—',
});

const ComplaintManagementPage = () => {
  const { addToast } = useApp();
  const [complaints, setComplaints] = useState([]);
  const [summary, setSummary] = useState({ total: 0, pending: 0, under_review: 0, resolved: 0, rejected: 0, categories: [] });
  const [pagination, setPagination] = useState({ current_page: 1, last_page: 1, total: 0 });
  const [status, setStatus] = useState('all');
  const [category, setCategory] = useState('all');
  const [sort, setSort] = useState('newest');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null);
  const [adminNotes, setAdminNotes] = useState('');
  const [requestMessage, setRequestMessage] = useState('');
  const [suspensionDays, setSuspensionDays] = useState(7);
  const [saving, setSaving] = useState(false);
  const [evidenceUrls, setEvidenceUrls] = useState({});
  const evidenceUrlsRef = useRef({});
  const [evidencePreview, setEvidencePreview] = useState(null);

  const loadComplaints = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await complaintService.getAdminComplaints({
        search: search.trim() || undefined,
        status: status === 'all' ? undefined : status,
        category: category === 'all' ? undefined : category,
        sort,
        page,
        per_page: 10,
      });
      setComplaints((response.data || []).map(formatComplaint));
      setSummary(response.summary || { total: 0, pending: 0, under_review: 0, resolved: 0, rejected: 0, categories: [] });
      setPagination(response.pagination || { current_page: 1, last_page: 1, total: 0 });
    } catch (loadError) {
      setError(loadError.response?.data?.message || 'Could not load reports. Please retry.');
    } finally {
      setLoading(false);
    }
  }, [category, page, search, sort, status]);

  useEffect(() => {
    const timer = window.setTimeout(loadComplaints, 250);
    return () => window.clearTimeout(timer);
  }, [loadComplaints]);

  useEffect(() => () => {
    Object.values(evidenceUrlsRef.current).forEach((url) => URL.revokeObjectURL(url));
  }, []);

  const reload = async () => {
    await loadComplaints();
  };

  const updateStatus = async (nextStatus) => {
    if (!selected || saving) return;
    if (nextStatus === 'rejected' && !adminNotes.trim()) {
      setError('Add an investigation note before rejecting a report.');
      return;
    }
    if (nextStatus === 'need_more_information' && !requestMessage.trim()) {
      setError('Enter the information requested from the reporter.');
      return;
    }

    setSaving(true);
    setError('');
    try {
      const response = await complaintService.updateAdminComplaint(selected.id, {
        status: nextStatus,
        admin_notes: adminNotes.trim(),
        request_message: requestMessage.trim(),
      });
      setSelected(formatComplaint(response.data));
      addToast(response.message || 'Report updated.', 'success');
      await reload();
    } catch (updateError) {
      setError(updateError.response?.data?.message || 'Could not update this report.');
    } finally {
      setSaving(false);
    }
  };

  const performAction = async (action) => {
    if (!selected || saving) return;
    const labels = {
      dismiss_report: 'Dismiss this report',
      warn_user: `Warn ${selected.reportedUser?.name || 'this user'}`,
      hide_post: 'Hide the reported post',
      restore_post: 'Restore the reported post',
      remove_post: 'Permanently remove this post from public listings',
      suspend_user: `Temporarily suspend ${selected.reportedUser?.name || 'this user'} for ${suspensionDays} days`,
      ban_user: `Permanently ban ${selected.reportedUser?.name || 'this user'}`,
    };
    if (!window.confirm(`${labels[action]}? This action will be recorded in the admin activity log.`)) return;

    setSaving(true);
    setError('');
    try {
      const response = await complaintService.performAdminAction(selected.id, {
        action,
        notes: adminNotes.trim() || undefined,
        ...(action === 'suspend_user' ? { suspension_days: Number(suspensionDays) } : {}),
      });
      setSelected(formatComplaint(response.data));
      addToast(response.message || 'Moderation action recorded.', 'success');
      await reload();
    } catch (actionError) {
      setError(actionError.response?.data?.message || 'Could not complete the moderation action.');
    } finally {
      setSaving(false);
    }
  };

  const openEvidence = async (item) => {
    if (evidenceUrls[item.id]) {
      setEvidencePreview({ ...item, url: evidenceUrls[item.id] });
      return;
    }
    try {
      const blob = await complaintService.downloadEvidence(item.id);
      const url = URL.createObjectURL(blob);
      evidenceUrlsRef.current[item.id] = url;
      setEvidenceUrls((current) => ({ ...current, [item.id]: url }));
      setEvidencePreview({ ...item, url });
    } catch (downloadError) {
      setError(downloadError.response?.data?.message || 'Could not open this evidence file.');
    }
  };

  const openReview = (complaint) => {
    setSelected(complaint);
    setAdminNotes(complaint.admin_notes || '');
    setRequestMessage(complaint.request_message || '');
    setError('');
  };

  const cards = [
    { label: 'Total Reports', value: summary.total, icon: ClipboardList, color: 'bg-stone-100 text-stone-700' },
    { label: 'Pending Reports', value: summary.pending, icon: Flag, color: 'bg-amber-100 text-amber-700' },
    { label: 'Under Review', value: summary.under_review, icon: Eye, color: 'bg-sky-100 text-sky-700' },
    { label: 'Resolved Reports', value: summary.resolved, icon: CheckCircle2, color: 'bg-emerald-100 text-emerald-700' },
    { label: 'Rejected Reports', value: summary.rejected, icon: Ban, color: 'bg-stone-100 text-stone-700' },
  ];

  return (
    <div className="space-y-6 pb-12">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-rose-700">
            <ShieldAlert className="h-3.5 w-3.5" /> Safety &amp; Compliance
          </span>
          <h1 className="mt-3 text-2xl font-black tracking-tight text-stone-900 sm:text-3xl">Report management</h1>
          <p className="mt-1 text-sm leading-6 text-stone-500">Investigate community reports, preserve evidence, and record every moderation decision.</p>
        </div>
        <button type="button" onClick={reload} disabled={loading} className="inline-flex min-h-11 items-center justify-center gap-2 self-start rounded-xl border border-stone-200 bg-white px-4 text-sm font-bold text-stone-700 shadow-sm hover:bg-stone-50 disabled:opacity-60">
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /> Refresh reports
        </button>
      </header>

      <section aria-label="Report totals" className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        {cards.map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-bold text-stone-500">{label}</p>
              <span className={`grid h-9 w-9 place-items-center rounded-xl ${color}`}><Icon className="h-4 w-4" /></span>
            </div>
            <p className="mt-2 text-2xl font-black text-stone-900">{loading ? '—' : value}</p>
          </div>
        ))}
      </section>

      <section aria-label="Report category statistics" className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm sm:p-5">
        <h2 className="text-sm font-extrabold text-stone-900">Report category statistics</h2>
        {summary.categories?.length ? (
          <div className="mt-3 flex flex-wrap gap-2">
            {summary.categories.map((item) => (
              <span key={item.category} className="rounded-lg bg-stone-100 px-3 py-2 text-xs font-semibold text-stone-700">
                {item.category} <b className="ml-1 text-stone-900">{item.total}</b>
              </span>
            ))}
          </div>
        ) : <p className="mt-2 text-xs text-stone-500">No category data yet.</p>}
      </section>

      <section aria-label="Reports table" className="overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-sm">
        <div className="space-y-4 border-b border-stone-200 p-4 sm:p-5">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="text-base font-extrabold text-stone-900">Recent reports</h2>
              <p className="mt-1 text-xs text-stone-500">{pagination.total} reports · page {pagination.current_page} of {pagination.last_page}</p>
            </div>
            <div className="relative w-full lg:max-w-sm">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
              <input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Search report ID, username, or post ID" aria-label="Search reports" className="min-h-11 w-full rounded-xl border border-stone-300 bg-white pl-10 pr-3 text-sm text-stone-800 placeholder:text-stone-400 focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-100" />
            </div>
          </div>
          <div className="grid gap-2 sm:grid-cols-3">
            <select aria-label="Filter by status" value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }} className="min-h-10 rounded-xl border border-stone-300 bg-white px-3 text-xs font-semibold text-stone-700">
              {STATUSES.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
            </select>
            <select aria-label="Filter by category" value={category} onChange={(event) => { setCategory(event.target.value); setPage(1); }} className="min-h-10 rounded-xl border border-stone-300 bg-white px-3 text-xs font-semibold text-stone-700">
              <option value="all">All categories</option>
              {CATEGORIES.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
            <select aria-label="Sort reports" value={sort} onChange={(event) => { setSort(event.target.value); setPage(1); }} className="min-h-10 rounded-xl border border-stone-300 bg-white px-3 text-xs font-semibold text-stone-700">
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
            </select>
          </div>
        </div>

        {error && <div role="alert" className="m-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</div>}
        {loading ? (
          <div className="flex min-h-56 items-center justify-center gap-3 text-sm font-medium text-stone-500"><RefreshCw className="h-5 w-5 animate-spin text-amber-500" /> Loading reports…</div>
        ) : complaints.length ? (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] text-left">
                <thead className="bg-stone-50 text-[10px] uppercase tracking-wider text-stone-500">
                  <tr>
                    <th className="px-5 py-3 font-bold">Report</th>
                    <th className="px-5 py-3 font-bold">Reporter</th>
                    <th className="px-5 py-3 font-bold">Reported user</th>
                    <th className="px-5 py-3 font-bold">Post</th>
                    <th className="px-5 py-3 font-bold">Category</th>
                    <th className="px-5 py-3 font-bold">Status</th>
                    <th className="px-5 py-3 font-bold">Submitted</th>
                    <th className="px-5 py-3 text-right font-bold">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {complaints.map((item) => (
                    <tr key={item.id} className="hover:bg-stone-50/70">
                      <td className="px-5 py-4 text-sm font-extrabold text-stone-800">#{item.id}</td>
                      <td className="px-5 py-4 text-sm text-stone-700">{item.reporter?.name || 'Unavailable'}</td>
                      <td className="px-5 py-4 text-sm text-stone-700">{item.reportedUser?.name || 'Unavailable'}</td>
                      <td className="px-5 py-4 text-sm text-stone-700">{item.pet_report_id ? `#${item.pet_report_id}` : '—'}</td>
                      <td className="px-5 py-4 text-xs text-stone-600">{item.subject}</td>
                      <td className="px-5 py-4"><span className={`inline-flex rounded-full border px-2.5 py-1 text-[10px] font-bold ${STATUS_STYLES[item.status] || STATUS_STYLES.pending}`}>{STATUS_LABELS[item.status] || item.status}</span></td>
                      <td className="px-5 py-4 text-xs text-stone-500">{item.created}</td>
                      <td className="px-5 py-4 text-right"><button type="button" onClick={() => openReview(item)} className="rounded-lg bg-amber-500 px-3 py-2 text-xs font-bold text-white hover:bg-amber-600">Investigate</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex items-center justify-between border-t border-stone-100 px-4 py-3 sm:px-5">
              <span className="text-xs text-stone-500">Showing {complaints.length} of {pagination.total}</span>
              <div className="flex gap-2">
                <button type="button" onClick={() => setPage((current) => Math.max(1, current - 1))} disabled={page <= 1} className="inline-flex h-9 items-center gap-1 rounded-lg border border-stone-200 px-3 text-xs font-bold disabled:opacity-40"><ChevronLeft className="h-4 w-4" /> Previous</button>
                <button type="button" onClick={() => setPage((current) => Math.min(pagination.last_page, current + 1))} disabled={page >= pagination.last_page} className="inline-flex h-9 items-center gap-1 rounded-lg border border-stone-200 px-3 text-xs font-bold disabled:opacity-40">Next <ChevronRight className="h-4 w-4" /></button>
              </div>
            </div>
          </>
        ) : (
          <div className="flex min-h-56 flex-col items-center justify-center px-6 text-center">
            <AlertTriangle className="h-8 w-8 text-stone-300" />
            <h3 className="mt-3 text-sm font-extrabold text-stone-800">{error ? 'Report data is unavailable' : 'No reports found'}</h3>
            <p className="mt-1 text-xs text-stone-500">{error ? 'Retry loading the report inbox.' : 'Try changing your search or filters.'}</p>
          </div>
        )}
      </section>

      {selected && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto bg-stone-950/60 p-4 backdrop-blur-sm">
          <section role="dialog" aria-modal="true" aria-labelledby="report-investigation-title" className="my-auto w-full max-w-4xl space-y-5 rounded-3xl bg-white p-5 shadow-2xl sm:p-7">
            <div className="flex items-start justify-between border-b border-stone-100 pb-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-rose-600">Report #{selected.id} · Post #{selected.pet_report_id || '—'}</p>
                <h2 id="report-investigation-title" className="mt-1 text-xl font-black text-stone-900">Investigation</h2>
                <p className="mt-1 text-xs text-stone-500">{selected.created_at ? new Date(selected.created_at).toLocaleString() : 'Submission date unavailable'}</p>
              </div>
              <button type="button" onClick={() => setSelected(null)} disabled={saving} aria-label="Close investigation" className="rounded-lg p-2 text-stone-400 hover:bg-stone-100"><X className="h-5 w-5" /></button>
            </div>

            <div className="grid gap-3 md:grid-cols-2">
              <div className="rounded-xl border border-stone-200 p-4">
                <p className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-wide text-stone-500"><UserRound className="h-4 w-4" /> Reporter #{selected.user_id}</p>
                <p className="mt-2 font-bold text-stone-900">{selected.reporter?.name || 'Unavailable'}</p>
                <p className="text-xs text-stone-500">{selected.reporter?.email || 'No email'} · {selected.reporter?.status || 'status unavailable'}</p>
              </div>
              <div className="rounded-xl border border-stone-200 p-4">
                <p className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-wide text-stone-500"><UserRound className="h-4 w-4" /> Reported user #{selected.reportedUser?.id || selected.reported_user_id || '—'}</p>
                <p className="mt-2 font-bold text-rose-700">{selected.reportedUser?.name || 'Unavailable'}</p>
                <p className="text-xs text-stone-500">{selected.reportedUser?.email || 'No email'} · {selected.reportedUser?.status || 'status unavailable'}</p>
                <p className="mt-1 text-xs text-stone-500">Previous reports: {selected.reportedUser?.reported_user_report_count ?? '—'} · Violations: {selected.reportedUser?.reported_user_violation_count ?? '—'}</p>
                {selected.reportedUser?.received_complaints?.length > 0 && (
                  <ul className="mt-2 space-y-1 border-t border-stone-100 pt-2 text-[11px] text-stone-500">
                    {selected.reportedUser.received_complaints.map((previous) => <li key={previous.id}>Report #{previous.id} · {previous.subject} · {STATUS_LABELS[previous.status] || previous.status}</li>)}
                  </ul>
                )}
                {selected.reportedUser?.moderation_actions?.length > 0 && (
                  <ul className="mt-2 space-y-1 border-t border-stone-100 pt-2 text-[11px] text-rose-700">
                    {selected.reportedUser.moderation_actions.map((violation) => <li key={violation.id}>{violation.action} · {new Date(violation.created_at).toLocaleDateString()} · {violation.admin?.name || 'Admin'}</li>)}
                  </ul>
                )}
              </div>
            </div>

            <div className="rounded-2xl border border-rose-200 bg-rose-50/60 p-4">
              <p className="text-[10px] font-bold uppercase tracking-wide text-rose-700">Reported concern · {selected.subject} · {selected.description ? selected.description.length : 0} characters</p>
              <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-stone-700">{selected.description}</p>
              <p className="mt-2 text-xs font-semibold text-stone-600">This post has {selected.post?.post_report_count ?? '—'} report(s).</p>
            </div>

            <div className="rounded-2xl border border-stone-200 p-4">
              <h3 className="flex items-center gap-2 text-sm font-extrabold text-stone-900"><FileText className="h-4 w-4" /> Original reported post</h3>
              {selected.post ? (
                <>
                  <p className="mt-2 font-bold text-stone-800">{selected.post.pet_name || `${selected.post.type} pet post`} · #{selected.post.id}</p>
                  <p className="mt-1 whitespace-pre-wrap text-xs leading-5 text-stone-600">{selected.post.description || 'No post description.'}</p>
                  <p className="mt-1 text-xs text-stone-500">{selected.post.type} · {selected.post.status} · owner: {selected.post.user?.name || 'Unavailable'}</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {(selected.post.images || []).map((image) => (
                      <a key={image.id} href={image.image_path} target="_blank" rel="noreferrer" className="block h-20 w-20 overflow-hidden rounded-lg border border-stone-200">
                        <img src={image.image_path} alt="Reported pet post" className="h-full w-full object-cover" />
                      </a>
                    ))}
                  </div>
                </>
              ) : <p className="mt-2 text-xs text-stone-500">The original post is no longer available.</p>}
              <p className="mt-2 text-xs font-semibold text-stone-600">Similar/previous reports on post: {selected.post?.post_report_count ?? '—'}</p>
            </div>

            <div className="rounded-2xl border border-stone-200 p-4">
              <h3 className="text-sm font-extrabold text-stone-900">Uploaded evidence</h3>
              {selected.evidence?.length ? <div className="mt-3 flex flex-wrap gap-2">
                {selected.evidence.map((item) => (
                  <button key={item.id} type="button" onClick={() => openEvidence(item)} className="rounded-lg border border-stone-200 px-3 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50">{item.original_name} · Open</button>
                ))}
              </div> : <p className="mt-2 text-xs text-stone-500">No evidence uploaded.</p>}
            </div>

            {selected.actions?.length > 0 && (
              <div className="rounded-2xl border border-stone-200 p-4">
                <h3 className="text-sm font-extrabold text-stone-900">Investigation activity log</h3>
                <ul className="mt-2 space-y-2">
                  {selected.actions.map((action) => <li key={action.id} className="text-xs text-stone-600">{new Date(action.created_at).toLocaleString()} · <b>{action.admin?.name || 'Admin'}</b> · {action.action}{action.notes ? ` — ${action.notes}` : ''}</li>)}
                </ul>
              </div>
            )}

            <div className="grid gap-3 md:grid-cols-2">
              <div>
                <label htmlFor="report-admin-notes" className="mb-1.5 block text-xs font-bold text-stone-700">Internal investigation notes</label>
                <textarea id="report-admin-notes" rows={3} value={adminNotes} onChange={(event) => setAdminNotes(event.target.value)} maxLength={5000} className="w-full rounded-xl border border-stone-300 p-3 text-sm focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-100" placeholder="Internal notes and outcome rationale" />
              </div>
              <div>
                <label htmlFor="request-message" className="mb-1.5 block text-xs font-bold text-stone-700">Request additional information</label>
                <textarea id="request-message" rows={3} value={requestMessage} onChange={(event) => setRequestMessage(event.target.value)} maxLength={2000} className="w-full rounded-xl border border-stone-300 p-3 text-sm focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-100" placeholder="Message sent to the reporter when requested" />
              </div>
            </div>

            <div className="flex flex-wrap gap-2 border-t border-stone-100 pt-4">
              <button type="button" onClick={() => updateStatus('under_review')} disabled={saving} className="rounded-xl bg-sky-100 px-3 py-2 text-xs font-bold text-sky-800 disabled:opacity-50">Mark Under Review</button>
              <button type="button" onClick={() => updateStatus('need_more_information')} disabled={saving} className="rounded-xl bg-violet-100 px-3 py-2 text-xs font-bold text-violet-800 disabled:opacity-50">Request Information</button>
              <button type="button" onClick={() => updateStatus('resolved')} disabled={saving} className="rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white disabled:opacity-50">Resolve Report</button>
              <button type="button" onClick={() => updateStatus('rejected')} disabled={saving} className="rounded-xl border border-stone-300 px-3 py-2 text-xs font-bold text-stone-700 disabled:opacity-50">Reject Report</button>
            </div>

            <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-4">
              <h3 className="text-sm font-extrabold text-stone-900">Moderation actions</h3>
              <p className="mt-1 text-xs text-stone-600">Actions are manual, confirmed, and recorded. Reports never automatically remove posts.</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" onClick={() => performAction('dismiss_report')} disabled={saving} className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs font-bold">Dismiss Report</button>
                <button type="button" onClick={() => performAction('warn_user')} disabled={saving || !selected.reportedUser} className="rounded-lg border border-amber-300 bg-white px-3 py-2 text-xs font-bold text-amber-800">Warn User</button>
                {selected.post?.is_hidden || selected.post?.deleted_at
                  ? <button type="button" onClick={() => performAction('restore_post')} disabled={saving} className="rounded-lg border border-emerald-300 bg-white px-3 py-2 text-xs font-bold text-emerald-800">Restore Post</button>
                  : <button type="button" onClick={() => performAction('hide_post')} disabled={saving || !selected.post} className="rounded-lg border border-amber-300 bg-white px-3 py-2 text-xs font-bold text-amber-800">Hide Post</button>}
                <button type="button" onClick={() => performAction('remove_post')} disabled={saving || !selected.post} className="inline-flex items-center gap-1 rounded-lg border border-rose-300 bg-white px-3 py-2 text-xs font-bold text-rose-700"><Trash2 className="h-3.5 w-3.5" /> Remove Post</button>
                <label className="flex items-center gap-2 rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs text-stone-600">
                  Suspend days
                  <input type="number" min="1" max="365" value={suspensionDays} onChange={(event) => setSuspensionDays(event.target.value)} className="w-14 rounded border border-stone-200 px-1.5 py-1" />
                </label>
                <button type="button" onClick={() => performAction('suspend_user')} disabled={saving || !selected.reportedUser} className="rounded-lg border border-orange-300 bg-white px-3 py-2 text-xs font-bold text-orange-800">Temporarily Suspend</button>
                <button type="button" onClick={() => performAction('ban_user')} disabled={saving || !selected.reportedUser} className="inline-flex items-center gap-1 rounded-lg border border-rose-300 bg-white px-3 py-2 text-xs font-bold text-rose-700"><Ban className="h-3.5 w-3.5" /> Permanently Ban</button>
              </div>
            </div>
            {error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
            <div className="flex justify-end">
              <button type="button" onClick={() => setSelected(null)} disabled={saving} className="rounded-xl border border-stone-200 px-4 py-2 text-sm font-bold text-stone-700">Close</button>
            </div>
          </section>
        </div>
      )}
      {evidencePreview && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-stone-950/80 p-4" role="dialog" aria-modal="true" aria-label="Evidence preview">
          <div className="w-full max-w-3xl rounded-2xl bg-white p-4 shadow-2xl">
            <div className="mb-3 flex items-center justify-between gap-3">
              <p className="truncate text-sm font-bold text-stone-800">{evidencePreview.original_name}</p>
              <div className="flex items-center gap-2">
                <a href={evidencePreview.url} download={evidencePreview.original_name} className="rounded-lg bg-stone-100 px-3 py-2 text-xs font-bold text-stone-700">Download</a>
                <button type="button" onClick={() => setEvidencePreview(null)} aria-label="Close evidence preview" className="rounded-lg p-2 text-stone-500 hover:bg-stone-100"><X className="h-4 w-4" /></button>
              </div>
            </div>
            <img src={evidencePreview.url} alt={evidencePreview.original_name} className="mx-auto max-h-[75vh] rounded-xl object-contain" />
          </div>
        </div>
      )}
    </div>
  );
};

export default ComplaintManagementPage;
