import path from 'node:path';
import mime from 'mime-types';
import { config } from './config.js';

// Categorise files so the frontend knows which viewer to use.
const EXT = {
  image: ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.bmp', '.svg', '.avif', '.heic', '.heif', '.ico', '.tiff'],
  video: ['.mp4', '.webm', '.mov', '.mkv', '.avi', '.m4v', '.mpg', '.mpeg', '.wmv', '.flv', '.3gp', '.ogv'],
  audio: ['.mp3', '.flac', '.wav', '.aac', '.ogg', '.oga', '.m4a', '.opus', '.wma', '.aiff'],
  pdf: ['.pdf'],
  text: ['.txt', '.md', '.markdown', '.log', '.csv', '.tsv', '.rtf'],
  code: ['.js', '.jsx', '.ts', '.tsx', '.json', '.html', '.htm', '.css', '.scss', '.py', '.rb', '.go',
    '.rs', '.java', '.c', '.h', '.cpp', '.cc', '.hpp', '.sh', '.bash', '.zsh', '.yml', '.yaml', '.toml',
    '.ini', '.xml', '.sql', '.php', '.swift', '.kt', '.dart', '.vue', '.svelte', '.env', '.conf'],
};

export function categoryFor(name) {
  const ext = path.extname(name).toLowerCase();
  for (const [cat, list] of Object.entries(EXT)) {
    if (list.includes(ext)) return cat;
  }
  return 'other';
}

export function mimeFor(name) {
  return mime.lookup(name) || 'application/octet-stream';
}

// Native browser <img>/<video> playback support — drives whether we offer a viewer.
export function isBrowserPlayable(name) {
  const ext = path.extname(name).toLowerCase();
  const playable = ['.mp4', '.webm', '.ogv', '.mov', '.m4v', '.mp3', '.ogg', '.oga',
    '.wav', '.m4a', '.aac', '.opus', '.flac'];
  return playable.includes(ext);
}

/**
 * Resolve a client-supplied relative path against MEDIA_DIR, refusing anything
 * that escapes the served directory (path-traversal guard).
 * Returns the absolute path, or null if the request is unsafe.
 */
export function safeResolve(relPath = '') {
  const decoded = decodeURIComponent(relPath).replace(/\\/g, '/');
  const cleaned = decoded.replace(/^\/+/, '');
  const abs = path.resolve(config.mediaDir, cleaned);
  const root = path.resolve(config.mediaDir);
  if (abs !== root && !abs.startsWith(root + path.sep)) return null;
  return abs;
}

// Convert an absolute path back into the MEDIA_DIR-relative path used by the API.
export function toRel(abs) {
  const rel = path.relative(config.mediaDir, abs);
  return rel.split(path.sep).join('/');
}
