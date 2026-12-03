import api from './api';

export const favoriteService = {
  async getFavorites() {
    const response = await api.get('/favorites');
    return response.data;
  },
};

export default favoriteService;
