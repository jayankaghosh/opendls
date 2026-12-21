import { useState } from 'react';
import { api } from '../api.js';
import { Icon } from '../icons.jsx';

export default function Login({ onSuccess }) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    if (!password || busy) return;
    setBusy(true);
    setError('');
    try {
      await api.login(password);
      onSuccess();
    } catch (err) {
      setError(err.message || 'Login failed');
      setBusy(false);
    }
  }

  return (
    <div className="login-wrap">
      <form className="login-card glass pop-in" onSubmit={submit}>
        <div className="logo-lg">
          <Icon.Logo size={30} />
        </div>
        <h1>OpenDLS</h1>
        <p>Your home media, on every screen.</p>
        <div className="field">
          <input
            type="password"
            placeholder="Enter password"
            value={password}
            autoFocus
            onChange={(e) => setPassword(e.target.value)}
          />
          <button className="btn" type="submit" disabled={busy}>
            {busy ? '…' : 'Unlock'}
          </button>
        </div>
        <div className="error-text">{error}</div>
      </form>
    </div>
  );
}
