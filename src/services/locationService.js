import api from './api';

export const locationService = {
  async getLocations() {
    const response = await api.get('/locations');
    return response.data.data;
  },

  async getCategories() {
    const response = await api.get('/categories');
    return response.data.data;
  },

  async getColors() {
    const response = await api.get('/colors');
    return response.data.data;
  },

  async getAdminLocations() {
    const response = await api.get('/admin/locations');
    return response.data.data;
  },

  async createRegion(data) {
    const response = await api.post('/admin/locations/regions', data);
    return response.data;
  },

  async updateRegion(id, data) {
    const response = await api.put(`/admin/locations/regions/${id}`, data);
    return response.data;
  },

  async deleteRegion(id) {
    const response = await api.delete(`/admin/locations/regions/${id}`);
    return response.data;
  },

  async createTownship(data) {
    const response = await api.post('/admin/locations/townships', data);
    return response.data;
  },

  async updateTownship(id, data) {
    const response = await api.put(`/admin/locations/townships/${id}`, data);
    return response.data;
  },

  async deleteTownship(id) {
    const response = await api.delete(`/admin/locations/townships/${id}`);
    return response.data;
  },
};

export default locationService;
