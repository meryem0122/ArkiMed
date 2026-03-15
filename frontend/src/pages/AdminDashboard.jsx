import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import api from '../services/api.js';

export default function AdminDashboard() {
  const { logout } = useAuth();
  const [doctors, setDoctors]   = useState([]);
  const [loading, setLoading]   = useState(true);
  const [message, setMessage]   = useState('');

  useEffect(() => { loadPending(); }, []);

  const loadPending = async () => {
    try {
      const res = await api.get('/admin/doctors/pending');
      setDoctors(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async (userId) => {
    try {
      await api.patch(`/admin/doctors/${userId}/verify`);
      setMessage('Doctor verified successfully.');
      loadPending();
    } catch (err) {
      setMessage(err.response?.data?.error || 'Failed to verify doctor');
    }
  };

  const handleDeactivate = async (userId) => {
    try {
      await api.patch(`/admin/doctors/${userId}/deactivate`);
      setMessage('Doctor deactivated.');
      loadPending();
    } catch (err) {
      setMessage(err.response?.data?.error || 'Failed to deactivate doctor');
    }
  };

  return (
    <div style={styles.page}>
      <div style={styles.header}>
        <span style={styles.logo}>Arkimed</span>
        <div style={styles.headerRight}>
          <span style={styles.role}>Admin</span>
          <button style={styles.logoutBtn} onClick={logout}>Logout</button>
        </div>
      </div>

      <div style={styles.content}>
        <h2 style={styles.title}>Doctor Verification Queue</h2>
        <p style={styles.desc}>
          Review pending doctor registrations. Verified doctors can log in and request patient access.
        </p>

        {message && (
          <div style={styles.messageBanner}>{message}</div>
        )}

        {loading && <p style={styles.empty}>Loading...</p>}

        {!loading && doctors.length === 0 && (
          <div style={styles.emptyCard}>
            All caught up — no pending verifications.
          </div>
        )}

        {doctors.map(doc => (
          <div key={doc.id} style={styles.card}>
            <div style={styles.cardHeader}>
              <div>
                <h3 style={styles.name}>Dr. {doc.first_name} {doc.last_name}</h3>
                <span style={styles.specialty}>{doc.specialty}</span>
              </div>
              <span style={styles.pendingBadge}>Pending</span>
            </div>

            <div style={styles.infoGrid}>
              <div style={styles.infoItem}>
                <span style={styles.infoLabel}>License</span>
                <span style={styles.infoValue}>{doc.license_number}</span>
              </div>
              <div style={styles.infoItem}>
                <span style={styles.infoLabel}>Hospital</span>
                <span style={styles.infoValue}>{doc.hospital || '—'}</span>
              </div>
              <div style={styles.infoItem}>
                <span style={styles.infoLabel}>Phone</span>
                <span style={styles.infoValue}>{doc.phone || '—'}</span>
              </div>
              <div style={styles.infoItem}>
                <span style={styles.infoLabel}>Registered</span>
                <span style={styles.infoValue}>{new Date(doc.created_at).toLocaleDateString()}</span>
              </div>
            </div>

            <div style={styles.actions}>
              <button style={styles.verifyBtn} onClick={() => handleVerify(doc.user_id)}>
                Verify doctor
              </button>
              <button style={styles.rejectBtn} onClick={() => handleDeactivate(doc.user_id)}>
                Reject
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

const styles = {
  page:          { minHeight: '100vh', background: '#f1f5f9', fontFamily: 'sans-serif' },
  header:        { background: '#fff', borderBottom: '1px solid #e2e8f0', padding: '1rem 2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
  logo:          { fontSize: '1.4rem', fontWeight: 700, color: '#1a56db' },
  headerRight:   { display: 'flex', alignItems: 'center', gap: '12px' },
  role:          { background: '#fef3c7', color: '#92400e', padding: '3px 10px', borderRadius: '20px', fontSize: '0.8rem', fontWeight: 600 },
  logoutBtn:     { padding: '6px 14px', border: '1px solid #e2e8f0', borderRadius: '8px', background: '#fff', cursor: 'pointer', color: '#64748b' },
  content:       { padding: '2rem', maxWidth: '800px', margin: '0 auto' },
  title:         { margin: '0 0 6px', fontSize: '1.3rem', fontWeight: 700, color: '#1e293b' },
  desc:          { color: '#64748b', fontSize: '0.9rem', marginBottom: '1.5rem' },
  messageBanner: { background: '#f0fdf4', border: '1px solid #86efac', borderRadius: '8px', padding: '10px 16px', color: '#166534', marginBottom: '1rem', fontSize: '0.9rem' },
  emptyCard:     { background: '#fff', borderRadius: '12px', padding: '2rem', textAlign: 'center', color: '#94a3b8', boxShadow: '0 1px 4px rgba(0,0,0,0.06)' },
  empty:         { color: '#94a3b8', textAlign: 'center' },
  card:          { background: '#fff', borderRadius: '12px', padding: '1.5rem', marginBottom: '1rem', boxShadow: '0 1px 4px rgba(0,0,0,0.06)' },
  cardHeader:    { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' },
  name:          { margin: '0 0 4px', fontSize: '1rem', fontWeight: 700, color: '#1e293b' },
  specialty:     { color: '#1a56db', fontSize: '0.875rem', fontWeight: 500 },
  pendingBadge:  { background: '#fef3c7', color: '#92400e', padding: '3px 10px', borderRadius: '20px', fontSize: '0.8rem', fontWeight: 600 },
  infoGrid:      { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '1.25rem' },
  infoItem:      { display: 'flex', flexDirection: 'column', gap: '2px' },
  infoLabel:     { fontSize: '0.75rem', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.5px' },
  infoValue:     { fontSize: '0.9rem', fontWeight: 500, color: '#1e293b' },
  actions:       { display: 'flex', gap: '10px' },
  verifyBtn:     { padding: '8px 20px', background: '#16a34a', color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 600 },
  rejectBtn:     { padding: '8px 20px', background: '#fff', color: '#dc2626', border: '1px solid #fca5a5', borderRadius: '8px', cursor: 'pointer', fontWeight: 600 },
};
