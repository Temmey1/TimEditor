'use client';
import React, { useState } from 'react';
import { useEditorStore } from '@/store/editorStore';
import { useExport } from '@/hooks/useExport';
import { Download, X } from 'lucide-react';

interface ExportModalProps {
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
}

export default function ExportModal({ canvasRef }: ExportModalProps) {
  const { showExport, setShowExport } = useEditorStore();
  const { startExport, progress, status, running } = useExport(canvasRef);

  const [quality, setQuality] = useState(8000000);
  const [fps, setFps] = useState(30);
  const [filename, setFilename] = useState('my-video');

  if (!showExport) return null;

  return (
    <div className="fixed inset-0 bg-black/85 z-50 flex items-center justify-center p-4">
      <div className="bg-[#0f0f1e] border border-zinc-700 rounded-2xl p-6 w-full max-w-sm shadow-2xl">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-sm font-bold text-white" style={{ fontFamily: 'DM Sans, sans-serif' }}>
            Export Video
          </h2>
          {!running && (
            <button onClick={() => setShowExport(false)} className="text-zinc-500 hover:text-zinc-300 transition-colors">
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-1.5">
              Quality / Bitrate
            </label>
            <select
              value={quality}
              onChange={(e) => setQuality(parseInt(e.target.value))}
              className="w-full bg-zinc-900 border border-zinc-700 rounded-lg text-sm text-white p-2.5 outline-none cursor-pointer"
            >
              <option value={2000000}>Low — 2 Mbps</option>
              <option value={5000000}>Medium — 5 Mbps</option>
              <option value={8000000}>High — 8 Mbps</option>
              <option value={15000000}>Ultra — 15 Mbps</option>
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-1.5">
              Frame Rate
            </label>
            <select
              value={fps}
              onChange={(e) => setFps(parseInt(e.target.value))}
              className="w-full bg-zinc-900 border border-zinc-700 rounded-lg text-sm text-white p-2.5 outline-none cursor-pointer"
            >
              <option value={24}>24 fps</option>
              <option value={30}>30 fps</option>
              <option value={60}>60 fps</option>
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-1.5">
              Filename
            </label>
            <div className="flex items-center gap-0">
              <input
                value={filename}
                onChange={(e) => setFilename(e.target.value)}
                className="flex-1 bg-zinc-900 border border-zinc-700 rounded-l-lg text-sm text-white p-2.5 outline-none focus:border-violet-500 transition-colors"
              />
              <span className="bg-zinc-800 border border-l-0 border-zinc-700 rounded-r-lg text-xs text-zinc-500 px-3 py-2.5">
                .webm
              </span>
            </div>
          </div>

          {/* Progress */}
          {running && (
            <div className="space-y-2">
              <div className="h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-violet-500 rounded-full transition-all duration-300"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <p className="text-[11px] text-zinc-400">{status}</p>
            </div>
          )}

          <div className="bg-zinc-900/60 border border-zinc-800 rounded-lg p-3 text-[10px] text-zinc-500 space-y-0.5">
            <p>• Output format: <span className="text-zinc-400">WebM (VP9)</span></p>
            <p>• Plays in Chrome, Firefox, Edge, VLC</p>
            <p>• Audio mixed from all tracks</p>
            <p>• Text & subtitles baked in</p>
          </div>
        </div>

        <div className="flex gap-2.5 mt-5">
          <button
            onClick={() => { if (!running) setShowExport(false); }}
            disabled={running}
            className="flex-1 py-2.5 rounded-xl bg-zinc-800 border border-zinc-700 text-sm text-zinc-300 hover:bg-zinc-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {running ? 'Exporting…' : 'Cancel'}
          </button>
          <button
            onClick={() => startExport({ quality, fps, filename })}
            disabled={running}
            className="flex-1 py-2.5 rounded-xl bg-violet-600 border border-violet-500 text-sm text-white hover:bg-violet-500 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            <Download className="w-4 h-4" />
            {running ? 'Running…' : 'Export'}
          </button>
        </div>
      </div>
    </div>
  );
}
