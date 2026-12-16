import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { apiFetch } from '../api.js';
import { useAuth } from '../AuthContext.jsx';
import { useConfirm } from '../ConfirmContext.jsx';
import SegmentedTabs from '../components/SegmentedTabs.jsx';
import BadgeCategoria from '../components/BadgeCategoria.jsx';
import Sheet from '../components/Sheet.jsx';
import { IconPlus, IconSearch } from '../components/Icons.jsx';

const FORM_CORSO_VUOTO = {
  titolo: '',
  descrizione: '',
  categoria_id: '',
  durata_ore: '',
  obbligatorio: false,
  attivo: true,
};

const OPZIONI_ATTIVO = [
  { value: '', label: 'Tutti' },
  { value: 'true', label: 'Solo attivi' },
  { value: 'false', label: 'Disattivati' },
];

export default function CatalogoPage() {
  const { utente } = useAuth();
  const conferma = useConfirm();
  const isReferente = utente?.ruolo === 'Referente Academy';

  const [corsi, setCorsi] = useState([]);
  const [categorie, setCategorie] = useState([]);
  const [caricamento, setCaricamento] = useState(true);
  const [errore, setErrore] = useState('');
  const [messaggio, setMessaggio] = useState('');

  // Filtri
  const [q, setQ] = useState('');
  const [categoriaId, setCategoriaId] = useState('');
  const [obbligatorio, setObbligatorio] = useState('');
  const [attivo, setAttivo] = useState('');

  // Sheet corso (creazione / modifica)
  const [modaleCorso, setModaleCorso] = useState(false);
  const [corsoInModifica, setCorsoInModifica] = useState(null);
  const [formCorso, setFormCorso] = useState(FORM_CORSO_VUOTO);
  const [erroreModale, setErroreModale] = useState('');
  const [salvataggio, setSalvataggio] = useState(false);

  // Sheet categoria
  const [modaleCategoria, setModaleCategoria] = useState(false);
  const [nomeCategoria, setNomeCategoria] = useState('');
  const [erroreCategoria, setErroreCategoria] = useState('');

  async function caricaCategorie() {
    const dati = await apiFetch('/api/categorie');
    setCategorie(dati);
    return dati;
  }

  async function caricaCorsi() {
    const params = new URLSearchParams();
    if (q.trim()) params.set('q', q.trim());
    if (categoriaId) params.set('categoria_id', categoriaId);
    if (obbligatorio) params.set('obbligatorio', obbligatorio);
    if (isReferente && attivo) params.set('attivo', attivo);

    const qs = params.toString();
    const dati = await apiFetch(`/api/corsi${qs ? `?${qs}` : ''}`);
    setCorsi(dati);
  }

  useEffect(() => {
    Promise.all([caricaCategorie(), caricaCorsi()])
      .catch((err) => setErrore(err.message))
      .finally(() => setCaricamento(false));
  }, []);

  useEffect(() => {
    caricaCorsi().catch((err) => setErrore(err.message));
  }, [q, categoriaId, obbligatorio, attivo]);

  function apriNuovoCorso() {
    setCorsoInModifica(null);
    setFormCorso({
      ...FORM_CORSO_VUOTO,
      categoria_id: categorie[0]?.id ? String(categorie[0].id) : '',
    });
    setErroreModale('');
    setModaleCorso(true);
  }

  function apriModificaCorso(corso) {
    setCorsoInModifica(corso);
    setFormCorso({
      titolo: corso.titolo,
      descrizione: corso.descrizione,
      categoria_id: String(corso.categoria_id),
      durata_ore: String(corso.durata_ore),
      obbligatorio: corso.obbligatorio,
      attivo: corso.attivo,
    });
    setErroreModale('');
    setModaleCorso(true);
  }

  async function salvaCorso(e) {
    e.preventDefault();
    setErroreModale('');
    setSalvataggio(true);
    try {
      const payload = {
        titolo: formCorso.titolo,
        descrizione: formCorso.descrizione,
        categoria_id: Number(formCorso.categoria_id),
        durata_ore: Number(formCorso.durata_ore),
        obbligatorio: formCorso.obbligatorio,
        attivo: formCorso.attivo,
      };

      if (corsoInModifica) {
        await apiFetch(`/api/corsi/${corsoInModifica.id}`, {
          method: 'PUT',
          body: payload,
        });
        setMessaggio('Corso aggiornato con successo.');
      } else {
        await apiFetch('/api/corsi', {
          method: 'POST',
          body: payload,
        });
        setMessaggio('Nuovo corso creato.');
      }

      setModaleCorso(false);
      await caricaCorsi();
    } catch (err) {
      setErroreModale(err.message);
    } finally {
      setSalvataggio(false);
    }
  }

  async function cambiaStatoCorso(corso, statoAttivo) {
    setErrore('');
    setMessaggio('');
    try {
      await apiFetch(`/api/corsi/${corso.id}/${statoAttivo ? 'riattiva' : 'disattiva'}`, { method: 'PUT' });
      setMessaggio(`Corso "${corso.titolo}" ${statoAttivo ? 'riattivato' : 'disattivato'}.`);
      await caricaCorsi();
    } catch (err) {
      setErrore(err.message);
    }
  }

  async function eliminaCorso(corso) {
    const ok = await conferma({
      titolo: 'Elimina corso',
      messaggio: `Sei sicuro di voler procedere? Il corso "${corso.titolo}" verrà eliminato definitivamente.`,
      testoConferma: 'Elimina',
      variante: 'danger',
    });
    if (!ok) return;

    setErrore('');
    setMessaggio('');
    try {
      await apiFetch(`/api/corsi/${corso.id}`, { method: 'DELETE' });
      setMessaggio(`Corso "${corso.titolo}" eliminato.`);
      await caricaCorsi();
    } catch (err) {
      setErrore(err.message);
    }
  }

  async function salvaCategoria(e) {
    e.preventDefault();
    setErroreCategoria('');
    setSalvataggio(true);
    try {
      await apiFetch('/api/categorie', {
        method: 'POST',
        body: { nome: nomeCategoria },
      });
      setNomeCategoria('');
      setModaleCategoria(false);
      setMessaggio('Nuova categoria aggiunta.');
      await caricaCategorie();
    } catch (err) {
      setErroreCategoria(err.message);
    } finally {
      setSalvataggio(false);
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Catalogo corsi</h1>
          <p className="page-subtitle">
            {isReferente
              ? 'Gestisci i corsi interni, le categorie e la loro disponibilità.'
              : 'Consulta i percorsi formativi attivi disponibili in Academy.'}
          </p>
        </div>

        {isReferente && (
          <div className="header-actions">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                setNomeCategoria('');
                setErroreCategoria('');
                setModaleCategoria(true);
              }}
            >
              <IconPlus size={15} />
              <span>Nuova categoria</span>
            </button>
            <button type="button" className="btn btn-primary" onClick={apriNuovoCorso}>
              <IconPlus size={15} />
              <span>Nuovo corso</span>
            </button>
          </div>
        )}
      </div>

      {errore && <div className="alert alert-error">{errore}</div>}
      {messaggio && <div className="alert alert-success">{messaggio}</div>}

      <div className="toolbar">
        {isReferente ? (
          <SegmentedTabs opzioni={OPZIONI_ATTIVO} valore={attivo} onChange={setAttivo} />
        ) : (
          <div />
        )}

        <div className="filters-inline">
          <div className="search-wrap">
            <span className="search-icon"><IconSearch size={15} /></span>
            <input
              className="input"
              placeholder="Cerca titolo o descrizione..."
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

          <select
            className="select"
            style={{ width: 'auto', minWidth: '155px' }}
            value={obbligatorio}
            onChange={(e) => setObbligatorio(e.target.value)}
            aria-label="Filtra per tipologia"
          >
            <option value="">Tutti i tipi</option>
            <option value="true">Solo obbligatori</option>
            <option value="false">Solo facoltativi</option>
          </select>
        </div>
      </div>

      {caricamento ? (
        <div className="card">Caricamento catalogo...</div>
      ) : corsi.length === 0 ? (
        <div className="empty-state">Nessun corso trovato con i filtri selezionati.</div>
      ) : (
        <div className="courses-grid">
          {corsi.map((corso, idx) => (
            <motion.article
              key={corso.id}
              layout
              className={`course-card${corso.attivo ? '' : ' inactive'}`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              whileHover={{ y: -2 }}
              transition={{ duration: 0.18, delay: Math.min(idx * 0.025, 0.16) }}
            >
              <div>
                <div className="course-badges">
                  <BadgeCategoria id={corso.categoria_id} nome={corso.categoria_nome} />
                  {corso.obbligatorio && <span className="badge badge-amber">Obbligatorio</span>}
                  {!corso.attivo && <span className="badge badge-annullato">Disattivato</span>}
                </div>
                <h2 className="course-title">{corso.titolo}</h2>
                <p className="course-desc">{corso.descrizione || 'Nessuna descrizione inserita.'}</p>
              </div>

              <div>
                <div className="course-footer">
                  <span className="tabular">Durata: {corso.durata_ore} ore</span>
                  {isReferente && <span className="tabular">{corso.numero_assegnazioni} assegnazioni</span>}
                </div>

                {isReferente && (
                  <div className="row-actions" style={{ marginTop: '0.75rem' }}>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => apriModificaCorso(corso)}
                    >
                      Modifica
                    </button>
                    {corso.attivo ? (
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => cambiaStatoCorso(corso, false)}
                      >
                        Disattiva
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="btn btn-success btn-sm"
                        onClick={() => cambiaStatoCorso(corso, true)}
                      >
                        Riattiva
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn btn-danger-outline btn-sm"
                      onClick={() => eliminaCorso(corso)}
                    >
                      Elimina
                    </button>
                  </div>
                )}
              </div>
            </motion.article>
          ))}
        </div>
      )}

      <Sheet
        aperto={modaleCorso}
        onClose={() => setModaleCorso(false)}
        titolo={corsoInModifica ? 'Modifica corso' : 'Nuovo corso'}
        descrizione="Compila i dettagli del corso formativo nel catalogo aziendale."
      >
        {erroreModale && <div className="alert alert-error">{erroreModale}</div>}

        <form className="form-stack" onSubmit={salvaCorso}>
          <div className="field">
            <label htmlFor="c-titolo">Titolo</label>
            <input
              id="c-titolo"
              className="input"
              maxLength={150}
              value={formCorso.titolo}
              onChange={(e) => setFormCorso({ ...formCorso, titolo: e.target.value })}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="c-desc">Descrizione</label>
            <textarea
              id="c-desc"
              className="textarea"
              value={formCorso.descrizione}
              onChange={(e) => setFormCorso({ ...formCorso, descrizione: e.target.value })}
            />
          </div>

          <div className="form-grid-2">
            <div className="field">
              <label htmlFor="c-cat">Categoria</label>
              <select
                id="c-cat"
                className="select"
                value={formCorso.categoria_id}
                onChange={(e) => setFormCorso({ ...formCorso, categoria_id: e.target.value })}
                required
              >
                {categorie.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nome}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="c-ore">Durata (ore)</label>
              <input
                id="c-ore"
                type="number"
                step="0.5"
                min="0.5"
                max="999.99"
                className="input"
                value={formCorso.durata_ore}
                onChange={(e) => setFormCorso({ ...formCorso, durata_ore: e.target.value })}
                required
              />
            </div>
          </div>

          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={formCorso.obbligatorio}
              onChange={(e) => setFormCorso({ ...formCorso, obbligatorio: e.target.checked })}
            />
            <span>Corso obbligatorio</span>
          </label>

          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={formCorso.attivo}
              onChange={(e) => setFormCorso({ ...formCorso, attivo: e.target.checked })}
            />
            <span>Corso attivo e assegnabile</span>
          </label>

          <div className="sheet-footer">
            <button type="button" className="btn btn-secondary" onClick={() => setModaleCorso(false)}>
              Annulla
            </button>
            <button type="submit" className="btn btn-primary" disabled={salvataggio}>
              {salvataggio ? 'Salvataggio...' : 'Salva corso'}
            </button>
          </div>
        </form>
      </Sheet>

      <Sheet
        aperto={modaleCategoria}
        onClose={() => setModaleCategoria(false)}
        titolo="Nuova categoria"
        descrizione="Aggiungi una categoria per classificare i corsi del catalogo."
      >
        {erroreCategoria && <div className="alert alert-error">{erroreCategoria}</div>}

        <form className="form-stack" onSubmit={salvaCategoria}>
          <div className="field">
            <label htmlFor="cat-nome">Nome categoria</label>
            <input
              id="cat-nome"
              className="input"
              maxLength={100}
              value={nomeCategoria}
              onChange={(e) => setNomeCategoria(e.target.value)}
              required
            />
          </div>

          <div className="sheet-footer">
            <button type="button" className="btn btn-secondary" onClick={() => setModaleCategoria(false)}>
              Annulla
            </button>
            <button type="submit" className="btn btn-primary" disabled={salvataggio}>
              {salvataggio ? 'Salvataggio...' : 'Crea categoria'}
            </button>
          </div>
        </form>
      </Sheet>
    </div>
  );
}
