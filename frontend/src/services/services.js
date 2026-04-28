import api from './api';

export const taskService = {
  // GET /tasks with filters
  getMyTasks: () => api.get('/tasks', { params: { assigned_to_me: true } }),
  // Note: getNGOTasks is handled via getAllTasks({ ngo_id: profile.id }) in the component
  getMicroTasks: () => api.get('/tasks', { params: { task_type: 'micro', status: 'created' } }),
  getAllTasks: (params = {}) => api.get('/tasks', { params }),
  getTask: (id) => api.get(`/tasks/${id}`),
  getNearbyTasks: (lat, lng, radius = 50) => api.get('/tasks', { params: { lat, lng, radius_km: radius } }),

  // POST /tasks
  createTask: (data) => api.post('/tasks', data),

  // PUT /tasks/:id
  updateTask: (id, data) => api.put(`/tasks/${id}`, data),
  updateTaskStatus: (id, status) => api.put(`/tasks/${id}/status`, { status }),

  // DELETE /tasks/:id
  deleteTask: (id) => api.delete(`/tasks/${id}`),

  // Assignments
  selfAssign: (task_id) => api.post('/assignments/self', { task_id }),
  assignVolunteer: (data) => api.post('/assignments', data),
  getAssignments: () => api.get('/assignments'),
  acceptAssignment: (id) => api.put(`/assignments/${id}/accept`),
  rejectAssignment: (id) => api.put(`/assignments/${id}/reject`),
  completeAssignment: (id) => api.put(`/assignments/${id}/complete`),
  rateVolunteer: (id, rating, feedback) => api.put(`/assignments/${id}/rate`, { volunteer_rating: rating, ngo_feedback: feedback }),
};

export const volunteerService = {
  getProfile: () => api.get('/users/me'),
  updateProfile: (data) => api.put('/users/me', data),
  updateLocation: (lat, lng, city) => api.put('/users/me/location', { latitude: lat, longitude: lng, city }),
  setAvailability: (is_available) => api.put('/users/me/availability', { is_available }),
  getImpactStats: () => api.get('/users/me/stats'),
  addSkill: (skill_id, proficiency_level, years_experience) => api.post('/users/me/skills', { skill_id, proficiency_level, years_experience }),
  removeSkill: (skill_id) => api.delete(`/users/me/skills/${skill_id}`),
  uploadCertificate: (skill_id, certificate_url) => api.post(`/users/me/skills/${skill_id}/certificate`, null, { params: { certificate_url } }),
  getSuggestions: (task_id) => api.post('/matching/suggest', { task_id }),
  getMyTaskSuggestions: () => api.get('/matching/tasks-for-me'),
  getLeaderboard: (limit = 10) => api.get(`/users/leaderboard?limit=${limit}`),
  getMyVolunteers: () => api.get('/users?role=volunteer'),
};

export const crisisService = {
  getEvents: () => api.get('/crisis/events'),
  reportCrisis: (data) => api.post('/crisis/events', data),
  resolveCrisis: (id) => api.put(`/crisis/events/${id}/resolve`),
  getHeatmap: () => api.get('/crisis/heatmap'),
  detectFromNews: () => api.post('/crisis/detect'),
};

export const surveyService = {
  upload: (data) => api.post('/survey/upload', data),
  analyze: (id) => api.post(`/survey/analyze/${id}`),
  listSurveys: () => api.get('/survey'),
  getSurvey: (id) => api.get(`/survey/${id}`),
  deleteSurvey: (id) => api.delete(`/survey/${id}`),
  exportCSV: (id) => api.get(`/survey/${id}/export`, { responseType: 'blob' }),
};

export const analyticsService = {
  getNGOStats: () => api.get('/analytics/ngo'),
  getVolunteerStats: () => api.get('/analytics/volunteer'),
  getAdminStats: () => api.get('/analytics/admin'),
  addResourceHistory: (data) => api.post('/analytics/resource-history', data),
  getResourceHistory: (params) => api.get('/analytics/resource-history', { params }),
  runPrediction: (resource_type, region) => api.post('/analytics/predict/run', null, { params: { resource_type, region } }),
  getPredictions: (resource_type, region) => api.get('/analytics/predict', { params: { resource_type, region } }),
};

export const adminService = {
  getUsers: (role) => api.get('/admin/users', { params: { role } }),
  updateRole: (id, role) => api.put(`/admin/users/${id}/role`, null, { params: { role } }),
  deactivateUser: (id) => api.put(`/admin/users/${id}/deactivate`),
  deleteUser: (id) => api.delete(`/admin/users/${id}`),
  verifySkill: (userSkillId) => api.put(`/admin/skills/${userSkillId}/verify`),
  getAllTasks: () => api.get('/admin/tasks'),
  getSkills: () => api.get('/skills'),
  createSkill: (data) => api.post('/skills', data),
  deleteSkill: (id) => api.delete(`/skills/${id}`),
};

export const notificationService = {
  getNotifications: () => api.get('/notifications'),
  markRead: (id) => api.put(`/notifications/${id}/read`),
  markAllRead: () => api.put('/notifications/read-all'),
  send: (data) => api.post('/notifications/send', data),
};
