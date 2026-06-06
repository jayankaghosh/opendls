# OpenDLS

Serve one directory from your laptop to **every screen in your home** — TV, phone, tablet — as a sleek, liquid-glass web app. Browse folders, view photos, stream video and audio, read PDFs, text, and code, all from the browser.

```
opendls/
├── backend/    Node.js + Express API (file listing, streaming, thumbnails)
└── frontend/   React + Vite UI (liquid-glass design, animated)
```

## How it works

- The backend reads **one directory** (set in `backend/.env`) and exposes it over your local network.
- Folders, images, and videos get auto-generated thumbnails (images via **sharp**, video frames via a bundled **ffmpeg** — nothing to install).
- Video and audio stream with HTTP range requests, so seeking works.
- **Filter** the current folder by type (Folders / Images / Video / Audio / Documents / Other) with live counts.
- **Search** finds files and folders by name recursively across the whole library.
- **Folder covers:** folders show a thumbnail taken from an image/video inside (or their `.bg.*`).
- **Resume playback:** videos remember where you stopped and offer to resume.
- **Open on another device:** a QR button (top bar, and per-file in the viewer) encodes the LAN URL so you can jump to the same view on a phone/TV.
- **Keyboard / TV-remote navigation:** arrow keys move a highlight, Enter opens, Backspace goes up a folder. Viewer supports ← → and `f` for fullscreen.
- The current folder lives in the URL, so refresh and the browser Back/Forward buttons work.
- Access is protected by a single shared **password**.
- **Custom backgrounds:** drop a `.bg.jpg` (or `.bg.png` / `.bg.webp`) into any folder to use it as that folder's background. Folders without one fall back to a `.bg.*` in the root, then to the built-in artwork. Every background is shown frosted, behind the glass.
- In production everything is served from **one port** — open the same URL on any device.

## Setup

**1. Install dependencies** (backend + frontend):

```bash
npm run install:all
```

**2. Configure the backend.** Edit `backend/.env`:

```ini
MEDIA_DIR=/full/path/to/the/folder/you/want/to/serve
PASSWORD=your-shared-password
SESSION_SECRET=any-long-random-string
PORT=4000
```

> `MEDIA_DIR` must be an **absolute path**. See `backend/.env.example`.

**3. Build the frontend and start the server:**

```bash
npm run serve
```

The terminal prints URLs like:

```
  Open on your TV / phone (same Wi-Fi):
    http://192.168.1.42:4000
```

Open that address on any device on the same Wi-Fi, enter the password, and browse.

## Development

Run the two dev servers in separate terminals (the Vite dev server proxies the API to the backend and hot-reloads the UI):

```bash
npm run dev:backend     # Express on :4000
npm run dev:frontend    # Vite on :5173
```

## Notes & security

- Designed for a **trusted home LAN**. The path-traversal guard keeps requests inside `MEDIA_DIR`, dotfiles are hidden, and every API call requires the session cookie — but don't expose the port directly to the public internet.
- Thumbnails are cached in your OS temp directory and regenerated when a file changes.
- Text/code preview is capped at 2 MB; larger or unknown file types offer a download.
