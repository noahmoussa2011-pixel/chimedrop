# Chimedrop

**Draw lines, drop a marble, and it turns into a song that can't sound bad.**

Chimedrop is a zero-dependency, 100% client-side musical physics instrument designed for instant sharing. Every chime bar, bounce pad, bell pin, and rhythm dropper lives inside a deterministic `1000 × 625` virtual stage and serializes straight into the URL hash (`#m=...`) — no database, no login, no ads, no AI wrappers, and no app store required.

## Highlights

- **8× Sub-Stepped 2D Physics** — Deterministic capsule-segment collisions, damped transverse string-pluck vibrations, acoustic ripple rings, tapered marble trails, and pairwise elastic glass clinks.
- **Procedural Web Audio Synthesizer** — 4 hand-voiced instruments (*Rosewood Marimba*, *Thumb Kalimba*, *Glass Celesta*, *Analog Pluck*), 5 scales (*Major Pentatonic*, *Hirajoshi Koto*, *Minor Pentatonic*, *Lydian Dream*, *Sakura*), stereo panning mapped to X position, and a procedural 1.75s stereo hall convolution reverb.
- **Built-In Presets (100% Verified Cascades)** — *Polyrhythm Cascade*, *Perpetual Fountain*, *Spiral Carillon*, *Raindrop Windchime*, and *Blank Slate*.
- **Zero-Backend Sharing** — Every contraption encodes directly into the URL hash (`#m=...`) with instant copy-link feedback.
- **1-Click 10s WebM Clip Export** — Records canvas video + live Web Audio output directly in the browser for posting to Reddit, TikTok, or X.
- **Tactile Light & Dark Themes** — Inspired by physical Braun / Teenage Engineering hardware with subtle surface grain and live oscilloscope output.

## Files

- `index.html` — Semantic HTML5 shell, inline brass SVG favicon, and studio controls.
- `index.css` — Vanilla CSS design system with dark/light theme tokens, grain overlay, and responsive desktop/mobile dock.
- `app.js` — Physics engine, Web Audio synth, presets, URL-hash codec, and clip recorder.

## Run Locally

No build step or package manager required — serve the folder with any static HTTP server:

```bash
python3 -m http.server 8080
```

Then open `http://localhost:8080`.

## Controls & Shortcuts

- **Chime (`1`)**: Drag to draw a tuned bar (shorter = higher note). Quick tap empty space to drop a marble.
- **Bounce (`2`)**: Drag to draw a deep bouncy trampoline pad that launches marbles upward.
- **Bell (`3`)**: Click to place a high-octave bell pin. Hover & scroll over a bell pin to tune its pitch.
- **Dropper (`4`)**: Click & drag to aim a beat-synced marble dropper. Click an existing dropper to cycle `1/2`, `1/4`, `1/8`, `1/3`, `1/1`.
- **Erase (`5`) / Right-Click**: Remove any piece under the cursor.
- **Drop (`D`)**: Immediately fire all droppers.
- **Space**: Play / pause simulation.
- **M**: Mute / unmute audio.
- **Ctrl/Cmd + Z**: Undo last change.

## Deploy for Free

### GitHub Pages
1. Push this directory to a GitHub repository (e.g., `chimedrop`).
2. Go to **Settings → Pages → Build and deployment → Deploy from a branch** (`main` / `/ (root)`).
3. Your live URL will be ready at `https://<username>.github.io/chimedrop/`.

### Cloudflare Pages
Connect the repo (or drag-and-drop the folder in the Cloudflare Pages dashboard) with **no build command** and output directory `.`.
