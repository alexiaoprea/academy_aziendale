import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { apiFetch } from '../api.js';
import { formattaMeseIT } from '../date.js';
import BadgeCategoria from '../components/BadgeCategoria.jsx';
import { IconAlert, IconChart, IconCheck, IconClock, IconUsers } from '../components/Icons.jsx';

function BarraStati({ riga }) {
  const tot = riga.totale || 0;
  if (tot === 0) {
    return <div className="progress-track" />;
  }
  const pct = (n) => `${(n / tot) * 100}%`;

  const segmenti = [
    { val: riga.completati, cls: 'progress-fill-emerald' },
    { val: riga.assegnati, cls: 'progress-fill-cyan' },
    { val: riga.scaduti, cls: 'progress-fill-rose' },
    { val: riga.annullati, cls: 'progress-fill-slate' },
  ];

  return (
    <div
      className="progress-track"
      title={`Completati: ${riga.completati}, In corso: ${riga.assegnati}, Scaduti: ${riga.scaduti}, Annullati: ${riga.annullati}`}
    >
      {segmenti
        .filter((s) => s.val > 0)
        .map((s) => (
          <motion.div
            key={s.cls}
            className={s.cls}
            initial={{ width: 0 }}
            animate={{ width: pct(s.val) }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          />
        ))}
    </div>
  );
}

export default function StatistichePage() {
  const [riepilogo, setRiepilogo] = useState(null);
  const [categorie, setCategorie] = useState([]);
  const [mese, setMese] = useState('');
  const [categoriaId, setCategoriaId] = useState('');
  const [caricamento, setCaricamento] = useState(true);
  const [errore, setErrore] = useState('');

  async function caricaStatistiche() {
    const params = new URLSearchParams();
    if (mese) params.set('mese', mese);
    if (categoriaId) params.set('categoria_id', categoriaId);
    const qs = params.toString();
    const dati = await apiFetch(`/api/statistiche/riepilogo${qs ? `?${qs}` : ''}`);
    setRiepilogo(dati);
  }

  useEffect(() => {
    apiFetch('/api/categorie')
      .then(setCategorie)
      .catch((err) => setErrore(err.message));
  }, []);

  useEffect(() => {
    caricaStatistiche()
      .catch((err) => setErrore(err.message))
      .finally(() => setCaricamento(false));
  }, [mese, categoriaId]);

  const kpi = riepilogo?.kpi;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Statistiche</h1>
          <p className="page-subtitle">
            Panoramica della formazione aziendale per mese, categoria e dipendente.
          </p>
        </div>
      </div>

      {errore && <div className="alert alert-error">{errore}</div>}

      <div className="filters-bar">
        <div className="filter-field">
          <label htmlFor="s-mese">Mese assegnazione</label>
          <input
            id="s-mese"
            type="month"
            className="input"
            value={mese}
            onChange={(e) => setMese(e.target.value)}
          />
        </div>

        <div className="filter-field">
          <label htmlFor="s-cat">Categoria</label>
          <select
            id="s-cat"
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

        {(mese || categoriaId) && (
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => {
              setMese('');
              setCategoriaId('');
            }}
          >
            Azzera filtri
          </button>
        )}
      </div>

      {caricamento || !kpi ? (
        <div className="card">Caricamento statistiche...</div>
      ) : (
        <>
          <div className="kpi-grid">
            <div className="kpi-card">
              <div className="kpi-head">
                <span className="kpi-label">Assegnazioni totali</span>
                <IconChart size={15} />
              </div>
              <div className="kpi-value">{kpi.totale_assegnazioni}</div>
              <div className="kpi-meta">{kpi.annullati} annullate</div>
            </div>

            <div className="kpi-card">
              <div className="kpi-head">
                <span className="kpi-label">Tasso completamento</span>
                <IconCheck size={15} />
              </div>
              <div className="kpi-value" style={{ color: 'var(--emerald)' }}>
                {kpi.tasso_completamento}%
              </div>
              <div className="progress-track" style={{ marginTop: '0.45rem' }}>
                <motion.div
                  className="progress-fill-emerald"
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.min(100, kpi.tasso_completamento)}%` }}
                  transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                />
              </div>
            </div>

            <div className="kpi-card">
              <div className="kpi-head">
                <span className="kpi-label">Ore erogate</span>
                <IconClock size={15} />
              </div>
              <div className="kpi-value">{kpi.ore_formazione_completate} h</div>
              <div className="kpi-meta">{kpi.completati} corsi completati</div>
            </div>

            <div className="kpi-card">
              <div className="kpi-head">
                <span className="kpi-label">In corso / Scaduti</span>
                <IconAlert size={15} />
              </div>
              <div className="kpi-value">
                <span style={{ color: 'var(--blue)' }}>{kpi.assegnati}</span>
                <span style={{ color: 'var(--subtle)', margin: '0 0.3rem' }}>/</span>
                <span style={{ color: 'var(--destructive)' }}>{kpi.scaduti}</span>
              </div>
              <div className="kpi-meta">
                {kpi.corsi_attivi} corsi attivi · {kpi.dipendenti_totali} dipendenti
              </div>
            </div>
          </div>

          <div className="stats-grid">
            <section className="card">
              <h2 className="card-title">Andamento per mese</h2>
              {riepilogo.per_mese.length === 0 ? (
                <p style={{ color: 'var(--muted)', margin: 0 }}>Nessun dato per il periodo selezionato.</p>
              ) : (
                riepilogo.per_mese.map((r) => (
                  <div key={r.mese} className="bar-row">
                    <div className="bar-row-head">
                      <strong>{formattaMeseIT(r.mese)}</strong>
                      <span className="tabular" style={{ color: 'var(--muted)' }}>
                        {r.completati}/{r.totale} completati · {r.ore_completate} h
                      </span>
                    </div>
                    <BarraStati riga={r} />
                  </div>
                ))
              )}

              <div className="legend-row">
                <span><i className="legend-dot" style={{ background: 'var(--chart-1)' }} />Completato</span>
                <span><i className="legend-dot" style={{ background: 'var(--chart-2)' }} />Assegnato</span>
                <span><i className="legend-dot" style={{ background: 'var(--chart-3)' }} />Scaduto</span>
                <span><i className="legend-dot" style={{ background: 'var(--chart-4)' }} />Annullato</span>
              </div>
            </section>

            <section className="card">
              <h2 className="card-title">Riepilogo per categoria</h2>
              {riepilogo.per_categoria.map((r) => (
                <div key={r.categoria_id} className="bar-row">
                  <div className="bar-row-head">
                    <BadgeCategoria id={r.categoria_id} nome={r.categoria_nome} />
                    <span className="tabular" style={{ color: 'var(--muted)' }}>
                      {r.completati}/{r.totale} completati · {r.ore_completate} h
                    </span>
                  </div>
                  <BarraStati riga={r} />
                </div>
              ))}
            </section>
          </div>

          <section className="table-wrap">
            <div style={{ padding: '1rem 1rem 0.75rem', display: 'flex', alignItems: 'center', gap: '0.5rem', borderBottom: '1px solid var(--border)' }}>
              <IconUsers size={16} />
              <h2 className="card-title" style={{ margin: 0 }}>Riepilogo per dipendente</h2>
            </div>
            <table>
              <thead>
                <tr>
                  <th>Dipendente</th>
                  <th>Totali</th>
                  <th>Assegnati</th>
                  <th>Completati</th>
                  <th>Scaduti</th>
                  <th>Annullati</th>
                  <th>Ore completate</th>
                  <th style={{ minWidth: '140px' }}>Avanzamento</th>
                </tr>
              </thead>
              <tbody>
                {riepilogo.per_dipendente.map((d) => (
                  <tr key={d.utente_id}>
                    <td>
                      <div style={{ fontWeight: 500 }}>
                        {d.nome} {d.cognome}
                      </div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>{d.email}</div>
                    </td>
                    <td className="tabular">{d.totale}</td>
                    <td className="tabular" style={{ color: 'var(--blue)' }}>{d.assegnati}</td>
                    <td className="tabular" style={{ color: 'var(--emerald)' }}>{d.completati}</td>
                    <td className="tabular" style={{ color: 'var(--destructive)' }}>{d.scaduti}</td>
                    <td className="tabular" style={{ color: 'var(--muted)' }}>{d.annullati}</td>
                    <td className="tabular">{d.ore_completate} h</td>
                    <td>
                      <BarraStati riga={d} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </>
      )}
    </div>
  );
}
