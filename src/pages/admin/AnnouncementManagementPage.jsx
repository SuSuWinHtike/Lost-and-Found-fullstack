import React, { useEffect, useState } from 'react';
import { useApp } from '../../context/AppContext';
import {
  Plus,
  Trash2,
  Send,
} from 'lucide-react';

const AnnouncementManagementPage = () => {
  const { announcements, refreshAnnouncements, addAnnouncement, deleteAnnouncement } = useApp();

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Public Welfare');
  const [priority, setPriority] = useState('Normal');
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    refreshAnnouncements(true)
      .catch((err) => {
        if (active) setError(err.response?.data?.message || 'Could not load announcements.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [refreshAnnouncements]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!title.trim() || !content.trim() || saving) return;

    setSaving(true);
    setError('');
    try {
      await addAnnouncement({ title: title.trim(), category, priority, content: content.trim() });
      setTitle('');
      setContent('');
    } catch (err) {
      setError(err.response?.data?.message || 'Could not publish this announcement.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this announcement? It will be removed from the database and public updates.')) return;

    setDeletingId(id);
    setError('');
    try {
      await deleteAnnouncement(id);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not delete this announcement.');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-8 pb-16">
      
      {/* Header */}
      <div>
        <span className="text-xs font-bold uppercase tracking-wider text-amber-700 bg-amber-100/80 px-3 py-1 rounded-full">
          Broadcast Communications
        </span>
        <h1 className="text-2xl sm:text-3xl font-black text-stone-900 tracking-tight mt-1.5">
          Announcement Management
        </h1>
        <p className="text-xs sm:text-sm text-stone-500 mt-1">
        Publish persistent alerts and community updates for visitors and pet owners.
        </p>
      </div>

      {/* Broadcast Form */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl border border-stone-200/90 shadow-sm space-y-4">
        <h3 className="font-extrabold text-sm text-stone-900 flex items-center gap-2">
          <Plus className="w-4 h-4 text-amber-600" />
          Create Community Announcement
        </h3>

        <form onSubmit={handleCreate} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block font-bold text-stone-700 uppercase mb-1">Announcement Title *</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Free Rabies Vaccination Camp - Kamayut Township..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 focus:ring-2 focus:ring-amber-500"
              />
            </div>

            <div>
              <label className="block font-bold text-stone-700 uppercase mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 font-bold text-stone-800 bg-white"
              >
                <option value="Public Welfare">Public Welfare</option>
                <option value="Safety Alert">Safety Alert</option>
                <option value="System">System Notice</option>
                <option value="Community Event">Community Event</option>
              </select>
            </div>
            <div>
              <label className="block font-bold text-stone-700 uppercase mb-1">Priority</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 font-bold text-stone-800 bg-white"
              >
                <option value="Low">Low</option>
                <option value="Normal">Normal</option>
                <option value="High">High</option>
                <option value="Urgent">Urgent</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block font-bold text-stone-700 uppercase mb-1">Content Details *</label>
            <textarea
              required
              rows={3}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Provide complete guidelines, dates, locations, or advisory instructions..."
              className="w-full p-3 rounded-xl border border-stone-200 focus:ring-2 focus:ring-amber-500"
            />
          </div>

          <div className="flex justify-end pt-1">
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold shadow flex items-center gap-1.5 disabled:opacity-60"
            >
              <Send className="w-4 h-4" />
              {saving ? 'Publishing…' : 'Publish Announcement'}
            </button>
          </div>
        </form>
      </div>

      {error && (
        <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </p>
      )}

      {/* Announcements List */}
      <div className="space-y-4">
        <h3 className="font-extrabold text-base text-stone-900">
          Published Announcements ({loading ? '…' : announcements.length})
        </h3>

        <div className="space-y-3">
          {loading ? (
            <div className="rounded-2xl bg-white p-8 text-center text-sm text-stone-500">Loading announcements…</div>
          ) : announcements.length > 0 ? announcements.map(item => (
            <div
              key={item.id}
              className="bg-white p-5 rounded-2xl border border-stone-200/90 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1.5 max-w-2xl">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-md bg-amber-100 text-amber-800">
                    {item.category}
                  </span>
                  <span className="text-[10px] font-bold uppercase text-stone-500">{item.priority}</span>
                  <span className="text-xs text-stone-400">• {item.date}</span>
                </div>
                <h4 className="font-extrabold text-sm text-stone-900">{item.title}</h4>
                <p className="text-xs text-stone-600 leading-relaxed">{item.content}</p>
              </div>

              <div className="flex items-center gap-2 self-end sm:self-auto">
                <button
                  type="button"
                  onClick={() => handleDelete(item.id)}
                  disabled={deletingId === item.id}
                  className="p-2 rounded-xl text-stone-400 hover:text-rose-600 hover:bg-rose-50 transition border border-stone-200 disabled:opacity-50"
                  title="Delete Announcement"
                  aria-label={`Delete announcement ${item.title}`}
                >
                  {deletingId === item.id ? <span className="block h-4 w-4 animate-spin rounded-full border-2 border-stone-300 border-t-rose-600" /> : <Trash2 className="w-4 h-4" />}
                </button>
              </div>
            </div>
          )) : (
            <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-8 text-center text-sm text-stone-500">
              No announcements have been published.
            </div>
          )}
        </div>
      </div>

    </div>
  );
};

export default AnnouncementManagementPage;
