'use client';
import React, { useRef, useCallback, useEffect } from 'react';
import { useEditorStore } from '@/store/editorStore';
import { useCanvasEngine } from '@/hooks/useCanvasEngine';
import { clamp } from '@/lib/utils';
import { fmt } from '@/lib/utils';

const TRACK_H = 44;
const LABEL_W = 60;
const RULER_H = 20;
const ZOOM_LEVELS = [20, 40, 60, 80, 120, 160, 240, 360];

interface TimelineProps {
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
}

export default function Timeline({ canvasRef }: TimelineProps) {
  const store = useEditorStore;
  const {
    clips, audioTracks, subtitles,
    globalTime, pxPerSec, setPxPerSec,
    selClipId, setSelClipId,
    getTotalDuration, getClipStartTime,
    trimClip, reorderClips,
    setAudioOffset, moveSubtitle,
    removeClip, removeAudioTrack, removeSubtitle,
  } = useEditorStore();
  const { seekTo } = useCanvasEngine(canvasRef);

  const totalDur = getTotalDuration();
  const tlWidth = Math.max(600, totalDur * pxPerSec + 200);
  const zoomIdx = useRef(ZOOM_LEVELS.indexOf(pxPerSec) !== -1 ? ZOOM_LEVELS.indexOf(pxPerSec) : 3);

  // ── Ruler ticks ──────────────────────────────────────────────
  const rulerTicks = () => {
    const step = pxPerSec >= 160 ? 1 : pxPerSec >= 80 ? 2 : pxPerSec >= 40 ? 5 : 10;
    const max = Math.ceil(totalDur + step * 3);
    const ticks = [];
    for (let t = 0; t <= max; t += step) {
      ticks.push(
        <span
          key={t}
          className="absolute top-1 text-[8px] text-zinc-500 select-none pointer-events-none"
          style={{ left: t * pxPerSec + 2 }}
        >
          {fmt(t).slice(3)}
        </span>
      );
    }
    return ticks;
  };

  // ── Click ruler/track to seek ─────────────────────────────────
  const onTrackAreaClick = useCallback((e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('[data-noseek]')) return;
    const rows = document.getElementById('tl-rows');
    if (!rows) return;
    const rect = rows.getBoundingClientRect();
    seekTo(Math.max(0, (e.clientX - rect.left) / pxPerSec));
  }, [seekTo, pxPerSec]);

  // ── Playhead position in px ───────────────────────────────────
  const playheadX = globalTime * pxPerSec;

  // ── Clip drag (reorder) ───────────────────────────────────────
  const clipDragRef = useRef<{ startX: number; idx: number } | null>(null);
  const onClipMouseDown = useCallback((e: React.MouseEvent, idx: number) => {
    if ((e.target as HTMLElement).dataset.trim) return;
    e.stopPropagation();
    setSelClipId(clips[idx].id);
    clipDragRef.current = { startX: e.clientX, idx };
  }, [clips, setSelClipId]);

  useEffect(() => {
    let curIdx = clipDragRef.current?.idx ?? -1;
    const onMove = (e: MouseEvent) => {
      if (!clipDragRef.current) return;
      const dx = (e.clientX - clipDragRef.current.startX) / pxPerSec;
      const clip = clips[curIdx];
      if (!clip) return;
      if (dx > clip.duration * 0.45 && curIdx < clips.length - 1) {
        reorderClips(curIdx, curIdx + 1);
        clipDragRef.current.startX = e.clientX;
        curIdx++;
        clipDragRef.current.idx = curIdx;
      } else if (dx < -clip.duration * 0.45 && curIdx > 0) {
        reorderClips(curIdx, curIdx - 1);
        clipDragRef.current.startX = e.clientX;
        curIdx--;
        clipDragRef.current.idx = curIdx;
      }
    };
    const onUp = () => { clipDragRef.current = null; };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
  }, [clips, pxPerSec, reorderClips]);

  // ── Trim handles ─────────────────────────────────────────────
  const startTrimDrag = useCallback((e: React.MouseEvent, clipId: string, side: 'left' | 'right') => {
    e.stopPropagation();
    const startX = e.clientX;
    const onMove = (ev: MouseEvent) => {
      const delta = (ev.clientX - startX) / pxPerSec;
      trimClip(clipId, side, delta);
    };
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  }, [pxPerSec, trimClip]);

  // ── Audio drag ────────────────────────────────────────────────
  const startAudioDrag = useCallback((e: React.MouseEvent, audioId: string, origOffset: number) => {
    e.stopPropagation();
    const startX = e.clientX;
    const onMove = (ev: MouseEvent) => {
      const delta = (ev.clientX - startX) / pxPerSec;
      setAudioOffset(audioId, Math.max(0, origOffset + delta));
    };
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  }, [pxPerSec, setAudioOffset]);

  // ── Subtitle drag ─────────────────────────────────────────────
  const startSubDrag = useCallback((e: React.MouseEvent, sub: { id: string; start: number; end: number }) => {
    e.stopPropagation();
    const startX = e.clientX;
    const origStart = sub.start;
    const dur = sub.end - sub.start;
    const onMove = (ev: MouseEvent) => {
      const delta = (ev.clientX - startX) / pxPerSec;
      const newStart = Math.max(0, origStart + delta);
      moveSubtitle(sub.id, newStart, newStart + dur);
    };
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  }, [pxPerSec, moveSubtitle]);

  // ── Zoom ─────────────────────────────────────────────────────
  const zoom = (dir: number) => {
    const newIdx = clamp(zoomIdx.current + dir, 0, ZOOM_LEVELS.length - 1);
    zoomIdx.current = newIdx;
    setPxPerSec(ZOOM_LEVELS[newIdx]);
  };

  // ── Build clip offset map ─────────────────────────────────────
  const clipOffsets: number[] = [];
  let off = 0;
  clips.forEach((c) => { clipOffsets.push(off); off += c.duration; });

  return (
    <div className="flex flex-col bg-[#0a0a15] border-t border-white/[0.07] shrink-0" style={{ height: 168 }}>
      {/* Header */}
      <div className="flex items-center px-2 h-6 border-b border-white/[0.05] shrink-0 gap-2">
        <span className="text-[9px] font-bold text-zinc-600 uppercase tracking-widest">Timeline</span>
        <div className="ml-auto flex items-center gap-1">
          <span className="text-[9px] text-zinc-600">{(pxPerSec / 80).toFixed(1)}×</span>
          <button onClick={() => zoom(-1)} className="px-1.5 py-0.5 rounded text-[9px] bg-zinc-800 border border-zinc-700 text-zinc-500 hover:bg-zinc-700">−</button>
          <button onClick={() => zoom(1)}  className="px-1.5 py-0.5 rounded text-[9px] bg-zinc-800 border border-zinc-700 text-zinc-500 hover:bg-zinc-700">+</button>
        </div>
      </div>

      {/* Body */}
      <div className="flex flex-1 overflow-hidden">
        {/* Track labels */}
        <div
          className="shrink-0 bg-[#0a0a15] border-r border-white/[0.06] flex flex-col"
          style={{ width: LABEL_W }}
        >
          <div style={{ height: RULER_H }} className="border-b border-white/[0.04]" />
          {['Video','Audio','Text'].map((l) => (
            <div key={l} className="flex items-center px-2 border-b border-white/[0.03]" style={{ height: TRACK_H }}>
              <span className="text-[8px] font-bold text-zinc-600 uppercase tracking-wider">{l}</span>
            </div>
          ))}
        </div>

        {/* Scrollable track area */}
        <div className="flex-1 overflow-x-auto overflow-y-hidden relative" style={{ scrollbarWidth: 'thin', scrollbarColor: '#3f3f46 transparent' }}>
          <div
            id="tl-rows"
            className="relative"
            style={{ width: tlWidth, cursor: 'crosshair' }}
            onClick={onTrackAreaClick}
          >
            {/* Ruler */}
            <div className="relative bg-zinc-900/60 border-b border-white/[0.04]" style={{ height: RULER_H }}>
              {rulerTicks()}
            </div>

            {/* Playhead */}
            <div
              className="absolute top-0 bottom-0 z-30 pointer-events-none"
              style={{ left: playheadX, width: 1.5, background: '#818cf8' }}
            >
              <div className="w-0 h-0 absolute -top-0 left-1/2 -translate-x-1/2"
                style={{ borderLeft: '5px solid transparent', borderRight: '5px solid transparent', borderTop: '8px solid #818cf8' }} />
            </div>

            {/* VIDEO TRACK */}
            <div className="relative border-b border-white/[0.04] bg-zinc-950/30" style={{ height: TRACK_H }}>
              {clips.map((c, i) => {
                const left = clipOffsets[i] * pxPerSec;
                const width = Math.max(c.duration * pxPerSec, 6);
                const isSelected = selClipId === c.id;
                return (
                  <div
                    key={c.id}
                    data-noseek="1"
                    className={`absolute top-1.5 overflow-hidden rounded flex items-center text-[10px] font-medium text-white cursor-grab active:cursor-grabbing group select-none ${isSelected ? 'ring-1 ring-white/80' : ''}`}
                    style={{
                      left, width, height: TRACK_H - 12,
                      background: 'linear-gradient(90deg,#3730a3,#6d28d9)',
                      border: '1px solid rgba(255,255,255,0.12)',
                    }}
                    onMouseDown={(e) => onClipMouseDown(e, i)}
                    onClick={(e) => { e.stopPropagation(); setSelClipId(c.id); seekTo(clipOffsets[i]); }}
                  >
                    {/* Left trim */}
                    <div
                      data-trim="left"
                      className="absolute left-0 top-0 bottom-0 w-2 cursor-ew-resize bg-white/20 hover:bg-white/40 flex items-center justify-center z-10 transition-colors"
                      onMouseDown={(e) => startTrimDrag(e, c.id, 'left')}
                    >
                      <div className="w-0.5 h-3 bg-white/70 rounded" />
                    </div>
                    <span className="px-3 truncate flex-1 pointer-events-none text-[10px]">{c.name.slice(0, 18)}</span>
                    {/* Duration badge */}
                    <span className="text-[8px] text-white/50 pr-3 shrink-0 pointer-events-none">{fmt(c.duration)}</span>
                    {/* Delete */}
                    <button
                      data-noseek="1"
                      className="absolute top-0.5 right-5 w-3.5 h-3.5 rounded-full bg-black/60 text-white text-[8px] items-center justify-center hidden group-hover:flex z-10"
                      onClick={(e) => { e.stopPropagation(); removeClip(c.id); }}
                    >×</button>
                    {/* Right trim */}
                    <div
                      data-trim="right"
                      className="absolute right-0 top-0 bottom-0 w-2 cursor-ew-resize bg-white/20 hover:bg-white/40 flex items-center justify-center z-10 transition-colors"
                      onMouseDown={(e) => startTrimDrag(e, c.id, 'right')}
                    >
                      <div className="w-0.5 h-3 bg-white/70 rounded" />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* AUDIO TRACK */}
            <div className="relative border-b border-white/[0.04] bg-zinc-950/20" style={{ height: TRACK_H }}>
              {audioTracks.map((a) => {
                const left = (a.offset || 0) * pxPerSec;
                const width = Math.max(a.duration * pxPerSec, 20);
                return (
                  <div
                    key={a.id}
                    data-noseek="1"
                    className="absolute top-1.5 rounded overflow-hidden flex items-center text-[10px] text-white cursor-grab active:cursor-grabbing group select-none"
                    style={{
                      left, width, height: TRACK_H - 12,
                      background: 'linear-gradient(90deg,#164e63,#0e7490)',
                      border: '1px solid rgba(255,255,255,0.1)',
                    }}
                    onMouseDown={(e) => startAudioDrag(e, a.id, a.offset || 0)}
                  >
                    <span className="px-2 truncate flex-1 pointer-events-none">♪ {a.name.slice(0, 14)}</span>
                    <span className="text-[8px] text-white/40 pr-2 shrink-0 pointer-events-none hidden sm:block">{fmt(a.duration)}</span>
                    <button
                      data-noseek="1"
                      className="absolute top-0.5 right-1 w-3.5 h-3.5 rounded-full bg-black/60 text-white text-[8px] items-center justify-center hidden group-hover:flex"
                      onClick={(e) => { e.stopPropagation(); removeAudioTrack(a.id); }}
                    >×</button>
                  </div>
                );
              })}
            </div>

            {/* TEXT / SUBTITLE TRACK */}
            <div className="relative" style={{ height: TRACK_H }}>
              {subtitles.map((s) => {
                const left = s.start * pxPerSec;
                const width = Math.max((s.end - s.start) * pxPerSec, 20);
                return (
                  <div
                    key={s.id}
                    data-noseek="1"
                    className="absolute top-1.5 rounded overflow-hidden flex items-center text-[10px] text-white cursor-grab active:cursor-grabbing group select-none"
                    style={{
                      left, width, height: TRACK_H - 12,
                      background: 'linear-gradient(90deg,#7c2d12,#c2410c)',
                      border: '1px solid rgba(255,255,255,0.1)',
                    }}
                    onMouseDown={(e) => startSubDrag(e, s)}
                    onClick={(e) => { e.stopPropagation(); seekTo(s.start); }}
                  >
                    <span className="px-2 truncate flex-1 pointer-events-none">{s.text.slice(0, 16)}</span>
                    <button
                      data-noseek="1"
                      className="absolute top-0.5 right-1 w-3.5 h-3.5 rounded-full bg-black/60 text-white text-[8px] items-center justify-center hidden group-hover:flex"
                      onClick={(e) => { e.stopPropagation(); removeSubtitle(s.id); }}
                    >×</button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
