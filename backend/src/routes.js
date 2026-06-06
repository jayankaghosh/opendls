import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Router } from 'express';
import mime from 'mime-types';
import { config } from './config.js';
import { safeResolve, toRel, categoryFor, mimeFor, isBrowserPlayable } from './paths.js';
import { getThumbnail } from './thumbnails.js';

export const router = Router();

const TEXT_MAX = 2 * 1024 * 1024; // 2 MB cap for inline text/code rendering

function entryInfo(name, abs, stat) {
  const isDir = stat.isDirectory();
  const category = isDir ? 'directory' : categoryFor(name);
  return {
    name,
    path: toRel(abs),
    isDir,
    category,
    size: isDir ? null : stat.size,
    mtime: stat.mtimeMs,
    mime: isDir ? null : mimeFor(name),
    // Folders are optimistically marked as having a cover; the /thumb route
    // finds a representative image/video inside and 404s if there's none,
    // letting the card fall back to the folder glyph.
    hasThumb: isDir ? true : category === 'image' || category === 'video',
    playable: !isDir && isBrowserPlayable(name),
  };
}

// Pick a representative file inside a folder to use as its cover thumbnail:
// first image, else first video, else a `.bg.*` background. Shallow scan only.
async function findFolderCover(dirAbs) {
  let dirents;
  try {
    dirents = await fs.promises.readdir(dirAbs, { withFileTypes: true });
  } catch {
    return null;
  }
  const files = dirents
    .filter((d) => d.isFile() && !d.name.startsWith('.'))
    .map((d) => d.name)
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }));

  const firstImage = files.find((n) => categoryFor(n) === 'image');
  if (firstImage) return path.join(dirAbs, firstImage);
  const firstVideo = files.find((n) => categoryFor(n) === 'video');
  if (firstVideo) return path.join(dirAbs, firstVideo);

  const bg = dirents.find((d) => d.isFile() && /^\.bg\.(jpe?g|png|webp)$/i.test(d.name));
  return bg ? path.join(dirAbs, bg.name) : null;
}

// GET /api/list?path=rel/path — directory contents (one level), sorted.
router.get('/list', async (req, res) => {
  const abs = safeResolve(req.query.path ?? '');
  if (!abs) return res.status(403).json({ error: 'Forbidden path' });

  let stat;
  try {
    stat = await fs.promises.stat(abs);
  } catch {
    return res.status(404).json({ error: 'Not found' });
  }
  if (!stat.isDirectory()) return res.status(400).json({ error: 'Not a directory' });

  const dirents = await fs.promises.readdir(abs, { withFileTypes: true });
  const entries = [];
  for (const d of dirents) {
    if (d.name.startsWith('.')) continue; // skip dotfiles
    const childAbs = path.join(abs, d.name);
    try {
      const childStat = await fs.promises.stat(childAbs); // follows symlinks
      entries.push(entryInfo(d.name, childAbs, childStat));
    } catch {
      /* skip unreadable entries (broken symlinks, permissions) */
    }
  }

  entries.sort((a, b) => {
    if (a.isDir !== b.isDir) return a.isDir ? -1 : 1; // folders first
    return a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' });
  });

  res.json({
    path: toRel(abs),
    name: path.basename(abs) || config.mediaDir,
    entries,
  });
});

// GET /api/search?q=term&path=rel — recursive name search under `path` (root by default).
const SEARCH_MAX = 400; // cap results to keep responses snappy on large trees
const SEARCH_MAX_DEPTH = 24;

router.get('/search', async (req, res) => {
  const q = String(req.query.q ?? '').trim().toLowerCase();
  if (q.length < 1) return res.json({ query: q, entries: [], truncated: false });

  const startAbs = safeResolve(req.query.path ?? '');
  if (!startAbs) return res.status(403).json({ error: 'Forbidden path' });

  const results = [];
  let truncated = false;

  async function walk(dir, depth) {
    if (results.length >= SEARCH_MAX || depth > SEARCH_MAX_DEPTH) return;
    let dirents;
    try {
      dirents = await fs.promises.readdir(dir, { withFileTypes: true });
    } catch {
      return; // unreadable directory — skip
    }
    for (const d of dirents) {
      if (results.length >= SEARCH_MAX) {
        truncated = true;
        return;
      }
      if (d.name.startsWith('.')) continue;
      const childAbs = path.join(dir, d.name);
      let childStat;
      try {
        childStat = await fs.promises.stat(childAbs);
      } catch {
        continue;
      }
      if (d.name.toLowerCase().includes(q)) {
        results.push(entryInfo(d.name, childAbs, childStat));
      }
      if (childStat.isDirectory()) await walk(childAbs, depth + 1);
    }
  }

  await walk(startAbs, 0);

  results.sort((a, b) => {
    if (a.isDir !== b.isDir) return a.isDir ? -1 : 1;
    return a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' });
  });

  res.json({ query: q, entries: results, truncated });
});

// GET /api/meta?path=rel — info about a single entry (used by viewers).
router.get('/meta', async (req, res) => {
  const abs = safeResolve(req.query.path ?? '');
  if (!abs) return res.status(403).json({ error: 'Forbidden path' });
  try {
    const stat = await fs.promises.stat(abs);
    res.json(entryInfo(path.basename(abs), abs, stat));
  } catch {
    res.status(404).json({ error: 'Not found' });
  }
});

// GET /api/bg?path=rel — per-folder background image. Looks for a `.bg.*` file
// in the requested folder, falling back to one in the root, else 404 (the
// frontend then shows its built-in SVG).
const BG_NAMES = ['.bg.jpg', '.bg.jpeg', '.bg.png', '.bg.webp'];

router.get('/bg', async (req, res) => {
  const dirAbs = safeResolve(req.query.path ?? '');
  if (!dirAbs) return res.status(403).end();

  // Try the current folder first, then the served root.
  const candidates = [dirAbs, config.mediaDir];
  for (const dir of candidates) {
    for (const name of BG_NAMES) {
      const file = path.join(dir, name);
      try {
        const stat = await fs.promises.stat(file);
        if (stat.isFile()) {
          res.type(mime.lookup(file) || 'image/jpeg');
          res.setHeader('Cache-Control', 'private, max-age=300');
          return fs.createReadStream(file).pipe(res);
        }
      } catch {
        /* not here — keep looking */
      }
    }
  }
  res.status(404).end();
});

// GET /api/thumb?path=rel — cached thumbnail. For a file this is its own
// image/video thumbnail; for a folder it's a cover taken from a file inside.
router.get('/thumb', async (req, res) => {
  const abs = safeResolve(req.query.path ?? '');
  if (!abs) return res.status(403).end();

  let target = abs;
  try {
    const stat = await fs.promises.stat(abs);
    if (stat.isDirectory()) {
      const cover = await findFolderCover(abs);
      if (!cover) return res.status(404).json({ error: 'No cover' });
      target = cover;
    }
  } catch {
    return res.status(404).end();
  }

  const thumb = await getThumbnail(target);
  if (!thumb) return res.status(404).json({ error: 'No thumbnail' });
  res.type('image/webp');
  res.setHeader('Cache-Control', 'public, max-age=86400');
  fs.createReadStream(thumb).pipe(res);
});

// GET /api/info — server's LAN origins, so the UI can build QR codes that
// resolve from phones/TVs even when the browser is on localhost.
router.get('/info', (_req, res) => {
  const nets = os.networkInterfaces();
  const origins = [];
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] ?? []) {
      if (net.family === 'IPv4' && !net.internal) {
        origins.push(`http://${net.address}:${config.port}`);
      }
    }
  }
  res.json({ origins, port: config.port });
});

// GET /api/text?path=rel — raw UTF-8 contents for text/code viewers.
router.get('/text', async (req, res) => {
  const abs = safeResolve(req.query.path ?? '');
  if (!abs) return res.status(403).json({ error: 'Forbidden path' });
  try {
    const stat = await fs.promises.stat(abs);
    if (!stat.isFile()) return res.status(400).json({ error: 'Not a file' });
    if (stat.size > TEXT_MAX) return res.status(413).json({ error: 'File too large to preview' });
    const content = await fs.promises.readFile(abs, 'utf8');
    res.json({ content, size: stat.size });
  } catch {
    res.status(404).json({ error: 'Not found' });
  }
});

// GET /api/file?path=rel — stream a file with HTTP range support (video/audio seek).
router.get('/file', async (req, res) => {
  const abs = safeResolve(req.query.path ?? '');
  if (!abs) return res.status(403).end();

  let stat;
  try {
    stat = await fs.promises.stat(abs);
  } catch {
    return res.status(404).end();
  }
  if (!stat.isFile()) return res.status(400).end();

  const type = mime.lookup(abs) || 'application/octet-stream';
  const download = req.query.download === '1';

  res.setHeader('Content-Type', type);
  res.setHeader('Accept-Ranges', 'bytes');
  res.setHeader('Cache-Control', 'private, max-age=3600');
  if (download) {
    res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(path.basename(abs))}"`);
  }

  const range = req.headers.range;
  if (range) {
    const match = /bytes=(\d*)-(\d*)/.exec(range);
    if (match) {
      let start = match[1] ? parseInt(match[1], 10) : 0;
      let end = match[2] ? parseInt(match[2], 10) : stat.size - 1;
      if (Number.isNaN(start) || Number.isNaN(end) || start > end || end >= stat.size) {
        res.status(416).setHeader('Content-Range', `bytes */${stat.size}`);
        return res.end();
      }
      res.status(206);
      res.setHeader('Content-Range', `bytes ${start}-${end}/${stat.size}`);
      res.setHeader('Content-Length', end - start + 1);
      return fs.createReadStream(abs, { start, end }).pipe(res);
    }
  }

  res.setHeader('Content-Length', stat.size);
  fs.createReadStream(abs).pipe(res);
});
