import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import {
  getMyProfile, createProfile, getFolder,
  toggleEmergencyAccess, updateVitals,
  addAllergy, deleteAllergy,
} from '../services/patientService.js';
import { getMyRequests, approveRequest, denyRequest, revokeAccess, getMyLog } from '../services/accessService.js';

export default function PatientDashboard() {
  const { logout } = useAuth();

  const [profile, setProfile]           = useState(null);
  const [folder, setFolder]             = useState(null);
  const [requests, setRequests]         = useState([]);
  const [log, setLog]                   = useState([]);
  const [activeTab, setActiveTab]       = useState('folder');
  const [loading, setLoading]           = useState(true);
  const [needsProfile, setNeedsProfile] = useState(false);

  // Setup form
  const [setupForm, setSetupForm]       = useState({ first_name: '', last_name: '', date_of_birth: '', gender: '', phone: '' });
  const [setupError, setSetupError]     = useState('');
  const [setupLoading, setSetupLoading] = useState(false);

  // Vitals editing
  const [editingVitals, setEditingVitals] = useState(false);
  const [vitalsForm, setVitalsForm]       = useState({ blood_type: '', height_cm: '', weight_kg: '', blood_pressure: '' });
  const [vitalsLoading, setVitalsLoading] = useState(false);

  // Allergy form
  const [showAllergyForm, setShowAllergyForm] = useState(false);
  const [allergyForm, setAllergyForm]         = useState({ allergen: '', severity: 'mild', notes: '' });
  const [allergyLoading, setAllergyLoading]   = useState(false);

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

      // Pre-fill vitals form with existing values
      if (folderRes.data.folder?.vitals) {
        const v = folderRes.data.folder.vitals;
        setVitalsForm({
          blood_type:     v.blood_type     || '',
          height_cm:      v.height_cm      || '',
          weight_kg:      v.weight_kg      || '',
          blood_pressure: v.blood_pressure || '',
        });
      }
    } catch (err) {
      if (err.response?.status === 404) setNeedsProfile(true);
    } finally {
      setLoading(false);
    }
  };

  // ── Setup ───────────────────────────────────────────────────────────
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

  // ── Vitals ──────────────────────────────────────────────────────────
  const handleVitalsSave = async () => {
    setVitalsLoading(true);
    try {
      await updateVitals(profile.patient_id, vitalsForm);
      setEditingVitals(false);
      await loadData();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to update vitals');
    } finally {
      setVitalsLoading(false);
    }
  };

  // ── Allergies ───────────────────────────────────────────────────────
  const handleAddAllergy = async (e) => {
    e.preventDefault();
    setAllergyLoading(true);
    try {
      await addAllergy(profile.patient_id, allergyForm);
      setAllergyForm({ allergen: '', severity: 'mild', notes: '' });
      setShowAllergyForm(false);
      await loadData();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to add allergy');
    } finally {
      setAllergyLoading(false);
    }
  };

  const handleDeleteAllergy = async (id) => {
    if (!confirm('Remove this allergy?')) return;
    try {
      await deleteAllergy(id);
      await loadData();
    } catch (err) {
      alert('Failed to delete allergy');
    }
  };

  // ── Access ──────────────────────────────────────────────────────────
  const handleApprove = async (id) => { await approveRequest(id, 60); loadData(); };
  const handleDeny    = async (id) => { await denyRequest(id); loadData(); };
  const handleRevoke  = async (id) => { await revokeAccess(id); loadData(); };
  const handleEmergency = async () => { await toggleEmergencyAccess(!profile.emergency_access); loadData(); };

  // ── Loading ─────────────────────────────────────────────────────────
  if (loading) return (
    <div style={s.page}>
      <SimpleHeader logout={logout} />
      <div style={s.center}>Loading your folder...</div>
    </div>
  );

  // ── Profile setup ───────────────────────────────────────────────────
  if (needsProfile) return (
    <div style={s.page}>
      <SimpleHeader logout={logout} />
      <div style={s.setupWrap}>
        <div style={s.setupCard}>
          <h2 style={s.setupTitle}>Complete your profile</h2>
          <p style={s.setupDesc}>
            This creates your medical folder and generates your unique Arkimed patient ID.
          </p>
          <form onSubmit={handleSetupSubmit} style={s.form}>
            <div style={s.row2}>
              <Field label="First name">
                <input style={s.input} required placeholder="Meryem"
                  value={setupForm.first_name}
                  onChange={e => setSetupForm({ ...setupForm, first_name: e.target.value })} />
              </Field>
              <Field label="Last name">
                <input style={s.input} required placeholder="El Mansouri"
                  value={setupForm.last_name}
                  onChange={e => setSetupForm({ ...setupForm, last_name: e.target.value })} />
              </Field>
            </div>
            <div style={s.row2}>
              <Field label="Date of birth">
                <input style={s.input} type="date" required
                  value={setupForm.date_of_birth}
                  onChange={e => setSetupForm({ ...setupForm, date_of_birth: e.target.value })} />
              </Field>
              <Field label="Gender">
                <select style={s.input} required
                  value={setupForm.gender}
                  onChange={e => setSetupForm({ ...setupForm, gender: e.target.value })}>
                  <option value="">Select...</option>
                  <option value="female">Female</option>
                  <option value="male">Male</option>
                  <option value="other">Other</option>
                </select>
              </Field>
            </div>
            <Field label="Phone">
              <input style={s.input} placeholder="0600000000"
                value={setupForm.phone}
                onChange={e => setSetupForm({ ...setupForm, phone: e.target.value })} />
            </Field>
            {setupError && <p style={s.error}>{setupError}</p>}
            <button style={s.primaryBtn} type="submit" disabled={setupLoading}>
              {setupLoading ? 'Creating...' : 'Create my medical folder'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );

  const pending = requests.filter(r => r.status === 'pending');

  // ── Main dashboard ──────────────────────────────────────────────────
  return (
    <div style={s.page}>

      {/* Header */}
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

      {/* Pending banner */}
      {pending.length > 0 && (
        <div style={s.banner}>
          🔔 {pending.length} pending access request(s)
          <button style={s.bannerBtn} onClick={() => setActiveTab('access')}>View</button>
        </div>
      )}

      {/* Tabs */}
      <div style={s.tabs}>
        {['folder','access','log','settings'].map(t => (
          <button key={t} style={{ ...s.tab, ...(activeTab === t ? s.tabOn : {}) }}
            onClick={() => setActiveTab(t)}>
            {t.charAt(0).toUpperCase() + t.slice(1)}
          </button>
        ))}
      </div>

      <div style={s.content}>

        {/* ── FOLDER ─────────────────────────────────────── */}
        {activeTab === 'folder' && folder && (
          <div style={s.grid}>

            {/* Vitals */}
            <div style={s.section}>
              <div style={s.sectionHeader}>
                <h3 style={s.sectionTitle}>Vitals</h3>
                {!editingVitals
                  ? <button style={s.editBtn} onClick={() => setEditingVitals(true)}>Edit</button>
                  : <div style={{ display: 'flex', gap: '8px' }}>
                      <button style={s.saveBtn} onClick={handleVitalsSave} disabled={vitalsLoading}>
                        {vitalsLoading ? 'Saving...' : 'Save'}
                      </button>
                      <button style={s.cancelBtn} onClick={() => setEditingVitals(false)}>Cancel</button>
                    </div>
                }
              </div>

              {!editingVitals ? (
                <table style={s.table}><tbody>
                  {[
                    ['Blood type',     folder.vitals?.blood_type],
                    ['Height',         folder.vitals?.height_cm  ? `${folder.vitals.height_cm} cm`  : null],
                    ['Weight',         folder.vitals?.weight_kg  ? `${folder.vitals.weight_kg} kg`  : null],
                    ['Blood pressure', folder.vitals?.blood_pressure],
                  ].map(([l, v]) => (
                    <tr key={l}>
                      <td style={s.tdL}>{l}</td>
                      <td style={s.tdV}>{v || <span style={{ color: '#94a3b8' }}>—</span>}</td>
                    </tr>
                  ))}
                </tbody></table>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {[
                    ['Blood type', 'blood_type', 'e.g. A+', 'text'],
                    ['Height (cm)', 'height_cm', 'e.g. 168', 'number'],
                    ['Weight (kg)', 'weight_kg', 'e.g. 62', 'number'],
                    ['Blood pressure', 'blood_pressure', 'e.g. 120/80', 'text'],
                  ].map(([label, key, placeholder, type]) => (
                    <div key={key} style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <span style={{ ...s.tdL, minWidth: '130px' }}>{label}</span>
                      <input
                        style={{ ...s.input, flex: 1 }}
                        type={type}
                        placeholder={placeholder}
                        value={vitalsForm[key]}
                        onChange={e => setVitalsForm({ ...vitalsForm, [key]: e.target.value })}
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Allergies */}
            <div style={s.section}>
              <div style={s.sectionHeader}>
                <h3 style={s.sectionTitle}>Allergies</h3>
                <button style={s.addBtn} onClick={() => setShowAllergyForm(!showAllergyForm)}>
                  {showAllergyForm ? 'Cancel' : '+ Add'}
                </button>
              </div>

              {showAllergyForm && (
                <form onSubmit={handleAddAllergy} style={s.inlineForm}>
                  <input style={s.input} required placeholder="Allergen (e.g. Penicillin)"
                    value={allergyForm.allergen}
                    onChange={e => setAllergyForm({ ...allergyForm, allergen: e.target.value })} />
                  <select style={s.input}
                    value={allergyForm.severity}
                    onChange={e => setAllergyForm({ ...allergyForm, severity: e.target.value })}>
                    <option value="mild">Mild</option>
                    <option value="moderate">Moderate</option>
                    <option value="severe">Severe</option>
                  </select>
                  <input style={s.input} placeholder="Notes (optional)"
                    value={allergyForm.notes}
                    onChange={e => setAllergyForm({ ...allergyForm, notes: e.target.value })} />
                  <button style={s.saveBtn} type="submit" disabled={allergyLoading}>
                    {allergyLoading ? 'Adding...' : 'Add allergy'}
                  </button>
                </form>
              )}

              {folder.allergies?.length > 0
                ? folder.allergies.map(a => (
                  <div key={a.id} style={s.item}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <strong>{a.allergen}</strong>
                        <span style={{ ...s.badge, ...severityColor(a.severity) }}>{a.severity}</span>
                      </div>
                      <button style={s.deleteBtn} onClick={() => handleDeleteAllergy(a.id)}>×</button>
                    </div>
                    {a.notes && <p style={s.note}>{a.notes}</p>}
                  </div>
                ))
                : !showAllergyForm && <p style={s.empty}>No allergies recorded</p>
              }
            </div>

            {/* Diagnoses — read only for patient */}
            <div style={s.section}>
              <div style={s.sectionHeader}>
                <h3 style={s.sectionTitle}>Diagnoses</h3>
                <span style={s.docOnly}>Added by doctor</span>
              </div>
              {folder.diagnoses?.length > 0
                ? folder.diagnoses.map(d => (
                  <div key={d.id} style={s.item}>
                    <strong>{d.condition_name}</strong>
                    <span style={s.meta}>{d.diagnosed_by} · {new Date(d.diagnosed_at).toLocaleDateString()}</span>
                    {d.notes && <p style={s.note}>{d.notes}</p>}
                  </div>
                ))
                : <p style={s.empty}>No diagnoses recorded</p>}
            </div>

            {/* Prescriptions — read only for patient */}
            <div style={s.section}>
              <div style={s.sectionHeader}>
                <h3 style={s.sectionTitle}>Prescriptions</h3>
                <span style={s.docOnly}>Added by doctor</span>
              </div>
              {folder.prescriptions?.length > 0
                ? folder.prescriptions.map(p => (
                  <div key={p.id} style={s.item}>
                    <strong>{p.medication}</strong>
                    <span style={s.meta}>{p.dosage} · {p.duration}</span>
                    <span style={s.meta}>{p.prescribed_by}</span>
                  </div>
                ))
                : <p style={s.empty}>No prescriptions recorded</p>}
            </div>

            {/* Appointments — read only for patient */}
            <div style={{ ...s.section, gridColumn: '1 / -1' }}>
              <div style={s.sectionHeader}>
                <h3 style={s.sectionTitle}>Appointments</h3>
                <span style={s.docOnly}>Added by doctor</span>
              </div>
              {folder.appointments?.length > 0
                ? folder.appointments.map(a => (
                  <div key={a.id} style={s.item}>
                    <strong>Dr. {a.doctor_name}</strong>
                    <span style={s.meta}>{a.specialty} · {new Date(a.appointment_date).toLocaleString()}</span>
                    {a.notes && <p style={s.note}>{a.notes}</p>}
                  </div>
                ))
                : <p style={s.empty}>No appointments recorded</p>}
            </div>

          </div>
        )}

        {/* ── ACCESS ─────────────────────────────────────── */}
        {activeTab === 'access' && (
          <div>
            <h3 style={s.sectionTitle}>Access Requests</h3>
            {requests.length === 0
              ? <p style={s.empty}>No access requests yet.</p>
              : requests.map(r => (
                <div key={r.id} style={s.card}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '6px' }}>
                    <strong>{r.doctor_name}</strong>
                    <span style={{ ...s.badge, ...statusColor(r.status) }}>{r.status}</span>
                  </div>
                  <p style={s.meta}>Requested: {new Date(r.created_at).toLocaleString()}</p>
                  {r.expires_at && <p style={s.meta}>Expires: {new Date(r.expires_at).toLocaleString()}</p>}
                  {r.status === 'pending' && (
                    <div style={{ display: 'flex', gap: '10px', marginTop: '12px' }}>
                      <button style={s.saveBtn} onClick={() => handleApprove(r.id)}>Approve (1 hour)</button>
                      <button style={s.cancelBtn} onClick={() => handleDeny(r.id)}>Deny</button>
                    </div>
                  )}
                  {r.status === 'approved' && (
                    <button style={{ ...s.cancelBtn, marginTop: '10px' }} onClick={() => handleRevoke(r.id)}>
                      Revoke access
                    </button>
                  )}
                </div>
              ))
            }
          </div>
        )}

        {/* ── LOG ────────────────────────────────────────── */}
        {activeTab === 'log' && (
          <div>
            <h3 style={s.sectionTitle}>Access Log</h3>
            {log.length === 0
              ? <p style={s.empty}>No access events yet.</p>
              : log.map(e => (
                <div key={e.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 16px', background: '#fff', borderRadius: '8px', marginBottom: '8px', boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}>
                  <span style={{ fontWeight: 600, textTransform: 'capitalize', color: '#1e293b' }}>{e.action.replace(/_/g, ' ')}</span>
                  <span style={s.meta}>{e.doctor_name} · {new Date(e.created_at).toLocaleString()}</span>
                </div>
              ))
            }
          </div>
        )}

        {/* ── SETTINGS ───────────────────────────────────── */}
        {activeTab === 'settings' && (
          <div style={{ ...s.section, maxWidth: '500px' }}>
            <h3 style={s.sectionTitle}>Emergency Access</h3>
            <p style={{ color: '#64748b', fontSize: '0.9rem', lineHeight: 1.6, marginBottom: '1.5rem' }}>
              When enabled, any verified doctor can access your folder immediately in an emergency
              without sending a request. Every emergency access is logged.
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

// ── Small components ───────────────────────────────────────────────────

function SimpleHeader({ logout }) {
  return (
    <div style={s.header}>
      <span style={s.logo}>Arkimed</span>
      <button style={s.logoutBtn} onClick={logout}>Logout</button>
    </div>
  );
}

function Field({ label, children }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
      <label style={{ fontSize: '0.85rem', fontWeight: 600, color: '#374151' }}>{label}</label>
      {children}
    </div>
  );
}

// ── Color helpers ──────────────────────────────────────────────────────

const severityColor = (s) => ({
  mild:     { background: '#dcfce7', color: '#166534' },
  moderate: { background: '#fef3c7', color: '#92400e' },
  severe:   { background: '#fee2e2', color: '#991b1b' },
}[s] || {});

const statusColor = (status) => ({
  pending:  { background: '#fef3c7', color: '#92400e' },
  approved: { background: '#dcfce7', color: '#166534' },
  denied:   { background: '#fee2e2', color: '#991b1b' },
  revoked:  { background: '#fee2e2', color: '#991b1b' },
  expired:  { background: '#f1f5f9', color: '#64748b' },
  closed:   { background: '#f1f5f9', color: '#64748b' },
}[status] || {});

// ── Styles ─────────────────────────────────────────────────────────────

const s = {
  page:          { minHeight: '100vh', background: '#f1f5f9', fontFamily: 'sans-serif' },
  center:        { display: 'flex', alignItems: 'center', justifyContent: 'center', height: '80vh', color: '#64748b' },
  header:        { background: '#fff', borderBottom: '1px solid #e2e8f0', padding: '1rem 2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
  logo:          { fontSize: '1.4rem', fontWeight: 700, color: '#1a56db' },
  pid:           { fontSize: '0.85rem', background: '#eff6ff', color: '#1a56db', padding: '3px 10px', borderRadius: '20px', fontWeight: 600 },
  logoutBtn:     { padding: '6px 14px', border: '1px solid #e2e8f0', borderRadius: '8px', background: '#fff', cursor: 'pointer', color: '#64748b' },
  banner:        { background: '#eff6ff', borderBottom: '1px solid #bfdbfe', padding: '12px 2rem', display: 'flex', alignItems: 'center', gap: '12px', color: '#1e40af' },
  bannerBtn:     { marginLeft: 'auto', padding: '4px 14px', background: '#1a56db', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer' },
  tabs:          { background: '#fff', borderBottom: '1px solid #e2e8f0', padding: '0 2rem', display: 'flex', gap: '4px' },
  tab:           { padding: '14px 20px', border: 'none', background: 'none', cursor: 'pointer', color: '#64748b', fontWeight: 500, borderBottom: '2px solid transparent' },
  tabOn:         { color: '#1a56db', borderBottom: '2px solid #1a56db' },
  content:       { padding: '2rem', maxWidth: '960px', margin: '0 auto' },
  grid:          { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' },
  section:       { background: '#fff', borderRadius: '12px', padding: '1.5rem', boxShadow: '0 1px 4px rgba(0,0,0,0.06)' },
  sectionHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' },
  sectionTitle:  { margin: 0, fontSize: '1rem', fontWeight: 700, color: '#1e293b' },
  table:         { width: '100%', borderCollapse: 'collapse' },
  tdL:           { padding: '6px 0', color: '#64748b', fontSize: '0.875rem', width: '45%' },
  tdV:           { padding: '6px 0', fontWeight: 500, color: '#1e293b' },
  item:          { padding: '10px 0', borderBottom: '1px solid #f1f5f9', display: 'flex', flexDirection: 'column', gap: '3px' },
  card:          { background: '#fff', borderRadius: '12px', padding: '1.25rem', marginBottom: '12px', boxShadow: '0 1px 4px rgba(0,0,0,0.06)' },
  note:          { margin: '4px 0 0', color: '#64748b', fontSize: '0.875rem' },
  badge:         { display: 'inline-block', padding: '2px 8px', borderRadius: '20px', fontSize: '0.75rem', fontWeight: 600 },
  meta:          { color: '#64748b', fontSize: '0.8rem' },
  empty:         { color: '#94a3b8', fontStyle: 'italic', fontSize: '0.9rem', margin: '8px 0 0' },
  docOnly:       { fontSize: '0.75rem', color: '#94a3b8', fontStyle: 'italic' },
  inlineForm:    { background: '#f8fafc', borderRadius: '10px', padding: '14px', marginBottom: '14px', display: 'flex', flexDirection: 'column', gap: '8px' },

  // Buttons
  editBtn:       { padding: '5px 14px', background: '#eff6ff', color: '#1a56db', border: '1px solid #bfdbfe', borderRadius: '8px', cursor: 'pointer', fontSize: '0.85rem', fontWeight: 600 },
  addBtn:        { padding: '5px 14px', background: '#eff6ff', color: '#1a56db', border: '1px solid #bfdbfe', borderRadius: '8px', cursor: 'pointer', fontSize: '0.85rem', fontWeight: 600 },
  saveBtn:       { padding: '7px 16px', background: '#1a56db', color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 600, fontSize: '0.875rem' },
  cancelBtn:     { padding: '7px 16px', background: '#fff', color: '#64748b', border: '1px solid #e2e8f0', borderRadius: '8px', cursor: 'pointer', fontSize: '0.875rem' },
  deleteBtn:     { background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', fontSize: '1.2rem', padding: '0 4px', lineHeight: 1 },
  primaryBtn:    { marginTop: '8px', padding: '12px', background: '#1a56db', color: '#fff', border: 'none', borderRadius: '8px', fontSize: '1rem', fontWeight: 600, cursor: 'pointer' },

  // Setup form
  setupWrap:     { display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '80vh', padding: '2rem' },
  setupCard:     { background: '#fff', borderRadius: '16px', padding: '2.5rem', width: '100%', maxWidth: '520px', boxShadow: '0 4px 24px rgba(0,0,0,0.08)' },
  setupTitle:    { margin: '0 0 8px', fontSize: '1.3rem', fontWeight: 700, color: '#1e293b' },
  setupDesc:     { color: '#64748b', fontSize: '0.9rem', marginBottom: '2rem', lineHeight: 1.6 },
  form:          { display: 'flex', flexDirection: 'column', gap: '12px' },
  row2:          { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' },
  input:         { padding: '10px 12px', borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '0.95rem', outline: 'none', width: '100%', boxSizing: 'border-box' },
  error:         { color: '#dc2626', fontSize: '0.875rem' },
};
