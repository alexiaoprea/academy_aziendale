import { NavLink, useLocation, useOutlet } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { useAuth } from '../AuthContext.jsx';
import { useConfirm } from '../ConfirmContext.jsx';
import { IconBook, IconChart, IconClipboard, IconLogOut } from './Icons.jsx';

export default function Layout() {
  const { utente, logout } = useAuth();
  const conferma = useConfirm();
  const location = useLocation();
  const outlet = useOutlet();
  const isReferente = utente?.ruolo === 'Referente Academy';
  const iniziali = `${utente?.nome?.[0] ?? ''}${utente?.cognome?.[0] ?? ''}`.toUpperCase();

  const vociMenu = isReferente
    ? [
        { to: '/referente/statistiche', label: 'Statistiche', Icon: IconChart },
        { to: '/referente/assegnazioni', label: 'Assegnazioni', Icon: IconClipboard },
        { to: '/referente/catalogo', label: 'Catalogo corsi', Icon: IconBook },
      ]
    : [
        { to: '/dipendente/assegnazioni', label: 'I miei corsi', Icon: IconClipboard },
        { to: '/dipendente/catalogo', label: 'Catalogo corsi', Icon: IconBook },
      ];

  const voceAttiva = vociMenu.find((v) => location.pathname.startsWith(v.to));

  async function handleLogout() {
    const ok = await conferma({
      titolo: 'Conferma logout',
      messaggio: 'Sei sicuro di voler procedere? Verrai disconnesso dalla tua sessione attuale.',
      testoConferma: 'Esci',
    });
    if (ok) {
      await logout();
    }
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div>
          <div className="sidebar-brand">
            <div className="sidebar-brand-title">Academy Aziendale</div>
            <div className="sidebar-brand-sub">Percorsi formativi interni</div>
          </div>

          <div className="nav-section-label">Area {isReferente ? 'Referente' : 'Dipendente'}</div>
          <nav className="nav-list">
            {vociMenu.map(({ to, label, Icon }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
              >
                <Icon size={16} />
                <span>{label}</span>
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="sidebar-footer">
          <div className="user-box">
            <div className="avatar">{iniziali}</div>
            <div>
              <div className="user-name">
                {utente?.nome} {utente?.cognome}
              </div>
              <div className="user-role">{utente?.ruolo}</div>
            </div>
          </div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={handleLogout}>
            <IconLogOut size={14} />
            <span>Esci</span>
          </button>
        </div>
      </aside>

      <div className="inset-wrap">
        <div className="inset-panel">
          <header className="topbar-header">
            <div className="breadcrumb">
              <span>Academy Aziendale</span>
              <span>/</span>
              <span className="breadcrumb-current">{voceAttiva?.label ?? 'Dashboard'}</span>
            </div>
            <span className="badge badge-outline">{utente?.ruolo}</span>
          </header>

          <main className="main-area">
            <AnimatePresence mode="wait">
              <motion.div
                key={location.pathname}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
              >
                {outlet}
              </motion.div>
            </AnimatePresence>
          </main>
        </div>
      </div>
    </div>
  );
}
