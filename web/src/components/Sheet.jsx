import { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { IconX } from './Icons.jsx';

export default function Sheet({ aperto, onClose, titolo, descrizione, children }) {
  useEffect(() => {
    if (!aperto) return;
    function onKeyDown(e) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [aperto, onClose]);

  return (
    <AnimatePresence>
      {aperto && (
        <motion.div
          className="sheet-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={onClose}
        >
          <motion.div
            className="sheet-panel"
            role="dialog"
            aria-modal="true"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 360, damping: 34 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sheet-header">
              <div>
                <h2 className="sheet-title">{titolo}</h2>
                {descrizione && <p className="sheet-desc">{descrizione}</p>}
              </div>
              <button type="button" className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Chiudi pannello">
                <IconX size={16} />
              </button>
            </div>

            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
