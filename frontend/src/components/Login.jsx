import { useState } from 'react';
import { motion } from 'framer-motion';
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
      <motion.form
        className="login-card glass"
        onSubmit={submit}
        initial={{ opacity: 0, y: 24, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: 'spring', stiffness: 260, damping: 22 }}
      >
        <motion.div
          className="logo-lg"
          initial={{ rotate: -12, scale: 0.8 }}
          animate={{ rotate: 0, scale: 1 }}
          transition={{ type: 'spring', stiffness: 200, damping: 14, delay: 0.1 }}
        >
          <Icon.Logo size={30} />
        </motion.div>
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
      </motion.form>
    </div>
  );
}
