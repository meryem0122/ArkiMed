import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { getMyProfile, createProfile, getFolder, toggleEmergencyAccess } from '../services/patientService.js';
import { getMyRequests, approveRequest, denyRequest, revokeAccess, getMyLog } from '../services/accessService.js';

export default function PatientDashboard() {
  const { user, logout } = useAuth();

  const [profile, setProfile]           = useState(null);
  const [folder, setFolder]             = useState(null);
  const [requests, setRequests]         = useState([]);
  const [log, setLog]                   = useState([]);
  const [activeTab, setActiveTab]       = useState('folder');
  const [loading, setLoading]           = useState(true);
  const [needsProfile, setNeedsProfile] = useState(false);

  const [setupForm, setSetupForm]       = useState({ first_name: '', last_name: '', date_of_birth: '', gender: '', phone: '' });
  const [setupError, setSetupError]     = useState('');
  const [setupLoading, setSetupLoading] = useState(false);

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const profileRes = await getMyProfile();
      setProfile(profileRes.data);
      setNeedsProfile(false);

      const [folderRes, reqRes, logRes] = await Promise.all([
        getFolder(profileRes.data.patient_id),
        getMyRequests(),
        getMyLog(),
      ]);
      setFolder(folderRes.data.folder);
      setRequests(reqRes.data);
      setLog(logRes.data);
    } catch (err) {
      if (err.response?.status === 404) {
        setNeedsProfile(true);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSetupSubmit = async (e) => {
    e.preventDefault();
    setSetupError('');
    setSetupLoading(true);
    try {
      await createProfile(setupForm);
      await loadData();
    } catch (err) {
      setSetupError(err.response?.data?.error || 'Failed to create profile');
    } finally {
      setSetupLoading(false);
    }
  };

  const handleApprove      = async (id) => { await approveRequest(id, 60); loadData(); };
  const handleDeny         = async (id) => { await denyRequest(id); loadData(); };
  const handleRevoke       = async (id) => { await revokeAccess(id); loadData(); };
  const handleEmergency    = async ()   => { await toggleEmergencyAccess(!profile.emergency_access); loadData(); };

  if (loading) return (
    <div style={s.page}>
      <Header logout={logout} />
      <div style={s.center}>Loading your folder...</div>
    </div>
  );

  // ── Profile setup ─────────────────────────────────────────────────
  if (needsProfile) return (
    <div style={s.page}>
      <Header logout={logout} />
      <div style={s.setupWrap}>
        <div style={s.setupCard}>
          <h2 style={s.setupTitle}>Complete your profile</h2>
          <p style={s.setupDesc}>
            This creates your medical folder and generates your unique Arkimed patient ID.
          </p>
          <form onSubmit={handleSetupSubmit} style={s.form}>
            <div style={s.row2}>
              <div style={s.field}>
                <label style={s.label}>First name</label>
                <input style={s.input} required placeholder="Meryem"
                  value={setupForm.first_name}
                  onChange={e => setSetupForm({ ...setupForm, first_name: e.target.value })} />
              </div>
              <div style={s.field}>
                <label style={s.label}>Last name</label>
                <input style={s.input} required placeholder="El Mansouri"
                  value={setupForm.last_name}
                  onChange={e => setSetupForm({ ...setupForm, last_name: e.target.value })} />
              </div>
            </div>
            <div style={s.row2}>
              <div style={s.field}>
                <label style={s.label}>Date of birth</label>
                <input style={s.input} type="date" required
                  value={setupForm.date_of_birth}
                  onChange={e => setSetupForm({ ...setupForm, date_of_birth: e.target.value })} />
              </div>
              <div style={s.field}>
                <label style={s.label}>Gender</label>
                <select style={s.input} required
                  value={setupForm.gender}
                  onChange={e => setSetupForm({ ...setupForm, gender: e.target.value })}>
                  <option value="">Select...</option>
                  <option value="female">Female</option>
                  <option value="male">Male</option>
                  <option value="other">Other</option>
                </select>
              </div>
            </div>
            <div style={s.field}>
              <label style={s.label}>Phone</label>
              <input style={s.input} placeholder="0600000000"
                value={setupForm.phone}
                onChange={e => setSetupForm({ ...setupForm, phone: e.target.value })} />
            </div>
            {setupError && <p style={s.error}>{setupError}</p>}
            <button style={s.submitBtn} type="submit" disabled={setupLoading}>
              {setupLoading ? 'Creating your folder...' : 'Create my medical folder'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );

  const pending = requests.filter(r => r.status === 'pending');

  // ── Main dashboard ────────────────────────────────────────────────
  return (
    <div style={s.page}>
      <div style={s.header}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <span style={s.logo}>Arkimed</span>
          <span style={s.pid}>{profile.patient_id}</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <span style={{ color: '#374151', fontWeight: 500 }}>{profile.first_name} {profile.last_name}</span>
          <button style={s.logoutBtn} onClick={logout}>Logout</button>
        </div>
      </div>

      {pending.length > 0 && (
        <div style={s.banner}>
          🔔 {pending.length} pending access request(s)
          <button style={s.bannerBtn} onClick={() => setActiveTab('access')}>View</button>
        </div>
      )}

      <div style={s.tabs}>
        {['folder','access','log','settings'].map(t => (
          <button key={t} style={{ ...s.tab, ...(activeTab === t ? s.tabOn : {}) }}
            onClick={() => setActiveTab(t)}>
            {t.charAt(0).toUpperCase() + t.slice(1)}
          </button>
        ))}
      </div>

      <div style={s.content}>

        {activeTab === 'folder' && folder && (
          <div style={s.grid}>
            <Section title="Vitals">
              <table style={s.table}><tbody>
                {[
                  ['Blood type',     folder.vitals?.blood_type],
                  ['Height',         folder.vitals?.height_cm  ? `${folder.vitals.height_cm} cm`  : '—'],
                  ['Weight',         folder.vitals?.weight_kg  ? `${folder.vitals.weight_kg} kg`  : '—'],
                  ['Blood pressure', folder.vitals?.blood_pressure],
                ].map(([l,v]) => (
                  <tr key={l}>
                    <td style={s.tdL}>{l}</td>
                    <td style={s.tdV}>{v || '—'}</td>
                  </tr>
                ))}
              </tbody></table>
            </Section>

            <Section title="Allergies">
              {folder.allergies?.length > 0
                ? folder.allergies.map(a => (
                  <div key={a.id} style={s.card}>
                    <strong>{a.allergen}</strong>
                    <span style={{ ...s.badge, background: a.severity === 'severe' ? '#fee2e2' : '#fef3c7', color: a.severity === 'severe' ? '#991b1b' : '#92400e' }}>{a.severity}</span>
                    {a.notes && <p style={s.note}>{a.notes}</p>}
                  </div>
                ))
                : <p style={s.empty}>No allergies recorded</p>}
            </Section>

            <Section title="Diagnoses">
              {folder.diagnoses?.length > 0
                ? folder.diagnoses.map(d => (
                  <div key={d.id} style={s.card}>
                    <strong>{d.condition_name}</strong>
                    <span style={s.meta}>{d.diagnosed_by} · {new Date(d.diagnosed_at).toLocaleDateString()}</span>
                    {d.notes && <p style={s.note}>{d.notes}</p>}
                  </div>
                ))
                : <p style={s.empty}>No diagnoses recorded</p>}
            </Section>

            <Section title="Prescriptions">
              {folder.prescriptions?.length > 0
                ? folder.prescriptions.map(p => (
                  <div key={p.id} style={s.card}>
                    <strong>{p.medication}</strong>
                    <span style={s.meta}>{p.dosage} · {p.duration}</span>
                    <span style={s.meta}>{p.prescribed_by}</span>
                  </div>
                ))
                : <p style={s.empty}>No prescriptions recorded</p>}
            </Section>

            <Section title="Appointments" wide>
              {folder.appointments?.length > 0
                ? folder.appointments.map(a => (
                  <div key={a.id} style={s.card}>
                    <strong>Dr. {a.doctor_name}</strong>
                    <span style={s.meta}>{a.specialty} · {new Date(a.appointment_date).toLocaleString()}</span>
                    {a.notes && <p style={s.note}>{a.notes}</p>}
                  </div>
                ))
                : <p style={s.empty}>No appointments recorded</p>}
            </Section>
          </div>
        )}

        {activeTab === 'access' && (
          <div>
            <h3 style={s.sectionTitle}>Access Requests</h3>
            {requests.length === 0
              ? <p style={s.empty}>No access requests yet.</p>
              : requests.map(r => (
                <div key={r.id} style={s.reqCard}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '6px' }}>
                    <strong>{r.doctor_name}</strong>
                    <span style={{ ...s.badge, ...statusColor(r.status) }}>{r.status}</span>
                  </div>
                  <p style={s.meta}>Requested: {new Date(r.created_at).toLocaleString()}</p>
                  {r.expires_at && <p style={s.meta}>Expires: {new Date(r.expires_at).toLocaleString()}</p>}
                  {r.status === 'pending' && (
                    <div style={{ display: 'flex', gap: '10px', marginTop: '12px' }}>
                      <button style={s.approveBtn} onClick={() => handleApprove(r.id)}>Approve (1 hour)</button>
                      <button style={s.denyBtn} onClick={() => handleDeny(r.id)}>Deny</button>
                    </div>
                  )}
                  {r.status === 'approved' && (
                    <button style={s.revokeBtn} onClick={() => handleRevoke(r.id)}>Revoke access</button>
                  )}
                </div>
              ))
            }
          </div>
        )}

        {activeTab === 'log' && (
          <div>
            <h3 style={s.sectionTitle}>Access Log</h3>
            {log.length === 0
              ? <p style={s.empty}>No access events yet.</p>
              : log.map(e => (
                <div key={e.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 16px', background: '#fff', borderRadius: '8px', marginBottom: '8px' }}>
                  <span style={{ fontWeight: 600, textTransform: 'capitalize' }}>{e.action.replace(/_/g,' ')}</span>
                  <span style={s.meta}>{e.doctor_name} · {new Date(e.created_at).toLocaleString()}</span>
                </div>
              ))
            }
          </div>
        )}

        {activeTab === 'settings' && (
          <div style={{ background: '#fff', borderRadius: '12px', padding: '1.5rem', maxWidth: '500px' }}>
            <h3 style={s.sectionTitle}>Emergency Access</h3>
            <p style={{ color: '#64748b', fontSize: '0.9rem', lineHeight: 1.6, marginBottom: '1.5rem' }}>
              When enabled, any verified doctor can access your folder immediately in an emergency without approval.
              Every emergency access is logged.
            </p>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontWeight: 600 }}>Emergency access</span>
              <button
                style={{ padding: '8px 20px', border: 'none', borderRadius: '8px', fontWeight: 700, cursor: 'pointer', background: profile.emergency_access ? '#16a34a' : '#e2e8f0', color: profile.emergency_access ? '#fff' : '#64748b' }}
                onClick={handleEmergency}>
                {profile.emergency_access ? 'ON' : 'OFF'}
              </button>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}

function Header({ logout }) {
  return (
    <div style={s.header}>
      <span style={s.logo}>Arkimed</span>
      <button style={s.logoutBtn} onClick={logout}>Logout</button>
    </div>
  );
}

function Section({ title, children, wide }) {
  return (
    <div style={{ ...s.section, ...(wide ? { gridColumn: '1 / -1' } : {}) }}>
      <h3 style={s.sectionTitle}>{title}</h3>
      {children}
    </div>
  );
}

const statusColor = (status) => ({
  pending:  { background: '#fef3c7', color: '#92400e' },
  approved: { background: '#dcfce7', color: '#166534' },
  denied:   { background: '#fee2e2', color: '#991b1b' },
  revoked:  { background: '#fee2e2', color: '#991b1b' },
  expired:  { background: '#f1f5f9', color: '#64748b' },
  closed:   { background: '#f1f5f9', color: '#64748b' },
}[status] || {});

const s = {
  page:       { minHeight: '100vh', background: '#f1f5f9', fontFamily: 'sans-serif' },
  center:     { display: 'flex', alignItems: 'center', justifyContent: 'center', height: '80vh', color: '#64748b' },
  header:     { background: '#fff', borderBottom: '1px solid #e2e8f0', padding: '1rem 2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
  logo:       { fontSize: '1.4rem', fontWeight: 700, color: '#1a56db' },
  pid:        { fontSize: '0.85rem', background: '#eff6ff', color: '#1a56db', padding: '3px 10px', borderRadius: '20px', fontWeight: 600 },
  logoutBtn:  { padding: '6px 14px', border: '1px solid #e2e8f0', borderRadius: '8px', background: '#fff', cursor: 'pointer', color: '#64748b' },
  banner:     { background: '#eff6ff', borderBottom: '1px solid #bfdbfe', padding: '12px 2rem', display: 'flex', alignItems: 'center', gap: '12px', color: '#1e40af' },
  bannerBtn:  { marginLeft: 'auto', padding: '4px 14px', background: '#1a56db', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer' },
  tabs:       { background: '#fff', borderBottom: '1px solid #e2e8f0', padding: '0 2rem', display: 'flex', gap: '4px' },
  tab:        { padding: '14px 20px', border: 'none', background: 'none', cursor: 'pointer', color: '#64748b', fontWeight: 500, borderBottom: '2px solid transparent' },
  tabOn:      { color: '#1a56db', borderBottom: '2px solid #1a56db' },
  content:    { padding: '2rem', maxWidth: '960px', margin: '0 auto' },
  grid:       { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' },
  section:    { background: '#fff', borderRadius: '12px', padding: '1.5rem', boxShadow: '0 1px 4px rgba(0,0,0,0.06)' },
  sectionTitle: { margin: '0 0 1rem', fontSize: '1rem', fontWeight: 700, color: '#1e293b' },
  table:      { width: '100%', borderCollapse: 'collapse' },
  tdL:        { padding: '6px 0', color: '#64748b', fontSize: '0.875rem', width: '40%' },
  tdV:        { padding: '6px 0', fontWeight: 500, color: '#1e293b' },
  card:       { padding: '10px 14px', background: '#f8fafc', borderRadius: '8px', marginBottom: '8px', display: 'flex', flexDirection: 'column', gap: '4px' },
  note:       { margin: '4px 0 0', color: '#64748b', fontSize: '0.875rem' },
  badge:      { display: 'inline-block', padding: '2px 8px', borderRadius: '20px', fontSize: '0.75rem', fontWeight: 600, marginLeft: '8px' },
  meta:       { color: '#64748b', fontSize: '0.8rem' },
  empty:      { color: '#94a3b8', fontStyle: 'italic', fontSize: '0.9rem' },
  reqCard:    { background: '#fff', borderRadius: '12px', padding: '1.25rem', marginBottom: '12px', boxShadow: '0 1px 4px rgba(0,0,0,0.06)' },
  approveBtn: { padding: '7px 16px', background: '#16a34a', color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 600 },
  denyBtn:    { padding: '7px 16px', background: '#fff', color: '#dc2626', border: '1px solid #dc2626', borderRadius: '8px', cursor: 'pointer' },
  revokeBtn:  { marginTop: '10px', padding: '6px 14px', background: '#fff', color: '#dc2626', border: '1px solid #fca5a5', borderRadius: '8px', cursor: 'pointer', fontSize: '0.875rem' },
  setupWrap:  { display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '80vh', padding: '2rem' },
  setupCard:  { background: '#fff', borderRadius: '16px', padding: '2.5rem', width: '100%', maxWidth: '520px', boxShadow: '0 4px 24px rgba(0,0,0,0.08)' },
  setupTitle: { margin: '0 0 8px', fontSize: '1.3rem', fontWeight: 700, color: '#1e293b' },
  setupDesc:  { color: '#64748b', fontSize: '0.9rem', marginBottom: '2rem', lineHeight: 1.6 },
  form:       { display: 'flex', flexDirection: 'column', gap: '12px' },
  row2:       { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' },
  field:      { display: 'flex', flexDirection: 'column', gap: '4px' },
  label:      { fontSize: '0.85rem', fontWeight: 600, color: '#374151' },
  input:      { padding: '10px 12px', borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '0.95rem', outline: 'none' },
  error:      { color: '#dc2626', fontSize: '0.875rem' },
  submitBtn:  { marginTop: '8px', padding: '12px', background: '#1a56db', color: '#fff', border: 'none', borderRadius: '8px', fontSize: '1rem', fontWeight: 600, cursor: 'pointer' },
};