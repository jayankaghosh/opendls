import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import os from 'node:os';
import express from 'express';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import { config } from './config.js';
import { login, logout, session, requireAuth } from './auth.js';
import { router as api } from './routes.js';
import { router as p2p } from './p2p.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();

app.use(compression());
app.use(express.json());
app.use(cookieParser());

// In dev the Vite server runs on another port; allow it to send the cookie.
app.use(
  cors({
    origin: (origin, cb) => cb(null, true),
    credentials: true,
  })
);

// --- Auth (public) ---
app.post('/api/login', login);
app.post('/api/logout', logout);
app.get('/api/session', session);

// --- P2P sharing lobby (open, no login) ---
app.use('/p2p', p2p);

// --- Everything else requires a valid session ---
app.use('/api', requireAuth, api);

// --- Serve the built frontend (single-server mode) ---
const clientDir = path.resolve(__dirname, '../../frontend/dist');
if (fs.existsSync(clientDir)) {
  app.use(express.static(clientDir));
  // SPA fallback for client-side routing.
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(clientDir, 'index.html'));
  });
} else {
  app.get('/', (_req, res) => {
    res
      .type('text/plain')
      .send(
        'OpenDLS backend is running, but the frontend has not been built yet.\n' +
          'Run `npm run build` in the frontend folder, or use the Vite dev server.\n'
      );
  });
}

function localIPs() {
  const nets = os.networkInterfaces();
  const ips = [];
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] ?? []) {
      if (net.family === 'IPv4' && !net.internal) ips.push(net.address);
    }
  }
  return ips;
}

app.listen(config.port, '0.0.0.0', () => {
  console.log('\n  OpenDLS is serving:');
  console.log(`    ${config.mediaDir}\n`);
  console.log('  Open on this computer:');
  console.log(`    http://localhost:${config.port}`);
  const ips = localIPs();
  if (ips.length) {
    console.log('\n  Open on your TV / phone (same Wi-Fi):');
    for (const ip of ips) console.log(`    http://${ip}:${config.port}`);
  }
  console.log('');
});
