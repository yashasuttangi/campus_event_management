import axios from 'axios';

const API_BASE_URL = 'http://localhost:8000/api';

const api = axios.create({
    baseURL: API_BASE_URL,
    headers: {
        'Content-Type': 'application/json',
    }
});

// Add token to requests if it exists
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);


// Auth API
export const authAPI = {
  login: (email, password) => api.post('/auth/login', { email, password }),
  register: (userData) => api.post('/auth/register', userData),
  verifyToken: () => api.get('/auth/verify'),
};

// User API
export const userAPI = {
  getProfile: () => api.get('/users/profile'),
  getClubs: () => api.get('/users/clubs'),
  getEvents: () => api.get('/users/events'),
  getActivity: () => api.get('/users/activity'),
  getStats: () => api.get('/users/stats'),
  updateProfile: (data) => api.put('/users/profile', data),
  getAllUsers: () => api.get('/users'),
};

// Club API
export const clubAPI = {
  getAll: () => api.get('/clubs'),
  getById: (id) => api.get(`/clubs/${id}`),
  getMembers: (id) => api.get(`/clubs/${id}/members`),
  getStatistics: (id) => api.get(`/clubs/${id}/statistics`),
  getAllStatistics: () => api.get('/clubs/statistics'),
  create: (data) => api.post('/clubs', data),
  update: (id, data) => api.put(`/clubs/${id}`, data),
  delete: (id) => api.delete(`/clubs/${id}`),
  join: (id) => api.post(`/clubs/${id}/join`),
  leave: (id) => api.delete(`/clubs/${id}/leave`),
  getMyLeadClubs: () => api.get('/clubs/my-lead-clubs'),

};

// Event API
export const eventAPI = {
  getUpcoming: () => api.get('/events/upcoming'),
  getAll: (params) => api.get('/events', { params }),
  getById: (id) => api.get(`/events/${id}`),
  getFeedback: (id) => api.get(`/events/${id}/feedback`),
  create: (data) => api.post('/events', data),
  update: (id, data) => api.put(`/events/${id}`, data),
  delete: (id) => api.delete(`/events/${id}`),
  register: (id) => api.post(`/events/${id}/register`),
  unregister: (id) => api.delete(`/events/${id}/register`),
  submitFeedback: (id, data) => api.post(`/events/${id}/feedback`, data),
  approve: (id) => api.put(`/events/${id}/approve`),
  reject: (id) => api.put(`/events/${id}/reject`),
};

// Notification API
export const notificationAPI = {
  getAll: () => api.get('/notifications'),
  markAsRead: (id) => api.put(`/notifications/${id}/read`),
  markAllAsRead: () => api.put('/notifications/read-all'),
  delete: (id) => api.delete(`/notifications/${id}`),
};

export default api;