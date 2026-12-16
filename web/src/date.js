/** Formatta una data ISO (YYYY-MM-DD) in gg/mm/aaaa senza conversioni di fuso orario. */
export function formattaDataIT(valore) {
  if (!valore) return '—';
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(valore));
  if (!match) return String(valore);
  return `${match[3]}/${match[2]}/${match[1]}`;
}

/** Formatta un mese ISO (YYYY-MM) in mm/aaaa. */
export function formattaMeseIT(valore) {
  if (!valore) return '—';
  const match = /^(\d{4})-(\d{2})$/.exec(String(valore));
  if (!match) return String(valore);
  return `${match[2]}/${match[1]}`;
}

/** Restituisce la data locale odierna in formato YYYY-MM-DD per gli input HTML date. */
export function oggiISO() {
  const oggi = new Date();
  const anno = oggi.getFullYear();
  const mese = String(oggi.getMonth() + 1).padStart(2, '0');
  const giorno = String(oggi.getDate()).padStart(2, '0');
  return `${anno}-${mese}-${giorno}`;
}
