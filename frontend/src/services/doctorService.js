import api from './api.js';

// Doctor profile
export const createDoctorProfile = (data)   => api.post('/doctors', data);
export const getMyDoctorProfile  = ()        => api.get('/doctors/me');

// Access control — doctor side
export const sendAccessRequest   = (patient_public_id) =>
  api.post('/access/request', { patient_public_id });
export const closeSession        = (requestId) =>
  api.patch(`/access/${requestId}/close`);
