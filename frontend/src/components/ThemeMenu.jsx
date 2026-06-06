import Dropdown from './Dropdown.jsx';
import { THEMES } from '../themes.js';
import { Icon } from '../icons.jsx';

export default function ThemeMenu({ theme, onChange }) {
  return (
    <Dropdown title="Theme" trigger={<Icon.Palette />}>
      {THEMES.map((t) => (
        <button key={t.key} className="menu-item" onClick={() => onChange(t.key)}>
          <span className="swatch" style={{ background: t.dot }} />
          <span className="menu-label">{t.name}</span>
          {theme === t.key && <Icon.Check />}
        </button>
      ))}
    </Dropdown>
  );
}
