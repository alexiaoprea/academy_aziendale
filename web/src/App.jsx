import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './AuthContext.jsx';
import LoginPage from './pages/LoginPage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';

function homePerRuolo(ruolo) {
  return ruolo === 'Referente Academy' ? '/referente/statistiche' : '/dipendente/assegnazioni';
}

function SoloOspiti({ children }) {
  const { utente, caricamento } = useAuth();
  if (caricamento) return <div className="auth-shell">Verifica sessione...</div>;
  if (utente) return <Navigate to={homePerRuolo(utente.ruolo)} replace />;
  return children;
}

function AreaTemporanea() {
  const { utente, logout } = useAuth();
  if (!utente) return <Navigate to="/login" replace />;

  return (
    <div className="auth-shell">
      <div className="auth-card">
        <div className="auth-brand">
          <div className="auth-brand-title">Academy Aziendale</div>
          <div className="auth-brand-sub">Sessione attiva</div>
        </div>
        <h1 className="auth-title">
          Ciao, {utente.nome} {utente.cognome}
        </h1>
        <button type="button" className="btn btn-secondary" onClick={logout}>
          Esci
        </button>
      </div>
    </div>
  );
}

export default function App() {
  const { utente, caricamento } = useAuth();

  if (caricamento) {
    return <div className="auth-shell">Caricamento sessione...</div>;
  }

  return (
    <Routes>
      <Route
        path="/login"
        element={
          <SoloOspiti>
            <LoginPage />
          </SoloOspiti>
        }
      />
      <Route
        path="/register"
        element={
          <SoloOspiti>
            <RegisterPage />
          </SoloOspiti>
        }
      />

      <Route path="/dipendente/*" element={<AreaTemporanea />} />
      <Route path="/referente/*" element={<AreaTemporanea />} />

      <Route
        path="*"
        element={<Navigate to={utente ? homePerRuolo(utente.ruolo) : '/login'} replace />}
      />
    </Routes>
  );
}
