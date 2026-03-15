import api from './api.js';

// Profile
export const createProfile         = (data)            => api.post('/patients', data);
export const getMyProfile          = ()                 => api.get('/patients/me');
export const toggleEmergencyAccess = (enabled)          => api.patch('/patients/me/emergency', { enabled });

// Folder
export const getFolder             = (patientId)        => api.get(`/patients/${patientId}/folder`);

// Vitals
export const updateVitals          = (patientId, data)  => api.put(`/patients/${patientId}/vitals`, data);

// Allergies
export const addAllergy            = (patientId, data)  => api.post(`/patients/${patientId}/allergies`, data);
export const deleteAllergy         = (id)               => api.delete(`/patients/allergies/${id}`);

// Diagnoses
export const addDiagnosis          = (patientId, data)  => api.post(`/patients/${patientId}/diagnoses`, data);
export const deleteDiagnosis       = (id)               => api.delete(`/patients/diagnoses/${id}`);

// Prescriptions
export const addPrescription       = (patientId, data)  => api.post(`/patients/${patientId}/prescriptions`, data);
export const deletePrescription    = (id)               => api.delete(`/patients/prescriptions/${id}`);

// Appointments
export const addAppointment        = (patientId, data)  => api.post(`/patients/${patientId}/appointments`, data);
export const deleteAppointment     = (id)               => api.delete(`/patients/appointments/${id}`);
