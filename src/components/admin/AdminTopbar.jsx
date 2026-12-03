import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { Menu, ShieldCheck, Bell, ExternalLink, Globe, Check } from 'lucide-react';

const AdminTopbar = ({ onOpenMobileMenu }) => {
  const {
    currentUser,
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
    refreshNotifications,
  } = useApp();
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const navigate = useNavigate();
  const unreadCount = notifications.filter((notification) => !notification.read).length;

  const toggleNotifications = () => {
    if (!notificationsOpen) refreshNotifications();
    setNotificationsOpen(!notificationsOpen);
  };

  return (
    <header className="bg-white border-b border-amber-100 sticky top-0 z-20 px-4 sm:px-6 lg:px-8 py-3.5 flex items-center justify-between">
      {/* Left: Mobile hamburger & breadcrumb */}
      <div className="flex items-center gap-3">
        <button
          onClick={onOpenMobileMenu}
          className="md:hidden p-2 rounded-xl border border-stone-200 text-stone-700 hover:bg-stone-50"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
          <div>
            <h1 className="text-base sm:text-lg font-bold text-stone-900 leading-tight flex items-center gap-2">
              System Administration
              <span className="text-[10px] bg-rose-100 text-rose-800 font-bold px-2 py-0.5 rounded-full uppercase">
                Super Admin
              </span>
            </h1>
            <p className="text-xs text-stone-500 hidden sm:block">
              PetLove Lost & Found Platform Control Center
            </p>
          </div>
        </div>
      </div>

      {/* Right: Quick actions */}
      <div className="flex items-center gap-2.5">
        <div className="relative">
          <button
            type="button"
            onClick={toggleNotifications}
            className="relative rounded-xl border border-stone-200 p-2 text-stone-600 transition hover:bg-stone-50"
            title="Notifications"
            aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ''}`}
            aria-expanded={notificationsOpen}
          >
            <Bell className="h-4 w-4" />
            {unreadCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
                {unreadCount}
              </span>
            )}
          </button>

          {notificationsOpen && (
            <div className="absolute right-0 z-50 mt-2 w-80 rounded-2xl border border-amber-100 bg-white p-4 shadow-xl sm:w-96">
              <div className="mb-2 flex items-center justify-between border-b border-stone-100 pb-3">
                <span className="text-xs font-bold uppercase tracking-wider text-stone-800">
                  Notifications ({unreadCount} new)
                </span>
                <button
                  type="button"
                  onClick={markAllNotificationsRead}
                  className="flex items-center gap-1 text-[11px] font-semibold text-amber-600 hover:underline"
                >
                  <Check className="h-3 w-3" /> Mark all read
                </button>
              </div>

              <div className="max-h-72 space-y-2 overflow-y-auto">
                {notifications.length > 0 ? notifications.slice(0, 5).map((notification) => (
                  <button
                    type="button"
                    key={notification.id}
                    onClick={() => {
                      markNotificationRead(notification.id);
                      setNotificationsOpen(false);
                      navigate(notification.link || '/admin/complaints');
                    }}
                    className={`w-full rounded-xl border p-2.5 text-left text-xs transition ${
                      notification.read
                        ? 'border-transparent bg-white text-stone-600 hover:bg-stone-50'
                        : 'border-amber-100 bg-amber-50/70 font-medium text-stone-900'
                    }`}
                  >
                    <span className="mb-0.5 flex items-center justify-between gap-2">
                      <span className="truncate font-bold text-stone-800">{notification.title}</span>
                      <span className="shrink-0 text-[10px] text-stone-400">{notification.timestamp}</span>
                    </span>
                    <span className="line-clamp-2 block text-[11px] leading-relaxed text-stone-600">
                      {notification.message}
                    </span>
                  </button>
                )) : (
                  <p className="py-6 text-center text-xs text-stone-500">No notifications yet.</p>
                )}
              </div>
              <Link
                to="/admin/complaints"
                onClick={() => setNotificationsOpen(false)}
                className="mt-3 flex items-center justify-center gap-1 border-t border-stone-100 pt-3 text-xs font-bold text-amber-700 hover:underline"
              >
                View complaint cases <ExternalLink className="h-3 w-3" />
              </Link>
            </div>
          )}
        </div>

        <Link
          to="/user/dashboard"
          className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-amber-200 text-amber-900 bg-amber-50 hover:bg-amber-100 text-xs font-semibold transition"
        >
          User Dashboard
        </Link>
        <Link
          to="/"
          className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-stone-200 text-stone-700 hover:bg-stone-50 text-xs font-semibold transition"
        >
          <Globe className="w-3.5 h-3.5" />
          Public View
        </Link>

        {/* Admin profile */}
        <div className="flex items-center gap-2 p-1.5 rounded-xl bg-stone-50 border border-stone-200">
          <img
            src="https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=200&q=80"
            alt="Admin"
            className="w-8 h-8 rounded-full object-cover border border-amber-400"
          />
          <div className="hidden lg:block text-left pr-2">
            <div className="text-xs font-bold text-stone-900 leading-none">{currentUser?.name || 'Admin System'}</div>
            <div className="text-[10px] text-amber-700 font-semibold leading-none mt-1">
              {currentUser?.role === 'admin' ? 'Super User' : currentUser?.role || 'Administrator'}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};

export default AdminTopbar;
