import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../services/api';
import authService from '../services/authService';
import petReportService from '../services/petReportService';
import locationService from '../services/locationService';
import sightingService from '../services/sightingService';
import messageService from '../services/messageService';
import notificationService from '../services/notificationService';
import announcementService from '../services/announcementService';
import taxonomyService from '../services/taxonomyService';
import dashboardService from '../services/dashboardService';
import favoriteService from '../services/favoriteService';

import { initialPets } from '../data/mockPets';
import { initialNotifications } from '../data/mockNotifications';
import { initialConversations } from '../data/mockMessages';
import { initialSightings, initialComplaints } from '../data/mockSightings';
import { initialUsers } from '../data/mockUsers';

const AppContext = createContext();

export const PET_IMAGE_PLACEHOLDER = 'https://images.unsplash.com/photo-1543466835-00a7907e9de1?auto=format&fit=crop&w=800&q=80';
export const DEFAULT_PET_IMAGE = PET_IMAGE_PLACEHOLDER;

// Helper to format backend pet report into frontend card structure
export const formatPetForFrontend = (report) => {
  if (!report) return null;
  const imageRecords = (Array.isArray(report.images) ? report.images : [])
    .map(img => {
      if (!img) return null;
      const path = typeof img === 'string' ? img : (img.image_path || '');
      const url = typeof path === 'string' && path.startsWith('/storage')
        ? `http://127.0.0.1:8000${path}`
        : path;
      return url ? { id: typeof img === 'object' ? img.id : undefined, url } : null;
    })
    .filter(Boolean);
  const images = imageRecords.length > 0
    ? imageRecords.map(image => image.url)
    : [
        (report.category?.name?.toLowerCase() === 'cat' || report.petType === 'Cat')
          ? 'https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?auto=format&fit=crop&w=800&q=80'
          : 'https://images.unsplash.com/photo-1543466835-00a7907e9de1?auto=format&fit=crop&w=800&q=80'
      ];

  const regionName = report.state_region?.name || report.stateRegion?.name || report.stateRegion || report.region || 'Yangon Region';
  const townshipName = report.township?.name || report.township || 'Hlaing Township';
  const petTypeName = report.category?.name || report.petType || report.species || 'Dog';
  const breedName = report.breed?.name || report.breed || 'Mixed Breed';
  const colorName = report.color?.name || report.secondary_color || report.colour || report.color || 'Golden / Cream';
  const dateVal = report.event_date ? (typeof report.event_date === 'string' ? report.event_date.split('T')[0] : report.event_date) : (report.date || '2026-11-11');
  const timeVal = report.event_time || report.time || '12:00';
  const genderVal = report.gender ? (report.gender.charAt(0).toUpperCase() + report.gender.slice(1).toLowerCase()) : 'Unknown';
  const ownerId = report.user?.id ?? report.user_id ?? report.owner?.id ?? report.userId ?? null;

  return {
    id: report.id,
    rawId: report.id,
    userId: ownerId,
    petName: report.pet_name || (report.type === 'found' ? 'Found Pet' : 'Missing Pet'),
    reportType: report.type || report.reportType || 'lost',
    // Both aliases supported for seamless UI rendering
    petType: petTypeName,
    species: petTypeName,
    breed: breedName,
    colour: colorName,
    color: colorName,
    secondaryColor: report.secondary_color || '',
    gender: genderVal,
    age: report.age || 'Unknown',
    region: regionName,
    stateRegion: regionName,
    city: regionName.replace(' Region', '').replace(' State', ''),
    township: townshipName,
    exactLocation: report.last_seen_or_found_location || report.exactLocation || `${townshipName}, ${regionName}`,
    location: report.last_seen_or_found_location || `${townshipName}, ${regionName}`,
    date: dateVal,
    time: timeVal,
    reportedDate: dateVal,
    description: report.description || '',
    reward: report.reward_amount || report.reward || null,
    collar: report.collar_description || report.collar || 'None',
    microchipped: !!(report.microchip_id || report.microchipped),
    microchip: report.microchip_id || null,
    appearance: report.physical_condition || report.appearance || 'Healthy',
    condition: report.physical_condition || report.condition || 'Healthy',
    holdingLocation: report.safe_holding_location || report.holdingLocation || null,
    status: (() => {
      const s = String(report.status || '').toLowerCase();
      if (s === 'approved') return 'Approved';
      if (s === 'rejected') return 'Rejected';
      if (s === 'pending') return 'Pending';
      if (s === 'reunited') return 'Reunited';
      return 'Approved';
    })(),
    images,
    imageRecords,
    userName: report.contact_name || report.user?.name || report.userName || 'Pet Caretaker',
    userPhone: report.contact_phone || report.user?.phone || report.userPhone || '09-450-123-789',
    userEmail: report.user?.email || report.userEmail || '',
    owner: {
      id: ownerId,
      name: report.contact_name || report.user?.name || 'Pet Caretaker',
      phone: report.contact_phone || report.user?.phone || '09-450-123-789',
      avatar: report.user?.avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&q=80',
    },
    is_favorited: !!report.is_favorited,
    isHidden: !!report.is_hidden,
  };
};

export const AppProvider = ({ children }) => {
  // Current user and authentication
  const [currentUser, setCurrentUser] = useState(() => authService.getCurrentUser());
  const [currentRole, setCurrentRole] = useState(() => {
    const user = authService.getCurrentUser();
    return user ? user.role : 'user';
  });

  // Main collections state
  const [pets, setPets] = useState(initialPets);
  const [users, setUsers] = useState(initialUsers);
  const [notifications, setNotifications] = useState(initialNotifications);
  const [unreadNotifCount, setUnreadNotifCount] = useState(0);
  const [conversations, setConversations] = useState(initialConversations);
  const [sightings, setSightings] = useState(initialSightings);
  const [announcements, setAnnouncements] = useState([]);
  const [complaints, setComplaints] = useState(initialComplaints);

  // Categories & locations
  const [petTypes, setPetTypes] = useState([]);
  const [breeds, setBreeds] = useState([]);
  const [colours, setColours] = useState([]);
  const [locations, setLocations] = useState([]);

  // Global modals
  const [selectedPetForModal, setSelectedPetForModal] = useState(null);
  const [selectedSightingPet, setSelectedSightingPet] = useState(null);

  // Favorites
  const [favorites, setFavorites] = useState([]);

  // Loading indicator for background API calls
  const [loading, setLoading] = useState(false);

  // Toast system
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback((message, type = 'success') => {
    const id = Date.now() + Math.random().toString();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 4500);
  }, []);

  const removeToast = useCallback((id) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  // 1. Fetch real pet reports from Laravel API
  const refreshPets = useCallback(async (filters = {}) => {
    try {
      const res = await petReportService.getPetReports(filters);
      if (res && res.data) {
        const formatted = res.data.map(formatPetForFrontend).filter(Boolean);
        setPets(formatted);
      }
    } catch (err) {
      console.error('Failed to load real pet reports from DB:', err);
    }
  }, []);

  // 2. Fetch real metadata (locations, categories, colors)
  const refreshMetadata = useCallback(async () => {
    const [locs, cats, cols] = await Promise.all([
      locationService.getLocations(),
      locationService.getCategories(),
      locationService.getColors(),
    ]);

    setLocations(locs.map(location => ({
      id: location.id,
      region: location.name,
      cities: [{ cityName: location.name, townships: location.townships?.map(township => township.name) || [] }],
    })));
    setPetTypes(cats.map(category => ({ id: category.id, name: category.name, icon: category.slug })));
    setBreeds(cats.flatMap(category => (category.breeds || []).map(breed => ({
      id: breed.id,
      categoryId: category.id,
      petType: category.name,
      name: breed.name,
    }))));
    setColours(cols.map(colour => ({
      id: colour.id,
      name: colour.name,
      hex: colour.hex_code || '#D97706',
    })));
  }, []);

  const refreshTaxonomies = useCallback(async () => {
    const data = await taxonomyService.getAdminTaxonomies();
    const categories = data.categories.map(category => ({
      id: category.id,
      name: category.name,
      icon: category.slug,
    }));
    const taxonomyBreeds = data.categories.flatMap(category => (category.breeds || []).map(breed => ({
      id: breed.id,
      categoryId: category.id,
      petType: category.name,
      name: breed.name,
    })));
    const taxonomyColours = data.colors.map(colour => ({
      id: colour.id,
      name: colour.name,
      hex: colour.hex_code || '#D97706',
    }));

    setPetTypes(categories);
    setBreeds(taxonomyBreeds);
    setColours(taxonomyColours);
    return { petTypes: categories, breeds: taxonomyBreeds, colours: taxonomyColours };
  }, []);

  // 3. Fetch user notifications
  const refreshNotifications = useCallback(async () => {
    if (!authService.isAuthenticated()) return;
    try {
      const res = await notificationService.getNotifications();
      if (res.data) {
        setNotifications(res.data.map(n => ({
          id: n.id,
          userId: n.user_id,
          type: n.type,
          title: n.title,
          message: n.message,
          data: n.data || {},
          timestamp: new Date(n.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          read: !!n.is_read,
          link: n.title === 'Account warning'
            && Number.isInteger(Number(n.data?.complaint_id))
            && Number(n.data?.complaint_id) > 0
            ? `/user/warnings/${n.data.complaint_id}`
            : n.action_url || '/user/notifications',
        })));
        setUnreadNotifCount(res.unread_count || 0);
      }
    } catch {
      // Ignore
    }
  }, []);

  // 4. Fetch community sightings from MySQL database
  const refreshSightings = useCallback(async () => {
    try {
      const res = await sightingService.getSightings();
      if (res && res.data) {
        setSightings(res.data.map(s => {
          const photoUrl = s.images?.[0]?.image_path 
            ? (s.images[0].image_path.startsWith('/storage') ? 'http://127.0.0.1:8000' + s.images[0].image_path : s.images[0].image_path)
            : (s.pet_report?.images?.[0]?.image_path || 'https://images.unsplash.com/photo-1543466835-00a7907e9de1?auto=format&fit=crop&w=400&q=80');

          return {
            id: s.id,
            petId: s.pet_report_id,
            pet_report_id: s.pet_report_id,
            petName: s.pet_report?.pet_name || 'Pet',
            petType: s.pet_report?.category?.name || 'Dog',
            breed: s.pet_report?.breed?.name || 'Mixed Breed',
            color: s.pet_report?.color?.name || 'Unknown',
            petImage: s.pet_report?.images?.[0]?.image_path || 'https://images.unsplash.com/photo-1543466835-00a7907e9de1?auto=format&fit=crop&w=400&q=80',
            submitterName: s.user?.name || 'Community Member',
            submitterPhone: s.user?.phone || '09-798-654-321',
            sightingDate: s.sighting_date ? (typeof s.sighting_date === 'string' ? s.sighting_date.split('T')[0] : s.sighting_date) : 'Today',
            sightingTime: s.sighting_time || 'Morning',
            location: s.location_details,
            township: s.township?.name || 'Kamayut Township',
            stateRegion: s.state_region?.name || 'Yangon Region',
            notes: s.witness_notes,
            photo: photoUrl,
            image: photoUrl,
            verified: s.status === 'approved',
            likes: 3,
            petOwnerId: s.pet_report?.user_id,
          };
        }));
      }
    } catch (err) {
      console.error('Failed to load real sightings from DB:', err);
    }
  }, []);

  // 5. Fetch real users list
  const refreshUsers = useCallback(async () => {
    if (!authService.isAuthenticated()) return;
    try {
      const res = await api.get('/users');
      if (res.data?.data) {
        setUsers(res.data.data.map(u => ({
          id: u.id,
          name: u.name,
          email: u.email,
          phone: u.phone,
          role: u.role,
          status: ({
            active: 'Active',
            suspended: 'Suspended',
            banned: 'Banned',
            deactivated: 'Deactivated',
          })[u.status] || u.status,
          township: u.township || '',
          stateRegion: u.state_region || '',
          state_region: u.state_region || '',
          location: [u.township, u.state_region].filter(Boolean).join(', ') || 'Not specified',
          joinedDate: u.created_at ? u.created_at.split('T')[0] : '2026-11-11',
          avatar: u.avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&q=80',
        })));
      }
    } catch (error) {
      console.error('Failed to load users from database:', error);
      throw error;
    }
  }, []);

  const moderateUser = async (id, action, suspensionDays = 7) => {
    const response = await api.post(`/admin/users/${id}/moderate`, {
      action,
      ...(action === 'suspend' ? { suspension_days: Number(suspensionDays) } : {}),
    });
    await refreshUsers();
    addToast(response.data.message || 'User account updated.', 'success');
    return response.data;
  };

  const toggleUserStatus = async (id) => {
    const user = users.find((item) => item.id === id);
    if (!user) {
      throw new Error('The selected user is no longer available.');
    }

    return moderateUser(id, user.status.toLowerCase() === 'active' ? 'suspend' : 'reactivate');
  };

  const updateUser = async (id, updatedData) => {
    const response = await api.put(`/users/${id}`, updatedData);
    await refreshUsers();
    addToast(response.data.message || 'User details updated.', 'success');
    return response.data;
  };

  const refreshAnnouncements = useCallback(async (admin = false) => {
    const items = admin
      ? await announcementService.getAdminAnnouncements()
      : await announcementService.getPublicAnnouncements();
    setAnnouncements(items);
    return items;
  }, []);

  const refreshFavorites = useCallback(async () => {
    if (!authService.isAuthenticated()) {
      setFavorites([]);
      return;
    }

    try {
      const res = await favoriteService.getFavorites();
      setFavorites(res.data.map(Number));
    } catch (error) {
      console.error('Failed to load saved pet reports:', error);
    }
  }, []);

  // Initial load on mount
  useEffect(() => {
    refreshPets();
    refreshMetadata().catch((error) => console.error('Failed to load platform metadata:', error));
    refreshSightings();
    refreshAnnouncements().catch((error) => {
      console.error('Failed to load announcements:', error);
    });
    if (authService.isAuthenticated()) {
      authService.getMe()
        .then(user => {
          setCurrentUser(user);
          setCurrentRole(user.role);
          refreshFavorites();
          refreshNotifications();
          refreshUsers().catch((error) => console.error('Failed to refresh users:', error));
        })
        .catch(() => {
          // Token expired or invalid
        });
    }
  }, [refreshPets, refreshMetadata, refreshSightings, refreshNotifications, refreshUsers, refreshAnnouncements, refreshFavorites]);

  // Authentication: Real Login
  const login = async (email, password) => {
    setLoading(true);
    try {
      const res = await authService.login({ email, password });
      setCurrentUser(res.user);
      setCurrentRole(res.user.role);
      addToast(res.message || `Welcome back, ${res.user.name}!`, 'success');
      refreshPets();
      refreshFavorites();
      refreshNotifications();
      return res;
    } catch (err) {
      const msg = err.response?.data?.message || 'Invalid email or password.';
      addToast(msg, 'error');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const updateCurrentUser = (user) => {
    authService.updateCurrentUser(user);
    setCurrentUser(user);
    setCurrentRole(user.role);
  };

  // Authentication: Real Register
  const register = async (userData) => {
    setLoading(true);
    try {
      const res = await authService.register(userData);
      setCurrentUser(res.user);
      setCurrentRole(res.user.role);
      addToast(res.message || `Account created successfully! Welcome ${res.user.name}.`, 'success');
      refreshPets();
      return res;
    } catch (err) {
      const msg = err.response?.data?.message || err.response?.data?.errors
        ? Object.values(err.response.data.errors)[0][0]
        : 'Registration failed.';
      addToast(msg, 'error');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  // Authentication: Real Logout
  const logout = async () => {
    try {
      await authService.logout();
    } finally {
      setCurrentUser(null);
      setCurrentRole('user');
      setFavorites([]);
      addToast('Signed out successfully.', 'info');
    }
  };

  // Switch role helper for quick testing
  const switchRole = async (role) => {
    setCurrentRole(role);
    if (role === 'admin') {
      try {
        const res = await authService.login({ email: 'admin@petlove.org', password: 'admin123' });
        setCurrentUser(res.user);
        refreshFavorites();
        addToast('Logged in as Administrator (admin@petlove.org)', 'info');
      } catch {
        addToast('Admin demo login ready', 'info');
      }
    } else if (role === 'user') {
      try {
        const res = await authService.login({ email: 'kyawzin@gmail.com', password: 'password123' });
        setCurrentUser(res.user);
        refreshFavorites();
        addToast('Logged in as Kyaw Zin Htet', 'info');
      } catch {
        addToast('User mode active', 'info');
      }
    } else {
      logout();
    }
  };

  // Toggle Favorite
  const toggleFavorite = async (petId) => {
    const isFav = favorites.includes(petId);
    setFavorites(prev => isFav ? prev.filter(id => id !== petId) : [...prev, petId]);

    if (authService.isAuthenticated()) {
      try {
        const rawId = typeof petId === 'number' ? petId : parseInt(petId.replace(/\D/g, ''), 10) || 1;
        await petReportService.toggleFavorite(rawId);
      } catch {
        // Handled silently
      }
    }

    addToast(isFav ? 'Removed from saved bookmarks' : 'Added to saved bookmarks! ❤️', isFav ? 'info' : 'success');
  };

  // Create pet report in MySQL database via Laravel API
  const addPet = async (newPetData) => {
    setLoading(true);
    try {
      const res = await petReportService.createPetReport(newPetData);
      addToast(res.message || 'Report submitted successfully!', 'success');
      await refreshPets();
      return res.data;
    } catch (err) {
      let msg = 'Failed to submit report.';
      if (err.response?.data?.errors) {
        msg = Object.values(err.response.data.errors)[0][0];
      } else if (err.response?.data?.message) {
        msg = err.response.data.message;
      }
      addToast(msg, 'error');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const updatePet = async (id, updatedFields) => {
    const rawId = typeof id === 'number' ? id : parseInt(String(id).replace(/\D/g, ''), 10);
    if (authService.isAuthenticated()) {
      if (!rawId) {
        throw new Error('The selected report could not be identified.');
      }

      const res = await petReportService.updateMyReport(rawId, updatedFields);
      await refreshPets();
      addToast(res.message || 'Report updated successfully!', 'success');
      return res;
    }

    setPets(prev => prev.map(pet => (pet.id === id || pet.rawId === id) ? { ...pet, ...updatedFields } : pet));
    addToast('Report updated successfully!', 'success');
  };

  const approveReport = async (id) => {
    const rawId = typeof id === 'number' ? id : parseInt(String(id).replace(/\D/g, ''), 10);
    try {
      if (rawId && authService.isAuthenticated()) {
        await petReportService.updateReportStatus(rawId, 'approved');
      }
    } catch (err) {
      console.warn('API approve failed, applying locally:', err);
    }
    setPets(prev => prev.map(p => (p.id === id || p.rawId === id) ? { ...p, status: 'Approved' } : p));
    addToast(`Report #${id} approved and published!`, 'success');
  };

  const rejectReport = async (id, reason = 'Did not meet listing guidelines.') => {
    const rawId = typeof id === 'number' ? id : parseInt(String(id).replace(/\D/g, ''), 10);
    try {
      if (rawId && authService.isAuthenticated()) {
        await petReportService.updateReportStatus(rawId, 'rejected', reason);
      }
    } catch (err) {
      console.warn('API reject failed, applying locally:', err);
    }
    setPets(prev => prev.map(p => (p.id === id || p.rawId === id) ? { ...p, status: 'Rejected', rejectionReason: reason } : p));
    addToast(`Report #${id} marked as Rejected.`, 'info');
  };

  const deletePet = async (id) => {
    const rawId = typeof id === 'number' ? id : parseInt(String(id).replace(/\D/g, ''), 10);
    try {
      if (rawId && authService.isAuthenticated()) {
        if (currentUser?.role === 'admin' || currentRole === 'admin') {
          await petReportService.adminDeleteReport(rawId);
        } else {
          await petReportService.deleteMyReport(rawId);
        }
      }
    } catch (err) {
      console.warn('Delete report API error, applying locally:', err);
    }
    setPets(prev => prev.filter(pet => pet.id !== id && pet.rawId !== id));
    addToast('Report deleted successfully.', 'info');
  };

  const resolveComplaint = (id, note = 'Reviewed and addressed by admin.') => {
    setComplaints(prev => prev.map(c => c.id === id ? { ...c, status: 'Resolved', resolutionNote: note } : c));
    addToast(`Complaint #${id} marked as Resolved.`, 'success');
  };

  const updateUserRole = async (id, newRole) => {
    try {
      if (authService.isAuthenticated()) {
        await petReportService.updateUserRole(id, newRole);
      }
    } catch (err) {
      console.warn('API update user role failed:', err);
    }
    setUsers(prev => prev.map(u => u.id === id ? { ...u, role: newRole } : u));
    addToast(`User role updated to ${newRole}.`, 'success');
  };

  const addUser = (userData) => {
    const newUser = { id: `u${Date.now()}`, ...userData, status: 'Active' };
    setUsers(prev => [newUser, ...prev]);
    addToast(`User ${userData.name} added successfully.`, 'success');
  };

  const editUser = (id, updatedData) => {
    setUsers(prev => prev.map(u => u.id === id ? { ...u, ...updatedData } : u));
    addToast('User details updated.', 'success');
  };

  const addAnnouncement = (annData) => {
    return announcementService.createAnnouncement(annData).then((response) => {
      setAnnouncements((prev) => [response.data, ...prev.filter((item) => item.id !== response.data.id)]);
      addToast(response.message || 'New announcement broadcasted to community.', 'success');
      return response.data;
    });
  };

  const deleteAnnouncement = async (id) => {
    const response = await announcementService.deleteAnnouncement(id);
    setAnnouncements((prev) => prev.filter((announcement) => String(announcement.id) !== String(id)));
    addToast(response.message || 'Announcement deleted.', 'info');
  };

  const addPetType = async (name) => {
    const response = await taxonomyService.createPetType({ name });
    await refreshTaxonomies();
    addToast(response.message || 'Pet type added.', 'success');
    return response.data;
  };
  const addBreed = async (type, breedName) => {
    const category = petTypes.find(petType => petType.name.toLowerCase() === type.toLowerCase());
    if (!category) throw new Error('Select a valid pet type before adding a breed.');
    const response = await taxonomyService.createBreed({ category_id: category.id, name: breedName });
    await refreshTaxonomies();
    addToast(response.message || 'Breed added.', 'success');
    return response.data;
  };
  const deleteBreed = async (breedId) => {
    const response = await taxonomyService.deleteBreed(breedId);
    await refreshTaxonomies();
    addToast(response.message || 'Breed removed.', 'info');
  };
  const addColour = async (name, hex) => {
    const response = await taxonomyService.createColor({ name, hex_code: hex });
    await refreshTaxonomies();
    addToast(response.message || 'Colour added.', 'success');
    return response.data;
  };
  const deleteColour = async (colourId) => {
    const response = await taxonomyService.deleteColor(colourId);
    await refreshTaxonomies();
    addToast(response.message || 'Colour removed.', 'info');
  };
  const addLocation = (region, city, townships) => {
    addToast(`Location ${city} added.`, 'success');
  };
  const deleteLocation = (city) => {
    addToast(`Location ${city} removed.`, 'info');
  };

  const markPetReunited = async (id) => {
    try {
      const rawId = typeof id === 'number' ? id : parseInt(id.replace(/\D/g, ''), 10);
      if (rawId && authService.isAuthenticated()) {
        await petReportService.markAsReunited(rawId);
      }
    } catch {
      // Fallback
    }
    setPets(prev => prev.map(pet => (pet.id === id || pet.rawId === id) ? { ...pet, status: 'Reunited' } : pet));
    addToast('🎉 Wonderful news! Pet marked as Reunited!', 'success');
  };

  // Submit Sighting to MySQL Database
  const addSighting = async (sightingData) => {
    setLoading(true);
    try {
      const res = await sightingService.createSighting(sightingData);
      addToast(res.message || 'Sighting reported! The pet owner has been alerted.', 'success');
      await refreshSightings();
      await refreshNotifications();
      return res;
    } catch (err) {
      let msg = 'Failed to submit sighting.';
      if (err.response?.data?.errors) {
        msg = Object.values(err.response.data.errors)[0][0];
      } else if (err.response?.data?.message) {
        msg = err.response.data.message;
      }
      addToast(msg, 'error');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  // Direct Messaging
  const sendMessage = async (conversationId, text) => {
    if (!text.trim()) return;

    if (authService.isAuthenticated() && typeof conversationId === 'number') {
      try {
        const msg = await messageService.sendMessage(conversationId, text);
        setConversations(prev => prev.map(conv => {
          if (conv.id === conversationId) {
            return {
              ...conv,
              lastMessage: text,
              lastTimestamp: 'Just now',
              messages: [...(conv.messages || []), {
                id: msg.id,
                senderId: msg.sender_id,
                senderName: currentUser?.name || 'Me',
                text: msg.message_text,
                timestamp: 'Just now',
                isMe: true
              }]
            };
          }
          return conv;
        }));
        return;
      } catch {
        // Fallback to local
      }
    }

    const newMessage = {
      id: 'm_' + Date.now(),
      senderId: currentUser?.id || 'u1',
      senderName: currentUser?.name || 'Kyaw Zin Htet',
      text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      isMe: true
    };

    setConversations(prev => prev.map(conv => {
      if (conv.id === conversationId) {
        return {
          ...conv,
          lastMessage: text,
          lastTimestamp: 'Just now',
          messages: [...(conv.messages || []), newMessage]
        };
      }
      return conv;
    }));
  };

  // Notifications
  const markNotificationRead = async (id) => {
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
    if (authService.isAuthenticated()) {
      try {
        await notificationService.markAsRead(id);
      } catch {
        // Ignore
      }
    }
  };

  const markAllNotificationsRead = async () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    setUnreadNotifCount(0);
    if (authService.isAuthenticated()) {
      try {
        await notificationService.markAllAsRead();
      } catch {
        // Ignore
      }
    }
    addToast('All notifications marked as read.', 'info');
  };

  return (
    <AppContext.Provider
      value={{
        currentUser,
        setCurrentUser,
        updateCurrentUser,
        currentRole,
        switchRole,
        login,
        register,
        logout,
        loading,
        pets,
        refreshPets,
        addPet,
        updatePet,
        deletePet,
        approveReport,
        rejectReport,
        markPetReunited,
        users,
        refreshUsers,
        toggleUserStatus,
        moderateUser,
        updateUser,
        updateUserRole,
        addUser,
        editUser,
        notifications,
        unreadNotifCount,
        refreshNotifications,
        markNotificationRead,
        markAllNotificationsRead,
        conversations,
        sendMessage,
        sightings,
        refreshSightings,
        addSighting,
        refreshMetadata,
        petTypes,
        refreshTaxonomies,
        addPetType,
        breeds,
        addBreed,
        deleteBreed,
        colours,
        addColour,
        deleteColour,
        locations,
        addLocation,
        deleteLocation,
        toasts,
        addToast,
        removeToast,
        selectedPetForModal,
        setSelectedPetForModal,
        selectedSightingPet,
        setSelectedSightingPet,
        favorites,
        toggleFavorite,
        announcements,
        refreshAnnouncements,
        addAnnouncement,
        deleteAnnouncement,
        complaints,
        resolveComplaint,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => useContext(AppContext);
export default AppContext;
