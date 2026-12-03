import api from './api';

export const petReportService = {
  async getPetReports(params = {}) {
    const response = await api.get('/pet-reports', { params });
    return response.data;
  },

  async getPetReportById(id) {
    const response = await api.get(`/pet-reports/${id}`);
    return response.data.data;
  },

  async createPetReport(formData) {
    const isForm = formData instanceof FormData;
    const response = await api.post('/pet-reports', formData, {
      headers: isForm ? { 'Content-Type': 'multipart/form-data' } : {},
    });
    return response.data;
  },

  async toggleFavorite(id) {
    const response = await api.post(`/pet-reports/${id}/favorite`);
    return response.data;
  },

  async getMyReports(params = {}) {
    const response = await api.get('/my-reports', { params });
    return response.data;
  },

  async getAdminPetReports(type) {
    const response = await api.get('/admin/pet-reports', { params: { type } });
    return response.data;
  },

  async updateMyReport(id, data) {
    const isForm = data instanceof FormData;
    const response = isForm
      ? await api.post(`/my-reports/${id}?_method=PUT`, data, {
          headers: { 'Content-Type': 'multipart/form-data' },
        })
      : await api.put(`/my-reports/${id}`, data);
    return response.data;
  },

  async deleteMyReport(id) {
    const response = await api.delete(`/my-reports/${id}`);
    return response.data;
  },

  async markAsReunited(id) {
    const response = await api.post(`/my-reports/${id}/reunited`);
    return response.data;
  },

  // Admin moderation endpoints
  async updateReportStatus(id, status, rejectionReason = '') {
    const response = await api.put(`/admin/pet-reports/${id}/status`, {
      status,
      rejection_reason: rejectionReason,
    });
    return response.data;
  },

  async updateAdminPetReportStatus(id, status) {
    const response = await api.patch(`/admin/pet-reports/${id}/status`, { status });
    return response.data;
  },

  async moderateAdminPetReport(id, action) {
    const response = await api.post(`/admin/pet-reports/${id}/actions`, { action });
    return response.data;
  },

  async deleteAdminPetReport(id) {
    const response = await api.delete(`/admin/pet-reports/${id}`);
    return response.data;
  },

  async adminDeleteReport(id) {
    const response = await api.delete(`/admin/pet-reports/${id}`);
    return response.data;
  },

  async updateUserRole(id, role) {
    const response = await api.put(`/admin/users/${id}/role`, { role });
    return response.data;
  },
};

export default petReportService;
