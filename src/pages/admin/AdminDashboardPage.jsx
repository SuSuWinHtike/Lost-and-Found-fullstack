import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import dashboardService from '../../services/dashboardService';
import Badge from '../../components/common/Badge';
import PetDetailModal from '../../components/user/PetDetailModal';
import {
  Users,
  Search,
  CheckCircle2,
  TrendingUp,
  AlertTriangle,
  Clock,
  ShieldCheck,
  ArrowRight,
  PawPrint,
  Eye,
  Check,
  X,
  Trash2,
  Filter,
  Sparkles,
  MapPin,
  Calendar,
  AlertCircle
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from 'recharts';

const AdminDashboardPage = () => {
  const {
    users,
    pets,
    complaints,
    approveReport,
    rejectReport,
    deletePet,
    selectedPetForModal,
    setSelectedPetForModal,
  } = useApp();

  const [moderationTab, setModerationTab] = useState('all'); // 'all' | 'pending' | 'approved' | 'rejected'
  const [searchTerm, setSearchTerm] = useState('');
  const [monthlyData, setMonthlyData] = useState([]);
  const [monthlyDataError, setMonthlyDataError] = useState('');
  const [recentActivities, setRecentActivities] = useState([]);
  const [activityError, setActivityError] = useState('');
  const [activityLoading, setActivityLoading] = useState(true);

  useEffect(() => {
    let active = true;

    dashboardService.getAdminDashboardStats()
      .then((stats) => {
        if (active) {
          setMonthlyData(stats.monthly_activity || []);
          setRecentActivities(stats.recent_activities || []);
          setActivityLoading(false);
        }
      })
      .catch(() => {
        if (active) {
          setMonthlyDataError('Monthly report data could not be loaded.');
          setActivityError('Recent activity could not be loaded.');
          setActivityLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const totalUsers = users.length;
  const totalLost = pets.filter(p => p.reportType === 'lost').length;
  const totalFound = pets.filter(p => p.reportType === 'found').length;
  const totalReunited = pets.filter(p => p.status === 'Reunited').length;
  const pendingReports = pets.filter(p => p.status === 'Pending').length;
  const activeComplaints = complaints.filter(c => c.status === 'Investigating').length;

  // Filtered reports for moderation queue
  const filteredModerationReports = pets.filter(pet => {
    if (moderationTab === 'pending' && pet.status !== 'Pending') return false;
    if (moderationTab === 'approved' && pet.status !== 'Approved') return false;
    if (moderationTab === 'rejected' && pet.status !== 'Rejected') return false;

    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      return (
        pet.petName?.toLowerCase().includes(q) ||
        pet.breed?.toLowerCase().includes(q) ||
        pet.township?.toLowerCase().includes(q) ||
        pet.userName?.toLowerCase().includes(q)
      );
    }
    return true;
  });

  // Chart data: Pet Types
  const petTypeData = [
    { name: 'Dogs', value: pets.filter(p => p.petType === 'Dog').length || 1, color: '#F59E0B' },
    { name: 'Cats', value: pets.filter(p => p.petType === 'Cat').length || 1, color: '#EA580C' },
  ];

  return (
    <div className="space-y-8 pb-16">
      
      {/* Page Title & Top Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-amber-700 bg-amber-100/80 px-3 py-1 rounded-full">
            Executive Summary & Moderation Control
          </span>
          <h1 className="text-2xl sm:text-3xl font-black text-stone-900 tracking-tight mt-1.5">
            Admin Dashboard
          </h1>
          <p className="text-xs sm:text-sm text-stone-500 mt-1">
            Real-time platform metrics, report moderation actions, and community analytics across Myanmar.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setModerationTab(moderationTab === 'pending' ? 'all' : 'pending')}
            className={`px-4 py-2.5 rounded-xl font-bold text-xs shadow-sm transition flex items-center gap-1.5 ${
              moderationTab === 'pending'
                ? 'bg-amber-600 text-white'
                : 'bg-amber-500 hover:bg-amber-600 text-white'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            Pending Moderation ({pendingReports})
          </button>
          <Link
            to="/admin/lost-reports"
            className="px-4 py-2.5 rounded-xl bg-stone-900 hover:bg-stone-800 text-white font-bold text-xs shadow-sm transition"
          >
            Lost Reports Center
          </Link>
        </div>
      </div>

      {/* 5 Metrics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        
        {/* Total Registered Users */}
        <div className="bg-white p-5 rounded-3xl border border-stone-200/90 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between text-stone-500 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">Total Users</span>
            <Users className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-3xl font-black text-stone-900">{totalUsers}</div>
          <span className="text-[11px] text-emerald-600 font-semibold mt-1">
            Active Myanmar accounts
          </span>
        </div>

        {/* Total Lost Pet Reports */}
        <div className="bg-white p-5 rounded-3xl border border-rose-100 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between text-stone-500 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">Lost Reports</span>
            <Search className="w-4 h-4 text-rose-500" />
          </div>
          <div className="text-3xl font-black text-rose-600">{totalLost}</div>
          <span className="text-[11px] text-stone-400 mt-1">Missing companions</span>
        </div>

        {/* Total Found Pet Reports */}
        <div className="bg-white p-5 rounded-3xl border border-emerald-100 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between text-stone-500 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">Found Reports</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-3xl font-black text-emerald-600">{totalFound}</div>
          <span className="text-[11px] text-stone-400 mt-1">Discovered animals</span>
        </div>

        {/* Total Reunited */}
        <div className="bg-white p-5 rounded-3xl border border-purple-100 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between text-stone-500 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">Reunited Pets</span>
            <TrendingUp className="w-4 h-4 text-purple-600" />
          </div>
          <div className="text-3xl font-black text-purple-700">{totalReunited}</div>
          <span className="text-[11px] text-stone-400 mt-1">Reunited safely 🎉</span>
        </div>

        {/* Pending & Complaints */}
        <div
          onClick={() => setModerationTab('pending')}
          className="bg-white p-5 rounded-3xl border border-amber-300 shadow-sm flex flex-col justify-between bg-amber-50/50 cursor-pointer hover:bg-amber-100/50 transition"
        >
          <div className="flex items-center justify-between text-amber-800 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">Pending Review</span>
            <Clock className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-3xl font-black text-amber-700">{pendingReports}</div>
          <span className="text-[11px] text-rose-600 font-bold mt-1">
            {activeComplaints} active complaints
          </span>
        </div>

      </div>

      {/* Moderation Actions Table Center */}
      <div className="bg-white rounded-3xl border border-stone-200/90 shadow-sm overflow-hidden">
        
        {/* Table Header & Filters */}
        <div className="p-6 border-b border-stone-100 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
                <h3 className="font-extrabold text-lg text-stone-900">
                  Moderation Actions & Live Review Queue
                </h3>
              </div>
              <p className="text-xs text-stone-500 mt-0.5">
                Review community reports, approve listings for public discovery, or remove inappropriate posts.
              </p>
            </div>

            {/* Quick Search */}
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search pet, breed, owner..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs focus:outline-none focus:border-amber-500 transition"
              />
            </div>
          </div>

          {/* Filter Pills */}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            {[
              { id: 'all', label: `All Reports (${pets.length})` },
              { id: 'pending', label: `Pending Review (${pendingReports})` },
              { id: 'approved', label: `Approved (${pets.filter(p => p.status === 'Approved').length})` },
              { id: 'rejected', label: `Rejected (${pets.filter(p => p.status === 'Rejected').length})` },
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setModerationTab(tab.id)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition ${
                  moderationTab === tab.id
                    ? 'bg-amber-500 text-white shadow-sm'
                    : 'bg-stone-100 hover:bg-stone-200 text-stone-700'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Table Content */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-stone-50/80 border-b border-stone-200 text-stone-600 font-extrabold uppercase tracking-wider">
              <tr>
                <th className="py-3.5 px-6">Pet Details</th>
                <th className="py-3.5 px-6">Type</th>
                <th className="py-3.5 px-6">Location & Date</th>
                <th className="py-3.5 px-6">Submitter</th>
                <th className="py-3.5 px-6">Status</th>
                <th className="py-3.5 px-6 text-right">Moderation Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {filteredModerationReports.length === 0 ? (
                <tr>
                  <td colSpan="6" className="py-12 text-center text-stone-400">
                    <CheckCircle2 className="w-8 h-8 mx-auto text-emerald-400 mb-2 opacity-60" />
                    <p className="font-semibold text-stone-600">No reports found under current filter.</p>
                    <p className="text-[11px] mt-0.5">All community listings are up to date.</p>
                  </td>
                </tr>
              ) : (
                filteredModerationReports.slice(0, 10).map((pet) => (
                  <tr key={pet.id} className="hover:bg-amber-50/30 transition">
                    
                    {/* Pet & Thumbnail */}
                    <td className="py-4 px-6">
                      <div className="flex items-center gap-3">
                        <img
                          src={pet.images?.[0] || 'https://images.unsplash.com/photo-1543466835-00a7907e9de1?auto=format&fit=crop&w=200&q=80'}
                          alt={pet.petName}
                          className="w-11 h-11 rounded-xl object-cover border border-stone-200 shadow-xs flex-shrink-0 cursor-pointer hover:opacity-80 transition"
                          onClick={() => setSelectedPetForModal(pet)}
                        />
                        <div>
                          <div
                            onClick={() => setSelectedPetForModal(pet)}
                            className="font-extrabold text-stone-900 hover:text-amber-600 cursor-pointer flex items-center gap-1.5"
                          >
                            <span>{pet.petName || 'Unnamed Pet'}</span>
                            <span className="text-[10px] text-stone-400 font-normal">#{pet.id}</span>
                          </div>
                          <div className="text-[11px] text-stone-500 font-medium">
                            {pet.petType} • {pet.breed}
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Report Type */}
                    <td className="py-4 px-6">
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                        pet.reportType === 'lost'
                          ? 'bg-rose-100 text-rose-700'
                          : 'bg-emerald-100 text-emerald-700'
                      }`}>
                        {pet.reportType}
                      </span>
                    </td>

                    {/* Location */}
                    <td className="py-4 px-6">
                      <div className="font-bold text-stone-800">{pet.township}</div>
                      <div className="text-[11px] text-stone-400">{pet.date}</div>
                    </td>

                    {/* Submitter */}
                    <td className="py-4 px-6">
                      <div className="font-bold text-stone-800">{pet.userName}</div>
                      <div className="text-[11px] text-stone-500">{pet.userPhone}</div>
                    </td>

                    {/* Status Badge */}
                    <td className="py-4 px-6">
                      <Badge type={pet.status} text={pet.status} size="sm" />
                    </td>

                    {/* Active Moderation Actions */}
                    <td className="py-4 px-6 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        
                        {/* View Modal */}
                        <button
                          onClick={() => setSelectedPetForModal(pet)}
                          className="p-1.5 rounded-lg border border-stone-200 hover:bg-stone-100 text-stone-600 transition"
                          title="View Full Pet Details"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>

                        {/* Approve Button */}
                        {pet.status !== 'Approved' && (
                          <button
                            onClick={() => approveReport(pet.id)}
                            className="px-2.5 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-300 font-bold text-[11px] hover:bg-emerald-100 transition flex items-center gap-1 shadow-2xs"
                            title="Approve Report and publish to community"
                          >
                            <Check className="w-3 h-3 text-emerald-600" />
                            Approve
                          </button>
                        )}

                        {/* Reject Button */}
                        {pet.status !== 'Rejected' && (
                          <button
                            onClick={() => {
                              const reason = window.prompt(`Rejection reason for ${pet.petName}:`, 'Incomplete location or unverified details.');
                              if (reason !== null) {
                                rejectReport(pet.id, reason);
                              }
                            }}
                            className="px-2.5 py-1.5 rounded-lg bg-amber-50 text-amber-700 border border-amber-300 font-bold text-[11px] hover:bg-amber-100 transition flex items-center gap-1 shadow-2xs"
                            title="Reject Report"
                          >
                            <X className="w-3 h-3 text-amber-600" />
                            Reject
                          </button>
                        )}

                        {/* Delete Inappropriate Report */}
                        <button
                          onClick={() => {
                            if (window.confirm(`Permanently remove report #${pet.id} (${pet.petName})?`)) {
                              deletePet(pet.id);
                            }
                          }}
                          className="p-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 transition"
                          title="Delete Inappropriate Report"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>

                      </div>
                    </td>

                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Footer info */}
        {filteredModerationReports.length > 10 && (
          <div className="p-4 bg-stone-50 border-t border-stone-100 text-center">
            <Link
              to="/admin/lost-reports"
              className="text-xs font-bold text-amber-600 hover:text-amber-700 inline-flex items-center gap-1"
            >
              View all {filteredModerationReports.length} reports in Moderation Center <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        )}
      </div>

      {/* Visual Analytics with Recharts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Monthly Activity Bar Chart */}
        <div className="lg:col-span-2 bg-white p-6 rounded-3xl border border-stone-200/90 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-extrabold text-base text-stone-900">
                Monthly Pet Reports & Reunifications
              </h3>
              <p className="text-xs text-stone-500">
                Comparative volume of lost, found, and reunited pets over the last 6 months
              </p>
            </div>
          </div>

          <div className="h-72 w-full pt-4">
            {monthlyDataError ? (
              <div role="alert" className="flex h-full items-center justify-center text-sm text-rose-600">
                {monthlyDataError}
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="month" stroke="#94a3b8" fontSize={12} />
                  <YAxis stroke="#94a3b8" fontSize={12} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#ffffff',
                      borderRadius: '12px',
                      border: '1px solid #fed7aa',
                      fontSize: '12px',
                      boxShadow: '0 4px 12px rgba(0,0,0,0.08)'
                    }}
                  />
                  <Legend />
                  <Bar dataKey="Lost" fill="#f43f5e" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="Found" fill="#10b981" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="Reunited" fill="#f59e0b" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Pet Types Doughnut Chart */}
        <div className="bg-white p-6 rounded-3xl border border-stone-200/90 shadow-sm space-y-4 flex flex-col justify-between">
          <div>
            <h3 className="font-extrabold text-base text-stone-900">
              Pet Category Distribution
            </h3>
            <p className="text-xs text-stone-500">
              Breakdown of registered animal species
            </p>
          </div>

          <div className="h-56 w-full flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={petTypeData}
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {petTypeData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-2 gap-2 text-center pt-2 border-t border-stone-100">
            <div className="p-2 rounded-xl bg-amber-50">
              <span className="text-[11px] font-bold text-amber-800 block">Dogs</span>
              <span className="text-base font-black text-amber-600">{petTypeData[0].value} reports</span>
            </div>
            <div className="p-2 rounded-xl bg-orange-50">
              <span className="text-[11px] font-bold text-orange-800 block">Cats</span>
              <span className="text-base font-black text-orange-600">{petTypeData[1].value} reports</span>
            </div>
          </div>
        </div>

      </div>

      {/* Recent Activities Feed */}
      <div className="bg-white p-6 rounded-3xl border border-stone-200/90 shadow-sm space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-stone-100">
          <div>
            <h3 className="font-extrabold text-base text-stone-900">
              Recent System Activity Log
            </h3>
            <p className="text-xs text-stone-500">
              Latest events recorded across users, reports, and administrative decisions
            </p>
          </div>
        </div>

        {activityError ? (
          <p role="alert" className="py-6 text-center text-sm text-rose-600">{activityError}</p>
        ) : activityLoading ? (
          <p className="py-6 text-center text-sm text-stone-400">Loading recent activity...</p>
        ) : recentActivities.length > 0 ? (
          <div className="divide-y divide-stone-100">
            {recentActivities.map(act => {
              const dotColor = {
                report: 'bg-amber-500',
                user: 'bg-blue-500',
                approval: 'bg-emerald-500',
                complaint: 'bg-rose-500',
                reunion: 'bg-purple-500',
                moderation: 'bg-orange-500',
              }[act.type] || 'bg-stone-400';

              return (
                <div key={act.id} className="py-3 flex items-center justify-between gap-4 text-xs">
                  <div className="flex items-center gap-3">
                    <span className={`w-2 h-2 rounded-full ${dotColor}`}></span>
                    <span className="font-bold text-stone-800">{act.action}:</span>
                    <span className="text-stone-600 font-semibold">{act.target}</span>
                  </div>
                  <span className="text-[11px] text-stone-400 flex-shrink-0">{act.time}</span>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="py-6 text-center text-sm text-stone-400">No recent activity has been recorded.</p>
        )}
      </div>

      {/* Pet Detail Modal for Live Admin Review */}
      {selectedPetForModal && (
        <PetDetailModal
          pet={selectedPetForModal}
          onClose={() => setSelectedPetForModal(null)}
        />
      )}

    </div>
  );
};

export default AdminDashboardPage;
