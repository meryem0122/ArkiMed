import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm]     = useState({ email: '', password: '', role: 'patient' });
  const [error, setError]   = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await register(form);
      // After register, redirect to login with a message
      navigate('/login', {
        state: {
          message: form.role === 'doctor'
            ? 'Account created. Please wait for admin verification before logging in.'
            : 'Account created. You can now log in.'
        }
      });
    } catch (err) {
      setError(err.response?.data?.error || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <h1 style={styles.logo}>Arkimed</h1>
        <p style={styles.subtitle}>Create your account</p>

        {/* Role selector */}
        <div style={styles.roleRow}>
          {['patient', 'doctor'].map(r => (
            <button
              key={r}
              type="button"
              style={{
                ...styles.roleBtn,
                ...(form.role === r ? styles.roleBtnActive : {})
              }}
              onClick={() => setForm({ ...form, role: r })}
            >
              {r === 'patient' ? '🧑 Patient' : '🩺 Doctor'}
            </button>
          ))}
        </div>

        {form.role === 'doctor' && (
          <div style={styles.notice}>
            Doctor accounts require admin verification before you can log in.
          </div>
        )}

        <form onSubmit={handleSubmit} style={styles.form}>
          <label style={styles.label}>Email</label>
          <input
            style={styles.input}
            type="email"
            value={form.email}
            onChange={e => setForm({ ...form, email: e.target.value })}
            placeholder="you@example.com"
            required
          />

          <label style={styles.label}>Password</label>
          <input
            style={styles.input}
            type="password"
            value={form.password}
            onChange={e => setForm({ ...form, password: e.target.value })}
            placeholder="At least 8 characters"
            minLength={8}
            required
          />

          {error && <p style={styles.error}>{error}</p>}

          <button style={styles.button} type="submit" disabled={loading}>
            {loading ? 'Creating account...' : 'Create account'}
          </button>
        </form>

        <p style={styles.footer}>
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </div>
    </div>
  );
}

const styles = {
  container: {
    minHeight: '100vh', display: 'flex',
    alignItems: 'center', justifyContent: 'center',
    background: '#f1f5f9',
  },
  card: {
    background: '#fff', borderRadius: '12px',
    padding: '2.5rem', width: '100%', maxWidth: '400px',
    boxShadow: '0 4px 24px rgba(0,0,0,0.08)',
  },
  logo: {
    margin: '0 0 4px', color: '#1a56db',
    fontSize: '1.8rem', fontWeight: 700, textAlign: 'center',
  },
  subtitle: {
    margin: '0 0 1.5rem', color: '#64748b',
    textAlign: 'center', fontSize: '0.95rem',
  },
  roleRow: { display: 'flex', gap: '12px', marginBottom: '1rem' },
  roleBtn: {
    flex: 1, padding: '10px', borderRadius: '8px',
    border: '2px solid #e2e8f0', background: '#fff',
    cursor: 'pointer', fontSize: '0.95rem', fontWeight: 500,
    color: '#64748b',
  },
  roleBtnActive: {
    border: '2px solid #1a56db',
    background: '#eff6ff', color: '#1a56db',
  },
  notice: {
    background: '#fef3c7', border: '1px solid #f59e0b',
    borderRadius: '8px', padding: '10px 12px',
    fontSize: '0.85rem', color: '#92400e',
    marginBottom: '1rem',
  },
  form:  { display: 'flex', flexDirection: 'column', gap: '4px' },
  label: { fontSize: '0.85rem', fontWeight: 600, color: '#374151', marginTop: '12px' },
  input: {
    padding: '10px 12px', borderRadius: '8px',
    border: '1px solid #e2e8f0', fontSize: '0.95rem',
    outline: 'none', marginTop: '4px',
  },
  button: {
    marginTop: '20px', padding: '11px',
    background: '#1a56db', color: '#fff',
    border: 'none', borderRadius: '8px',
    fontSize: '1rem', fontWeight: 600, cursor: 'pointer',
  },
  error:  { color: '#dc2626', fontSize: '0.875rem', margin: '8px 0 0' },
  footer: { textAlign: 'center', marginTop: '1.5rem', color: '#64748b', fontSize: '0.9rem' },
};
