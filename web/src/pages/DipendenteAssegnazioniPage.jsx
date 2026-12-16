import { useEffect, useState } from 'react';
import { apiFetch } from '../api.js';
import { formattaDataIT } from '../date.js';
import BadgeStato from '../components/BadgeStato.jsx';
import BadgeCategoria from '../components/BadgeCategoria.jsx';
import SegmentedTabs from '../components/SegmentedTabs.jsx';
import { IconAlert, IconCheck, IconClock, IconSearch } from '../components/Icons.jsx';

const OPZIONI_STATO = [
  { value: '', label: 'Tutti' },
  { value: 'Assegnato', label: 'Assegnato' },
  { value: 'Completato', label: 'Completato' },
  { value: 'Scaduto', label: 'Scaduto' },
  { value: 'Annullato', label: 'Annullato' },
];

export default function DipendenteAssegnazioniPage() {
  const [assegnazioni, setAssegnazioni] = useState([]);
  const [categorie, setCategorie] = useState([]);
  const [caricamento, setCaricamento] = useState(true);
  const [errore, setErrore] = useState('');
  const [messaggio, setMessaggio] = useState('');
  const [inCorsoId, setInCorsoId] = useState(null);

  const [q, setQ] = useState('');
  const [stato, setStato] = useState('');
  const [categoriaId, setCategoriaId] = useState('');

  async function caricaAssegnazioni() {
    const params = new URLSearchParams();
    if (q.trim()) params.set('q', q.trim());
    if (stato) params.set('stato', stato);
    if (categoriaId) params.set('categoria_id', categoriaId);
    const qs = params.toString();
    const dati = await apiFetch(`/api/assegnazioni-corsi${qs ? `?${qs}` : ''}`);
    setAssegnazioni(dati);
  }

  useEffect(() => {
    Promise.all([apiFetch('/api/categorie').then(setCategorie), caricaAssegnazioni()])
      .catch((err) => setErrore(err.message))
      .finally(() => setCaricamento(false));
  }, []);

  useEffect(() => {
    caricaAssegnazioni().catch((err) => setErrore(err.message));
  }, [q, stato, categoriaId]);

  async function segnaCompletato(a) {
    setErrore('');
    setMessaggio('');
    setInCorsoId(a.id);
    try {
      await apiFetch(`/api/assegnazioni-corsi/${a.id}/completa`, { method: 'PUT' });
      setMessaggio(`Corso "${a.corso_titolo}" segnato come completato.`);
      await caricaAssegnazioni();
    } catch (err) {
      setErrore(err.message);
    } finally {
      setInCorsoId(null);
    }
  }

  const totAssegnati = assegnazioni.filter((a) => a.stato === 'Assegnato').length;
  const totCompletati = assegnazioni.filter((a) => a.stato === 'Completato').length;
  const totScaduti = assegnazioni.filter((a) => a.stato === 'Scaduto').length;
  const oreCompletate = assegnazioni
    .filter((a) => a.stato === 'Completato')
    .reduce((acc, a) => acc + a.corso_durata_ore, 0);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">I miei corsi</h1>
          <p className="page-subtitle">
            Monitora i corsi che ti sono stati assegnati e registra il completamento entro la scadenza.
          </p>
        </div>
      </div>

      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-head">
            <span className="kpi-label">In corso</span>
            <IconClock size={15} />
          </div>
          <div className="kpi-value">{totAssegnati}</div>
          <div className="kpi-meta">Da completare</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-head">
            <span className="kpi-label">Completati</span>
            <IconCheck size={15} />
          </div>
          <div className="kpi-value" style={{ color: 'var(--emerald)' }}>{totCompletati}</div>
          <div className="kpi-meta">{oreCompletate} ore formative</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-head">
            <span className="kpi-label">Scaduti</span>
            <IconAlert size={15} />
          </div>
          <div className="kpi-value" style={{ color: totScaduti > 0 ? 'var(--destructive)' : undefined }}>
            {totScaduti}
          </div>
          <div className="kpi-meta">Oltre data di scadenza</div>
        </div>
      </div>

      {errore && <div className="alert alert-error">{errore}</div>}
      {messaggio && <div className="alert alert-success">{messaggio}</div>}

      <div className="toolbar">
        <SegmentedTabs opzioni={OPZIONI_STATO} valore={stato} onChange={setStato} />

        <div className="filters-inline">
          <div className="search-wrap">
            <span className="search-icon"><IconSearch size={15} /></span>
            <input
              className="input"
              placeholder="Cerca corso..."
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>

          <select
            className="select"
            style={{ width: 'auto', minWidth: '185px' }}
            value={categoriaId}
            onChange={(e) => setCategoriaId(e.target.value)}
            aria-label="Filtra per categoria"
          >
            <option value="">Tutte le categorie</option>
            {categorie.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nome}
              </option>
            ))}
          </select>
        </div>
      </div>

      {caricamento ? (
        <div className="card">Caricamento corsi assegnati...</div>
      ) : assegnazioni.length === 0 ? (
        <div className="empty-state">
          Non hai corsi assegnati corrispondenti ai filtri selezionati.
        </div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Corso</th>
                <th>Categoria</th>
                <th>Durata</th>
                <th>Assegnato il</th>
                <th>Scadenza</th>
                <th>Stato</th>
                <th>Completamento</th>
                <th>Azione</th>
              </tr>
            </thead>
            <tbody>
              {assegnazioni.map((a) => (
                <tr key={a.id}>
                  <td>
                    <div style={{ fontWeight: 500 }}>{a.corso_titolo}</div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>
                      {a.corso_obbligatorio ? 'Obbligatorio' : 'Facoltativo'}
                      {a.assegnato_da_nome ? ` · da ${a.assegnato_da_nome} ${a.assegnato_da_cognome}` : ''}
                    </div>
                  </td>
                  <td>
                    <BadgeCategoria id={a.categoria_id} nome={a.categoria_nome} />
                  </td>
                  <td className="tabular">{a.corso_durata_ore} h</td>
                  <td className="tabular">{formattaDataIT(a.data_assegnazione)}</td>
                  <td className="tabular">{formattaDataIT(a.data_scadenza)}</td>
                  <td>
                    <BadgeStato stato={a.stato} />
                  </td>
                  <td className="tabular">{formattaDataIT(a.data_completamento)}</td>
                  <td>
                    {a.stato === 'Assegnato' ? (
                      <button
                        type="button"
                        className="btn btn-success btn-sm"
                        disabled={inCorsoId === a.id}
                        onClick={() => segnaCompletato(a)}
                      >
                        <IconCheck size={14} />
                        <span>{inCorsoId === a.id ? 'Salvataggio...' : 'Completa'}</span>
                      </button>
                    ) : (
                      <span style={{ color: 'var(--subtle)', fontSize: '0.8rem' }}>—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
