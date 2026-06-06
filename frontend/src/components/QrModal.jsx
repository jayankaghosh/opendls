import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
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

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={(e) => e.target === e.currentTarget && onClose()}
        >
          <motion.div
            className="details-card glass"
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ type: 'spring', stiffness: 300, damping: 26 }}
          >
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
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
