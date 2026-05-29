'use client';
import React, { useRef, useCallback, useEffect } from 'react';
import { useEditorStore } from '@/store/editorStore';
import { useCanvasEngine } from '@/hooks/useCanvasEngine';
import { fmt } from '@/lib/utils';
import { clamp } from '@/lib/utils';
import {
  SkipBack, ChevronLeft, Play, Pause, ChevronRight, SkipForward,
  Volume2, VolumeX, Scissors
} from 'lucide-react';

interface TransportProps {
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
}

export default function Transport({ canvasRef }: TransportProps) {
  const {
    playing, globalTime, volume, muted,
    setVolume, setMuted, getTotalDuration, splitClip,
  } = useEditorStore();
  const { togglePlay, seekTo, seekBy } = useCanvasEngine(canvasRef);

  const totalDur = getTotalDuration();
  const pct = totalDur > 0 ? (globalTime / totalDur) * 100 : 0;
  const scrubbing = useRef(false);

  const scrubToEvent = useCallback((e: MouseEvent | React.MouseEvent | TouchEvent | React.TouchEvent) => {
    const wrap = document.getElementById('scrub-track');
    if (!wrap) return;
    const r = wrap.getBoundingClientRect();
    const cx = ('touches' in e) ? e.touches[0].clientX : (e as MouseEvent).clientX;
    seekTo(clamp((cx - r.left) / r.width, 0, 1) * totalDur);
  }, [seekTo, totalDur]);

  const onScrubDown = useCallback((e: React.MouseEvent | React.TouchEvent) => {
    scrubbing.current = true;
    scrubToEvent(e as any);
  }, [scrubToEvent]);

  useEffect(() => {
    const onMove = (e: MouseEvent | TouchEvent) => { if (scrubbing.current) scrubToEvent(e); };
    const onUp = () => { scrubbing.current = false; };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    window.addEventListener('touchmove', onMove, { passive: false });
    window.addEventListener('touchend', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
      window.removeEventListener('touchmove', onMove);
      window.removeEventListener('touchend', onUp);
    };
  }, [scrubToEvent]);

  const IBtn = ({ onClick, title, children }: { onClick: () => void; title: string; children: React.ReactNode }) => (
    <button onClick={onClick} title={title}
      className="w-7 h-7 rounded-full flex items-center justify-center bg-zinc-800 border border-zinc-700 text-zinc-400 hover:bg-zinc-700 hover:text-white transition-all shrink-0">
      {children}
    </button>
  );

  return (
    <div className="flex items-center gap-2 px-3 h-11 bg-[#0d0d1a] border-t border-white/[0.07] shrink-0">
      {/* Controls */}
      <IBtn onClick={() => seekTo(0)} title="Go to start">
        <SkipBack className="w-3 h-3" />
      </IBtn>
      <IBtn onClick={() => seekBy(-1/30)} title="Previous frame">
        <ChevronLeft className="w-3.5 h-3.5" />
      </IBtn>

      {/* Play/Pause */}
      <button
        onClick={togglePlay}
        className="w-9 h-9 rounded-full bg-violet-600 border border-violet-500 text-white flex items-center justify-center hover:bg-violet-500 active:scale-95 transition-all shrink-0 shadow"
      >
        {playing
          ? <Pause className="w-4 h-4" fill="white" />
          : <Play  className="w-4 h-4" fill="white" style={{ marginLeft: 1 }} />
        }
      </button>

      <IBtn onClick={() => seekBy(1/30)} title="Next frame">
        <ChevronRight className="w-3.5 h-3.5" />
      </IBtn>
      <IBtn onClick={() => seekTo(totalDur)} title="Go to end">
        <SkipForward className="w-3 h-3" />
      </IBtn>

      {/* Timecode */}
      <span className="text-[11px] text-zinc-400 tabular-nums shrink-0 hidden sm:block">
        {fmt(globalTime)} / {fmt(totalDur)}
      </span>

      {/* Scrubber */}
      <div
        id="scrub-track"
        className="flex-1 h-1.5 bg-zinc-800 rounded-full cursor-pointer relative group"
        onMouseDown={onScrubDown}
        onTouchStart={onScrubDown}
      >
        <div
          className="absolute inset-y-0 left-0 bg-violet-600 rounded-full pointer-events-none"
          style={{ width: pct + '%' }}
        />
        <div
          className="absolute top-1/2 -translate-y-1/2 w-3 h-3 bg-violet-300 rounded-full -translate-x-1/2 pointer-events-none shadow opacity-0 group-hover:opacity-100 transition-opacity"
          style={{ left: pct + '%' }}
        />
      </div>

      {/* Volume */}
      <div className="flex items-center gap-1.5 shrink-0">
        <button onClick={() => setMuted(!muted)} className="text-zinc-500 hover:text-zinc-300 transition-colors">
          {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
        </button>
        <input
          type="range" min={0} max={1} step={0.01} value={muted ? 0 : volume}
          onChange={(e) => { setVolume(parseFloat(e.target.value)); if (muted) setMuted(false); }}
          className="w-16 accent-violet-500 cursor-pointer hidden sm:block"
        />
      </div>

      {/* Split */}
      <button onClick={splitClip} title="Split clip at playhead (S)"
        className="w-7 h-7 rounded flex items-center justify-center bg-zinc-800 border border-zinc-700 text-zinc-400 hover:bg-zinc-700 hover:text-white transition-all shrink-0">
        <Scissors className="w-3 h-3" />
      </button>
    </div>
  );
}
