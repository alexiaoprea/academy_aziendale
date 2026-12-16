const NUM_COLORI = 8;

export default function BadgeCategoria({ id, nome }) {
  const indice = Math.abs((Number(id) || 1) - 1) % NUM_COLORI;
  return <span className={`badge badge-cat-${indice}`}>{nome}</span>;
}
