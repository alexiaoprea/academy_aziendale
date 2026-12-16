const CLASSI_STATO = {
  Assegnato: 'badge badge-assegnato',
  Completato: 'badge badge-completato',
  Scaduto: 'badge badge-scaduto',
  Annullato: 'badge badge-annullato',
};

export default function BadgeStato({ stato }) {
  return <span className={CLASSI_STATO[stato] ?? 'badge'}>{stato}</span>;
}
