import api from './api';

const formatAnnouncement = (announcement) => ({
  ...announcement,
  priority: announcement.priority
    ? announcement.priority.charAt(0).toUpperCase() + announcement.priority.slice(1).toLowerCase()
    : 'Normal',
  date: announcement.published_at
    ? new Date(announcement.published_at).toLocaleDateString()
    : new Date(announcement.created_at).toLocaleDateString(),
});

export const announcementService = {
  async getPublicAnnouncements() {
    const response = await api.get('/announcements');
    return response.data.data.map(formatAnnouncement);
  },

  async getAdminAnnouncements() {
    const response = await api.get('/admin/announcements');
    return response.data.data.map(formatAnnouncement);
  },

  async createAnnouncement(data) {
    const response = await api.post('/admin/announcements', {
      ...data,
      priority: data.priority?.toLowerCase(),
    });
    return { ...response.data, data: formatAnnouncement(response.data.data) };
  },

  async deleteAnnouncement(id) {
    const response = await api.delete(`/admin/announcements/${id}`);
    return response.data;
  },
};

export default announcementService;
