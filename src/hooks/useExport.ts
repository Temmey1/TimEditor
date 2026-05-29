'use client';
import { useCallback, useState } from 'react';
import { useEditorStore } from '@/store/editorStore';
import { clamp } from '@/lib/utils';
import type { VideoClip } from '@/types/editor';

export function useExport(canvasRef: React.RefObject<HTMLCanvasElement | null>) {
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState('');
  const [running, setRunning] = useState(false);
  const store = useEditorStore;

  const startExport = useCallback(
    async (opts: { quality: number; fps: number; filename: string }) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const state = store.getState();
      if (!state.clips.length) { state.toast('No clips to export'); return; }

      setRunning(true);
      setProgress(0);
      setStatus('Setting up…');

      try {
        // ── Capture stream ────────────────────────────────────────
        const stream = canvas.captureStream(opts.fps);

        // ── Mix audio ─────────────────────────────────────────────
        let audioCtx: AudioContext | null = null;
        try {
          audioCtx = new AudioContext();
          const dest = audioCtx.createMediaStreamDestination();

          state.clips.forEach((c: VideoClip) => {
            if (c.type === 'video' && c.element) {
              try {
                const src = audioCtx!.createMediaElementSource(c.element as HTMLVideoElement);
                const g = audioCtx!.createGain();
                g.gain.value = state.muted ? 0 : state.volume;
                src.connect(g);
                g.connect(dest);
              } catch {}
            }
          });

          state.audioTracks.forEach((a) => {
            if (!a.audioEl) return;
            try {
              const src = audioCtx!.createMediaElementSource(a.audioEl);
              const g = audioCtx!.createGain();
              g.gain.value = state.muted ? 0 : state.volume * a.volume;
              src.connect(g);
              g.connect(dest);
            } catch {}
          });

          dest.stream.getAudioTracks().forEach((t) => stream.addTrack(t));
        } catch {}

        // ── Choose MIME ───────────────────────────────────────────
        const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus')
          ? 'video/webm;codecs=vp9,opus'
          : MediaRecorder.isTypeSupported('video/webm;codecs=vp8,opus')
          ? 'video/webm;codecs=vp8,opus'
          : 'video/webm';

        const rec = new MediaRecorder(stream, {
          mimeType: mime,
          videoBitsPerSecond: opts.quality,
        });
        const chunks: BlobPart[] = [];
        rec.ondataavailable = (e) => { if (e.data.size > 0) chunks.push(e.data); };

        rec.onstop = () => {
          const blob = new Blob(chunks, { type: 'video/webm' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `${opts.filename}.webm`;
          a.click();
          setTimeout(() => URL.revokeObjectURL(url), 3000);
          setStatus('✅ Done! Check your Downloads folder.');
          setProgress(100);
          audioCtx?.close();
          setTimeout(() => { setRunning(false); store.getState().setShowExport(false); }, 2500);
        };

        rec.start(50);

        // ── Replay all clips ──────────────────────────────────────
        const total = state.clips.reduce((s: number, c: VideoClip) => s + c.duration, 0);
        let elapsed = 0;
        const speed = state.speed;

        for (let i = 0; i < state.clips.length; i++) {
          const clip = state.clips[i];
          setStatus(`Exporting clip ${i + 1} / ${state.clips.length}: ${clip.name.slice(0, 20)}`);

          if (clip.type === 'video') {
            const vid = clip.element as HTMLVideoElement;
            vid.currentTime = clip.startTrim;
            vid.playbackRate = speed;
            vid.volume = state.muted ? 0 : state.volume;
            await new Promise<void>((resolve) => {
              vid.play().catch(() => {});
              const FPS = opts.fps;
              const interval = setInterval(() => {
                const lt = clamp(vid.currentTime - clip.startTrim, 0, clip.duration);
                const gt = elapsed + lt;
                // draw the frame
                drawExportFrame(canvas, state, gt);
                setProgress(clamp((gt / total) * 95, 0, 95));
                if (vid.currentTime >= clip.endTrim - 0.04 || vid.ended) {
                  clearInterval(interval);
                  vid.pause();
                  resolve();
                }
              }, 1000 / FPS);
              // Watchdog
              setTimeout(() => { clearInterval(interval); vid.pause(); resolve(); }, (clip.duration / speed + 5) * 1000);
            });
          } else {
            // Image clip
            const frameDur = 1000 / opts.fps;
            const totalFrames = Math.ceil((clip.duration / speed) * opts.fps);
            for (let f = 0; f < totalFrames; f++) {
              const lt = (f / opts.fps) * speed;
              drawExportFrame(canvas, state, elapsed + lt);
              setProgress(clamp(((elapsed + lt) / total) * 95, 0, 95));
              await new Promise<void>((r) => setTimeout(r, frameDur));
            }
          }
          elapsed += clip.duration;
        }

        rec.stop();
      } catch (err: any) {
        setStatus(`Error: ${err?.message || 'Unknown error'}`);
        setRunning(false);
      }
    },
    [canvasRef, store]
  );

  return { startExport, progress, status, running };
}

// ── Draw a frame directly (used during export to bypass RAF) ────
function drawExportFrame(canvas: HTMLCanvasElement, state: ReturnType<typeof useEditorStore.getState>, gt: number) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const { canvasW: W, canvasH: H } = state;

  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, W, H);

  const active = state.getActiveClip(gt);
  if (!active) return;
  const { clip, localTime } = active;

  const { brightness, contrast, saturation, hue, fxFilter } = state;
  let f = `brightness(${brightness}) contrast(${contrast}) saturate(${saturation}) hue-rotate(${hue}deg)`;
  if (fxFilter) f = fxFilter + ' ' + f;
  ctx.filter = f;

  const { scale, posX, posY, rotation, opacity } = state;
  ctx.save();
  ctx.translate(W / 2 + posX * W, H / 2 + posY * H);
  ctx.rotate((rotation * Math.PI) / 180);
  ctx.scale(scale, scale);
  ctx.globalAlpha = opacity;

  if (clip.type === 'video') {
    const vid = clip.element as HTMLVideoElement;
    if (vid && vid.readyState >= 2) {
      const ar = vid.videoWidth / vid.videoHeight;
      const cr = W / H;
      let dw: number, dh: number;
      if (ar > cr) { dw = W; dh = dw / ar; } else { dh = H; dw = dh * ar; }
      try { ctx.drawImage(vid, -dw / 2, -dh / 2, dw, dh); } catch {}
    }
  } else if (clip.type === 'image') {
    const img = clip.element as HTMLImageElement;
    if (img) {
      const ar = img.naturalWidth / img.naturalHeight;
      const cr = W / H;
      let dw: number, dh: number;
      if (ar > cr) { dw = W; dh = dw / ar; } else { dh = H; dw = dh * ar; }
      try { ctx.drawImage(img, -dw / 2, -dh / 2, dw, dh); } catch {}
    }
  }
  ctx.restore();

  // Text
  ctx.filter = 'none';
  state.textLayers.forEach((tl) => {
    ctx.save();
    ctx.globalAlpha = 1;
    const lineH = tl.size * 1.3;
    const lines = tl.text.split('\n');
    ctx.font = `${tl.italic === 'italic' ? 'italic ' : ''}${tl.weight} ${tl.size}px 'DM Sans',sans-serif`;
    ctx.textAlign = tl.align as CanvasTextAlign;
    ctx.textBaseline = 'top';
    if (tl.bg !== 'none') {
      const maxW = Math.max(...lines.map((l) => ctx.measureText(l).width));
      ctx.fillStyle = tl.bg === 'black' ? 'rgba(0,0,0,0.78)' : 'rgba(255,255,255,0.9)';
      ctx.fillRect(tl.x - 8, tl.y - 6, maxW + 16, lineH * lines.length + 12);
      ctx.fillStyle = tl.bg === 'white' ? '#000' : tl.color;
    } else {
      ctx.shadowColor = 'rgba(0,0,0,0.8)';
      ctx.shadowBlur = 4;
      ctx.fillStyle = tl.color;
    }
    lines.forEach((line, li) => ctx.fillText(line, tl.x, tl.y + li * lineH));
    ctx.restore();
  });

  // Subtitle
  const sub = state.subtitles.find((s) => gt >= s.start && gt <= s.end);
  if (sub) {
    ctx.save();
    ctx.filter = 'none';
    ctx.globalAlpha = 1;
    const sz = Math.max(20, Math.round(H * 0.035));
    ctx.font = `700 ${sz}px 'DM Sans',sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    const subLines = sub.text.split('\n');
    const lh = sz * 1.3;
    const maxW = Math.max(...subLines.map((l) => ctx.measureText(l).width)) + 32;
    const boxH = lh * subLines.length + 16;
    const subY = H - 30;
    ctx.fillStyle = 'rgba(0,0,0,0.82)';
    ctx.fillRect(W / 2 - maxW / 2, subY - boxH, maxW, boxH);
    ctx.fillStyle = '#fff';
    subLines.forEach((line, li) => ctx.fillText(line, W / 2, subY - (subLines.length - 1 - li) * lh - 8));
    ctx.restore();
  }
}
