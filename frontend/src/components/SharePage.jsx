import { useCallback, useEffect, useRef, useState } from 'react';
import { Icon } from '../icons.jsx';
import { formatSize } from '../format.js';

// -----------------------------------------------------------------------------
// Open, no-login peer-to-peer sharing (served at /share).
//
// Two devices on the same Wi-Fi open this page. One picks "Receive" and waits;
// the other picks "Send", sees the waiting receivers, chooses one, and picks
// files. The files stream directly device-to-device over a WebRTC data channel.
// The server only relays the initial WebRTC handshake (see backend/src/p2p.js);
// no file bytes pass through it. On a LAN, host ICE candidates connect without
// any STUN/TURN server.
// -----------------------------------------------------------------------------

const CHUNK = 16 * 1024;
const HIGH_WATER = 8 * 1024 * 1024; // pause sending when the channel is this full
const rid = () => Math.random().toString(36).slice(2, 10);

function postSignal(from, to, signal) {
  return fetch('/p2p/signal', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ from, to, signal }),
  }).catch(() => {});
}

export default function SharePage() {
  const [name, setName] = useState(() => localStorage.getItem('opendls-name') || '');
  const [mode, setMode] = useState(null); // 'send' | 'receive'
  const [peers, setPeers] = useState([]);
  const [status, setStatus] = useState('');
  const [sendList, setSendList] = useState([]); // [{id,name,size,sent,done}]
  const [recvList, setRecvList] = useState([]); // [{id,name,size,received,url,done}]

  const idRef = useRef(rid());
  const pcRef = useRef(null);
  const pendingIce = useRef([]);
  const fileInput = useRef(null);
  const targetRef = useRef(null);

  // --- progress helpers (keyed by id, safe against re-renders) ---
  const bump = (setter, id, patch) =>
    setter((list) => list.map((f) => (f.id === id ? { ...f, ...patch } : f)));

  const newPC = useCallback((remoteId) => {
    const pc = new RTCPeerConnection({ iceServers: [] });
    pc.onicecandidate = (e) => {
      if (e.candidate) postSignal(idRef.current, remoteId, { type: 'ice', candidate: e.candidate });
    };
    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'failed') setStatus('Connection failed. Try again.');
      else if (pc.connectionState === 'connected') setStatus('Connected');
    };
    return pc;
  }, []);

  const flushIce = async (pc) => {
    for (const c of pendingIce.current) await pc.addIceCandidate(c).catch(() => {});
    pendingIce.current = [];
  };

  // Receiver: wire up the incoming data channel and reassemble files.
  const setupRecv = useCallback((dc) => {
    dc.binaryType = 'arraybuffer';
    let cur = null;
    dc.onmessage = (e) => {
      if (typeof e.data === 'string') {
        const m = JSON.parse(e.data);
        if (m.kind === 'file-start') {
          cur = { id: m.fid, name: m.name, size: m.size, received: 0, chunks: [], done: false };
          setRecvList((l) => [...l, { id: m.fid, name: m.name, size: m.size, received: 0, url: '', done: false }]);
          setStatus(`Receiving ${m.name}…`);
        } else if (m.kind === 'file-end' && cur) {
          const url = URL.createObjectURL(new Blob(cur.chunks));
          bump(setRecvList, cur.id, { url, done: true, received: cur.size });
          cur = null;
        } else if (m.kind === 'all-done') {
          setStatus('All files received');
        }
      } else if (cur) {
        cur.chunks.push(e.data);
        cur.received += e.data.byteLength;
        bump(setRecvList, cur.id, { received: cur.received });
      }
    };
  }, []);

  // Sender: push files over the open data channel, respecting backpressure.
  const sendFiles = async (dc, files) => {
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const fid = `${idRef.current}-${Date.now()}-${i}`;
      setSendList((l) => [...l, { id: fid, name: file.name, size: file.size, sent: 0, done: false }]);
      dc.send(JSON.stringify({ kind: 'file-start', fid, name: file.name, size: file.size }));
      let offset = 0;
      while (offset < file.size) {
        if (dc.bufferedAmount > HIGH_WATER) {
          await new Promise((r) => {
            dc.onbufferedamountlow = () => { dc.onbufferedamountlow = null; r(); };
          });
        }
        const buf = await file.slice(offset, offset + CHUNK).arrayBuffer();
        dc.send(buf);
        offset += buf.byteLength;
        bump(setSendList, fid, { sent: offset });
      }
      dc.send(JSON.stringify({ kind: 'file-end', fid }));
      bump(setSendList, fid, { done: true });
    }
    dc.send(JSON.stringify({ kind: 'all-done' }));
    setStatus('All files sent');
  };

  // Relay handler shared by both roles.
  const handleSignal = useCallback(async (from, signal) => {
    let pc = pcRef.current;
    if (signal.type === 'offer') {
      pc = newPC(from);
      pcRef.current = pc;
      pc.ondatachannel = (e) => setupRecv(e.channel);
      await pc.setRemoteDescription(signal.sdp);
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      postSignal(idRef.current, from, { type: 'answer', sdp: answer });
      await flushIce(pc);
      setStatus('Incoming files…');
    } else if (signal.type === 'answer' && pc) {
      await pc.setRemoteDescription(signal.sdp);
      await flushIce(pc);
    } else if (signal.type === 'ice') {
      if (pc && pc.remoteDescription) await pc.addIceCandidate(signal.candidate).catch(() => {});
      else pendingIce.current.push(signal.candidate);
    }
  }, [newPC, setupRecv]);

  // Join the lobby for the chosen role; leave on unmount / role change.
  useEffect(() => {
    if (!mode) return;
    const es = new EventSource(
      `/p2p/sse?id=${idRef.current}&role=${mode}&name=${encodeURIComponent(name || 'Someone')}`
    );
    es.addEventListener('peers', (e) => setPeers(JSON.parse(e.data)));
    es.addEventListener('signal', (e) => {
      const { from, signal } = JSON.parse(e.data);
      handleSignal(from, signal);
    });
    return () => {
      es.close();
      pcRef.current?.close();
      pcRef.current = null;
      pendingIce.current = [];
    };
  }, [mode, name, handleSignal]);

  // Sender picked a receiver → open the file picker → start the transfer.
  const chooseReceiver = (peerId) => {
    targetRef.current = peerId;
    fileInput.current?.click();
  };

  const onFilesPicked = async (e) => {
    const files = [...e.target.files];
    e.target.value = '';
    if (!files.length || !targetRef.current) return;
    setSendList([]);
    const pc = newPC(targetRef.current);
    pcRef.current = pc;
    const dc = pc.createDataChannel('files');
    dc.binaryType = 'arraybuffer';
    dc.bufferedAmountLowThreshold = 256 * 1024;
    dc.onopen = () => sendFiles(dc, files);
    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);
    postSignal(idRef.current, targetRef.current, { type: 'offer', sdp: offer });
    setStatus('Connecting…');
  };

  const saveName = () => {
    localStorage.setItem('opendls-name', name.trim());
  };

  // ---- Screens ----
  if (!mode) {
    return (
      <div className="share-wrap">
        <div className="share-card glass">
          <div className="share-head">
            <span className="logo"><Icon.Logo size={20} /></span>
            <h1>Quick Share</h1>
            <p>Send files directly between devices on this Wi-Fi. No sign-in.</p>
          </div>
          <input
            type="text"
            placeholder="Your name (so others can spot you)"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onBlur={saveName}
          />
          <div className="share-choices">
            <button className="share-choice" onClick={() => { saveName(); setMode('send'); }}>
              <Icon.Download size={30} style={{ transform: 'rotate(180deg)' }} />
              <strong>Send</strong>
              <span>Pick files to send</span>
            </button>
            <button className="share-choice" onClick={() => { saveName(); setMode('receive'); }}>
              <Icon.Download size={30} />
              <strong>Receive</strong>
              <span>Wait for incoming files</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  const receivers = peers.filter((p) => p.role === 'receive' && p.id !== idRef.current);

  return (
    <div className="share-wrap">
      <div className="share-card glass">
        <div className="share-topline">
          <button className="icon-btn" onClick={() => setMode(null)} aria-label="Back">
            <Icon.Chevron size={22} style={{ transform: 'rotate(180deg)' }} />
          </button>
          <h1>{mode === 'send' ? 'Send files' : 'Receiving'}</h1>
        </div>

        {mode === 'send' ? (
          <>
            <p className="share-sub">
              {receivers.length ? 'Tap a device to send files to it.' : 'Waiting for a device to tap “Receive”…'}
            </p>
            <div className="peer-list">
              {receivers.map((p) => (
                <button key={p.id} className="peer" onClick={() => chooseReceiver(p.id)}>
                  <span className="peer-dot" />
                  <span className="peer-name">{p.name}</span>
                  <Icon.Chevron size={18} />
                </button>
              ))}
            </div>
            {sendList.length > 0 && (
              <div className="xfer-list">
                {sendList.map((f) => (
                  <div className="xfer" key={f.id}>
                    <div className="xfer-row">
                      <span className="xfer-name">{f.name}</span>
                      <span className="xfer-pct">{f.done ? 'Sent' : `${Math.round((f.sent / f.size) * 100) || 0}%`}</span>
                    </div>
                    <div className="bar"><i style={{ width: `${(f.sent / f.size) * 100 || 0}%` }} /></div>
                  </div>
                ))}
              </div>
            )}
          </>
        ) : (
          <>
            <p className="share-sub">You’re visible as “{name || 'Someone'}”. Keep this open and ask the sender to pick you.</p>
            {recvList.length === 0 ? (
              <div className="share-idle"><div className="spinner" /><span>Waiting for files…</span></div>
            ) : (
              <div className="xfer-list">
                {recvList.map((f) => (
                  <div className="xfer" key={f.id}>
                    <div className="xfer-row">
                      <span className="xfer-name">{f.name}</span>
                      <span className="xfer-pct">
                        {f.done ? formatSize(f.size) : `${Math.round((f.received / f.size) * 100) || 0}%`}
                      </span>
                    </div>
                    <div className="bar"><i style={{ width: `${(f.received / f.size) * 100 || 0}%` }} /></div>
                    {f.done && (
                      <a className="btn xfer-save" href={f.url} download={f.name}>
                        <Icon.Download size={16} /> Save
                      </a>
                    )}
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {status && <div className="share-status">{status}</div>}
      </div>
      <input ref={fileInput} type="file" multiple hidden onChange={onFilesPicked} />
    </div>
  );
}
