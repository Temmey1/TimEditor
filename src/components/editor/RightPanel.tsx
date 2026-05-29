'use client';
import React from 'react';
import { useEditorStore } from '@/store/editorStore';
import { PanelSection, PropRow, Slider, Val } from '@/components/ui/primitives';
import { CANVAS_PRESETS } from '@/types/editor';
import { fmt } from '@/lib/utils';

const COLORS = ['#ffffff','#ff4d6a','#ffb020','#00e5a0','#00d4ff','#9b7fff','#ff47c7','#000000'];

export default function RightPanel() {
  const {
    scale, setScale, posX, setPosX, posY, setPosY,
    rotation, setRotation, opacity, setOpacity,
    brightness, setBrightness, contrast, setContrast,
    saturation, setSaturation, hue, setHue,
    speed, setSpeed,
    selTextId, textLayers, updateTextLayer, removeTextLayer,
    setCanvasSize, canvasW, canvasH,
    clips, getActiveClip, globalTime,
  } = useEditorStore();

  const selText = textLayers.find((t) => t.id === selTextId);
  const activeInfo = getActiveClip(globalTime);

  const speedOptions = [0.25, 0.5, 1, 1.5, 2, 4];

  return (
    <aside
      className="w-full md:w-52 lg:w-56 bg-[#0c0c18] border-l border-white/[0.07] flex flex-col shrink-0 overflow-y-auto"
      style={{ scrollbarWidth: 'thin', scrollbarColor: '#27272a transparent' }}
    >
      <div className="px-3 py-2 border-b border-white/[0.06] text-[9px] font-bold text-zinc-500 uppercase tracking-widest shrink-0">
        Properties
      </div>

      {/* Transform */}
      <PanelSection title="Transform">
        <PropRow label="Scale">
          <Slider value={scale} min={0.1} max={3} step={0.01} onChange={setScale} />
          <Val>{Math.round(scale * 100)}%</Val>
        </PropRow>
        <PropRow label="X">
          <Slider value={posX} min={-1} max={1} step={0.01} onChange={setPosX} />
          <Val>{posX.toFixed(2)}</Val>
        </PropRow>
        <PropRow label="Y">
          <Slider value={posY} min={-1} max={1} step={0.01} onChange={setPosY} />
          <Val>{posY.toFixed(2)}</Val>
        </PropRow>
        <PropRow label="Rotate">
          <Slider value={rotation} min={-180} max={180} step={1} onChange={setRotation} />
          <Val>{rotation}°</Val>
        </PropRow>
        <PropRow label="Opacity">
          <Slider value={opacity} min={0} max={1} step={0.01} onChange={setOpacity} />
          <Val>{Math.round(opacity * 100)}%</Val>
        </PropRow>
      </PanelSection>

      {/* Color grading */}
      <PanelSection title="Color">
        <PropRow label="Bright">
          <Slider value={brightness} min={0} max={2} step={0.02} onChange={setBrightness} />
          <Val>{(brightness * 100 - 100).toFixed(0)}</Val>
        </PropRow>
        <PropRow label="Contrast">
          <Slider value={contrast} min={0} max={2} step={0.02} onChange={setContrast} />
          <Val>{(contrast * 100 - 100).toFixed(0)}</Val>
        </PropRow>
        <PropRow label="Sat">
          <Slider value={saturation} min={0} max={3} step={0.05} onChange={setSaturation} />
          <Val>{(saturation * 100 - 100).toFixed(0)}</Val>
        </PropRow>
        <PropRow label="Hue">
          <Slider value={hue} min={0} max={360} step={1} onChange={setHue} />
          <Val>{hue}°</Val>
        </PropRow>
      </PanelSection>

      {/* Speed */}
      <PanelSection title="Speed">
        <div className="flex flex-wrap gap-1">
          {speedOptions.map((s) => (
            <button
              key={s}
              onClick={() => setSpeed(s)}
              className={`px-2 py-0.5 rounded text-[9px] border transition-all ${
                speed === s
                  ? 'bg-violet-600 border-violet-500 text-white'
                  : 'bg-zinc-800 border-zinc-700 text-zinc-400 hover:border-zinc-600'
              }`}
            >
              {s}×
            </button>
          ))}
        </div>
      </PanelSection>

      {/* Selected text layer */}
      {selText && (
        <PanelSection title="Selected Text">
          <textarea
            value={selText.text}
            rows={2}
            onChange={(e) => updateTextLayer(selText.id, { text: e.target.value })}
            className="w-full bg-zinc-900 border border-zinc-700 rounded p-1.5 text-xs text-white outline-none focus:border-violet-500 resize-none"
          />
          <PropRow label="Size">
            <Slider
              value={selText.size} min={10} max={130} step={1}
              onChange={(v) => updateTextLayer(selText.id, { size: v })}
            />
            <Val>{selText.size}px</Val>
          </PropRow>
          <PropRow label="Weight">
            <select
              value={selText.weight}
              onChange={(e) => updateTextLayer(selText.id, { weight: e.target.value })}
              className="flex-1 bg-zinc-900 border border-zinc-700 rounded text-xs text-white p-1 outline-none"
            >
              <option value="300">Light</option>
              <option value="400">Normal</option>
              <option value="700">Bold</option>
            </select>
          </PropRow>
          <PropRow label="Style">
            <select
              value={selText.italic}
              onChange={(e) => updateTextLayer(selText.id, { italic: e.target.value as 'normal' | 'italic' })}
              className="flex-1 bg-zinc-900 border border-zinc-700 rounded text-xs text-white p-1 outline-none"
            >
              <option value="normal">Normal</option>
              <option value="italic">Italic</option>
            </select>
          </PropRow>
          <PropRow label="BG">
            <select
              value={selText.bg}
              onChange={(e) => updateTextLayer(selText.id, { bg: e.target.value as 'none' | 'black' | 'white' })}
              className="flex-1 bg-zinc-900 border border-zinc-700 rounded text-xs text-white p-1 outline-none"
            >
              <option value="none">None</option>
              <option value="black">Dark box</option>
              <option value="white">Light box</option>
            </select>
          </PropRow>
          <div className="flex flex-wrap gap-1 mt-1">
            {COLORS.map((c) => (
              <button
                key={c}
                onClick={() => updateTextLayer(selText.id, { color: c })}
                className={`w-4 h-4 rounded border-2 transition-all ${selText.color === c ? 'border-white scale-110' : 'border-transparent hover:scale-105'}`}
                style={{ background: c }}
              />
            ))}
            <input type="color" value={selText.color}
              onChange={(e) => updateTextLayer(selText.id, { color: e.target.value })}
              className="w-4 h-4 rounded cursor-pointer border-0 p-0" />
          </div>
          <button
            onClick={() => removeTextLayer(selText.id)}
            className="w-full mt-1 py-1 rounded bg-red-900/30 border border-red-800/50 text-red-400 text-[10px] hover:bg-red-800/40 transition-all"
          >
            Delete Text Layer
          </button>
        </PanelSection>
      )}

      {/* Canvas size */}
      <PanelSection title="Canvas Size">
        <select
          className="w-full bg-zinc-900 border border-zinc-700 rounded text-xs text-white p-1.5 outline-none cursor-pointer"
          defaultValue="1280x720"
          onChange={(e) => {
            const [w, h] = e.target.value.split('x').map(Number);
            setCanvasSize(w, h);
          }}
        >
          {CANVAS_PRESETS.map((p) => (
            <option key={p.label} value={`${p.w}x${p.h}`}>{p.label}</option>
          ))}
        </select>
        <p className="text-[10px] text-zinc-600">{canvasW} × {canvasH}px</p>
      </PanelSection>

      {/* Active clip info */}
      <PanelSection title="Active Clip">
        {activeInfo ? (
          <div className="text-[10px] text-zinc-500 space-y-0.5 leading-relaxed">
            <div className="text-zinc-300 font-medium truncate">{activeInfo.clip.name}</div>
            <div>Type: <span className="text-zinc-400">{activeInfo.clip.type}</span></div>
            <div>Clip dur: <span className="text-zinc-400">{fmt(activeInfo.clip.duration)}</span></div>
            <div>Trim: <span className="text-zinc-400">{fmt(activeInfo.clip.startTrim)} → {fmt(activeInfo.clip.endTrim)}</span></div>
            <div>Position: <span className="text-violet-400">{fmt(activeInfo.localTime)}</span></div>
          </div>
        ) : (
          <p className="text-[10px] text-zinc-600">No clip playing</p>
        )}
      </PanelSection>

      {/* Project stats */}
      <PanelSection title="Project">
        <div className="text-[10px] text-zinc-600 space-y-0.5">
          <div>Clips: <span className="text-zinc-400">{clips.length}</span></div>
          <div>Canvas: <span className="text-zinc-400">{canvasW}×{canvasH}</span></div>
        </div>
      </PanelSection>
    </aside>
  );
}
