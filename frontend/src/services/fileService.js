import api from './api.js';

// ── Get presigned upload URL ─────────────────────────────────────────

export const getLabResultUploadUrl = (data) =>
  api.post('/files/lab-results/upload-url', data);

export const getDocumentUploadUrl = (data) =>
  api.post('/files/documents/upload-url', data);

// ── Upload file directly to S3 using presigned URL ───────────────────
// This bypasses our backend entirely — file goes straight to S3
export const uploadToS3 = async (presignedUrl, file, onProgress) => {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();

    xhr.upload.addEventListener('progress', (e) => {
      if (e.lengthComputable && onProgress) {
        const percent = Math.round((e.loaded / e.total) * 100);
        onProgress(percent);
      }
    });

    xhr.addEventListener('load', () => {
      if (xhr.status === 200) resolve();
      else reject(new Error(`S3 upload failed: ${xhr.status}`));
    });

    xhr.addEventListener('error', () => reject(new Error('Upload failed')));

    xhr.open('PUT', presignedUrl);
    xhr.setRequestHeader('Content-Type', file.type);
    xhr.send(file);
  });
};

// ── Fetch file lists ─────────────────────────────────────────────────

export const getLabResults     = (patientId) => api.get(`/files/lab-results/${patientId}`);
export const getPatientDocuments = (patientId) => api.get(`/files/documents/${patientId}`);

// ── Get download URL ─────────────────────────────────────────────────

export const getDownloadUrl = (type, id) => api.get(`/files/download/${type}/${id}`);

// ── Delete file ──────────────────────────────────────────────────────

export const deleteFile = (type, id) => api.delete(`/files/${type}/${id}`);
