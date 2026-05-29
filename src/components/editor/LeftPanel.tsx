'use client';
import React, { useRef } from 'react';
import { useEditorStore } from '@/store/editorStore';
import { useMediaImport } from '@/hooks/useMediaImport';
import { SLabel, Btn, PanelSection, PropRow, Slider, Val } from '@/components/ui/primitives';
import { FX_PRESETS } from '@/types/editor';
import { uid } from '@/lib/utils';
import { fmt } from '@/lib/utils';
import { X, Music, Film, Plus } from 'lucide-react';

const COLORS = ['#ffffff','#ff4d6a','#ffb020','#00e5a0','#00d4ff','#9b7fff','#ff47c7','#000000'];

export default function LeftPanel() {
  const {
    leftTab, setLeftTab,
    clips, removeClip, getClipStartTime,
    audioTracks, removeAudioTrack,
    setGlobalTime,
    activeFxIdx, setFxFilter,
    txtContent, setTxtContent,
    txtSize, setTxtSize,
    txtColor, setTxtColor,
    txtWeight, setTxtWeight,
    txtItalic, setTxtItalic,
    txtBg, setTxtBg,
    addTextLayer, addSubtitle,
    subtitles, removeSubtitle,
    canvasW, canvasH,
    globalTime, getTotalDuration,
    toast,
  } = useEditorStore();

  const { importMedia, importAudio } = useMediaImport();
  const vidRef = useRef<HTMLInputElement>(null);
  const audRef = useRef<HTMLInputElement>(null);

  const tabs = ['media', 'audio', 'fx', 'text'] as const;

  const handleAddText = () => {
    if (!txtContent.trim()) { toast('Enter some text first'); return; }
    addTextLayer({
      id: uid(),
      text: txtContent,
      x: canvasW * 0.1,
      y: canvasH * 0.45,
      size: txtSize,
      color: txtColor,
      weight: txtWeight,
      italic: txtItalic,
      bg: txtBg,
      align: 'left',
    });
    setTxtContent('');
    toast('Text added — drag it on the preview canvas');
  };

  const handleAddSubtitle = () => {
    if (!txtContent.trim()) { toast('Enter subtitle text'); return; }
    const total = getTotalDuration();
    addSubtitle({
      id: uid(),
      text: txtContent,
      start: globalTime,
      end: Math.min(globalTime + 3, total || 10),
    });
    setTxtContent('');
    toast(`Subtitle added at ${fmt(globalTime)}`);
  };

  return (
    <aside className="w-full md:w-48 lg:w-52 bg-[#0c0c18] border-r border-white/[0.07] flex flex-col shrink-0 overflow-hidden">
      {/* Tab bar */}
      <div className="flex border-b border-white/[0.07] shrink-0">
        {tabs.map((t) => (
          <button
            key={t}
            onClick={() => setLeftTab(t)}
            className={`flex-1 py-2 text-[9px] font-bold uppercase tracking-wider transition-all ${
              leftTab === t ? 'text-violet-400 border-b-2 border-violet-500' : 'text-zinc-600 hover:text-zinc-400'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto p-2 space-y-2" style={{ scrollbarWidth: 'thin' }}>

        {/* ── MEDIA ── */}
        {leftTab === 'media' && (
          <>
            <label className="block cursor-pointer">
              <div className="border-2 border-dashed border-zinc-700 rounded-lg p-3 text-center hover:border-violet-500 hover:bg-violet-500/5 transition-all">
                <Film className="w-5 h-5 mx-auto mb-1 text-zinc-600" />
                <p className="text-[10px] text-zinc-500">
                  <span className="text-violet-400 font-semibold">Click</span> or drop<br />video & images
                </p>
              </div>
              <input ref={vidRef} type="file" accept="video/*,image/*" multiple className="hidden"
                onChange={(e) => { importMedia(e.target.files!); e.target.value = ''; }} />
            </label>

            <SLabel>Library ({clips.length})</SLabel>
            <div className="grid grid-cols-2 gap-1">
              {clips.length === 0 && (
                <p className="col-span-2 text-[10px] text-zinc-600 text-center py-2">No media yet</p>
              )}
              {clips.map((c, i) => (
                <div
                  key={c.id}
                  onClick={() => setGlobalTime(getClipStartTime(i))}
                  className="relative aspect-video rounded overflow-hidden bg-zinc-900 border border-zinc-800 hover:border-zinc-600 cursor-pointer group transition-all"
                >
                  {c.type === 'video'
                    ? <video src={c.url} className="w-full h-full object-cover pointer-events-none" muted
                        onLoadedMetadata={(e) => { (e.target as HTMLVideoElement).currentTime = 0.5; }} />
                    : <img src={c.url} className="w-full h-full object-cover pointer-events-none" alt="" />
                  }
                  <span className="absolute bottom-0.5 left-0.5 text-[7px] bg-black/75 text-cyan-400 rounded px-1 font-bold">
                    {c.type[0].toUpperCase()}
                  </span>
                  <span className="absolute bottom-0.5 right-0.5 text-[7px] bg-black/75 text-white rounded px-1">
                    {fmt(c.duration)}
                  </span>
                  <button
                    onClick={(e) => { e.stopPropagation(); removeClip(c.id); }}
                    className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-red-600/90 text-white text-[8px] flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity z-10"
                  >×</button>
                </div>
              ))}
            </div>
          </>
        )}

        {/* ── AUDIO ── */}
        {leftTab === 'audio' && (
          <>
            <label className="block cursor-pointer">
              <div className="border-2 border-dashed border-zinc-700 rounded-lg p-3 text-center hover:border-violet-500 hover:bg-violet-500/5 transition-all">
                <Music className="w-5 h-5 mx-auto mb-1 text-zinc-600" />
                <p className="text-[10px] text-zinc-500">
                  <span className="text-violet-400 font-semibold">Click</span> to import<br />MP3 · WAV · OGG
                </p>
              </div>
              <input ref={audRef} type="file" accept="audio/*" multiple className="hidden"
                onChange={(e) => { importAudio(e.target.files!); e.target.value = ''; }} />
            </label>

            <SLabel>Tracks ({audioTracks.length})</SLabel>
            {audioTracks.length === 0 && (
              <p className="text-[10px] text-zinc-600 text-center py-2">No audio yet</p>
            )}
            {audioTracks.map((a) => (
              <div key={a.id} className="flex items-center gap-2 bg-zinc-900 border border-zinc-800 rounded-lg p-2 group">
                <div className="w-7 h-7 rounded bg-gradient-to-br from-violet-600 to-cyan-500 flex items-center justify-center shrink-0">
                  <Music className="w-3 h-3 text-white" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-[11px] font-medium truncate text-zinc-200">{a.name}</div>
                  <div className="text-[9px] text-zinc-500">{fmt(a.duration)} · offset {fmt(a.offset)}</div>
                </div>
                <button onClick={() => removeAudioTrack(a.id)} className="text-red-500 hover:text-red-400 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}
          </>
        )}

        {/* ── FX ── */}
        {leftTab === 'fx' && (
          <>
            <SLabel>Color Filters</SLabel>
            <div className="grid grid-cols-2 gap-1">
              {FX_PRESETS.map((fx, i) => (
                <button
                  key={i}
                  onClick={() => { setFxFilter(fx.f, i); toast('Filter: ' + fx.name); }}
                  className={`py-2 rounded-lg text-[10px] font-medium border transition-all ${
                    activeFxIdx === i
                      ? 'bg-violet-600 border-violet-500 text-white'
                      : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:border-zinc-600 hover:text-zinc-200'
                  }`}
                >
                  {fx.name}
                </button>
              ))}
            </div>
          </>
        )}

        {/* ── TEXT ── */}
        {leftTab === 'text' && (
          <>
            <SLabel>New Text Layer</SLabel>
            <textarea
              value={txtContent}
              onChange={(e) => setTxtContent(e.target.value)}
              rows={2}
              placeholder="Type your text…"
              className="w-full bg-zinc-900 border border-zinc-700 rounded-lg p-2 text-xs text-white outline-none focus:border-violet-500 resize-none placeholder-zinc-600"
            />

            <PropRow label="Size">
              <Slider value={txtSize} min={10} max={130} step={1} onChange={setTxtSize} />
              <Val>{txtSize}px</Val>
            </PropRow>

            <PropRow label="Weight">
              <select value={txtWeight} onChange={(e) => setTxtWeight(e.target.value)}
                className="flex-1 bg-zinc-900 border border-zinc-700 rounded text-xs text-white p-1 outline-none">
                <option value="300">Light</option>
                <option value="400">Normal</option>
                <option value="700">Bold</option>
              </select>
            </PropRow>

            <PropRow label="Style">
              <select value={txtItalic} onChange={(e) => setTxtItalic(e.target.value as 'normal' | 'italic')}
                className="flex-1 bg-zinc-900 border border-zinc-700 rounded text-xs text-white p-1 outline-none">
                <option value="normal">Normal</option>
                <option value="italic">Italic</option>
              </select>
            </PropRow>

            <PropRow label="BG">
              <select value={txtBg} onChange={(e) => setTxtBg(e.target.value as 'none' | 'black' | 'white')}
                className="flex-1 bg-zinc-900 border border-zinc-700 rounded text-xs text-white p-1 outline-none">
                <option value="none">None</option>
                <option value="black">Dark box</option>
                <option value="white">Light box</option>
              </select>
            </PropRow>

            <div>
              <SLabel>Color</SLabel>
              <div className="flex flex-wrap gap-1 mt-1">
                {COLORS.map((c) => (
                  <button
                    key={c}
                    onClick={() => setTxtColor(c)}
                    className={`w-5 h-5 rounded cursor-pointer transition-all border-2 ${txtColor === c ? 'border-white scale-110' : 'border-transparent hover:scale-105'}`}
                    style={{ background: c }}
                  />
                ))}
                <input type="color" value={txtColor} onChange={(e) => setTxtColor(e.target.value)}
                  className="w-5 h-5 rounded cursor-pointer border-0 p-0 bg-transparent" title="Custom color" />
              </div>
            </div>

            <button onClick={handleAddText}
              className="w-full py-2 rounded-lg bg-zinc-800 border border-dashed border-violet-500 text-violet-400 text-xs hover:bg-violet-600/10 transition-all flex items-center justify-center gap-1.5">
              <Plus className="w-3 h-3" /> Add to Canvas
            </button>
            <button onClick={handleAddSubtitle}
              className="w-full py-2 rounded-lg bg-zinc-800 border border-dashed border-cyan-600 text-cyan-400 text-xs hover:bg-cyan-600/10 transition-all flex items-center justify-center gap-1.5">
              <Plus className="w-3 h-3" /> Add Subtitle
            </button>

            {subtitles.length > 0 && (
              <>
                <SLabel>Subtitles ({subtitles.length})</SLabel>
                <div className="space-y-1 max-h-44 overflow-y-auto" style={{ scrollbarWidth: 'thin' }}>
                  {subtitles.map((s) => (
                    <div key={s.id} onClick={() => setGlobalTime(s.start)}
                      className="bg-zinc-900 border border-zinc-800 rounded-lg p-2 cursor-pointer hover:border-zinc-600 group transition-all">
                      <div className="flex items-center justify-between">
                        <span className="text-[9px] text-zinc-500">{fmt(s.start)} → {fmt(s.end)}</span>
                        <button onClick={(e) => { e.stopPropagation(); removeSubtitle(s.id); }}
                          className="opacity-0 group-hover:opacity-100 text-red-500 text-xs transition-opacity">✕</button>
                      </div>
                      <div className="text-[11px] text-zinc-300 truncate">{s.text}</div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </>
        )}
      </div>
    </aside>
  );
}
