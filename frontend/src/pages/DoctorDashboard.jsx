import { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { sendAccessRequest, closeSession } from '../services/doctorService.js';
import { getFolder } from '../services/patientService.js';

export default function DoctorDashboard() {
  const { user, logout } = useAuth();

  const [patientId, setPatientId]   = useState('');
  const [folder, setFolder]         = useState(null);
  const [activeRequest, setActiveRequest] = useState(null);
  const [activeTab, setActiveTab]   = useState('vitals');
  const [status, setStatus]         = useState('');
  const [error, setError]           = useState('');
  const [loading, setLoading]       = useState(false);

  const handleRequestAccess = async () => {
    setError(''); setStatus('');
    setLoading(true);
    try {
      const res = await sendAccessRequest(patientId);
      setActiveRequest(res.data.request);
      setStatus(res.data.message);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to send request');
    } finally {
      setLoading(false);
    }
  };

  const handleLoadFolder = async () => {
    setError('');
    setLoading(true);
    try {
      const res = await getFolder(patientId);
      setFolder(res.data);
    } catch (err) {
      setError(err.response?.data?.error || 'Cannot access folder');
    } finally {
      setLoading(false);
    }
  };

  const handleCloseSession = async () => {
    if (!activeRequest) return;
    await closeSession(activeRequest.id);
    setFolder(null);
    setActiveRequest(null);
    setStatus('Session closed.');
  };

  const sections = folder ? ['vitals', 'allergies', 'diagnoses', 'prescriptions', 'appointments'] : [];

  return (
    <div style={styles.page}>
      <div style={styles.header}>
        <span style={styles.logo}>Arkimed</span>
        <div style={styles.headerRight}>
          <span style={styles.role}>Doctor</span>
          <button style={styles.logoutBtn} onClick={logout}>Logout</button>
        </div>
      </div>

      <div style={styles.content}>
        <div style={styles.searchCard}>
          <h2 style={styles.title}>Patient Lookup</h2>
          <p style={styles.desc}>Enter a patient's Arkimed ID to request access to their folder.</p>

          <div style={styles.searchRow}>
            <input
              style={styles.input}
              placeholder="e.g. ARK-2026-00001"
              value={patientId}
              onChange={e => setPatientId(e.target.value.toUpperCase())}
            />
            <button style={styles.requestBtn} onClick={handleRequestAccess} disabled={!patientId || loading}>
              {loading ? '...' : 'Request access'}
            </button>
          </div>

          {status && <p style={styles.success}>{status}</p>}
          {error  && <p style={styles.error}>{error}</p>}

          {activeRequest?.status === 'approved' && !folder && (
            <div style={styles.approvedBanner}>
              ✅ Access approved! You can now view the patient folder.
              <button style={styles.loadBtn} onClick={handleLoadFolder}>
                Open folder
              </button>
            </div>
          )}
        </div>

        {folder && (
          <div style={styles.folderCard}>
            <div style={styles.folderHeader}>
              <div>
                <h2 style={styles.title}>{folder.profile.first_name} {folder.profile.last_name}</h2>
                <span style={styles.patientId}>{folder.profile.patient_id}</span>
              </div>
              <button style={styles.closeBtn} onClick={handleCloseSession}>
                Close session
              </button>
            </div>

            {/* Section tabs */}
            <div style={styles.tabs}>
              {sections.map(tab => (
                <button
                  key={tab}
                  style={{ ...styles.tab, ...(activeTab === tab ? styles.tabActive : {}) }}
                  onClick={() => setActiveTab(tab)}
                >
                  {tab.charAt(0).toUpperCase() + tab.slice(1)}
                </button>
              ))}
            </div>

            <div style={styles.sectionContent}>
              {/* Vitals */}
              {activeTab === 'vitals' && (
                <table style={styles.table}>
                  <tbody>
                    {[
                      ['Blood type', folder.folder.vitals?.blood_type],
                      ['Height', folder.folder.vitals?.height_cm ? `${folder.folder.vitals.height_cm} cm` : null],
                      ['Weight', folder.folder.vitals?.weight_kg ? `${folder.folder.vitals.weight_kg} kg` : null],
                      ['Blood pressure', folder.folder.vitals?.blood_pressure],
                    ].map(([label, value]) => (
                      <tr key={label} style={styles.tableRow}>
                        <td style={styles.tdLabel}>{label}</td>
                        <td style={styles.tdValue}>{value || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}

              {/* Allergies */}
              {activeTab === 'allergies' && (
                folder.folder.allergies?.length > 0
                  ? folder.folder.allergies.map(a => (
                    <div key={a.id} style={styles.item}>
                      <strong>{a.allergen}</strong> — <span style={styles.severity(a.severity)}>{a.severity}</span>
                      {a.notes && <p style={styles.note}>{a.notes}</p>}
                    </div>
                  ))
                  : <p style={styles.empty}>No allergies on record</p>
              )}

              {/* Diagnoses */}
              {activeTab === 'diagnoses' && (
                folder.folder.diagnoses?.length > 0
                  ? folder.folder.diagnoses.map(d => (
                    <div key={d.id} style={styles.item}>
                      <strong>{d.condition_name}</strong>
                      <span style={styles.meta}>{d.diagnosed_by} · {new Date(d.diagnosed_at).toLocaleDateString()}</span>
                      {d.notes && <p style={styles.note}>{d.notes}</p>}
                    </div>
                  ))
                  : <p style={styles.empty}>No diagnoses on record</p>
              )}

              {/* Prescriptions */}
              {activeTab === 'prescriptions' && (
                folder.folder.prescriptions?.length > 0
                  ? folder.folder.prescriptions.map(p => (
                    <div key={p.id} style={styles.item}>
                      <strong>{p.medication}</strong>
                      <span style={styles.meta}>{p.dosage} · {p.duration}</span>
                      <span style={styles.meta}>{p.prescribed_by} · {new Date(p.prescribed_at).toLocaleDateString()}</span>
                    </div>
                  ))
                  : <p style={styles.empty}>No prescriptions on record</p>
              )}

              {/* Appointments */}
              {activeTab === 'appointments' && (
                folder.folder.appointments?.length > 0
                  ? folder.folder.appointments.map(a => (
                    <div key={a.id} style={styles.item}>
                      <strong>Dr. {a.doctor_name}</strong>
                      <span style={styles.meta}>{a.specialty} · {new Date(a.appointment_date).toLocaleString()}</span>
                      {a.notes && <p style={styles.note}>{a.notes}</p>}
                    </div>
                  ))
                  : <p style={styles.empty}>No appointments on record</p>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

const styles = {
  page:          { minHeight: '100vh', background: '#f1f5f9', fontFamily: 'sans-serif' },
  header:        { background: '#fff', borderBottom: '1px solid #e2e8f0', padding: '1rem 2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
  logo:          { fontSize: '1.4rem', fontWeight: 700, color: '#1a56db' },
  headerRight:   { display: 'flex', alignItems: 'center', gap: '12px' },
  role:          { background: '#f0fdf4', color: '#16a34a', padding: '3px 10px', borderRadius: '20px', fontSize: '0.8rem', fontWeight: 600 },
  logoutBtn:     { padding: '6px 14px', border: '1px solid #e2e8f0', borderRadius: '8px', background: '#fff', cursor: 'pointer', color: '#64748b' },
  content:       { padding: '2rem', maxWidth: '800px', margin: '0 auto' },
  searchCard:    { background: '#fff', borderRadius: '12px', padding: '1.75rem', boxShadow: '0 1px 4px rgba(0,0,0,0.06)', marginBottom: '1.5rem' },
  title:         { margin: '0 0 6px', fontSize: '1.1rem', fontWeight: 700, color: '#1e293b' },
  desc:          { color: '#64748b', fontSize: '0.9rem', marginBottom: '1.25rem' },
  searchRow:     { display: 'flex', gap: '10px' },
  input:         { flex: 1, padding: '10px 14px', border: '1px solid #e2e8f0', borderRadius: '8px', fontSize: '0.95rem', fontFamily: 'monospace', letterSpacing: '1px' },
  requestBtn:    { padding: '10px 20px', background: '#1a56db', color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 600, whiteSpace: 'nowrap' },
  success:       { color: '#16a34a', fontSize: '0.875rem', marginTop: '10px' },
  error:         { color: '#dc2626', fontSize: '0.875rem', marginTop: '10px' },
  approvedBanner:{ background: '#f0fdf4', border: '1px solid #86efac', borderRadius: '8px', padding: '12px 16px', marginTop: '14px', display: 'flex', alignItems: 'center', gap: '12px', color: '#166534' },
  loadBtn:       { marginLeft: 'auto', padding: '6px 16px', background: '#16a34a', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 600 },
  folderCard:    { background: '#fff', borderRadius: '12px', boxShadow: '0 1px 4px rgba(0,0,0,0.06)', overflow: 'hidden' },
  folderHeader:  { padding: '1.25rem 1.75rem', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
  patientId:     { fontSize: '0.8rem', background: '#eff6ff', color: '#1a56db', padding: '3px 10px', borderRadius: '20px', fontWeight: 600 },
  closeBtn:      { padding: '7px 16px', background: '#fff', color: '#dc2626', border: '1px solid #fca5a5', borderRadius: '8px', cursor: 'pointer', fontWeight: 600 },
  tabs:          { borderBottom: '1px solid #e2e8f0', padding: '0 1.75rem', display: 'flex', gap: '4px' },
  tab:           { padding: '12px 16px', border: 'none', background: 'none', cursor: 'pointer', color: '#64748b', fontWeight: 500, borderBottom: '2px solid transparent', fontSize: '0.9rem' },
  tabActive:     { color: '#1a56db', borderBottom: '2px solid #1a56db' },
  sectionContent:{ padding: '1.5rem 1.75rem' },
  table:         { width: '100%', borderCollapse: 'collapse' },
  tableRow:      { borderBottom: '1px solid #f1f5f9' },
  tdLabel:       { padding: '10px 0', color: '#64748b', fontSize: '0.875rem', width: '35%' },
  tdValue:       { padding: '10px 0', fontWeight: 600, color: '#1e293b' },
  item:          { padding: '12px 0', borderBottom: '1px solid #f1f5f9', display: 'flex', flexDirection: 'column', gap: '3px' },
  meta:          { color: '#64748b', fontSize: '0.8rem' },
  note:          { color: '#475569', fontSize: '0.875rem', margin: '4px 0 0' },
  empty:         { color: '#94a3b8', fontStyle: 'italic' },
  severity:      (s) => ({ color: s === 'severe' ? '#dc2626' : s === 'moderate' ? '#d97706' : '#16a34a', fontWeight: 600 }),
};
