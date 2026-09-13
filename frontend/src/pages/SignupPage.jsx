import { useState } from 'react';
import { signup } from '../api/auth';

function SignupPage({ onSwitchToLogin }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    try {
      await signup(email, password);
      setSuccess(true);
    } catch (err) {
      setError(err.message);
    }
  }

  if (success) {
    return (
      <div className="auth-wrapper">
        <div className="auth-card">
          <h2>Account created</h2>
          <p style={{ color: 'var(--color-text-muted)', marginBottom: 20 }}>You can now sign in.</p>
          <button className="auth-button" onClick={onSwitchToLogin}>Go to sign in</button>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-wrapper">
      <form className="auth-card" onSubmit={handleSubmit}>
        <div className="sidebar-logo" style={{ marginBottom: 24 }}>Member<span>Insight</span></div>
        <h2 style={{ fontSize: 18, marginBottom: 4 }}>Create account</h2>
        <p style={{ fontSize: 13, color: 'var(--color-text-muted)', marginBottom: 20 }}>Officers only — check with your team lead</p>
        {error && <div className="auth-error">{error}</div>}
        <label className="auth-label">Email</label>
        <input className="auth-input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <label className="auth-label">Password <span style={{ color: 'var(--color-text-muted)', fontWeight: 400 }}>(min 8 characters)</span></label>
        <input className="auth-input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} />
        <button className="auth-button" type="submit">Sign up</button>
        <p className="auth-switch">Already have an account? <span onClick={onSwitchToLogin}>Sign in</span></p>
      </form>
    </div>
  );
}

export default SignupPage;