import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { thumbUrl } from '../api.js';
import { glyphFor, Icon } from '../icons.jsx';
import { formatSize, badgeFor, extOf } from '../format.js';
import { useLongPress } from '../useLongPress.js';

export default function FileCard({ entry, index, onOpen, onDetails, subtitle, focused }) {
  const [thumbOk, setThumbOk] = useState(entry.hasThumb);
  const ref = useRef(null);
  const Glyph = glyphFor(entry.category);
  const badge = badgeFor(entry.category);
  // Unknown file types show their extension as the icon.
  const ext = entry.category === 'other' ? extOf(entry.name) : '';
  // A folder showing a real cover image still needs a "this is a folder" hint.
  const folderCover = entry.isDir && thumbOk;

  const press = useLongPress({
    onClick: () => onOpen(entry),
    onLongPress: () => onDetails(entry),
  });

  // Keep the keyboard/remote-focused card in view.
  useEffect(() => {
    if (focused) ref.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [focused]);

  return (
    <motion.button
      ref={ref}
      className={`card ${focused ? 'focused' : ''}`}
      {...press}
      layout
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.32, delay: Math.min(index * 0.018, 0.4), ease: [0.22, 1, 0.36, 1] }}
      whileHover={{ y: -4, scale: 1.025 }}
      whileTap={{ scale: 0.97 }}
    >
      <div className="thumb">
        {thumbOk ? (
          <img
            src={thumbUrl(entry.path)}
            alt={entry.name}
            loading="lazy"
            onError={() => setThumbOk(false)}
          />
        ) : ext ? (
          <Icon.ExtBadge className="glyph" ext={ext} size={52} />
        ) : (
          <Glyph className="glyph" size={entry.isDir ? 54 : 46} />
        )}
        {badge && <span className="badge">{badge}</span>}
        {folderCover && (
          <span className="folder-chip">
            <Icon.Folder size={13} />
          </span>
        )}
        {entry.category === 'video' && (
          <div className="play-overlay">
            <Icon.Play size={48} />
          </div>
        )}
      </div>
      <div className="meta">
        <div className="name">{entry.name}</div>
        <div className="sub">
          {subtitle ? (
            <span className="loc" title={subtitle}>
              <Icon.Folder size={11} /> {subtitle}
            </span>
          ) : entry.isDir ? (
            'Folder'
          ) : (
            formatSize(entry.size)
          )}
        </div>
      </div>
    </motion.button>
  );
}
