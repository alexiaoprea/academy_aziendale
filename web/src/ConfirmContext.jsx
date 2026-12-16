import { createContext, useContext, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';

const ConfirmContext = createContext(null);

export function ConfirmProvider({ children }) {
  const [richiesta, setRichiesta] = useState(null);

  function conferma({
    titolo = 'Conferma operazione',
    messaggio = 'Sei sicuro di voler procedere?',
    testoConferma = 'Conferma',
    variante = 'primary',
  } = {}) {
    return new Promise((resolve) => {
      setRichiesta({ titolo, messaggio, testoConferma, variante, resolve });
    });
  }

  function chiudi(esito) {
    if (!richiesta) return;
    richiesta.resolve(esito);
    setRichiesta(null);
  }

  useEffect(() => {
    if (!richiesta) return;
    function onKeyDown(e) {
      if (e.key === 'Escape') chiudi(false);
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [richiesta]);

  const classeBottone =
    richiesta?.variante === 'danger'
      ? 'btn btn-danger'
      : richiesta?.variante === 'success'
        ? 'btn btn-success'
        : 'btn btn-primary';

  return (
    <ConfirmContext.Provider value={conferma}>
      {children}

      <AnimatePresence>
        {richiesta && (
          <motion.div
            className="confirm-backdrop"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="confirm-title"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            onClick={() => chiudi(false)}
          >
            <motion.div
              className="confirm-card"
              initial={{ opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 4 }}
              transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
            >
              <h2 id="confirm-title" className="confirm-title">
                {richiesta.titolo}
              </h2>
              <p className="confirm-message">{richiesta.messaggio}</p>

              <div className="confirm-footer">
                <button type="button" className="btn btn-secondary" onClick={() => chiudi(false)}>
                  Annulla
                </button>
                <button type="button" className={classeBottone} onClick={() => chiudi(true)} autoFocus>
                  {richiesta.testoConferma}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </ConfirmContext.Provider>
  );
}

export function useConfirm() {
  const ctx = useContext(ConfirmContext);
  if (!ctx) {
    throw new Error('useConfirm deve essere usato dentro ConfirmProvider');
  }
  return ctx;
}
