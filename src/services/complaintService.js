import api from './api';

export const complaintService = {
  async submitComplaint(data) {
    const response = await api.post('/complaints', data);
    return response.data;
  },

  async getWarningDetails(id) {
    const response = await api.get(`/user/warnings/${id}`);
    return response.data.data;
  },

  async getAdminComplaints(params = {}) {
    const response = await api.get('/admin/complaints', { params });
    return response.data;
  },

  async updateAdminComplaint(id, data) {
    const response = await api.patch(`/admin/complaints/${id}`, data);
    return response.data;
  },

  async performAdminAction(id, data) {
    const response = await api.post(`/admin/complaints/${id}/actions`, data);
    return response.data;
  },

  async downloadEvidence(id) {
    const response = await api.get(`/admin/complaint-evidence/${id}`, { responseType: 'blob' });
    return response.data;
  },
};

export default complaintService;