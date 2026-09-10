import { useState } from 'react';
import { login } from '../api/auth';
import { useAuth } from '../context/AuthContext';

function LoginPage({ onSwitchToSignup }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const { saveToken } = useAuth();

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    try {
      const data = await login(email, password);
      saveToken(data.access_token);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="auth-wrapper">
      <form className="auth-card" onSubmit={handleSubmit}>
        <div className="sidebar-logo" style={{ marginBottom: 24 }}>Member<span>Insight</span></div>
        <h2 style={{ fontSize: 18, marginBottom: 4 }}>Officer sign in</h2>
        <p style={{ fontSize: 13, color: 'var(--color-text-muted)', marginBottom: 20 }}>IEEE ESSTHS officers only</p>
        {error && <div className="auth-error">{error}</div>}
        <label className="auth-label">Email</label>
        <input className="auth-input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <label className="auth-label">Password</label>
        <input className="auth-input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        <button className="auth-button" type="submit">Sign in</button>
        <p className="auth-switch">Don't have an account? <span onClick={onSwitchToSignup}>Sign up</span></p>
      </form>
    </div>
  );
}

export default LoginPage;