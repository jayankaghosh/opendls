import { Router } from 'express';

// -----------------------------------------------------------------------------
// P2P signaling: a tiny LAN "lobby" so two browsers on the same network can
// discover each other and exchange WebRTC offers/answers/ICE. The server only
// relays these short signaling messages. The files themselves travel directly
// between the peers over a WebRTC data channel and never pass through here.
// No auth: this is a separate, open sharing lobby.
// -----------------------------------------------------------------------------

export const router = Router();

/** id -> { id, name, role: 'send'|'receive', res } */
const peers = new Map();

function send(res, event, data) {
  res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  res.flush?.(); // defeat compression buffering so the event goes out now
}

// The presence list every peer sees (no response objects).
function roster() {
  return [...peers.values()].map((p) => ({ id: p.id, name: p.name, role: p.role }));
}

function broadcast() {
  const list = roster();
  for (const p of peers.values()) send(p.res, 'peers', list);
}

// SSE stream: register this peer, push the roster, relay signals addressed to it.
router.get('/sse', (req, res) => {
  const id = String(req.query.id || '').slice(0, 64);
  const role = req.query.role === 'send' ? 'send' : 'receive';
  const name = String(req.query.name || 'Someone').slice(0, 40) || 'Someone';
  if (!id) return res.status(400).end();

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  peers.set(id, { id, name, role, res });
  send(res, 'hello', { id });
  broadcast();

  const ping = setInterval(() => res.write(':ping\n\n'), 20000);
  req.on('close', () => {
    clearInterval(ping);
    peers.delete(id);
    broadcast();
  });
});

// Relay one signaling message to its target peer.
router.post('/signal', (req, res) => {
  const { from, to, signal } = req.body || {};
  const target = peers.get(to);
  if (!target) return res.status(404).json({ error: 'peer gone' });
  send(target.res, 'signal', { from, signal });
  res.json({ ok: true });
});
