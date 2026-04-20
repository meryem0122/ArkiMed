import { useState, useRef } from 'react';
import { uploadToS3 } from '../services/fileService.js';

// Generic file uploader that:
// 1. Accepts a file via click or drag & drop
// 2. Validates type and size
// 3. Calls getUploadUrl() to get a presigned S3 URL from our backend
// 4. Uploads directly to S3 with progress tracking
// 5. Calls onSuccess() when done

export default function FileUploader({ getUploadUrl, onSuccess, accept = '.pdf,.jpg,.jpeg,.png', label = 'Upload file' }) {
  const [dragging, setDragging]   = useState(false);
  const [file, setFile]           = useState(null);
  const [progress, setProgress]   = useState(0);
  const [uploading, setUploading] = useState(false);
  const [error, setError]         = useState('');
  const inputRef                  = useRef(null);

  const ALLOWED_TYPES = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];
  const MAX_SIZE      = 10 * 1024 * 1024; // 10MB

  const validate = (f) => {
    if (!ALLOWED_TYPES.includes(f.type)) {
      return 'Only PDF, JPEG, and PNG files are allowed.';
    }
    if (f.size > MAX_SIZE) {
      return 'File is too large. Maximum size is 10MB.';
    }
    return null;
  };

  const handleFile = (f) => {
    const err = validate(f);
    if (err) { setError(err); return; }
    setError('');
    setFile(f);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    const f = e.dataTransfer.files[0];
    if (f) handleFile(f);
  };

  const handleUpload = async () => {
    if (!file) return;
    setUploading(true);
    setError('');
    setProgress(0);

    try {
      // Step 1: Get presigned URL from our backend
      const urlRes = await getUploadUrl(file);
      const { upload_url } = urlRes.data;

      // Step 2: Upload directly to S3
      await uploadToS3(upload_url, file, setProgress);

      // Step 3: Notify parent
      setProgress(100);
      setFile(null);
      setProgress(0);
      onSuccess();
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div style={s.wrap}>
      {/* Drop zone */}
      <div
        style={{ ...s.dropZone, ...(dragging ? s.dropZoneActive : {}), ...(file ? s.dropZoneReady : {}) }}
        onDragOver={e => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        onClick={() => !file && inputRef.current?.click()}
      >
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          style={{ display: 'none' }}
          onChange={e => e.target.files[0] && handleFile(e.target.files[0])}
        />

        {!file ? (
          <div style={s.dropContent}>
            <div style={s.icon}>📎</div>
            <p style={s.dropText}>Drag & drop or <span style={s.browse}>browse</span></p>
            <p style={s.hint}>PDF, JPEG, PNG · max 10MB</p>
          </div>
        ) : (
          <div style={s.fileReady}>
            <div style={s.fileIcon}>📄</div>
            <div style={s.fileInfo}>
              <span style={s.fileName}>{file.name}</span>
              <span style={s.fileSize}>{(file.size / 1024).toFixed(1)} KB</span>
            </div>
            <button style={s.removeBtn} onClick={e => { e.stopPropagation(); setFile(null); }}>×</button>
          </div>
        )}
      </div>

      {/* Progress bar */}
      {uploading && (
        <div style={s.progressWrap}>
          <div style={{ ...s.progressBar, width: `${progress}%` }} />
          <span style={s.progressText}>{progress}%</span>
        </div>
      )}

      {error && <p style={s.error}>{error}</p>}

      {/* Upload button */}
      {file && !uploading && (
        <button style={s.uploadBtn} onClick={handleUpload}>
          Upload
        </button>
      )}
    </div>
  );
}

const s = {
  wrap:           { display: 'flex', flexDirection: 'column', gap: '10px' },
  dropZone:       { border: '2px dashed #e2e8f0', borderRadius: '10px', padding: '24px', cursor: 'pointer', transition: 'all 0.15s', background: '#fafafa', textAlign: 'center' },
  dropZoneActive: { border: '2px dashed #1a56db', background: '#eff6ff' },
  dropZoneReady:  { border: '2px solid #86efac', background: '#f0fdf4', cursor: 'default' },
  dropContent:    { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px' },
  icon:           { fontSize: '28px' },
  dropText:       { margin: 0, color: '#475569', fontSize: '0.9rem' },
  browse:         { color: '#1a56db', fontWeight: 600 },
  hint:           { margin: 0, color: '#94a3b8', fontSize: '0.8rem' },
  fileReady:      { display: 'flex', alignItems: 'center', gap: '12px' },
  fileIcon:       { fontSize: '24px' },
  fileInfo:       { flex: 1, display: 'flex', flexDirection: 'column', gap: '2px', textAlign: 'left' },
  fileName:       { fontWeight: 600, color: '#1e293b', fontSize: '0.9rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '300px' },
  fileSize:       { color: '#94a3b8', fontSize: '0.8rem' },
  removeBtn:      { background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', fontSize: '1.4rem', padding: '0 4px', lineHeight: 1 },
  progressWrap:   { height: '6px', background: '#e2e8f0', borderRadius: '3px', overflow: 'hidden', position: 'relative' },
  progressBar:    { height: '100%', background: '#1a56db', borderRadius: '3px', transition: 'width 0.2s' },
  progressText:   { position: 'absolute', right: 0, top: '-18px', fontSize: '0.75rem', color: '#64748b' },
  uploadBtn:      { padding: '9px 20px', background: '#1a56db', color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 600, fontSize: '0.9rem', alignSelf: 'flex-start' },
  error:          { color: '#dc2626', fontSize: '0.875rem', margin: 0 },
};
