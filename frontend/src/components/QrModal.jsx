import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Icon } from '../icons.jsx';

// Shows a scannable QR for `url`. `title`/`subtitle` describe what it opens.
export default function QrModal({ open, url, title, subtitle, onClose }) {
  const [dataUrl, setDataUrl] = useState('');

  useEffect(() => {
    if (!open || !url) return;
    let alive = true;
    QRCode.toDataURL(url, { width: 320, margin: 1, color: { dark: '#0a0a14ff', light: '#ffffffff' } })
      .then((d) => alive && setDataUrl(d))
      .catch(() => alive && setDataUrl(''));
    return () => {
      alive = false;
    };
  }, [open, url]);

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  if (!open) return null;
  return (
    <div
      className="modal-backdrop"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
          <div className="details-card glass pop-in">
            <button className="icon-btn details-close" onClick={onClose} aria-label="Close">
              <Icon.Close size={18} />
            </button>
            <h2 className="details-name">{title || 'Open on another device'}</h2>
            <p className="details-hint">{subtitle || 'Scan with your phone or TV camera'}</p>
            <div className="qr-frame">
              {dataUrl ? <img src={dataUrl} alt="QR code" /> : <div className="spinner" />}
            </div>
            <a className="qr-url" href={url} target="_blank" rel="noreferrer" title={url}>
              {url}
            </a>
      </div>
    </div>
  );
}
