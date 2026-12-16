import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { useAuth } from '../AuthContext.jsx';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [nome, setNome] = useState('');
  const [cognome, setCognome] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errore, setErrore] = useState('');
  const [invio, setInvio] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setErrore('');
    setInvio(true);
    try {
      await register({ nome, cognome, email, password });
      navigate('/dipendente/assegnazioni');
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
            <div className="auth-brand-sub">Registrazione nuovo dipendente</div>
          </div>
        </div>

        <h1 className="auth-title">Crea account</h1>
        <p className="auth-subtitle">I nuovi account vengono registrati con ruolo Dipendente.</p>

        {errore && <div className="alert alert-error">{errore}</div>}

        <form className="form-stack" onSubmit={handleSubmit}>
          <div className="form-grid-2">
            <div className="field">
              <label htmlFor="nome">Nome</label>
              <input
                id="nome"
                className="input"
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="cognome">Cognome</label>
              <input
                id="cognome"
                className="input"
                value={cognome}
                onChange={(e) => setCognome(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="field">
            <label htmlFor="email">Email aziendale</label>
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
            <label htmlFor="password">Password (minimo 8 caratteri)</label>
            <input
              id="password"
              type="password"
              className="input"
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <button type="submit" className="btn btn-primary" disabled={invio}>
            {invio ? 'Registrazione...' : 'Registrati e accedi'}
          </button>
        </form>

        <p style={{ marginTop: '1rem', fontSize: '0.85rem', color: 'var(--muted)' }}>
          Hai già un account? <Link to="/login">Torna al login</Link>
        </p>
      </motion.div>
    </div>
  );
}
