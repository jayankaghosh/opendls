import Dropdown from './Dropdown.jsx';
import { Icon } from '../icons.jsx';

export const SORTS = [
  { key: 'name', label: 'Name (A–Z)' },
  { key: 'name-desc', label: 'Name (Z–A)' },
  { key: 'size', label: 'Largest first' },
  { key: 'date', label: 'Newest first' },
  { key: 'date-asc', label: 'Oldest first' },
];

export default function SortMenu({ sort, onChange }) {
  return (
    <Dropdown title="Sort by" trigger={<Icon.Sort />}>
      {SORTS.map((s) => (
        <button key={s.key} className="menu-item" onClick={() => onChange(s.key)}>
          <span className="menu-label">{s.label}</span>
          {sort === s.key && <Icon.Check />}
        </button>
      ))}
    </Dropdown>
  );
}

// Sort comparator — folders always come first, then by the chosen key.
export function sortEntries(entries, sort) {
  const byName = (a, b) =>
    a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' });
  const arr = [...entries];
  arr.sort((a, b) => {
    if (a.isDir !== b.isDir) return a.isDir ? -1 : 1;
    switch (sort) {
      case 'name-desc':
        return byName(b, a);
      case 'size':
        return (b.size || 0) - (a.size || 0) || byName(a, b);
      case 'date':
        return (b.mtime || 0) - (a.mtime || 0) || byName(a, b);
      case 'date-asc':
        return (a.mtime || 0) - (b.mtime || 0) || byName(a, b);
      case 'name':
      default:
        return byName(a, b);
    }
  });
  return arr;
}
