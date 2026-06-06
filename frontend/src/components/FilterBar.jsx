import { motion } from 'framer-motion';
import { FILTER_GROUPS } from '../format.js';

// Toggleable type filters. `active` is a Set of group keys; empty Set = show all.
export default function FilterBar({ counts, active, onToggle, onClear }) {
  const groups = FILTER_GROUPS.filter((g) => (counts[g.key] || 0) > 0);
  if (groups.length <= 1) return null; // nothing meaningful to filter

  const total = Object.values(counts).reduce((a, b) => a + b, 0);

  return (
    <div className="filterbar">
      <button
        className={`chip ${active.size === 0 ? 'on' : ''}`}
        onClick={onClear}
      >
        All <span className="chip-count">{total}</span>
      </button>
      {groups.map((g) => {
        const on = active.has(g.key);
        return (
          <motion.button
            key={g.key}
            className={`chip ${on ? 'on' : ''}`}
            onClick={() => onToggle(g.key)}
            whileTap={{ scale: 0.94 }}
          >
            {g.label} <span className="chip-count">{counts[g.key]}</span>
          </motion.button>
        );
      })}
    </div>
  );
}
