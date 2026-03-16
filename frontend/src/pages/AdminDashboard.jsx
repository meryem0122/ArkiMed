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
    setLoading(true);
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
      setMessage('✅ Doctor verified. They can now log in and create their profile.');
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
    <div style={s.page}>
      <div style={s.header}>
        <span style={s.logo}>Arkimed</span>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <span style={s.role}>Admin</span>
          <button style={s.logoutBtn} onClick={logout}>Logout</button>
        </div>
      </div>

      <div style={s.content}>
        <h2 style={s.title}>Doctor Verification Queue</h2>
        <p style={s.desc}>
          Review pending doctor registrations. Once verified, doctors can log in,
          create their profile, and request patient access.
        </p>

        {message && <div style={s.messageBanner}>{message}</div>}

        {loading && <p style={{ color: '#94a3b8' }}>Loading...</p>}

        {!loading && doctors.length === 0 && (
          <div style={s.emptyCard}>All caught up — no pending verifications.</div>
        )}

        {doctors.map(doc => (
          <div key={doc.id} style={s.card}>
            <div style={s.cardHeader}>
              <div>
                <h3 style={s.email}>{doc.email}</h3>
                <span style={s.meta}>Registered: {new Date(doc.created_at).toLocaleString()}</span>
              </div>
              <span style={s.pendingBadge}>Pending</span>
            </div>

            <p style={s.notice}>
              Profile details (name, specialty, license) will be filled in by the doctor after verification.
            </p>

            <div style={s.actions}>
              <button style={s.verifyBtn} onClick={() => handleVerify(doc.id)}>
                Verify & activate
              </button>
              <button style={s.rejectBtn} onClick={() => handleDeactivate(doc.id)}>
                Reject
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

const s = {
  page:          { minHeight: '100vh', background: '#f1f5f9', fontFamily: 'sans-serif' },
  header:        { background: '#fff', borderBottom: '1px solid #e2e8f0', padding: '1rem 2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
  logo:          { fontSize: '1.4rem', fontWeight: 700, color: '#1a56db' },
  role:          { background: '#fef3c7', color: '#92400e', padding: '3px 10px', borderRadius: '20px', fontSize: '0.8rem', fontWeight: 600 },
  logoutBtn:     { padding: '6px 14px', border: '1px solid #e2e8f0', borderRadius: '8px', background: '#fff', cursor: 'pointer', color: '#64748b' },
  content:       { padding: '2rem', maxWidth: '700px', margin: '0 auto' },
  title:         { margin: '0 0 6px', fontSize: '1.3rem', fontWeight: 700, color: '#1e293b' },
  desc:          { color: '#64748b', fontSize: '0.9rem', marginBottom: '1.5rem', lineHeight: 1.6 },
  messageBanner: { background: '#f0fdf4', border: '1px solid #86efac', borderRadius: '8px', padding: '10px 16px', color: '#166534', marginBottom: '1rem', fontSize: '0.9rem' },
  emptyCard:     { background: '#fff', borderRadius: '12px', padding: '2rem', textAlign: 'center', color: '#94a3b8', boxShadow: '0 1px 4px rgba(0,0,0,0.06)' },
  card:          { background: '#fff', borderRadius: '12px', padding: '1.5rem', marginBottom: '1rem', boxShadow: '0 1px 4px rgba(0,0,0,0.06)' },
  cardHeader:    { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '10px' },
  email:         { margin: '0 0 4px', fontSize: '1rem', fontWeight: 700, color: '#1e293b' },
  meta:          { color: '#94a3b8', fontSize: '0.8rem' },
  pendingBadge:  { background: '#fef3c7', color: '#92400e', padding: '3px 10px', borderRadius: '20px', fontSize: '0.8rem', fontWeight: 600 },
  notice:        { color: '#64748b', fontSize: '0.85rem', background: '#f8fafc', borderRadius: '8px', padding: '10px 12px', marginBottom: '1rem' },
  actions:       { display: 'flex', gap: '10px' },
  verifyBtn:     { padding: '8px 20px', background: '#16a34a', color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 600 },
  rejectBtn:     { padding: '8px 20px', background: '#fff', color: '#dc2626', border: '1px solid #fca5a5', borderRadius: '8px', cursor: 'pointer', fontWeight: 600 },
};
