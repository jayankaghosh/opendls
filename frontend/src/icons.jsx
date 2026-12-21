// Minimal inline SVG icon set (no icon-library dependency).
const base = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round' };

export const Icon = {
  Folder: (p) => (
    <svg width={p.size || 22} height={p.size || 22} viewBox="0 0 24 24" {...base} {...p}>
      <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
    </svg>
  ),
  Image: (p) => (
    <svg width={p.size || 22} height={p.size || 22} viewBox="0 0 24 24" {...base} {...p}>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <circle cx="8.5" cy="9" r="1.5" />
      <path d="m21 16-5-5L5 20" />
    </svg>
  ),
  Video: (p) => (
    <svg width={p.size || 22} height={p.size || 22} viewBox="0 0 24 24" {...base} {...p}>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="m10 9 5 3-5 3z" fill="currentColor" stroke="none" />
    </svg>
  ),
  Audio: (p) => (
    <svg width={p.size || 22} height={p.size || 22} viewBox="0 0 24 24" {...base} {...p}>
      <path d="M9 18V6l10-2v12" />
      <circle cx="6" cy="18" r="3" />
      <circle cx="16" cy="16" r="3" />
    </svg>
  ),
  Pdf: (p) => (
    <svg width={p.size || 22} height={p.size || 22} viewBox="0 0 24 24" {...base} {...p}>
      <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
      <path d="M14 3v5h5" />
    </svg>
  ),
  Code: (p) => (
    <svg width={p.size || 22} height={p.size || 22} viewBox="0 0 24 24" {...base} {...p}>
      <path d="m8 8-4 4 4 4M16 8l4 4-4 4M13 6l-2 12" />
    </svg>
  ),
  Text: (p) => (
    <svg width={p.size || 22} height={p.size || 22} viewBox="0 0 24 24" {...base} {...p}>
      <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
      <path d="M14 3v5h5M8 13h8M8 17h6" />
    </svg>
  ),
  File: (p) => (
    <svg width={p.size || 22} height={p.size || 22} viewBox="0 0 24 24" {...base} {...p}>
      <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
      <path d="M14 3v5h5" />
    </svg>
  ),
  Play: (p) => (
    <svg width={p.size || 34} height={p.size || 34} viewBox="0 0 24 24" fill="currentColor" {...p}>
      <circle cx="12" cy="12" r="11" fill="rgba(0,0,0,0.4)" />
      <path d="m10 8 7 4-7 4z" fill="white" />
    </svg>
  ),
  Search: (p) => (
    <svg width={p.size || 20} height={p.size || 20} viewBox="0 0 24 24" {...base} {...p}>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.2-3.2" />
    </svg>
  ),
  Fullscreen: (p) => (
    <svg width={p.size || 20} height={p.size || 20} viewBox="0 0 24 24" {...base} {...p}>
      <path d="M8 3H5a2 2 0 0 0-2 2v3m13-5h3a2 2 0 0 1 2 2v3M8 21H5a2 2 0 0 1-2-2v-3m13 5h3a2 2 0 0 0 2-2v-3" />
    </svg>
  ),
  Qr: (p) => (
    <svg width={p.size || 20} height={p.size || 20} viewBox="0 0 24 24" {...base} {...p}>
      <rect x="3" y="3" width="7" height="7" rx="1" />
      <rect x="14" y="3" width="7" height="7" rx="1" />
      <rect x="3" y="14" width="7" height="7" rx="1" />
      <path d="M14 14h3v3M21 21v.01M21 14v.01M14 21v.01" />
    </svg>
  ),
  Replay: (p) => (
    <svg width={p.size || 18} height={p.size || 18} viewBox="0 0 24 24" {...base} {...p}>
      <path d="M3 12a9 9 0 1 0 3-6.7L3 8m0-5v5h5" />
    </svg>
  ),
  Close: (p) => (
    <svg width={p.size || 22} height={p.size || 22} viewBox="0 0 24 24" {...base} {...p}>
      <path d="m6 6 12 12M18 6 6 18" />
    </svg>
  ),
  Download: (p) => (
    <svg width={p.size || 20} height={p.size || 20} viewBox="0 0 24 24" {...base} {...p}>
      <path d="M12 3v12m0 0 4-4m-4 4-4-4M5 21h14" />
    </svg>
  ),
  Palette: (p) => (
    <svg width={p.size || 20} height={p.size || 20} viewBox="0 0 24 24" {...base} {...p}>
      <path d="M12 3a9 9 0 1 0 0 18c1.7 0 2-1.3 1.2-2.2-.8-.9-.3-2.3 1-2.3H17a4 4 0 0 0 4-4c0-4.4-4-7.5-9-7.5z" />
      <circle cx="7.5" cy="11.5" r="1" fill="currentColor" stroke="none" />
      <circle cx="11" cy="7.5" r="1" fill="currentColor" stroke="none" />
      <circle cx="15.5" cy="8.5" r="1" fill="currentColor" stroke="none" />
    </svg>
  ),
  Sort: (p) => (
    <svg width={p.size || 20} height={p.size || 20} viewBox="0 0 24 24" {...base} {...p}>
      <path d="M7 4v16m0 0-3-3m3 3 3-3M17 20V4m0 0-3 3m3-3 3 3" />
    </svg>
  ),
  Info: (p) => (
    <svg width={p.size || 20} height={p.size || 20} viewBox="0 0 24 24" {...base} {...p}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5M12 8h.01" />
    </svg>
  ),
  Chevron: (p) => (
    <svg width={p.size || 28} height={p.size || 28} viewBox="0 0 24 24" {...base} {...p}>
      <path d="m9 6 6 6-6 6" />
    </svg>
  ),
  Check: (p) => (
    <svg width={p.size || 16} height={p.size || 16} viewBox="0 0 24 24" {...base} {...p}>
      <path d="m5 12 5 5 9-10" />
    </svg>
  ),
  Share: (p) => (
    <svg width={p.size || 20} height={p.size || 20} viewBox="0 0 24 24" {...base} {...p}>
      <circle cx="18" cy="5" r="3" />
      <circle cx="6" cy="12" r="3" />
      <circle cx="18" cy="19" r="3" />
      <path d="m8.6 10.5 6.8-4M8.6 13.5l6.8 4" />
    </svg>
  ),
  Logout: (p) => (
    <svg width={p.size || 20} height={p.size || 20} viewBox="0 0 24 24" {...base} {...p}>
      <path d="M15 12H4m0 0 4-4m-4 4 4 4M9 4h7a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H9" />
    </svg>
  ),
  // A document page glyph with the file extension printed on it.
  ExtBadge: ({ ext = '', size = 46, ...p }) => {
    const label = ext.slice(0, 4);
    const fontSize = label.length >= 4 ? 9 : label.length === 3 ? 10.5 : 12;
    return (
      <svg width={size} height={size} viewBox="0 0 48 48" {...p}>
        <path
          d="M12 4h16l8 8v28a4 4 0 0 1-4 4H12a4 4 0 0 1-4-4V8a4 4 0 0 1 4-4z"
          fill="rgba(255,255,255,0.10)"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <path d="M28 4v8h8" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
        <rect x="11" y="24" width="26" height="15" rx="3" fill="var(--accent)" opacity="0.92" />
        <text
          x="24"
          y="34.5"
          textAnchor="middle"
          fontSize={fontSize}
          fontWeight="700"
          letterSpacing="0.5"
          fill="#fff"
          fontFamily="-apple-system, system-ui, sans-serif"
        >
          {label}
        </text>
      </svg>
    );
  },
  Logo: (p) => (
    <svg width={p.size || 18} height={p.size || 18} viewBox="0 0 24 24" fill="none" {...p}>
      <path d="M4 8a3 3 0 0 1 3-3h6l3 3h1a3 3 0 0 1 3 3v6a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3z" fill="white" opacity="0.95" />
      <circle cx="12" cy="13" r="2.4" fill="#8b7bff" />
    </svg>
  ),
};

const GLYPHS = {
  directory: Icon.Folder,
  image: Icon.Image,
  video: Icon.Video,
  audio: Icon.Audio,
  pdf: Icon.Pdf,
  code: Icon.Code,
  text: Icon.Text,
  other: Icon.File,
};

export function glyphFor(category) {
  return GLYPHS[category] || Icon.File;
}
