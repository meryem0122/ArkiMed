import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { createDoctorProfile, getMyDoctorProfile, sendAccessRequest, closeSession } from '../services/doctorService.js';
import { getFolder, addDiagnosis, addPrescription, addAppointment } from '../services/patientService.js';

export default function DoctorDashboard() {
  const { logout } = useAuth();

  const [profile, setProfile]           = useState(null);
  const [needsProfile, setNeedsProfile] = useState(false);
  const [loadingProfile, setLoadingProfile] = useState(true);

  // Setup form
  const [setupForm, setSetupForm]   = useState({ first_name: '', last_name: '', specialty: '', license_number: '', phone: '', hospital: '' });
  const [setupError, setSetupError] = useState('');
  const [setupLoading, setSetupLoading] = useState(false);

  // Patient lookup & access
  const [patientId, setPatientId]         = useState('');
  const [activeRequest, setActiveRequest] = useState(null);
  const [folder, setFolder]               = useState(null);
  const [activeTab, setActiveTab]         = useState('vitals');
  const [status, setStatus]               = useState('');
  const [error, setError]                 = useState('');
  const [loading, setLoading]             = useState(false);

  // Add forms
  const [showDiagForm, setShowDiagForm]       = useState(false);
  const [showPrescForm, setShowPrescForm]     = useState(false);
  const [showApptForm, setShowApptForm]       = useState(false);
  const [diagForm, setDiagForm]               = useState({ condition_name: '', notes: '', diagnosed_at: '' });
  const [prescForm, setPrescForm]             = useState({ medication: '', dosage: '', duration: '' });
  const [apptForm, setApptForm]               = useState({ specialty: '', appointment_date: '', notes: '' });
  const [formLoading, setFormLoading]         = useState(false);

  useEffect(() => { loadProfile(); }, []);

  const loadProfile = async () => {
    setLoadingProfile(true);
    try {
      const res = await getMyDoctorProfile();
      setProfile(res.data);
      setNeedsProfile(false);
    } catch (err) {
      if (err.response?.status === 404) setNeedsProfile(true);
    } finally {
      setLoadingProfile(false);
    }
  };

  // ── Profile setup ─────────────────────────────────────────────────
  const handleSetupSubmit = async (e) => {
    e.preventDefault();
    setSetupError('');
    setSetupLoading(true);
    try {
      await createDoctorProfile(setupForm);
      await loadProfile();
    } catch (err) {
      setSetupError(err.response?.data?.error || 'Failed to create profile');
    } finally {
      setSetupLoading(false);
    }
  };

  // ── Patient access ────────────────────────────────────────────────
  const handleRequestAccess = async () => {
    setError(''); setStatus('');
    setLoading(true);
    try {
      const res = await sendAccessRequest(patientId);
      setActiveRequest(res.data.request);
      setStatus(res.data.message);
      // If emergency access was auto-approved, load folder immediately
      if (res.data.request?.status === 'approved') {
        const folderRes = await getFolder(patientId);
        setFolder(folderRes.data);
      }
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
      setStatus(""); // clear pending banner once folder loads
    } catch (err) {
      setError(err.response?.data?.error || 'Cannot access folder — check that access is still active');
    } finally {
      setLoading(false);
    }
  };

  const handleCloseSession = async () => {
    if (!activeRequest) return;
    try {
      await closeSession(activeRequest.id);
      setFolder(null);
      setActiveRequest(null);
      setPatientId('');
      setStatus('Session closed.');
    } catch (err) {
      setError('Failed to close session');
    }
  };

  // ── Add clinical data ─────────────────────────────────────────────
  const handleAddDiagnosis = async (e) => {
    e.preventDefault();
    setFormLoading(true);
    try {
      await addDiagnosis(patientId, {
        ...diagForm,
        diagnosed_by: `Dr. ${profile.first_name} ${profile.last_name}`,
        diagnosed_at: diagForm.diagnosed_at || new Date().toISOString().split('T')[0]
      });
      setDiagForm({ condition_name: '', notes: '', diagnosed_at: '' });
      setShowDiagForm(false);
      const res = await getFolder(patientId);
      setFolder(res.data);
      setStatus(""); // clear pending banner once folder loads
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to add diagnosis');
    } finally {
      setFormLoading(false);
    }
  };

  const handleAddPrescription = async (e) => {
    e.preventDefault();
    setFormLoading(true);
    try {
      await addPrescription(patientId, {
        ...prescForm,
        prescribed_by: `Dr. ${profile.first_name} ${profile.last_name}`,
      });
      setPrescForm({ medication: '', dosage: '', duration: '' });
      setShowPrescForm(false);
      const res = await getFolder(patientId);
      setFolder(res.data);
      setStatus(""); // clear pending banner once folder loads
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to add prescription');
    } finally {
      setFormLoading(false);
    }
  };

  const handleAddAppointment = async (e) => {
    e.preventDefault();
    setFormLoading(true);
    try {
      await addAppointment(patientId, {
        ...apptForm,
        doctor_name: `${profile.first_name} ${profile.last_name}`,
        specialty: apptForm.specialty || profile.specialty,
      });
      setApptForm({ specialty: '', appointment_date: '', notes: '' });
      setShowApptForm(false);
      const res = await getFolder(patientId);
      setFolder(res.data);
      setStatus(""); // clear pending banner once folder loads
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to add appointment');
    } finally {
      setFormLoading(false);
    }
  };

  // ── Loading ───────────────────────────────────────────────────────
  if (loadingProfile) return (
    <div style={s.page}>
      <SimpleHeader logout={logout} />
      <div style={s.center}>Loading...</div>
    </div>
  );

  // ── Profile setup ─────────────────────────────────────────────────
  if (needsProfile) return (
    <div style={s.page}>
      <SimpleHeader logout={logout} />
      <div style={s.setupWrap}>
        <div style={s.setupCard}>
          <h2 style={s.setupTitle}>Complete your doctor profile</h2>
          <p style={s.setupDesc}>
            Fill in your professional details. This information will be visible to patients when you request access to their folder.
          </p>
          <form onSubmit={handleSetupSubmit} style={s.form}>
            <div style={s.row2}>
              <Field label="First name">
                <input style={s.input} required placeholder="Youssef"
                  value={setupForm.first_name}
                  onChange={e => setSetupForm({ ...setupForm, first_name: e.target.value })} />
              </Field>
              <Field label="Last name">
                <input style={s.input} required placeholder="Benali"
                  value={setupForm.last_name}
                  onChange={e => setSetupForm({ ...setupForm, last_name: e.target.value })} />
              </Field>
            </div>
            <div style={s.row2}>
              <Field label="Specialty">
                <input style={s.input} required placeholder="Cardiology"
                  value={setupForm.specialty}
                  onChange={e => setSetupForm({ ...setupForm, specialty: e.target.value })} />
              </Field>
              <Field label="License number">
                <input style={s.input} required placeholder="MAR-2020-00123"
                  value={setupForm.license_number}
                  onChange={e => setSetupForm({ ...setupForm, license_number: e.target.value })} />
              </Field>
            </div>
            <div style={s.row2}>
              <Field label="Hospital / Clinic">
                <input style={s.input} placeholder="CHU Ibn Sina"
                  value={setupForm.hospital}
                  onChange={e => setSetupForm({ ...setupForm, hospital: e.target.value })} />
              </Field>
              <Field label="Phone">
                <input style={s.input} placeholder="0600000000"
                  value={setupForm.phone}
                  onChange={e => setSetupForm({ ...setupForm, phone: e.target.value })} />
              </Field>
            </div>
            {setupError && <p style={s.error}>{setupError}</p>}
            <button style={s.primaryBtn} type="submit" disabled={setupLoading}>
              {setupLoading ? 'Saving...' : 'Save profile'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );

  // ── Main dashboard ────────────────────────────────────────────────
  return (
    <div style={s.page}>
      <div style={s.header}>
        <span style={s.logo}>Arkimed</span>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <span style={s.doctorName}>Dr. {profile.first_name} {profile.last_name}</span>
          <span style={s.specialty}>{profile.specialty}</span>
          <button style={s.logoutBtn} onClick={logout}>Logout</button>
        </div>
      </div>

      <div style={s.content}>

        {/* Patient search */}
        <div style={s.searchCard}>
          <h2 style={s.cardTitle}>Patient Lookup</h2>
          <p style={s.cardDesc}>Enter a patient's Arkimed ID to request access to their medical folder.</p>

          <div style={s.searchRow}>
            <input
              style={s.searchInput}
              placeholder="e.g. ARK-2026-00001"
              value={patientId}
              onChange={e => setPatientId(e.target.value.toUpperCase())}
              disabled={!!folder}
            />
            {!folder && (
              <button style={s.requestBtn} onClick={handleRequestAccess}
                disabled={!patientId || loading}>
                {loading ? '...' : 'Request access'}
              </button>
            )}
            {folder && (
              <button style={s.closeBtn} onClick={handleCloseSession}>
                Close session
              </button>
            )}
          </div>

          {status && <p style={s.success}>{status}</p>}
          {error  && <p style={s.error}>{error}</p>}

          {activeRequest?.status === 'approved' && !folder && (
            <div style={s.approvedBanner}>
              ✅ Access approved — you can now open the patient folder.
              <button style={s.loadBtn} onClick={handleLoadFolder}>Open folder</button>
            </div>
          )}

          {activeRequest?.status === 'pending' && !folder && (
            <div style={s.pendingBanner}>
              ⏳ Waiting for patient to approve your request...
              <button style={s.loadBtn} onClick={handleLoadFolder}>Check & open</button>
            </div>
          )}
        </div>

        {/* Patient folder */}
        {folder && (
          <div style={s.folderCard}>
            <div style={s.folderHeader}>
              <div>
                <h2 style={s.folderName}>
                  {folder.profile.first_name} {folder.profile.last_name}
                </h2>
                <span style={s.pid}>{folder.profile.patient_id}</span>
                {folder.profile.date_of_birth && (
                  <span style={s.dob}>
                    DOB: {new Date(folder.profile.date_of_birth).toLocaleDateString()}
                  </span>
                )}
              </div>
            </div>

            {/* Section tabs */}
            <div style={s.tabs}>
              {['vitals','allergies','diagnoses','prescriptions','appointments'].map(t => (
                <button key={t} style={{ ...s.tab, ...(activeTab === t ? s.tabOn : {}) }}
                  onClick={() => setActiveTab(t)}>
                  {t.charAt(0).toUpperCase() + t.slice(1)}
                </button>
              ))}
            </div>

            <div style={s.tabContent}>

              {/* Vitals — read only */}
              {activeTab === 'vitals' && (
                <table style={s.table}><tbody>
                  {[
                    ['Blood type',     folder.folder.vitals?.blood_type],
                    ['Height',         folder.folder.vitals?.height_cm  ? `${folder.folder.vitals.height_cm} cm`  : null],
                    ['Weight',         folder.folder.vitals?.weight_kg  ? `${folder.folder.vitals.weight_kg} kg`  : null],
                    ['Blood pressure', folder.folder.vitals?.blood_pressure],
                  ].map(([l, v]) => (
                    <tr key={l} style={{ borderBottom: '1px solid #f1f5f9' }}>
                      <td style={s.tdL}>{l}</td>
                      <td style={s.tdV}>{v || <span style={{ color: '#94a3b8' }}>—</span>}</td>
                    </tr>
                  ))}
                </tbody></table>
              )}

              {/* Allergies — read only */}
              {activeTab === 'allergies' && (
                folder.folder.allergies?.length > 0
                  ? folder.folder.allergies.map(a => (
                    <div key={a.id} style={s.item}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <strong>{a.allergen}</strong>
                        <span style={{ ...s.badge, ...severityColor(a.severity) }}>{a.severity}</span>
                      </div>
                      {a.notes && <p style={s.note}>{a.notes}</p>}
                    </div>
                  ))
                  : <p style={s.empty}>No allergies on record</p>
              )}

              {/* Diagnoses — doctor can add */}
              {activeTab === 'diagnoses' && (
                <div>
                  <button style={s.addBtn} onClick={() => setShowDiagForm(!showDiagForm)}>
                    {showDiagForm ? 'Cancel' : '+ Add diagnosis'}
                  </button>

                  {showDiagForm && (
                    <form onSubmit={handleAddDiagnosis} style={s.inlineForm}>
                      <Field label="Condition name">
                        <input style={s.input} required placeholder="e.g. Type 2 Diabetes"
                          value={diagForm.condition_name}
                          onChange={e => setDiagForm({ ...diagForm, condition_name: e.target.value })} />
                      </Field>
                      <Field label="Date">
                        <input style={s.input} type="date"
                          value={diagForm.diagnosed_at}
                          onChange={e => setDiagForm({ ...diagForm, diagnosed_at: e.target.value })} />
                      </Field>
                      <Field label="Notes">
                        <textarea style={{ ...s.input, minHeight: '80px', resize: 'vertical' }}
                          placeholder="Clinical notes..."
                          value={diagForm.notes}
                          onChange={e => setDiagForm({ ...diagForm, notes: e.target.value })} />
                      </Field>
                      <button style={s.saveBtn} type="submit" disabled={formLoading}>
                        {formLoading ? 'Saving...' : 'Save diagnosis'}
                      </button>
                    </form>
                  )}

                  {folder.folder.diagnoses?.length > 0
                    ? folder.folder.diagnoses.map(d => (
                      <div key={d.id} style={s.item}>
                        <strong>{d.condition_name}</strong>
                        <span style={s.meta}>{d.diagnosed_by} · {new Date(d.diagnosed_at).toLocaleDateString()}</span>
                        {d.notes && <p style={s.note}>{d.notes}</p>}
                      </div>
                    ))
                    : !showDiagForm && <p style={s.empty}>No diagnoses on record</p>}
                </div>
              )}

              {/* Prescriptions — doctor can add */}
              {activeTab === 'prescriptions' && (
                <div>
                  <button style={s.addBtn} onClick={() => setShowPrescForm(!showPrescForm)}>
                    {showPrescForm ? 'Cancel' : '+ Add prescription'}
                  </button>

                  {showPrescForm && (
                    <form onSubmit={handleAddPrescription} style={s.inlineForm}>
                      <Field label="Medication">
                        <input style={s.input} required placeholder="e.g. Metformin"
                          value={prescForm.medication}
                          onChange={e => setPrescForm({ ...prescForm, medication: e.target.value })} />
                      </Field>
                      <div style={s.row2}>
                        <Field label="Dosage">
                          <input style={s.input} placeholder="e.g. 500mg twice daily"
                            value={prescForm.dosage}
                            onChange={e => setPrescForm({ ...prescForm, dosage: e.target.value })} />
                        </Field>
                        <Field label="Duration">
                          <input style={s.input} placeholder="e.g. 3 months"
                            value={prescForm.duration}
                            onChange={e => setPrescForm({ ...prescForm, duration: e.target.value })} />
                        </Field>
                      </div>
                      <button style={s.saveBtn} type="submit" disabled={formLoading}>
                        {formLoading ? 'Saving...' : 'Save prescription'}
                      </button>
                    </form>
                  )}

                  {folder.folder.prescriptions?.length > 0
                    ? folder.folder.prescriptions.map(p => (
                      <div key={p.id} style={s.item}>
                        <strong>{p.medication}</strong>
                        <span style={s.meta}>{p.dosage} · {p.duration}</span>
                        <span style={s.meta}>{p.prescribed_by}</span>
                      </div>
                    ))
                    : !showPrescForm && <p style={s.empty}>No prescriptions on record</p>}
                </div>
              )}

              {/* Appointments — doctor can add */}
              {activeTab === 'appointments' && (
                <div>
                  <button style={s.addBtn} onClick={() => setShowApptForm(!showApptForm)}>
                    {showApptForm ? 'Cancel' : '+ Add appointment'}
                  </button>

                  {showApptForm && (
                    <form onSubmit={handleAddAppointment} style={s.inlineForm}>
                      <div style={s.row2}>
                        <Field label="Specialty">
                          <input style={s.input} placeholder={profile.specialty}
                            value={apptForm.specialty}
                            onChange={e => setApptForm({ ...apptForm, specialty: e.target.value })} />
                        </Field>
                        <Field label="Date & time">
                          <input style={s.input} type="datetime-local" required
                            value={apptForm.appointment_date}
                            onChange={e => setApptForm({ ...apptForm, appointment_date: e.target.value })} />
                        </Field>
                      </div>
                      <Field label="Notes">
                        <textarea style={{ ...s.input, minHeight: '80px', resize: 'vertical' }}
                          placeholder="Consultation notes..."
                          value={apptForm.notes}
                          onChange={e => setApptForm({ ...apptForm, notes: e.target.value })} />
                      </Field>
                      <button style={s.saveBtn} type="submit" disabled={formLoading}>
                        {formLoading ? 'Saving...' : 'Save appointment'}
                      </button>
                    </form>
                  )}

                  {folder.folder.appointments?.length > 0
                    ? folder.folder.appointments.map(a => (
                      <div key={a.id} style={s.item}>
                        <strong>Dr. {a.doctor_name}</strong>
                        <span style={s.meta}>{a.specialty} · {new Date(a.appointment_date).toLocaleString()}</span>
                        {a.notes && <p style={s.note}>{a.notes}</p>}
                      </div>
                    ))
                    : !showApptForm && <p style={s.empty}>No appointments on record</p>}
                </div>
              )}

            </div>
          </div>
        )}
      </div>
    </div>
  );
}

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

const severityColor = (sev) => ({
  mild:     { background: '#dcfce7', color: '#166534' },
  moderate: { background: '#fef3c7', color: '#92400e' },
  severe:   { background: '#fee2e2', color: '#991b1b' },
}[sev] || {});

const s = {
  page:          { minHeight: '100vh', background: '#f1f5f9', fontFamily: 'sans-serif' },
  center:        { display: 'flex', alignItems: 'center', justifyContent: 'center', height: '80vh', color: '#64748b' },
  header:        { background: '#fff', borderBottom: '1px solid #e2e8f0', padding: '1rem 2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
  logo:          { fontSize: '1.4rem', fontWeight: 700, color: '#1a56db' },
  doctorName:    { fontWeight: 600, color: '#1e293b' },
  specialty:     { background: '#f0fdf4', color: '#16a34a', padding: '3px 10px', borderRadius: '20px', fontSize: '0.8rem', fontWeight: 600 },
  logoutBtn:     { padding: '6px 14px', border: '1px solid #e2e8f0', borderRadius: '8px', background: '#fff', cursor: 'pointer', color: '#64748b' },
  content:       { padding: '2rem', maxWidth: '800px', margin: '0 auto' },

  searchCard:    { background: '#fff', borderRadius: '12px', padding: '1.75rem', boxShadow: '0 1px 4px rgba(0,0,0,0.06)', marginBottom: '1.5rem' },
  cardTitle:     { margin: '0 0 6px', fontSize: '1.1rem', fontWeight: 700, color: '#1e293b' },
  cardDesc:      { color: '#64748b', fontSize: '0.9rem', marginBottom: '1.25rem' },
  searchRow:     { display: 'flex', gap: '10px' },
  searchInput:   { flex: 1, padding: '10px 14px', border: '1px solid #e2e8f0', borderRadius: '8px', fontSize: '0.95rem', fontFamily: 'monospace', letterSpacing: '1px', outline: 'none' },
  requestBtn:    { padding: '10px 20px', background: '#1a56db', color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 600, whiteSpace: 'nowrap' },
  closeBtn:      { padding: '10px 20px', background: '#fff', color: '#dc2626', border: '1px solid #fca5a5', borderRadius: '8px', cursor: 'pointer', fontWeight: 600 },
  success:       { color: '#16a34a', fontSize: '0.875rem', marginTop: '10px' },
  error:         { color: '#dc2626', fontSize: '0.875rem', marginTop: '10px' },
  approvedBanner:{ background: '#f0fdf4', border: '1px solid #86efac', borderRadius: '8px', padding: '12px 16px', marginTop: '14px', display: 'flex', alignItems: 'center', gap: '12px', color: '#166534' },
  pendingBanner: { background: '#fef3c7', border: '1px solid #fcd34d', borderRadius: '8px', padding: '12px 16px', marginTop: '14px', display: 'flex', alignItems: 'center', gap: '12px', color: '#92400e' },
  loadBtn:       { marginLeft: 'auto', padding: '6px 16px', background: '#16a34a', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 600 },

  folderCard:    { background: '#fff', borderRadius: '12px', boxShadow: '0 1px 4px rgba(0,0,0,0.06)', overflow: 'hidden' },
  folderHeader:  { padding: '1.25rem 1.75rem', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
  folderName:    { margin: '0 0 6px', fontSize: '1.1rem', fontWeight: 700, color: '#1e293b' },
  pid:           { fontSize: '0.8rem', background: '#eff6ff', color: '#1a56db', padding: '3px 10px', borderRadius: '20px', fontWeight: 600, marginRight: '8px' },
  dob:           { fontSize: '0.8rem', color: '#64748b' },
  tabs:          { borderBottom: '1px solid #e2e8f0', padding: '0 1.75rem', display: 'flex', gap: '4px' },
  tab:           { padding: '12px 16px', border: 'none', background: 'none', cursor: 'pointer', color: '#64748b', fontWeight: 500, borderBottom: '2px solid transparent', fontSize: '0.9rem' },
  tabOn:         { color: '#1a56db', borderBottom: '2px solid #1a56db' },
  tabContent:    { padding: '1.5rem 1.75rem' },
  table:         { width: '100%', borderCollapse: 'collapse' },
  tdL:           { padding: '10px 0', color: '#64748b', fontSize: '0.875rem', width: '35%' },
  tdV:           { padding: '10px 0', fontWeight: 600, color: '#1e293b' },
  item:          { padding: '12px 0', borderBottom: '1px solid #f1f5f9', display: 'flex', flexDirection: 'column', gap: '3px' },
  note:          { margin: '4px 0 0', color: '#475569', fontSize: '0.875rem' },
  badge:         { display: 'inline-block', padding: '2px 8px', borderRadius: '20px', fontSize: '0.75rem', fontWeight: 600 },
  meta:          { color: '#64748b', fontSize: '0.8rem' },
  empty:         { color: '#94a3b8', fontStyle: 'italic' },
  addBtn:        { marginBottom: '14px', padding: '7px 16px', background: '#eff6ff', color: '#1a56db', border: '1px solid #bfdbfe', borderRadius: '8px', cursor: 'pointer', fontWeight: 600, fontSize: '0.875rem' },
  inlineForm:    { background: '#f8fafc', borderRadius: '10px', padding: '16px', marginBottom: '16px', display: 'flex', flexDirection: 'column', gap: '10px' },
  saveBtn:       { padding: '8px 20px', background: '#1a56db', color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 600, alignSelf: 'flex-start' },

  setupWrap:     { display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '80vh', padding: '2rem' },
  setupCard:     { background: '#fff', borderRadius: '16px', padding: '2.5rem', width: '100%', maxWidth: '560px', boxShadow: '0 4px 24px rgba(0,0,0,0.08)' },
  setupTitle:    { margin: '0 0 8px', fontSize: '1.3rem', fontWeight: 700, color: '#1e293b' },
  setupDesc:     { color: '#64748b', fontSize: '0.9rem', marginBottom: '2rem', lineHeight: 1.6 },
  form:          { display: 'flex', flexDirection: 'column', gap: '12px' },
  row2:          { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' },
  input:         { padding: '10px 12px', borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '0.95rem', outline: 'none', width: '100%', boxSizing: 'border-box' },
  primaryBtn:    { marginTop: '8px', padding: '12px', background: '#1a56db', color: '#fff', border: 'none', borderRadius: '8px', fontSize: '1rem', fontWeight: 600, cursor: 'pointer' },
};
