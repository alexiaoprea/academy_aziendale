import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { useAuth } from '../AuthContext.jsx';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errore, setErrore] = useState('');
  const [invio, setInvio] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setErrore('');
    setInvio(true);
    try {
      const utente = await login(email, password);
      navigate(utente.ruolo === 'Referente Academy' ? '/referente/statistiche' : '/dipendente/assegnazioni');
    } catch (err) {
      setErrore(err.message);
    } finally {
      setInvio(false);
    }
  }

  return (
    <div className="auth-shell">
      <motion.div
        className="auth-card"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="auth-brand">
          <div>
            <div className="auth-brand-title">Academy Aziendale</div>
            <div className="auth-brand-sub">Gestione percorsi formativi interni</div>
          </div>
        </div>

        <h1 className="auth-title">Accedi</h1>
        <p className="auth-subtitle">Inserisci le credenziali aziendali per continuare.</p>

        {errore && <div className="alert alert-error">{errore}</div>}

        <form className="form-stack" onSubmit={handleSubmit}>
          <div className="field">
            <label htmlFor="email">Email</label>
            <input
              id="email"
              type="email"
              className="input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nome.cognome@azienda.example"
              required
            />
          </div>

          <div className="field">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              className="input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
            />
          </div>

          <button type="submit" className="btn btn-primary" disabled={invio}>
            {invio ? 'Accesso in corso...' : 'Accedi'}
          </button>
        </form>

        <p style={{ marginTop: '1rem', fontSize: '0.85rem', color: 'var(--muted)' }}>
          Sei un nuovo dipendente? <Link to="/register">Registrati qui</Link>
        </p>
      </motion.div>
    </div>
  );
}
