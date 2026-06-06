import 'dotenv/config';
import path from 'node:path';
import fs from 'node:fs';
import os from 'node:os';

function required(name, fallback) {
  const value = process.env[name] ?? fallback;
  if (value === undefined || value === '') {
    console.error(`\n[OpenDLS] Missing required env var: ${name}. See backend/.env.example\n`);
    process.exit(1);
  }
  return value;
}

const MEDIA_DIR = path.resolve(required('MEDIA_DIR'));

if (!fs.existsSync(MEDIA_DIR) || !fs.statSync(MEDIA_DIR).isDirectory()) {
  console.error(`\n[OpenDLS] MEDIA_DIR does not exist or is not a directory:\n  ${MEDIA_DIR}\nEdit backend/.env and point MEDIA_DIR at a real folder.\n`);
  process.exit(1);
}

export const config = {
  mediaDir: MEDIA_DIR,
  password: required('PASSWORD'),
  sessionSecret: required('SESSION_SECRET', 'dev-secret'),
  port: Number(process.env.PORT ?? 4000),
  // Thumbnails are cached here so we don't re-decode media on every request.
  cacheDir: path.join(os.tmpdir(), 'opendls-thumbs'),
};

fs.mkdirSync(config.cacheDir, { recursive: true });
