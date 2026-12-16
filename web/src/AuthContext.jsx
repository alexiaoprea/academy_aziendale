import { createContext, useContext, useEffect, useState } from 'react';
import { apiFetch, getToken, setToken } from './api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [utente, setUtente] = useState(null);
  const [caricamento, setCaricamento] = useState(() => Boolean(getToken()));

  useEffect(() => {
    if (!getToken()) return;
    apiFetch('/api/utenti/me')
      .then((u) => setUtente(u))
      .catch(() => {
        setToken(null);
        setUtente(null);
      })
      .finally(() => setCaricamento(false));
  }, []);

  async function login(email, password) {
    const res = await apiFetch('/api/utenti/login', {
      method: 'POST',
      body: { email, password },
    });
    setToken(res.token);
    setUtente(res.utente);
    return res.utente;
  }

  async function register(dati) {
    await apiFetch('/api/utenti/register', {
      method: 'POST',
      body: dati,
    });
    return login(dati.email, dati.password);
  }

  async function logout() {
    try {
      await apiFetch('/api/utenti/logout', { method: 'POST' });
    } catch {
      // Anche in caso di token scaduto puliamo la sessione locale
    }
    setToken(null);
    setUtente(null);
  }

  return (
    <AuthContext.Provider value={{ utente, caricamento, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth deve essere usato dentro AuthProvider');
  }
  return ctx;
}
