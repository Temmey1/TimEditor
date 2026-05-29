'use client';
import React, { useRef, useEffect, useCallback, useState } from 'react';
import { useEditorStore } from '@/store/editorStore';
import { useCanvasEngine } from '@/hooks/useCanvasEngine';
import { useMediaImport } from '@/hooks/useMediaImport';
import { Film } from 'lucide-react';
import type { TextLayer } from '@/types/editor';

interface PreviewCanvasProps {
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
}

export default function PreviewCanvas({ canvasRef }: PreviewCanvasProps) {
  const {
    canvasW, canvasH, clips, textLayers, selTextId,
    setSelTextId, moveTextLayer, removeTextLayer,
  } = useEditorStore();

  const { drawFrame, togglePlay, seekTo, seekBy } = useCanvasEngine(canvasRef);
  const { importMedia, importAudio } = useMediaImport();

  const previewRef = useRef<HTMLDivElement>(null);
  const [canvasDisplayW, setCanvasDisplayW] = useState(0);
  const [canvasDisplayH, setCanvasDisplayH] = useState(0);
  const scaleRef = useRef(1);

  // ── Fit canvas into available space ──────────────────────────
  const fitCanvas = useCallback(() => {
    if (!previewRef.current || !canvasRef.current) return;
    const aw = previewRef.current.clientWidth;
    const ah = previewRef.current.clientHeight;
    const r = Math.min((aw * 0.96) / canvasW, (ah * 0.94) / canvasH);
    scaleRef.current = r;
    const dw = Math.floor(canvasW * r);
    const dh = Math.floor(canvasH * r);
    canvasRef.current.style.width = dw + 'px';
    canvasRef.current.style.height = dh + 'px';
    setCanvasDisplayW(dw);
    setCanvasDisplayH(dh);
  }, [canvasRef, canvasW, canvasH]);

  useEffect(() => {
    fitCanvas();
    const ro = new ResizeObserver(fitCanvas);
    if (previewRef.current) ro.observe(previewRef.current);
    return () => ro.disconnect();
  }, [fitCanvas]);

  // Redraw when canvas size changes
  useEffect(() => {
    if (canvasRef.current) {
      canvasRef.current.width = canvasW;
      canvasRef.current.height = canvasH;
      fitCanvas();
      drawFrame();
    }
  }, [canvasW, canvasH, drawFrame, fitCanvas, canvasRef]);

  // ── Text layer drag ───────────────────────────────────────────
  const dragState = useRef<{
    id: string; startMx: number; startMy: number; origX: number; origY: number;
  } | null>(null);

  const onTextMouseDown = useCallback((e: React.MouseEvent, tl: TextLayer) => {
    e.stopPropagation();
    setSelTextId(tl.id);
    dragState.current = {
      id: tl.id, startMx: e.clientX, startMy: e.clientY, origX: tl.x, origY: tl.y,
    };
  }, [setSelTextId]);

  const onTextTouchStart = useCallback((e: React.TouchEvent, tl: TextLayer) => {
    e.stopPropagation();
    setSelTextId(tl.id);
    const t = e.touches[0];
    dragState.current = {
      id: tl.id, startMx: t.clientX, startMy: t.clientY, origX: tl.x, origY: tl.y,
    };
  }, [setSelTextId]);

  useEffect(() => {
    const onMove = (e: MouseEvent | TouchEvent) => {
      if (!dragState.current) return;
      const cx = e instanceof MouseEvent ? e.clientX : e.touches[0].clientX;
      const cy = e instanceof MouseEvent ? e.clientY : e.touches[0].clientY;
      const r = scaleRef.current;
      const dx = (cx - dragState.current.startMx) / r;
      const dy = (cy - dragState.current.startMy) / r;
      moveTextLayer(dragState.current.id, dragState.current.origX + dx, dragState.current.origY + dy);
      drawFrame();
    };
    const onUp = () => { dragState.current = null; };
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
  }, [moveTextLayer, drawFrame]);

  // ── Drop files onto preview ───────────────────────────────────
  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    const files = e.dataTransfer.files;
    importMedia(files);
    importAudio(files);
  }, [importMedia, importAudio]);

  // Deselect text on canvas click
  const onCanvasClick = useCallback(() => setSelTextId(null), [setSelTextId]);

  const r = scaleRef.current;

  return (
    <div
      ref={previewRef}
      className="relative flex-1 flex items-center justify-center bg-[#040411] overflow-hidden"
      onDragOver={(e) => e.preventDefault()}
      onDrop={onDrop}
      onClick={onCanvasClick}
    >
      {/* The canvas */}
      <div className="relative" style={{ width: canvasDisplayW, height: canvasDisplayH }}>
        <canvas
          ref={canvasRef}
          width={canvasW}
          height={canvasH}
          className="block rounded shadow-2xl bg-black"
        />

        {/* Draggable text overlay divs — synced to canvas coords */}
        {textLayers.map((tl) => {
          const fontSize = tl.size * r;
          const isSelected = selTextId === tl.id;
          return (
            <div
              key={tl.id}
              className={`absolute select-none cursor-move ${isSelected ? 'outline outline-2 outline-violet-500 outline-offset-2 rounded' : ''}`}
              style={{
                left: tl.x * r,
                top: tl.y * r,
                fontSize,
                fontWeight: tl.weight,
                fontStyle: tl.italic,
                textAlign: tl.align,
                color: tl.bg === 'white' ? '#000' : tl.color,
                background:
                  tl.bg === 'black' ? 'rgba(0,0,0,0.78)'
                  : tl.bg === 'white' ? 'rgba(255,255,255,0.9)'
                  : 'transparent',
                padding: tl.bg !== 'none' ? '3px 8px' : 0,
                borderRadius: tl.bg !== 'none' ? 6 : 0,
                textShadow: tl.bg === 'none' ? '0 1px 4px rgba(0,0,0,0.9)' : 'none',
                whiteSpace: 'pre',
                lineHeight: 1.25,
                userSelect: 'none',
                zIndex: isSelected ? 20 : 10,
              }}
              onMouseDown={(e) => onTextMouseDown(e, tl)}
              onTouchStart={(e) => onTextTouchStart(e, tl)}
              onClick={(e) => { e.stopPropagation(); setSelTextId(tl.id); }}
            >
              {tl.text}
              {isSelected && (
                <button
                  className="absolute -top-3 -right-3 w-5 h-5 rounded-full bg-red-600 text-white text-[9px] flex items-center justify-center shadow z-30 cursor-pointer"
                  onMouseDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    removeTextLayer(tl.id);
                    drawFrame();
                  }}
                >×</button>
              )}
            </div>
          );
        })}
      </div>

      {/* Empty state */}
      {clips.length === 0 && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-zinc-600 pointer-events-none">
          <Film className="w-14 h-14 opacity-20" />
          <p className="text-sm font-medium">Drop video or image files here</p>
          <p className="text-xs text-zinc-700">or use the Import buttons in the top bar</p>
        </div>
      )}
    </div>
  );
}
