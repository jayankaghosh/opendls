import { useCallback, useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneDark } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { api, fileUrl, downloadUrl } from '../api.js';
import { Icon } from '../icons.jsx';
import { formatSize, formatDate, extOf, parentDir } from '../format.js';
import { loadResume, saveResume, clearResume, formatClock } from '../resume.js';
import QrModal from './QrModal.jsx';

// Video element that remembers and restores playback position.
function VideoPlayer({ entry }) {
  const ref = useRef(null);
  const lastSave = useRef(0);
  const [resumedAt, setResumedAt] = useState(null);

  const onLoaded = () => {
    const v = ref.current;
    if (!v) return;
    const saved = loadResume(entry.path);
    if (saved && (!v.duration || saved.time < v.duration - 12)) {
      v.currentTime = saved.time;
      setResumedAt(saved.time);
    }
  };

  const onTime = () => {
    const v = ref.current;
    if (!v) return;
    const now = v.currentTime;
    if (Math.abs(now - lastSave.current) >= 5) {
      lastSave.current = now;
      saveResume(entry.path, now, v.duration);
    }
  };

  const startOver = () => {
    const v = ref.current;
    clearResume(entry.path);
    setResumedAt(null);
    if (v) {
      v.currentTime = 0;
      v.play();
    }
  };

  // Persist the latest position when leaving this video.
  useEffect(() => {
    const v = ref.current;
    return () => {
      if (v) saveResume(entry.path, v.currentTime, v.duration);
    };
  }, [entry.path]);

  // Auto-hide the "resumed" pill.
  useEffect(() => {
    if (resumedAt == null) return;
    const t = setTimeout(() => setResumedAt(null), 6000);
    return () => clearTimeout(t);
  }, [resumedAt]);

  return (
    <>
      <video
        ref={ref}
        key={entry.path}
        src={fileUrl(entry.path)}
        controls
        autoPlay
        playsInline
        onLoadedMetadata={onLoaded}
        onTimeUpdate={onTime}
        onEnded={() => clearResume(entry.path)}
      >
        Your browser cannot play this video format.
      </video>
      {resumedAt != null && (
        <div className="resume-pill glass pop-in">
          <Icon.Replay size={16} />
          <span>Resumed from {formatClock(resumedAt)}</span>
          <button onClick={startOver}>Start over</button>
        </div>
      )}
    </>
  );
}

function langFromName(name) {
  const ext = name.split('.').pop().toLowerCase();
  const map = {
    js: 'javascript', jsx: 'jsx', ts: 'typescript', tsx: 'tsx', py: 'python',
    rb: 'ruby', go: 'go', rs: 'rust', java: 'java', c: 'c', h: 'c', cpp: 'cpp',
    cc: 'cpp', hpp: 'cpp', cs: 'csharp', php: 'php', swift: 'swift', kt: 'kotlin',
    sh: 'bash', bash: 'bash', zsh: 'bash', yml: 'yaml', yaml: 'yaml', json: 'json',
    html: 'markup', htm: 'markup', xml: 'markup', css: 'css', scss: 'scss',
    sql: 'sql', toml: 'toml', ini: 'ini', vue: 'markup', svelte: 'markup',
  };
  return map[ext] || 'text';
}

function TextViewer({ entry }) {
  const [state, setState] = useState({ loading: true, content: '', error: '' });
  const isMarkdown = /\.(md|markdown)$/i.test(entry.name);

  useEffect(() => {
    let alive = true;
    setState({ loading: true, content: '', error: '' });
    api
      .text(entry.path)
      .then((d) => alive && setState({ loading: false, content: d.content, error: '' }))
      .catch((e) => alive && setState({ loading: false, content: '', error: e.message }));
    return () => {
      alive = false;
    };
  }, [entry.path]);

  if (state.loading) return <div className="spinner" />;
  if (state.error)
    return (
      <div className="unsupported">
        <Icon.Text size={56} />
        <div>{state.error}</div>
      </div>
    );

  return (
    <div className="text-stage glass">
      <div className="text-scroll">
        {isMarkdown ? (
          <div className="markdown-body">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{state.content}</ReactMarkdown>
          </div>
        ) : (
          <SyntaxHighlighter
            language={langFromName(entry.name)}
            style={oneDark}
            customStyle={{ background: 'transparent', margin: 0, padding: 0, fontSize: '13.5px' }}
            showLineNumbers
            wrapLongLines
          >
            {state.content}
          </SyntaxHighlighter>
        )}
      </div>
    </div>
  );
}

function Stage({ entry }) {
  switch (entry.category) {
    case 'image':
      return <img key={entry.path} src={fileUrl(entry.path)} alt={entry.name} />;
    case 'video':
      return <VideoPlayer entry={entry} />;
    case 'audio':
      return (
        <div className="audio-stage glass">
          <div className="disc">
            <div className="hole" />
          </div>
          <h2>{entry.name}</h2>
          <audio src={fileUrl(entry.path)} controls autoPlay />
        </div>
      );
    case 'pdf':
      return <iframe title={entry.name} src={fileUrl(entry.path)} />;
    case 'text':
    case 'code':
      return <TextViewer entry={entry} />;
    default: {
      const ext = extOf(entry.name);
      const rows = [
        ['Type', ext ? `${ext} file` : 'File'],
        ['Size', formatSize(entry.size) || '—'],
        ['Modified', formatDate(entry.mtime) || '—'],
        ['Location', `/${parentDir(entry.path) === '/' ? '' : parentDir(entry.path)}`],
        ['MIME', entry.mime || 'application/octet-stream'],
      ];
      return (
        <div className="details-card glass pop-in">
          <div className="details-icon">
            {ext ? <Icon.ExtBadge ext={ext} size={72} /> : <Icon.File size={64} />}
          </div>
          <h2 className="details-name" title={entry.name}>
            {entry.name}
          </h2>
          <p className="details-hint">This file type can’t be previewed in the browser.</p>
          <dl className="details-table">
            {rows.map(([k, v]) => (
              <div className="details-row" key={k}>
                <dt>{k}</dt>
                <dd title={v}>{v}</dd>
              </div>
            ))}
          </dl>
          <a className="btn details-download" href={downloadUrl(entry.path)}>
            <Icon.Download size={18} /> Download
          </a>
        </div>
      );
    }
  }
}

export default function Viewer({ items = [], index = null, onIndexChange, onClose, origin }) {
  // index === null means the viewer is closed; only a real index shows an entry.
  const entry = index == null ? null : items[index] ?? null;
  const many = items.length > 1;
  const stageRef = useRef(null);
  const [qrOpen, setQrOpen] = useState(false);

  const go = useCallback(
    (delta) => {
      if (!many) return;
      const next = (index + delta + items.length) % items.length; // wrap around
      onIndexChange?.(next);
    },
    [index, items.length, many, onIndexChange]
  );

  const toggleFullscreen = () => {
    const el = stageRef.current?.querySelector('video') || stageRef.current;
    if (!el) return;
    if (document.fullscreenElement) document.exitFullscreen?.();
    else el.requestFullscreen?.();
  };

  // Keyboard: Escape closes, arrows navigate, f toggles fullscreen.
  useEffect(() => {
    if (!entry) return;
    const onKey = (e) => {
      if (e.key === 'Escape' && !document.fullscreenElement) onClose();
      else if (e.key === 'ArrowRight') go(1);
      else if (e.key === 'ArrowLeft') go(-1);
      else if (e.key === 'f' || e.key === 'F') toggleFullscreen();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [entry, go, onClose]);

  const fileLink = entry ? `${origin || window.location.origin}${fileUrl(entry.path)}` : '';

  if (!entry) return null;
  return (
        <div
          className="viewer-backdrop"
          onClick={(e) => e.target === e.currentTarget && onClose()}
        >
          <div className="viewer-bar glass" style={{ margin: 12, borderRadius: 18 }}>
            <button className="icon-btn" onClick={onClose} aria-label="Close">
              <Icon.Close />
            </button>
            <div style={{ minWidth: 0, flex: 1 }}>
              <div className="title">{entry.name}</div>
              <div className="sub">
                {formatSize(entry.size)}
                {many && ` · ${index + 1} of ${items.length}`}
              </div>
            </div>
            <button className="icon-btn" onClick={() => setQrOpen(true)} aria-label="Open on phone" title="Open on phone">
              <Icon.Qr />
            </button>
            {(entry.category === 'video' || entry.category === 'image') && (
              <button className="icon-btn" onClick={toggleFullscreen} aria-label="Fullscreen" title="Fullscreen (f)">
                <Icon.Fullscreen />
              </button>
            )}
            <a className="icon-btn" href={downloadUrl(entry.path)} aria-label="Download" title="Download">
              <Icon.Download />
            </a>
          </div>

          {many && (
            <button
              className="viewer-nav prev"
              onClick={() => go(-1)}
              aria-label="Previous"
            >
              <Icon.Chevron size={30} style={{ transform: 'rotate(180deg)' }} />
            </button>
          )}
          {many && (
            <button className="viewer-nav next" onClick={() => go(1)} aria-label="Next">
              <Icon.Chevron size={30} />
            </button>
          )}

          <div
            key={entry.path}
            ref={stageRef}
            className="viewer-stage"
            onClick={(e) => e.target === e.currentTarget && onClose()}
          >
            <Stage entry={entry} />
          </div>

          <QrModal
            open={qrOpen}
            url={fileLink}
            title="Open this file on your phone"
            subtitle={entry.name}
            onClose={() => setQrOpen(false)}
          />
        </div>
  );
}
