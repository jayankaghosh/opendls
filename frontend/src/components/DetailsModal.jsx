import { useEffect } from 'react';
import { downloadUrl } from '../api.js';
import { Icon } from '../icons.jsx';
import { formatSize, formatDate, extOf, parentDir, badgeFor } from '../format.js';

function typeLabel(entry) {
  if (entry.isDir) return 'Folder';
  const ext = extOf(entry.name);
  const cat = badgeFor(entry.category);
  if (ext) return `${ext} ${cat ? cat.toLowerCase() : 'file'}`;
  return cat ? `${cat.charAt(0)}${cat.slice(1).toLowerCase()}` : 'File';
}

export default function DetailsModal({ entry, onClose }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const ext = entry && !entry.isDir ? extOf(entry.name) : '';
  const loc = entry ? `/${parentDir(entry.path) === '/' ? '' : parentDir(entry.path)}` : '';

  const rows = entry
    ? [
        ['Type', typeLabel(entry)],
        !entry.isDir && ['Size', formatSize(entry.size) || '—'],
        ['Modified', formatDate(entry.mtime) || '—'],
        ['Location', loc],
        !entry.isDir && ['MIME', entry.mime || 'application/octet-stream'],
      ].filter(Boolean)
    : [];

  if (!entry) return null;
  return (
    <div
      className="modal-backdrop"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
          <div className="details-card glass pop-in">
            <button className="icon-btn details-close" onClick={onClose} aria-label="Close">
              <Icon.Close size={18} />
            </button>
            <div className="details-icon">
              {entry.isDir ? (
                <Icon.Folder size={60} />
              ) : ext ? (
                <Icon.ExtBadge ext={ext} size={68} />
              ) : (
                <Icon.File size={60} />
              )}
            </div>
            <h2 className="details-name" title={entry.name}>
              {entry.name}
            </h2>
            <dl className="details-table">
              {rows.map(([k, v]) => (
                <div className="details-row" key={k}>
                  <dt>{k}</dt>
                  <dd title={v}>{v}</dd>
                </div>
              ))}
            </dl>
            {!entry.isDir && (
              <a className="btn details-download" href={downloadUrl(entry.path)}>
                <Icon.Download size={18} /> Download
              </a>
            )}
      </div>
    </div>
  );
}
