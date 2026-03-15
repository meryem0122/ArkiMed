import api from './api.js';

export const getMyRequests  = ()                          => api.get('/access/requests');
export const approveRequest = (id, duration_minutes)      => api.patch(`/access/${id}/approve`, { duration_minutes });
export const denyRequest    = (id)                        => api.patch(`/access/${id}/deny`);
export const revokeAccess   = (id)                        => api.patch(`/access/${id}/revoke`);
export const getMyLog       = ()                          => api.get('/access/log');
