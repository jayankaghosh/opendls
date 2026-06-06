import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import sharp from 'sharp';
import ffmpeg from 'fluent-ffmpeg';
import ffmpegPath from 'ffmpeg-static';
import { config } from './config.js';
import { categoryFor } from './paths.js';

if (ffmpegPath) ffmpeg.setFfmpegPath(ffmpegPath);

const THUMB = 480; // longest edge, in px
const inflight = new Map(); // de-duplicate concurrent requests for the same thumb

function cacheKeyFor(abs, stat) {
  const h = crypto.createHash('sha1');
  h.update(`${abs}:${stat.size}:${stat.mtimeMs}`);
  return path.join(config.cacheDir, `${h.digest('hex')}.webp`);
}

async function makeImageThumb(abs, out) {
  await sharp(abs, { failOn: 'none' })
    .rotate() // respect EXIF orientation
    .resize(THUMB, THUMB, { fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 72 })
    .toFile(out);
}

// Grab a single frame with a direct ffmpeg seek. We deliberately avoid
// fluent-ffmpeg's screenshots()/ffprobe path because ffmpeg-static ships no
// ffprobe binary — percentage timestamps would always fail. Seeking by a fixed
// number of seconds needs no duration probe; short clips fall back to t=0.
function makeVideoThumb(abs, out) {
  const grabbed = out.replace(/\.webp$/, '.png');

  const grabAt = (seek) =>
    new Promise((resolve, reject) => {
      ffmpeg(abs)
        .inputOptions(['-ss', String(seek)])
        .outputOptions(['-frames:v', '1', '-update', '1', '-vf', `scale=${THUMB}:-1:force_original_aspect_ratio=decrease`])
        .output(grabbed)
        .on('end', resolve)
        .on('error', reject)
        .run();
    });

  const toWebp = async () => {
    await sharp(grabbed)
      .resize(THUMB, THUMB, { fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 72 })
      .toFile(out);
    fs.promises.unlink(grabbed).catch(() => {});
  };

  // Try a few seconds in (skips black intros); retry from the start for clips
  // shorter than the seek point.
  return grabAt(3)
    .catch(() => grabAt(0))
    .then(toWebp);
}

/**
 * Returns the absolute path to a cached thumbnail for `abs`, generating it on
 * demand. Returns null when no thumbnail is possible (caller shows an icon).
 */
export async function getThumbnail(abs) {
  let stat;
  try {
    stat = await fs.promises.stat(abs);
  } catch {
    return null;
  }
  if (!stat.isFile()) return null;

  const cat = categoryFor(abs);
  if (cat !== 'image' && cat !== 'video') return null;

  const out = cacheKeyFor(abs, stat);
  try {
    await fs.promises.access(out);
    return out; // cache hit
  } catch {
    /* miss — generate below */
  }

  if (inflight.has(out)) return inflight.get(out);

  const job = (async () => {
    try {
      if (cat === 'image') await makeImageThumb(abs, out);
      else await makeVideoThumb(abs, out);
      return out;
    } catch (err) {
      console.warn(`[OpenDLS] thumbnail failed for ${abs}: ${err.message}`);
      return null;
    } finally {
      inflight.delete(out);
    }
  })();

  inflight.set(out, job);
  return job;
}
