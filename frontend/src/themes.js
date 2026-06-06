// Color themes. Each sets the accent trio used by buttons/chips/aurora, plus a
// hue-rotation applied to the shared background image so the whole app re-tints.
// Names are evocative, not literal colors.
export const THEMES = [
  { key: 'aqua', name: 'Aqua', dot: 'linear-gradient(135deg,#4f9cff,#4fe0ff)' },
  { key: 'amethyst', name: 'Amethyst', dot: 'linear-gradient(135deg,#a06bff,#e06bff)' },
  { key: 'rose', name: 'Rose', dot: 'linear-gradient(135deg,#ff5d8f,#ff8a6b)' },
  { key: 'ember', name: 'Ember', dot: 'linear-gradient(135deg,#ffb347,#ff7a59)' },
  { key: 'verdant', name: 'Verdant', dot: 'linear-gradient(135deg,#36d399,#8ae65c)' },
  { key: 'mono', name: 'Onyx', dot: 'linear-gradient(135deg,#9aa7c7,#cfd8ef)' },
];

export const DEFAULT_THEME = 'aqua';

export function applyTheme(key) {
  const theme = THEMES.find((t) => t.key === key) ? key : DEFAULT_THEME;
  document.documentElement.setAttribute('data-theme', theme);
  try {
    localStorage.setItem('opendls-theme', theme);
  } catch {
    /* ignore */
  }
  return theme;
}

export function loadTheme() {
  let saved;
  try {
    saved = localStorage.getItem('opendls-theme');
  } catch {
    /* ignore */
  }
  return THEMES.find((t) => t.key === saved) ? saved : DEFAULT_THEME;
}
