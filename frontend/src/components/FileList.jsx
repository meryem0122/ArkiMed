import { getDownloadUrl, deleteFile } from '../services/fileService.js';

// Displays a list of files with download and delete buttons.
// type = 'lab' or 'doc'
// files = array of file records from the database
// onDelete = callback to refresh the list after deletion
// canDelete = whether the current user can delete files

export default function FileList({ files, type, onDelete, canDelete = false, emptyMessage = 'No files uploaded yet.' }) {

  const handleDownload = async (id, fileName) => {
    try {
      const res = await getDownloadUrl(type, id);
      // Open the presigned URL in a new tab
      window.open(res.data.download_url, '_blank');
    } catch (err) {
      alert('Failed to get download link. Please try again.');
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this file? This cannot be undone.')) return;
    try {
      await deleteFile(type, id);
      onDelete();
    } catch (err) {
      alert('Failed to delete file.');
    }
  };

  if (files.length === 0) {
    return <p style={s.empty}>{emptyMessage}</p>;
  }

  return (
    <div style={s.list}>
      {files.map(file => (
        <div key={file.id} style={s.item}>
          <div style={s.fileIcon}>
            {file.file_name?.endsWith('.pdf') ? '📄' : '🖼️'}
          </div>
          <div style={s.info}>
            <span style={s.name}>
              {type === 'lab' ? file.test_type : file.document_name}
            </span>
            <span style={s.meta}>
              {file.file_name}
              {type === 'lab' && file.result_date && (
                <> · {new Date(file.result_date).toLocaleDateString()}</>
              )}
              {type === 'lab' && file.uploaded_by && (
                <> · {file.uploaded_by}</>
              )}
              {type === 'doc' && file.document_type && (
                <> · {file.document_type}</>
              )}
              {file.file_size && (
                <> · {(file.file_size / 1024).toFixed(1)} KB</>
              )}
            </span>
            {file.notes && <span style={s.notes}>{file.notes}</span>}
          </div>
          <div style={s.actions}>
            <button style={s.downloadBtn} onClick={() => handleDownload(file.id, file.file_name)}>
              View
            </button>
            {canDelete && (
              <button style={s.deleteBtn} onClick={() => handleDelete(file.id)}>×</button>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

const s = {
  list:        { display: 'flex', flexDirection: 'column', gap: '8px' },
  item:        { display: 'flex', alignItems: 'center', gap: '12px', padding: '12px 14px', background: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0' },
  fileIcon:    { fontSize: '20px', flexShrink: 0 },
  info:        { flex: 1, display: 'flex', flexDirection: 'column', gap: '3px', minWidth: 0 },
  name:        { fontWeight: 600, color: '#1e293b', fontSize: '0.9rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
  meta:        { color: '#64748b', fontSize: '0.78rem' },
  notes:       { color: '#475569', fontSize: '0.8rem', fontStyle: 'italic' },
  actions:     { display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 },
  downloadBtn: { padding: '5px 12px', background: '#eff6ff', color: '#1a56db', border: '1px solid #bfdbfe', borderRadius: '6px', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 600 },
  deleteBtn:   { background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', fontSize: '1.2rem', padding: '0 2px', lineHeight: 1 },
  empty:       { color: '#94a3b8', fontStyle: 'italic', fontSize: '0.9rem' },
};
