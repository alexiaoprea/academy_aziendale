import { useEffect, useState } from 'react';
import { apiFetch } from '../api.js';
import { formattaDataIT, oggiISO } from '../date.js';
import { useConfirm } from '../ConfirmContext.jsx';
import BadgeStato from '../components/BadgeStato.jsx';
import BadgeCategoria from '../components/BadgeCategoria.jsx';
import SegmentedTabs from '../components/SegmentedTabs.jsx';
import Sheet from '../components/Sheet.jsx';
import { IconPlus, IconSearch } from '../components/Icons.jsx';

const OPZIONI_STATO = [
  { value: '', label: 'Tutti' },
  { value: 'Assegnato', label: 'Assegnato' },
  { value: 'Completato', label: 'Completato' },
  { value: 'Scaduto', label: 'Scaduto' },
  { value: 'Annullato', label: 'Annullato' },
];

export default function ReferenteAssegnazioniPage() {
  const conferma = useConfirm();
  const [assegnazioni, setAssegnazioni] = useState([]);
  const [dipendenti, setDipendenti] = useState([]);
  const [corsi, setCorsi] = useState([]);
  const [categorie, setCategorie] = useState([]);
  const [caricamento, setCaricamento] = useState(true);
  const [errore, setErrore] = useState('');
  const [messaggio, setMessaggio] = useState('');

  // Filtri
  const [q, setQ] = useState('');
  const [stato, setStato] = useState('');
  const [utenteId, setUtenteId] = useState('');
  const [categoriaId, setCategoriaId] = useState('');
  const [corsoId, setCorsoId] = useState('');

  // Sheet creazione / modifica
  const [modaleAperta, setModaleAperta] = useState(false);
  const [inModifica, setInModifica] = useState(null);
  const [form, setForm] = useState({
    utente_id: '',
    corso_id: '',
    data_assegnazione: oggiISO(),
    data_scadenza: '',
  });
  const [erroreModale, setErroreModale] = useState('');
  const [salvataggio, setSalvataggio] = useState(false);

  async function caricaAssegnazioni() {
    const params = new URLSearchParams();
    if (q.trim()) params.set('q', q.trim());
    if (stato) params.set('stato', stato);
    if (utenteId) params.set('utente_id', utenteId);
    if (categoriaId) params.set('categoria_id', categoriaId);
    if (corsoId) params.set('corso_id', corsoId);
    const qs = params.toString();
    const dati = await apiFetch(`/api/assegnazioni-corsi${qs ? `?${qs}` : ''}`);
    setAssegnazioni(dati);
  }

  useEffect(() => {
    Promise.all([
      apiFetch('/api/utenti/dipendenti').then(setDipendenti),
      apiFetch('/api/corsi').then(setCorsi),
      apiFetch('/api/categorie').then(setCategorie),
      caricaAssegnazioni(),
    ])
      .catch((err) => setErrore(err.message))
      .finally(() => setCaricamento(false));
  }, []);

  useEffect(() => {
    caricaAssegnazioni().catch((err) => setErrore(err.message));
  }, [q, stato, utenteId, categoriaId, corsoId]);

  const corsiAttivi = corsi.filter((c) => c.attivo);

  function apriNuova() {
    setInModifica(null);
    setForm({
      utente_id: dipendenti[0]?.id ? String(dipendenti[0].id) : '',
      corso_id: corsiAttivi[0]?.id ? String(corsiAttivi[0].id) : '',
      data_assegnazione: oggiISO(),
      data_scadenza: '',
    });
    setErroreModale('');
    setModaleAperta(true);
  }

  function apriModifica(a) {
    setInModifica(a);
    setForm({
      utente_id: String(a.utente_id),
      corso_id: String(a.corso_id),
      data_assegnazione: a.data_assegnazione,
      data_scadenza: a.data_scadenza,
    });
    setErroreModale('');
    setModaleAperta(true);
  }

  async function salvaAssegnazione(e) {
    e.preventDefault();
    setErroreModale('');
    setSalvataggio(true);
    try {
      const payload = {
        utente_id: Number(form.utente_id),
        corso_id: Number(form.corso_id),
        data_assegnazione: form.data_assegnazione,
        data_scadenza: form.data_scadenza,
      };

      if (inModifica) {
        await apiFetch(`/api/assegnazioni-corsi/${inModifica.id}`, {
          method: 'PUT',
          body: payload,
        });
        setMessaggio('Assegnazione aggiornata.');
      } else {
        await apiFetch('/api/assegnazioni-corsi', {
          method: 'POST',
          body: payload,
        });
        setMessaggio('Corso assegnato con successo.');
      }

      setModaleAperta(false);
      await caricaAssegnazioni();
    } catch (err) {
      setErroreModale(err.message);
    } finally {
      setSalvataggio(false);
    }
  }

  async function annullaAssegnazione(a) {
    setErrore('');
    setMessaggio('');
    try {
      await apiFetch(`/api/assegnazioni-corsi/${a.id}/annulla`, { method: 'PUT' });
      setMessaggio('Assegnazione annullata.');
      await caricaAssegnazioni();
    } catch (err) {
      setErrore(err.message);
    }
  }

  async function eliminaAssegnazione(a) {
    const ok = await conferma({
      titolo: 'Elimina assegnazione',
      messaggio: `Sei sicuro di voler procedere? L'assegnazione di "${a.corso_titolo}" per ${a.dipendente_nome} ${a.dipendente_cognome} verrà eliminata definitivamente.`,
      testoConferma: 'Elimina',
      variante: 'danger',
    });
    if (!ok) return;

    setErrore('');
    setMessaggio('');
    try {
      await apiFetch(`/api/assegnazioni-corsi/${a.id}`, { method: 'DELETE' });
      setMessaggio('Assegnazione eliminata.');
      await caricaAssegnazioni();
    } catch (err) {
      setErrore(err.message);
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Gestione assegnazioni</h1>
          <p className="page-subtitle">
            Assegna corsi ai dipendenti, proroga scadenze e monitora lo stato di completamento.
          </p>
        </div>

        <button type="button" className="btn btn-primary" onClick={apriNuova}>
          <IconPlus size={15} />
          <span>Nuova assegnazione</span>
        </button>
      </div>

      {errore && <div className="alert alert-error">{errore}</div>}
      {messaggio && <div className="alert alert-success">{messaggio}</div>}

      <div className="toolbar">
        <SegmentedTabs opzioni={OPZIONI_STATO} valore={stato} onChange={setStato} />

        <div className="search-wrap">
          <span className="search-icon"><IconSearch size={15} /></span>
          <input
            className="input"
            placeholder="Cerca corso o dipendente..."
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
      </div>

      <div className="filters-bar">
        <div className="filter-field">
          <label htmlFor="r-dip">Dipendente</label>
          <select id="r-dip" className="select" value={utenteId} onChange={(e) => setUtenteId(e.target.value)}>
            <option value="">Tutti i dipendenti</option>
            {dipendenti.map((d) => (
              <option key={d.id} value={d.id}>
                {d.cognome} {d.nome}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-field">
          <label htmlFor="r-cat">Categoria</label>
          <select
            id="r-cat"
            className="select"
            value={categoriaId}
            onChange={(e) => setCategoriaId(e.target.value)}
          >
            <option value="">Tutte le categorie</option>
            {categorie.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nome}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-field">
          <label htmlFor="r-corso">Corso</label>
          <select id="r-corso" className="select" value={corsoId} onChange={(e) => setCorsoId(e.target.value)}>
            <option value="">Tutti i corsi</option>
            {corsi.map((c) => (
              <option key={c.id} value={c.id}>
                {c.titolo}
              </option>
            ))}
          </select>
        </div>
      </div>

      {caricamento ? (
        <div className="card">Caricamento assegnazioni...</div>
      ) : assegnazioni.length === 0 ? (
        <div className="empty-state">Nessuna assegnazione trovata con i filtri selezionati.</div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Dipendente</th>
                <th>Corso</th>
                <th>Assegnato</th>
                <th>Scadenza</th>
                <th>Stato</th>
                <th>Completato il</th>
                <th>Azioni</th>
              </tr>
            </thead>
            <tbody>
              {assegnazioni.map((a) => {
                const modificabile = a.stato === 'Assegnato' || a.stato === 'Scaduto';
                return (
                  <tr key={a.id}>
                    <td>
                      <div style={{ fontWeight: 500 }}>
                        {a.dipendente_nome} {a.dipendente_cognome}
                      </div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>{a.dipendente_email}</div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 500 }}>{a.corso_titolo}</div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', marginTop: '0.2rem', fontSize: '0.78rem', color: 'var(--muted)' }}>
                        <BadgeCategoria id={a.categoria_id} nome={a.categoria_nome} />
                        <span className="tabular">{a.corso_durata_ore} h</span>
                      </div>
                    </td>
                    <td className="tabular">{formattaDataIT(a.data_assegnazione)}</td>
                    <td className="tabular">{formattaDataIT(a.data_scadenza)}</td>
                    <td>
                      <BadgeStato stato={a.stato} />
                    </td>
                    <td className="tabular">{formattaDataIT(a.data_completamento)}</td>
                    <td>
                      <div className="row-actions">
                        {modificabile && (
                          <>
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => apriModifica(a)}
                            >
                              Proroga
                            </button>
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => annullaAssegnazione(a)}
                            >
                              Annulla
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          className="btn btn-danger-outline btn-sm"
                          onClick={() => eliminaAssegnazione(a)}
                        >
                          Elimina
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <Sheet
        aperto={modaleAperta}
        onClose={() => setModaleAperta(false)}
        titolo={inModifica ? 'Modifica assegnazione' : 'Nuova assegnazione'}
        descrizione="Seleziona il dipendente, il corso attivo e le date di assegnazione e scadenza."
      >
        {erroreModale && <div className="alert alert-error">{erroreModale}</div>}

        <form className="form-stack" onSubmit={salvaAssegnazione}>
          <div className="field">
            <label htmlFor="a-dip">Dipendente</label>
            <select
              id="a-dip"
              className="select"
              value={form.utente_id}
              onChange={(e) => setForm({ ...form, utente_id: e.target.value })}
              required
            >
              {dipendenti.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.cognome} {d.nome} ({d.email})
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="a-corso">Corso</label>
            <select
              id="a-corso"
              className="select"
              value={form.corso_id}
              onChange={(e) => setForm({ ...form, corso_id: e.target.value })}
              required
            >
              {(inModifica ? corsi : corsiAttivi).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.titolo} ({c.categoria_nome} · {c.durata_ore}h)
                  {!c.attivo ? ' [Disattivato]' : ''}
                </option>
              ))}
            </select>
          </div>

          <div className="form-grid-2">
            <div className="field">
              <label htmlFor="a-da">Data assegnazione</label>
              <input
                id="a-da"
                type="date"
                className="input"
                value={form.data_assegnazione}
                onChange={(e) => setForm({ ...form, data_assegnazione: e.target.value })}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="a-scad">Data scadenza</label>
              <input
                id="a-scad"
                type="date"
                className="input"
                value={form.data_scadenza}
                min={form.data_assegnazione}
                onChange={(e) => setForm({ ...form, data_scadenza: e.target.value })}
                required
              />
            </div>
          </div>

          <div className="sheet-footer">
            <button type="button" className="btn btn-secondary" onClick={() => setModaleAperta(false)}>
              Annulla
            </button>
            <button type="submit" className="btn btn-primary" disabled={salvataggio}>
              {salvataggio ? 'Salvataggio...' : inModifica ? 'Salva modifiche' : 'Assegna corso'}
            </button>
          </div>
        </form>
      </Sheet>
    </div>
  );
}
