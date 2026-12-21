import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api } from './api.js';
import { Icon } from './icons.jsx';
import { groupFor, parentDir, isViewable } from './format.js';
import { applyTheme, loadTheme } from './themes.js';
import Login from './components/Login.jsx';
import FileCard from './components/FileCard.jsx';
import FilterBar from './components/FilterBar.jsx';
import Viewer from './components/Viewer.jsx';
import DetailsModal from './components/DetailsModal.jsx';
import QrModal from './components/QrModal.jsx';
import ThemeMenu from './components/ThemeMenu.jsx';
import SortMenu, { sortEntries } from './components/SortMenu.jsx';
import SharePage from './components/SharePage.jsx';

// Current folder is kept in the URL (?path=…) so refresh and Back/Forward work.
function pathFromUrl() {
  try {
    return new URLSearchParams(window.location.search).get('path') || '';
  } catch {
    return '';
  }
}

// How many columns the responsive grid currently renders (for arrow-key nav).
function columnCount(gridEl) {
  if (!gridEl) return 1;
  const cols = getComputedStyle(gridEl).gridTemplateColumns.split(' ').filter(Boolean).length;
  return Math.max(1, cols);
}

function Breadcrumb({ path, rootName, onNavigate }) {
  const parts = path ? path.split('/') : [];
  return (
    <div className="crumbs">
      <button className={parts.length === 0 ? 'current' : ''} onClick={() => onNavigate('')}>
        {rootName}
      </button>
      {parts.map((part, i) => {
        const sub = parts.slice(0, i + 1).join('/');
        const last = i === parts.length - 1;
        return (
          <span key={sub} style={{ display: 'inline-flex', alignItems: 'center' }}>
            <span className="sep">›</span>
            <button className={last ? 'current' : ''} onClick={() => onNavigate(sub)}>
              {part}
            </button>
          </span>
        );
      })}
    </div>
  );
}

function SearchBox({ value, onChange, onClear }) {
  return (
    <div className="searchbox">
      <Icon.Search size={18} />
      <input
        type="text"
        inputMode="search"
        placeholder="Search files & folders…"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      {value && (
        <button className="search-clear" onClick={onClear} aria-label="Clear search">
          <Icon.Close size={16} />
        </button>
      )}
    </div>
  );
}

function countByGroup(entries) {
  const counts = {};
  for (const e of entries) {
    const g = groupFor(e);
    counts[g] = (counts[g] || 0) + 1;
  }
  return counts;
}

function Browser({ onLogout, theme, onThemeChange, onDirChange, origin }) {
  const [path, setPath] = useState(pathFromUrl);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Popups
  const [viewerIndex, setViewerIndex] = useState(null); // index into `viewable`
  const [details, setDetails] = useState(null); // entry shown in the details modal
  const [navQr, setNavQr] = useState(false); // "open this folder on phone" QR

  // Search state
  const [query, setQuery] = useState('');
  const [results, setResults] = useState(null);
  const [searching, setSearching] = useState(false);

  // Filters + sort
  const [filters, setFilters] = useState(new Set());
  const [sort, setSort] = useState('name');

  // Keyboard / TV-remote grid focus
  const [focusIndex, setFocusIndex] = useState(-1);
  const gridRef = useRef(null);

  // Latest values made available to the history/popstate handlers.
  const viewableRef = useRef([]);
  const entriesRef = useRef([]);
  const pathRef = useRef('');
  const pushedRef = useRef(false); // did we add a history entry for the open popup?

  const searchActive = query.trim().length > 0;

  const load = useCallback((p) => {
    setLoading(true);
    setError('');
    api
      .list(p)
      .then((d) => {
        setData(d);
        setLoading(false);
      })
      .catch((e) => {
        setError(e.message);
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    load(path);
  }, [path, load]);

  // Tell App which folder we're in so it can pick that folder's background.
  useEffect(() => {
    onDirChange?.(path);
  }, [path, onDirChange]);

  // Debounced recursive search from the root.
  useEffect(() => {
    const q = query.trim();
    if (!q) {
      setResults(null);
      setSearching(false);
      return;
    }
    setSearching(true);
    const t = setTimeout(() => {
      api
        .search(q, '')
        .then((d) => setResults({ entries: d.entries, truncated: d.truncated }))
        .catch(() => setResults({ entries: [], truncated: false }))
        .finally(() => setSearching(false));
    }, 250);
    return () => clearTimeout(t);
  }, [query]);

  // Reset filters + grid focus whenever the listing context changes.
  useEffect(() => {
    setFilters(new Set());
    setFocusIndex(-1);
  }, [path, searchActive]);

  const goToFolder = (p) => {
    setQuery('');
    setResults(null);
    setViewerIndex(null);
    setDetails(null);
    setPath(p);
    pushedRef.current = false;
    // Reflect the folder in the URL so refresh/Back/Forward behave.
    const url = p ? `?path=${encodeURIComponent(p)}` : window.location.pathname;
    if (p !== pathFromUrl()) window.history.pushState({ path: p }, '', url);
  };

  // Which entries are we displaying? Search results override the listing.
  const sourceEntries = searchActive ? results?.entries ?? [] : data?.entries ?? [];
  const counts = useMemo(() => countByGroup(sourceEntries), [sourceEntries]);
  const shown = useMemo(() => {
    const filtered = filters.size === 0 ? sourceEntries : sourceEntries.filter((e) => filters.has(groupFor(e)));
    return sortEntries(filtered, sort);
  }, [sourceEntries, filters, sort]);

  // Viewable media (in display order) powers the viewer's prev/next navigation.
  const viewable = useMemo(() => shown.filter((e) => !e.isDir && isViewable(e)), [shown]);

  // Keep history handlers in sync with the latest render.
  viewableRef.current = viewable;
  entriesRef.current = sourceEntries;
  pathRef.current = path;

  // ----- Popups (viewer / details) live in the URL so Back closes them -----
  const pushPopup = (kind, filePath) => {
    const params = new URLSearchParams(window.location.search);
    params.delete('view');
    params.delete('info');
    params.set(kind, filePath);
    window.history.pushState({ [kind]: filePath }, '', `?${params.toString()}`);
    pushedRef.current = true;
  };
  // Closing a popup steps back when we added a history entry (so the ✕ and the
  // Back button behave identically); otherwise (deep-link / refresh) we just
  // strip the param so closing never navigates away from the app.
  const closePopup = () => {
    if (pushedRef.current) {
      window.history.back();
      return;
    }
    const params = new URLSearchParams(window.location.search);
    params.delete('view');
    params.delete('info');
    const qs = params.toString();
    window.history.replaceState({}, '', qs ? `?${qs}` : window.location.pathname);
    setViewerIndex(null);
    setDetails(null);
  };

  const applyPopupFromUrl = () => {
    const params = new URLSearchParams(window.location.search);
    const view = params.get('view');
    const info = params.get('info');
    if (view) {
      const idx = viewableRef.current.findIndex((e) => e.path === view);
      setViewerIndex(idx >= 0 ? idx : null);
      setDetails(null);
    } else if (info) {
      setViewerIndex(null);
      setDetails(entriesRef.current.find((e) => e.path === info) || null);
    } else {
      setViewerIndex(null);
      setDetails(null);
    }
  };

  // Browser Back/Forward → reconcile folder + popups from the URL.
  useEffect(() => {
    const onPop = () => {
      const newPath = pathFromUrl();
      if (newPath !== pathRef.current) {
        setQuery('');
        setResults(null);
      }
      setPath(newPath);
      applyPopupFromUrl();
      pushedRef.current = false; // the entry we may have pushed is now consumed
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Reopen a popup encoded in the URL once its folder's listing is loaded
  // (handles refresh / Forward into a previously-open file).
  useEffect(() => {
    if (data) applyPopupFromUrl();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

  const open = (entry) => {
    if (entry.isDir) return goToFolder(entry.path);
    if (isViewable(entry)) {
      const idx = viewable.findIndex((e) => e.path === entry.path);
      setViewerIndex(idx >= 0 ? idx : 0);
      pushPopup('view', entry.path);
    } else {
      setDetails(entry); // unknown type → details popup with download
      pushPopup('info', entry.path);
    }
  };

  const openDetails = (entry) => {
    setDetails(entry);
    pushPopup('info', entry.path);
  };

  // Page through the viewer without stacking history entries.
  const navigateViewer = (idx) => {
    setViewerIndex(idx);
    const e = viewableRef.current[idx];
    if (!e) return;
    const params = new URLSearchParams(window.location.search);
    params.set('view', e.path);
    params.delete('info');
    window.history.replaceState({ view: e.path }, '', `?${params.toString()}`);
  };

  const toggleFilter = (key) =>
    setFilters((prev) => {
      const next = new Set(prev);
      next.has(key) ? next.delete(key) : next.add(key);
      return next;
    });

  // Arrow-key / TV-remote navigation over the grid.
  useEffect(() => {
    if (viewerIndex !== null || details || navQr) return; // popups own the keys
    const onKey = (e) => {
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      const n = shown.length;

      if (['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
        if (n === 0) return;
        e.preventDefault();
        const cols = columnCount(gridRef.current);
        setFocusIndex((i) => {
          let idx = i < 0 ? 0 : i;
          if (e.key === 'ArrowRight') idx = Math.min(n - 1, idx + 1);
          else if (e.key === 'ArrowLeft') idx = Math.max(0, idx - 1);
          else if (e.key === 'ArrowDown') idx = Math.min(n - 1, idx + cols);
          else if (e.key === 'ArrowUp') idx = Math.max(0, idx - cols);
          return idx;
        });
      } else if (e.key === 'Enter') {
        if (focusIndex >= 0 && shown[focusIndex]) open(shown[focusIndex]);
      } else if (e.key === 'Backspace' && !searchActive && path) {
        e.preventDefault();
        goToFolder(path.split('/').slice(0, -1).join('/')); // up one folder
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [viewerIndex, details, navQr, shown, focusIndex, path, searchActive]);

  const busy = searchActive ? searching && !results : loading;
  // URL for the QR "open this folder on another device".
  const folderUrl = `${origin || window.location.origin}/${path ? `?path=${encodeURIComponent(path)}` : ''}`;

  return (
    <div className="app">
      <div className="topbar glass">
        <div className="brand">
          <span className="logo">
            <Icon.Logo size={17} />
          </span>
          <span>
            OpenDLS <small>home media</small>
          </span>
        </div>
        <div className="spacer" />
        <SearchBox value={query} onChange={setQuery} onClear={() => setQuery('')} />
        <div className="toolbar">
          <button
            className="icon-btn"
            onClick={() => setNavQr(true)}
            title="Open this view on another device"
            aria-label="Open on another device"
          >
            <Icon.Qr />
          </button>
          <a className="icon-btn" href="/share" title="Quick Share (device to device)" aria-label="Quick Share">
            <Icon.Share />
          </a>
          <SortMenu sort={sort} onChange={setSort} />
          <ThemeMenu theme={theme} onChange={onThemeChange} />
          <button className="icon-btn" onClick={onLogout} title="Sign out" aria-label="Sign out">
            <Icon.Logout />
          </button>
        </div>
      </div>

      <div className="subbar">
        {searchActive ? (
          <div className="crumbs">
            <button className="current">
              {searching
                ? 'Searching…'
                : `${sourceEntries.length} result${sourceEntries.length === 1 ? '' : 's'} for “${query.trim()}”`}
            </button>
            {results?.truncated && <span className="sub-note">showing first {sourceEntries.length}</span>}
          </div>
        ) : (
          <Breadcrumb path={path} rootName="Home" onNavigate={goToFolder} />
        )}
        <div className="spacer" />
        <FilterBar
          counts={counts}
          active={filters}
          onToggle={toggleFilter}
          onClear={() => setFilters(new Set())}
        />
      </div>

      <div className="content">
        {busy ? (
          <div className="center-state">
            <div className="spinner" />
          </div>
        ) : error ? (
          <div className="center-state">
            <div>
              <div className="big">Couldn’t open this folder</div>
              <div>{error}</div>
            </div>
          </div>
        ) : shown.length === 0 ? (
          <div className="center-state">
            <div>
              <div className="big">
                {searchActive
                  ? 'No matches'
                  : filters.size > 0
                    ? 'Nothing matches this filter'
                    : 'This folder is empty'}
              </div>
              <div>
                {searchActive
                  ? `Nothing here matches “${query.trim()}”.`
                  : filters.size > 0
                    ? 'Try a different type or clear the filter.'
                    : 'Nothing to show here yet.'}
              </div>
            </div>
          </div>
        ) : (
          <div className="grid" ref={gridRef}>
            {shown.map((entry, i) => (
              <FileCard
                key={entry.path}
                entry={entry}
                index={i}
                focused={i === focusIndex}
                onOpen={open}
                onDetails={openDetails}
                subtitle={searchActive ? parentDir(entry.path) : undefined}
              />
            ))}
          </div>
        )}
      </div>

      <Viewer
        items={viewable}
        index={viewerIndex}
        onIndexChange={navigateViewer}
        onClose={closePopup}
        origin={origin}
      />
      {viewerIndex === null && <DetailsModal entry={details} onClose={closePopup} />}
      <QrModal
        open={navQr}
        url={folderUrl}
        title="Open OpenDLS on your phone or TV"
        subtitle={path ? `Folder: ${path}` : 'Home'}
        onClose={() => setNavQr(false)}
      />
    </div>
  );
}

export default function App() {
  // Open, no-login sharing lobby lives at /share.
  if (window.location.pathname.replace(/\/+$/, '') === '/share') return <SharePage />;

  const [auth, setAuth] = useState(null); // null = checking, bool = known
  const [theme, setThemeState] = useState(() => loadTheme());
  const [bgDir, setBgDir] = useState(''); // folder whose .bg.* image to show
  const [origin, setOrigin] = useState(''); // LAN origin for QR codes

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  // Learn the server's LAN address so QR codes resolve from other devices.
  useEffect(() => {
    if (!auth) return;
    api
      .info()
      .then((d) => setOrigin(d.origins?.[0] || ''))
      .catch(() => {});
  }, [auth]);

  // Per-folder background. If the request 404s (no .bg.* in folder or root),
  // the layer stays transparent and the SVG underneath shows through.
  const photoStyle = auth
    ? { backgroundImage: `url("/api/bg?path=${encodeURIComponent(bgDir)}")` }
    : undefined;

  useEffect(() => {
    api
      .session()
      .then((d) => setAuth(d.authenticated))
      .catch(() => setAuth(false));
  }, []);

  const logout = async () => {
    try {
      await api.logout();
    } catch {
      /* ignore */
    }
    setAuth(false);
  };

  return (
    <>
      <div className="bg" />
      <div className="bg-photo" style={photoStyle} />
      <div className="bg-scrim" />
      {auth === null ? (
        <div className="center-state" style={{ height: '100vh' }}>
          <div className="spinner" />
        </div>
      ) : auth ? (
        <Browser
          onLogout={logout}
          theme={theme}
          onThemeChange={setThemeState}
          onDirChange={setBgDir}
          origin={origin}
        />
      ) : (
        <Login onSuccess={() => setAuth(true)} />
      )}
    </>
  );
}
