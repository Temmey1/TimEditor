'use client';
import { useEffect, useRef, useCallback } from 'react';
import { useEditorStore } from '@/store/editorStore';
import { clamp } from '@/lib/utils';
import type { TextLayer, VideoClip } from '@/types/editor';

export function useCanvasEngine(canvasRef: React.RefObject<HTMLCanvasElement | null>) {
  const store = useEditorStore;

  const rafRef = useRef<number | null>(null);
  const lastTsRef = useRef<number | null>(null);
  const playingRef = useRef(false);
  const globalTimeRef = useRef(0);
  const totalDurRef = useRef(0);

  // ─── Draw a single frame ──────────────────────────────────────
  const drawFrame = useCallback((gt?: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const state = store.getState();
    const t = gt !== undefined ? gt : state.globalTime;
    const W = state.canvasW;
    const H = state.canvasH;

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, W, H);

    // ── Find active clip ─────────────────────────────────────────
    const active = state.getActiveClip(t);
    if (!active) return;
    const { clip, localTime } = active;

    // ── CSS filter ───────────────────────────────────────────────
    const { brightness, contrast, saturation, hue, fxFilter } = state;
    let f = `brightness(${brightness}) contrast(${contrast}) saturate(${saturation}) hue-rotate(${hue}deg)`;
    if (fxFilter) f = fxFilter + ' ' + f;
    ctx.filter = f;

    // ── Transform ────────────────────────────────────────────────
    const { scale, posX, posY, rotation, opacity } = state;
    ctx.save();
    ctx.translate(W / 2 + posX * W, H / 2 + posY * H);
    ctx.rotate((rotation * Math.PI) / 180);
    ctx.scale(scale, scale);
    ctx.globalAlpha = opacity;

    // ── Draw media ───────────────────────────────────────────────
    const drawSource = (src: HTMLVideoElement | HTMLImageElement, nw: number, nh: number) => {
      if (!nw || !nh) return;
      const ar = nw / nh;
      const cr = W / H;
      let dw: number, dh: number;
      if (ar > cr) { dw = W; dh = dw / ar; }
      else { dh = H; dw = dh * ar; }
      try { ctx.drawImage(src, -dw / 2, -dh / 2, dw, dh); } catch {}
    };

    if (clip.type === 'video') {
      const vid = clip.element as HTMLVideoElement;
      if (vid && vid.readyState >= 2) {
        if (!playingRef.current) {
          const target = localTime + clip.startTrim;
          if (Math.abs(vid.currentTime - target) > 0.06) vid.currentTime = target;
        }
        drawSource(vid, vid.videoWidth, vid.videoHeight);
      }
    } else if (clip.type === 'image') {
      const img = clip.element as HTMLImageElement;
      if (img) drawSource(img, img.naturalWidth, img.naturalHeight);
    }

    ctx.restore();

    // ── Text layers (baked onto canvas) ──────────────────────────
    ctx.filter = 'none';
    state.textLayers.forEach((tl: TextLayer) => {
      ctx.save();
      ctx.globalAlpha = 1;
      const lineH = tl.size * 1.3;
      const lines = tl.text.split('\n');
      const font = `${tl.italic === 'italic' ? 'italic ' : ''}${tl.weight || 700} ${tl.size}px 'DM Sans', sans-serif`;
      ctx.font = font;
      ctx.textAlign = tl.align as CanvasTextAlign;
      ctx.textBaseline = 'top';

      if (tl.bg !== 'none') {
        const maxW = Math.max(...lines.map((l) => ctx.measureText(l).width));
        ctx.fillStyle = tl.bg === 'black' ? 'rgba(0,0,0,0.78)' : 'rgba(255,255,255,0.9)';
        ctx.roundRect(tl.x - 8, tl.y - 6, maxW + 16, lineH * lines.length + 12, 6);
        ctx.fill();
        ctx.fillStyle = tl.bg === 'white' ? '#000' : tl.color;
      } else {
        // Text shadow for legibility
        ctx.shadowColor = 'rgba(0,0,0,0.8)';
        ctx.shadowBlur = 4;
        ctx.fillStyle = tl.color;
      }

      lines.forEach((line, li) => ctx.fillText(line, tl.x, tl.y + li * lineH));
      ctx.restore();
    });

    // ── Subtitle bar ─────────────────────────────────────────────
    const sub = state.subtitles.find((s) => t >= s.start && t <= s.end);
    if (sub) {
      ctx.save();
      ctx.filter = 'none';
      ctx.globalAlpha = 1;
      const subFontSize = Math.max(20, Math.round(H * 0.035));
      ctx.font = `700 ${subFontSize}px 'DM Sans', sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      const subLines = sub.text.split('\n');
      const subLineH = subFontSize * 1.3;
      const subW = Math.max(...subLines.map((l) => ctx.measureText(l).width)) + 32;
      const subH = subLineH * subLines.length + 16;
      const subY = H - 30;
      ctx.fillStyle = 'rgba(0,0,0,0.82)';
      ctx.roundRect(W / 2 - subW / 2, subY - subH, subW, subH, 8);
      ctx.fill();
      ctx.fillStyle = '#fff';
      subLines.forEach((line, li) => {
        ctx.fillText(line, W / 2, subY - (subLines.length - 1 - li) * subLineH - 8);
      });
      ctx.restore();
    }
  }, [canvasRef, store]);

  // ─── Sync all video elements to globalTime ───────────────────
  const syncVideoEls = useCallback((gt: number) => {
    const state = store.getState();
    const active = state.getActiveClip(gt);
    state.clips.forEach((c: VideoClip, i: number) => {
      if (c.type !== 'video' || !c.element) return;
      const vid = c.element as HTMLVideoElement;
      if (active && active.idx === i) {
        const target = active.localTime + c.startTrim;
        if (Math.abs(vid.currentTime - target) > 0.05) vid.currentTime = target;
        vid.playbackRate = state.speed;
        vid.volume = state.muted ? 0 : state.volume;
      } else {
        vid.pause();
      }
    });
  }, [store]);

  // ─── RAF loop ────────────────────────────────────────────────
  const playLoop = useCallback((ts: number) => {
    if (!playingRef.current) return;
    const dt = lastTsRef.current ? (ts - lastTsRef.current) / 1000 : 0;
    lastTsRef.current = ts;

    const state = store.getState();
    const speed = state.speed;
    const total = totalDurRef.current;
    const newT = clamp(globalTimeRef.current + dt * speed, 0, total);
    globalTimeRef.current = newT;
    store.getState().setGlobalTime(newT);

    // Sync active video
    const active = state.getActiveClip(newT);
    if (active && active.clip.type === 'video') {
      const vid = active.clip.element as HTMLVideoElement;
      if (vid) {
        const target = active.localTime + active.clip.startTrim;
        if (Math.abs(vid.currentTime - target) > 0.35) vid.currentTime = target;
        if (vid.paused) vid.play().catch(() => {});
        vid.volume = state.muted ? 0 : state.volume;
        vid.playbackRate = speed;
      }
    }

    // Pause non-active video clips
    state.clips.forEach((c: VideoClip, i: number) => {
      if (c.type !== 'video' || !c.element) return;
      if (!active || active.idx !== i) (c.element as HTMLVideoElement).pause();
    });

    // Sync audio tracks
    state.audioTracks.forEach((a) => {
      if (!a.audioEl) return;
      const at = newT - (a.offset || 0);
      const vol = state.muted ? 0 : state.volume * a.volume;
      if (at >= 0 && at < a.duration) {
        a.audioEl.volume = vol;
        if (a.audioEl.paused) {
          a.audioEl.currentTime = at;
          a.audioEl.play().catch(() => {});
        }
      } else {
        a.audioEl.pause();
      }
    });

    drawFrame(newT);

    if (newT >= total) {
      store.getState().setPlaying(false);
      playingRef.current = false;
      return;
    }

    rafRef.current = requestAnimationFrame(playLoop);
  }, [store, drawFrame]);

  // ─── Toggle play / pause ─────────────────────────────────────
  const togglePlay = useCallback(() => {
    const state = store.getState();
    if (!state.clips.length) { state.toast('Import media first'); return; }

    const next = !state.playing;
    state.setPlaying(next);
    playingRef.current = next;

    if (next) {
      lastTsRef.current = null;
      syncVideoEls(globalTimeRef.current);
      // Start audio
      state.audioTracks.forEach((a) => {
        if (!a.audioEl) return;
        const at = globalTimeRef.current - (a.offset || 0);
        if (at >= 0 && at < a.duration) {
          a.audioEl.currentTime = at;
          a.audioEl.volume = state.muted ? 0 : state.volume * a.volume;
          a.audioEl.play().catch(() => {});
        }
      });
      rafRef.current = requestAnimationFrame(playLoop);
    } else {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      state.clips.forEach((c: VideoClip) => {
        if (c.type === 'video') (c.element as HTMLVideoElement)?.pause();
      });
      state.audioTracks.forEach((a) => a.audioEl?.pause());
    }
  }, [store, playLoop, syncVideoEls]);

  // ─── Seek ────────────────────────────────────────────────────
  const seekTo = useCallback((gt: number) => {
    const state = store.getState();
    const total = state.getTotalDuration();
    const clamped = clamp(gt, 0, total);
    globalTimeRef.current = clamped;
    store.getState().setGlobalTime(clamped);
    syncVideoEls(clamped);
    state.audioTracks.forEach((a) => {
      if (!a.audioEl) return;
      const at = clamped - (a.offset || 0);
      if (at >= 0 && at < a.duration) a.audioEl.currentTime = at;
    });
    drawFrame(clamped);
  }, [store, syncVideoEls, drawFrame]);

  const seekBy = useCallback((s: number) => {
    seekTo(globalTimeRef.current + s);
  }, [seekTo]);

  // ─── Keep refs in sync with store ────────────────────────────
  useEffect(() => {
    const unsub = store.subscribe(
      (s) => s.playing,
      (playing) => { playingRef.current = playing; }
    );
    return unsub;
  }, [store]);

  useEffect(() => {
    const unsub = store.subscribe(
      (s) => s.globalTime,
      (gt) => { globalTimeRef.current = gt; }
    );
    return unsub;
  }, [store]);

  useEffect(() => {
    const unsub = store.subscribe(
      (s) => s.getTotalDuration(),
      (dur) => { totalDurRef.current = dur; }
    );
    return unsub;
  }, [store]);

  // ─── Redraw when visual props change (not playing) ───────────
  useEffect(() => {
    const unsub = store.subscribe(
      (s) => [
        s.clips.length,
        s.textLayers,
        s.fxFilter,
        s.brightness, s.contrast, s.saturation, s.hue,
        s.scale, s.posX, s.posY, s.rotation, s.opacity,
        s.canvasW, s.canvasH,
      ],
      () => {
        if (!store.getState().playing) drawFrame();
      }
    );
    return unsub;
  }, [store, drawFrame]);

  // ─── Keyboard shortcuts ──────────────────────────────────────
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement).tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      switch (e.code) {
        case 'Space': e.preventDefault(); togglePlay(); break;
        case 'ArrowLeft': seekBy(e.shiftKey ? -5 : -1); break;
        case 'ArrowRight': seekBy(e.shiftKey ? 5 : 1); break;
        case 'KeyM': store.getState().setMuted(!store.getState().muted); break;
        case 'KeyS': e.preventDefault(); store.getState().splitClip(); break;
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [togglePlay, seekBy, store]);

  // ─── Cleanup ─────────────────────────────────────────────────
  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  return { drawFrame, togglePlay, seekTo, seekBy };
}
