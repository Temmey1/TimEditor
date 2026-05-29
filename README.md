# TimEditor — Personal Video Studio

A full-featured browser-based video editor built with **Next.js 15 + TypeScript + Tailwind CSS**.  
No paid APIs. No subscriptions. Runs entirely on your local machine.

## Quick Start

### Prerequisites
- Node.js 18+ (`node --version`)
- pnpm (`npm install -g pnpm`)

### Install & Run

```bash
# Unzip and enter folder
unzip timeditor.zip && cd timeditor

# Install dependencies
pnpm install

# Start dev server
pnpm dev
# → Open http://localhost:3000
```

### Production build
```bash
pnpm build && pnpm start
```

## Features

- **Multi-clip timeline** — drag, reorder, trim with handles
- **Split at playhead** — press S or click scissors
- **Audio tracks** — import MP3/WAV/OGG, drag to offset on timeline
- **Text overlays** — drag directly on canvas, edit live
- **Timed subtitles** — drag on subtitle track to reposition
- **Color grading** — brightness, contrast, saturation, hue + 12 filter presets
- **Canvas transform** — scale, position, rotate, opacity
- **Canvas sizes** — 720p, 1080p, Stories (9:16), Square, 4:3
- **Export** — WebM VP9, 2–15 Mbps, 24/30/60 fps, audio mixed in
- **Project save/load** — JSON files in data/projects/

## Keyboard Shortcuts

| Key | Action |
|---|---|
| Space | Play / Pause |
| ← / → | Seek ±1s |
| Shift+← / → | Seek ±5s |
| S | Split clip at playhead |
| M | Mute toggle |

## File Structure

```
src/
  app/editor/page.tsx         ← Main editor
  app/api/upload/route.ts     ← File upload
  app/api/projects/route.ts   ← Project save/load
  components/editor/          ← All UI components
  hooks/                      ← useCanvasEngine, useExport, useMediaImport
  store/editorStore.ts        ← Zustand state
  types/editor.ts             ← TypeScript types
public/uploads/               ← Uploaded media
data/projects/                ← Saved projects
```

> Export tip: To convert WebM → MP4, run `ffmpeg -i my-video.webm my-video.mp4`
