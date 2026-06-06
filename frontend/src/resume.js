// Remembers playback position per media file in localStorage.
const PREFIX = 'opendls-resume:';
const MIN_SAVE = 8; // don't remember the first few seconds
const END_PAD = 12; // treat the last seconds as "finished" → clear

export function loadResume(pathKey) {
  try {
    const raw = localStorage.getItem(PREFIX + pathKey);
    if (!raw) return null;
    const { t, d } = JSON.parse(raw);
    if (typeof t !== 'number' || t < MIN_SAVE) return null;
    return { time: t, duration: d };
  } catch {
    return null;
  }
}

export function saveResume(pathKey, time, duration) {
  try {
    if (time < MIN_SAVE || (duration && time > duration - END_PAD)) {
      localStorage.removeItem(PREFIX + pathKey);
      return;
    }
    localStorage.setItem(PREFIX + pathKey, JSON.stringify({ t: time, d: duration || 0 }));
  } catch {
    /* storage full / disabled — ignore */
  }
}

export function clearResume(pathKey) {
  try {
    localStorage.removeItem(PREFIX + pathKey);
  } catch {
    /* ignore */
  }
}

export function formatClock(sec) {
  if (!sec && sec !== 0) return '';
  const s = Math.floor(sec % 60);
  const m = Math.floor((sec / 60) % 60);
  const h = Math.floor(sec / 3600);
  const pad = (n) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}
