import React, { useEffect, useState } from 'react';
import { useApp } from '../../context/AppContext';
import adminSettingsService from '../../services/adminSettingsService';
import dashboardService from '../../services/dashboardService';
import { LockKeyhole, Save, Shield, SlidersHorizontal } from 'lucide-react';

const AdminSettingsPage = () => {
  const { currentUser, updateCurrentUser, addToast } = useApp();
  const [name, setName] = useState(currentUser?.name || '');
  const [email, setEmail] = useState(currentUser?.email || '');
  const [phone, setPhone] = useState(currentUser?.phone || '');
  const [matchingThreshold, setMatchingThreshold] = useState(50);
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [notifyAdminsOnNewReports, setNotifyAdminsOnNewReports] = useState(true);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(true);
  const [savingSettings, setSavingSettings] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    adminSettingsService.getSettings()
      .then((response) => {
        if (!active) return;
        setMatchingThreshold(response.data.matching_threshold);
        setMaintenanceMode(response.data.maintenance_mode);
        setNotifyAdminsOnNewReports(response.data.notify_admins_on_new_reports);
        setName(response.user.name || '');
        setEmail(response.user.email || '');
        setPhone(response.user.phone || '');
      })
      .catch((err) => {
        if (active) setError(err.response?.data?.message || 'Could not load administrator settings.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const handleSaveSettings = async (event) => {
    event.preventDefault();
    if (savingSettings) return;
    setSavingSettings(true);
    setError('');
    try {
      const response = await adminSettingsService.updateSettings({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        matching_threshold: Number(matchingThreshold),
        maintenance_mode: maintenanceMode,
        notify_admins_on_new_reports: notifyAdminsOnNewReports,
      });
      updateCurrentUser(response.user);
      addToast(response.message || 'Settings saved.', 'success');
    } catch (err) {
      setError(err.response?.data?.message || 'Could not save administrator settings.');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleChangePassword = async (event) => {
    event.preventDefault();
    if (savingPassword) return;
    setSavingPassword(true);
    setError('');
    try {
      const response = await dashboardService.changePassword({
        current_password: currentPassword,
        new_password: newPassword,
        new_password_confirmation: confirmPassword,
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      addToast(response.message || 'Password changed successfully.', 'success');
    } catch (err) {
      setError(err.response?.data?.message || 'Could not change the password.');
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-7 pb-16">
      <header>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-amber-800">
          <Shield className="h-3.5 w-3.5" /> Administrator
        </span>
        <h1 className="mt-2 text-2xl font-black tracking-tight text-stone-900 sm:text-3xl">Account &amp; platform settings</h1>
        <p className="mt-1 text-sm leading-6 text-stone-500">Changes are saved to the database and used by the application.</p>
      </header>

      {error && <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">{error}</div>}

      <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm sm:p-7">
        <div className="mb-5 flex items-center gap-3 border-b border-stone-100 pb-4">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-amber-100 text-amber-700"><Shield className="h-5 w-5" /></span>
          <div>
            <h2 className="font-extrabold text-stone-900">Administrator profile</h2>
            <p className="text-xs text-stone-500">Update the name and contact details shown in the admin panel.</p>
          </div>
        </div>
        <form onSubmit={handleSaveSettings} className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="admin-name" className="mb-1.5 block text-sm font-bold text-stone-700">Display name</label>
              <input id="admin-name" required maxLength={255} value={name} onChange={(event) => setName(event.target.value)} className="min-h-11 w-full rounded-xl border border-stone-300 px-3 text-sm focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-100" />
            </div>
            <div>
              <label htmlFor="admin-email" className="mb-1.5 block text-sm font-bold text-stone-700">Email address</label>
              <input id="admin-email" type="email" required maxLength={255} value={email} onChange={(event) => setEmail(event.target.value)} className="min-h-11 w-full rounded-xl border border-stone-300 px-3 text-sm focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-100" />
            </div>
            <div>
              <label htmlFor="admin-phone" className="mb-1.5 block text-sm font-bold text-stone-700">Phone number</label>
              <input id="admin-phone" required maxLength={50} value={phone} onChange={(event) => setPhone(event.target.value)} className="min-h-11 w-full rounded-xl border border-stone-300 px-3 text-sm focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-100" />
            </div>
          </div>
          <div className="rounded-2xl border border-stone-200 bg-stone-50 p-4 sm:p-5">
            <div className="flex items-start gap-3">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white text-amber-700 shadow-sm"><SlidersHorizontal className="h-4 w-4" /></span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label htmlFor="matching-threshold" className="font-bold text-stone-800">Minimum match score</label>
                  <span className="rounded-lg bg-amber-100 px-2.5 py-1 text-sm font-extrabold text-amber-800">{matchingThreshold}%</span>
                </div>
                <input
                  id="matching-threshold"
                  type="range"
                  min="50"
                  max="95"
                  step="5"
                  value={matchingThreshold}
                  onChange={(event) => setMatchingThreshold(Number(event.target.value))}
                  className="mt-3 w-full accent-amber-500"
                />
                <p className="mt-1 text-xs leading-5 text-stone-500">Possible Matches will only show candidate pairs at or above this score.</p>
              </div>
            </div>
          </div>
          <label className="flex cursor-pointer items-center justify-between gap-4 rounded-2xl border border-stone-200 p-4">
            <span>
              <span className="block text-sm font-bold text-stone-800">Notify admins about new reports</span>
              <span className="mt-1 block text-xs text-stone-500">Create an in-app notification whenever a user submits a report.</span>
            </span>
            <input type="checkbox" checked={notifyAdminsOnNewReports} onChange={(event) => setNotifyAdminsOnNewReports(event.target.checked)} className="h-5 w-5 shrink-0 accent-amber-500" />
          </label>
          <label className="flex cursor-pointer items-center justify-between gap-4 rounded-2xl border border-amber-200 bg-amber-50 p-4">
            <span>
              <span className="block text-sm font-bold text-amber-950">Maintenance mode</span>
              <span className="mt-1 block text-xs leading-5 text-amber-800">Blocks public and user access. Administrators can continue working; admin sign-in remains available.</span>
            </span>
            <input type="checkbox" checked={maintenanceMode} onChange={(event) => setMaintenanceMode(event.target.checked)} className="h-5 w-5 shrink-0 accent-amber-500" />
          </label>
          <button type="submit" disabled={loading || savingSettings} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-amber-500 px-5 text-sm font-bold text-white transition hover:bg-amber-600 disabled:cursor-not-allowed disabled:opacity-60">
            <Save className="h-4 w-4" /> {savingSettings ? 'Saving…' : 'Save settings'}
          </button>
        </form>
      </section>

      <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm sm:p-7">
        <div className="mb-5 flex items-center gap-3 border-b border-stone-100 pb-4">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-stone-100 text-stone-700"><LockKeyhole className="h-5 w-5" /></span>
          <div>
            <h2 className="font-extrabold text-stone-900">Change password</h2>
            <p className="text-xs text-stone-500">Confirm your current password before choosing a new one.</p>
          </div>
        </div>
        <form onSubmit={handleChangePassword} className="max-w-xl space-y-4">
          <div>
            <label htmlFor="current-password" className="mb-1.5 block text-sm font-bold text-stone-700">Current password</label>
            <input id="current-password" type="password" autoComplete="current-password" required value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} className="min-h-11 w-full rounded-xl border border-stone-300 px-3 text-sm focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-100" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="new-password" className="mb-1.5 block text-sm font-bold text-stone-700">New password</label>
              <input id="new-password" type="password" autoComplete="new-password" minLength={8} required value={newPassword} onChange={(event) => setNewPassword(event.target.value)} className="min-h-11 w-full rounded-xl border border-stone-300 px-3 text-sm focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-100" />
            </div>
            <div>
              <label htmlFor="confirm-password" className="mb-1.5 block text-sm font-bold text-stone-700">Confirm new password</label>
              <input id="confirm-password" type="password" autoComplete="new-password" minLength={8} required value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} className="min-h-11 w-full rounded-xl border border-stone-300 px-3 text-sm focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-100" />
            </div>
          </div>
          <button type="submit" disabled={savingPassword} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-stone-900 px-5 text-sm font-bold text-white transition hover:bg-stone-800 disabled:cursor-not-allowed disabled:opacity-60">
            <LockKeyhole className="h-4 w-4" /> {savingPassword ? 'Updating…' : 'Update password'}
          </button>
        </form>
      </section>
    </div>
  );
};

export default AdminSettingsPage;
