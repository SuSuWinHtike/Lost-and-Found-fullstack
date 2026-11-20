import api from './api';

export const adminSettingsService = {
  async getSettings() {
    const response = await api.get('/admin/settings');
    return response.data;
  },

  async updateSettings(data) {
    const response = await api.put('/admin/settings', data);
    return response.data;
  },
};

export default adminSettingsService;
