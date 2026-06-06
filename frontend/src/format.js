export function formatSize(bytes) {
  if (bytes == null) return '';
  if (bytes < 1024) return `${bytes} B`;
  const units = ['KB', 'MB', 'GB', 'TB'];
  let v = bytes / 1024;
  let i = 0;
  while (v >= 1024 && i < units.length - 1) {
    v /= 1024;
    i++;
  }
  return `${v.toFixed(v < 10 ? 1 : 0)} ${units[i]}`;
}

export function formatDate(ms) {
  if (!ms) return '';
  try {
    return new Date(ms).toLocaleString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

// Map a file category to a short uppercase badge label.
export function badgeFor(category) {
  return (
    {
      video: 'VIDEO',
      audio: 'AUDIO',
      image: 'IMAGE',
      pdf: 'PDF',
      code: 'CODE',
      text: 'TEXT',
    }[category] || null
  );
}

// Whether a category has a dedicated in-app viewer.
export function isViewable(entry) {
  return ['image', 'video', 'audio', 'pdf', 'text', 'code'].includes(entry.category);
}

// Filter groups shown as chips. `cats` maps the backend categories into each group.
export const FILTER_GROUPS = [
  { key: 'directory', label: 'Folders', cats: ['directory'] },
  { key: 'image', label: 'Images', cats: ['image'] },
  { key: 'video', label: 'Video', cats: ['video'] },
  { key: 'audio', label: 'Audio', cats: ['audio'] },
  { key: 'documents', label: 'Documents', cats: ['pdf', 'text', 'code'] },
  { key: 'other', label: 'Other', cats: ['other'] },
];

const CATEGORY_TO_GROUP = Object.fromEntries(
  FILTER_GROUPS.flatMap((g) => g.cats.map((c) => [c, g.key]))
);

// Map a single entry to its filter-group key.
export function groupFor(entry) {
  if (entry.isDir) return 'directory';
  return CATEGORY_TO_GROUP[entry.category] || 'other';
}

// Uppercase file extension without the dot, e.g. "report.tar.gz" → "GZ".
// Returns '' when there is no usable extension (e.g. "Makefile").
export function extOf(name) {
  const dot = name.lastIndexOf('.');
  if (dot <= 0 || dot === name.length - 1) return '';
  return name.slice(dot + 1).toUpperCase();
}

// The folder an entry lives in, for display in search results ("/" = root).
export function parentDir(path) {
  const idx = path.lastIndexOf('/');
  return idx < 0 ? '/' : path.slice(0, idx);
}
