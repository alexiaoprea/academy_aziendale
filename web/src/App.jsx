import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './AuthContext.jsx';
import Layout from './components/Layout.jsx';
import LoginPage from './pages/LoginPage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import CatalogoPage from './pages/CatalogoPage.jsx';
import DipendenteAssegnazioniPage from './pages/DipendenteAssegnazioniPage.jsx';
import ReferenteAssegnazioniPage from './pages/ReferenteAssegnazioniPage.jsx';
import StatistichePage from './pages/StatistichePage.jsx';

function homePerRuolo(ruolo) {
  return ruolo === 'Referente Academy' ? '/referente/statistiche' : '/dipendente/assegnazioni';
}

function SoloOspiti({ children }) {
  const { utente, caricamento } = useAuth();
  if (caricamento) return <div className="auth-shell">Verifica sessione...</div>;
  if (utente) return <Navigate to={homePerRuolo(utente.ruolo)} replace />;
  return children;
}

function RichiediRuolo({ ruolo }) {
  const { utente, caricamento } = useAuth();
  if (caricamento) return <div className="auth-shell">Caricamento...</div>;
  if (!utente) return <Navigate to="/login" replace />;
  if (ruolo && utente.ruolo !== ruolo) return <Navigate to={homePerRuolo(utente.ruolo)} replace />;
  return <Layout />;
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

      <Route element={<RichiediRuolo ruolo="Dipendente" />}>
        <Route path="/dipendente/assegnazioni" element={<DipendenteAssegnazioniPage />} />
        <Route path="/dipendente/catalogo" element={<CatalogoPage />} />
      </Route>

      <Route element={<RichiediRuolo ruolo="Referente Academy" />}>
        <Route path="/referente/statistiche" element={<StatistichePage />} />
        <Route path="/referente/assegnazioni" element={<ReferenteAssegnazioniPage />} />
        <Route path="/referente/catalogo" element={<CatalogoPage />} />
      </Route>

      <Route
        path="*"
        element={<Navigate to={utente ? homePerRuolo(utente.ruolo) : '/login'} replace />}
      />
    </Routes>
  );
}
