import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, AlertTriangle, FileText } from 'lucide-react';
import complaintService from '../../services/complaintService';

const WarningDetailsPage = () => {
  const { id } = useParams();
  const [result, setResult] = useState({ id: null, warning: null, loading: true, error: '' });
  const loading = result.id !== id || result.loading;
  const warning = result.id === id ? result.warning : null;
  const error = result.id === id ? result.error : '';

  useEffect(() => {
    let active = true;

    complaintService.getWarningDetails(id)
      .then((data) => {
        if (active) setResult({ id, warning: data, loading: false, error: '' });
      })
      .catch((requestError) => {
        if (active) {
          setResult({
            id,
            warning: null,
            loading: false,
            error: requestError.response?.data?.message || 'Warning details could not be loaded.',
          });
        }
      })

    return () => {
      active = false;
    };
  }, [id]);

  return (
    <div className="mx-auto max-w-3xl space-y-5 pb-16">
      <Link
        to="/user/notifications"
        className="inline-flex items-center gap-2 text-sm font-bold text-stone-600 hover:text-amber-700"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to notifications
      </Link>

      <section className="rounded-3xl border border-amber-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex items-start gap-4">
          <div className="rounded-2xl bg-amber-50 p-3 text-amber-600">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-amber-700">Account notice</p>
            <h1 className="mt-1 text-2xl font-black text-stone-900">Account warning details</h1>
            {warning?.issued_at && (
              <p className="mt-1 text-xs text-stone-500">
                Issued {new Date(warning.issued_at).toLocaleString()}
              </p>
            )}
          </div>
        </div>

        {loading ? (
          <p className="mt-8 text-sm text-stone-500">Loading warning details…</p>
        ) : error ? (
          <p role="alert" className="mt-8 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
            {error}
          </p>
        ) : (
          <div className="mt-7 space-y-5">
            <div className="rounded-2xl border border-stone-200 p-5">
              <h2 className="text-sm font-extrabold text-stone-900">
                Complaint #{warning.complaint.id}: {warning.complaint.subject}
              </h2>
              <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-stone-700">
                {warning.complaint.description}
              </p>
              <p className="mt-3 text-xs text-stone-500">
                Case status: {warning.complaint.status.replaceAll('_', ' ')}
              </p>
            </div>

            {warning.pet_report && (
              <div className="rounded-2xl border border-stone-200 bg-stone-50 p-5">
                <h2 className="flex items-center gap-2 text-sm font-extrabold text-stone-900">
                  <FileText className="h-4 w-4 text-amber-600" />
                  Related pet post #{warning.pet_report.id}
                </h2>
                <p className="mt-2 text-sm font-bold text-stone-800">
                  {warning.pet_report.pet_name || `${warning.pet_report.type} pet post`}
                </p>
                <p className="mt-1 text-xs text-stone-600">
                  Post status: {warning.pet_report.deleted_at ? 'Removed' : warning.pet_report.is_hidden ? 'Hidden' : warning.pet_report.status}
                </p>
              </div>
            )}

            <p className="text-xs leading-5 text-stone-500">
              This warning was issued after an administrator reviewed the complaint above. If you believe this warning is incorrect, contact the platform support team.
            </p>
          </div>
        )}
      </section>
    </div>
  );
};

export default WarningDetailsPage;
