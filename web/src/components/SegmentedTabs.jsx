import { useId } from 'react';
import { motion } from 'motion/react';

export default function SegmentedTabs({ opzioni, valore, onChange }) {
  const pillId = useId();

  return (
    <div className="tabs-list" role="tablist">
      {opzioni.map((opt) => {
        const attiva = valore === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={attiva}
            className={`tab-trigger${attiva ? ' active' : ''}`}
            onClick={() => onChange(opt.value)}
          >
            {attiva && (
              <motion.span
                layoutId={pillId}
                className="tab-pill"
                transition={{ type: 'spring', stiffness: 420, damping: 32 }}
              />
            )}
            <span style={{ position: 'relative', zIndex: 1 }}>{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}
