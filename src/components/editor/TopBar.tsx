'use client';
import React, { useRef } from 'react';
import { useEditorStore } from '@/store/editorStore';
import { useMediaImport } from '@/hooks/useMediaImport';
import { Btn, VDivider } from '@/components/ui/primitives';
import { Film, Music, Scissors, Download, Save, FolderOpen } from 'lucide-react';

interface TopBarProps {
  onSave: () => void;
}

export default function TopBar({ onSave }: TopBarProps) {
  const {
    projectName, setProjectName, setShowExport, splitClip,
    setMobilePanel, mobilePanel, toast, clips,
  } = useEditorStore();
  const { importMedia, importAudio } = useMediaImport();

  const vidRef = useRef<HTMLInputElement>(null);
  const audRef = useRef<HTMLInputElement>(null);

  return (
    <header className="flex items-center gap-1.5 px-3 h-11 bg-[#0d0d1a] border-b border-white/[0.07] shrink-0 overflow-x-auto">
      {/* Logo */}
      <span
        className="text-base font-black tracking-tight shrink-0 mr-1"
        style={{ background: 'linear-gradient(135deg,#a78bfa,#38bdf8)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}
      >
        TimEditor
      </span>

      {/* Project name */}
      <input
        value={projectName}
        onChange={(e) => setProjectName(e.target.value)}
        className="hidden sm:block bg-transparent border-none text-zinc-300 text-xs font-medium outline-none border-b border-transparent focus:border-violet-500 w-32 px-1 py-0.5 transition-colors"
        placeholder="Project name"
      />

      <VDivider />

      {/* Import media */}
      <Btn variant="ghost" onClick={() => vidRef.current?.click()}>
        <Film className="w-3.5 h-3.5" />
        <span className="hidden sm:inline">Media</span>
      </Btn>
      <input
        ref={vidRef} type="file" accept="video/*,image/*" multiple className="hidden"
        onChange={(e) => { importMedia(e.target.files!); e.target.value = ''; }}
      />

      {/* Import audio */}
      <Btn variant="ghost" onClick={() => audRef.current?.click()}>
        <Music className="w-3.5 h-3.5" />
        <span className="hidden sm:inline">Audio</span>
      </Btn>
      <input
        ref={audRef} type="file" accept="audio/*" multiple className="hidden"
        onChange={(e) => { importAudio(e.target.files!); e.target.value = ''; }}
      />

      {/* Split */}
      <Btn variant="ghost" onClick={splitClip} title="Split clip at playhead (S)">
        <Scissors className="w-3.5 h-3.5" />
        <span className="hidden md:inline">Split</span>
      </Btn>

      <VDivider />

      {/* Save project */}
      <Btn variant="ghost" onClick={onSave} title="Save project">
        <Save className="w-3.5 h-3.5" />
        <span className="hidden md:inline">Save</span>
      </Btn>

      <div className="flex-1" />

      {/* Keyboard hints */}
      <div className="hidden lg:flex items-center gap-1.5 text-[9px] text-zinc-600 mr-2">
        <kbd className="bg-zinc-800 border border-zinc-700 rounded px-1 py-0.5">Space</kbd> play
        <kbd className="bg-zinc-800 border border-zinc-700 rounded px-1 py-0.5">S</kbd> split
        <kbd className="bg-zinc-800 border border-zinc-700 rounded px-1 py-0.5">←→</kbd> seek
      </div>

      {/* Mobile panel switch */}
      <div className="flex md:hidden gap-0.5">
        {(['preview', 'timeline', 'props'] as const).map((p) => (
          <button
            key={p}
            onClick={() => setMobilePanel(p)}
            className={`px-2 py-1 rounded text-[9px] font-semibold capitalize border transition-all ${
              mobilePanel === p
                ? 'bg-violet-600 border-violet-500 text-white'
                : 'bg-zinc-800 border-zinc-700 text-zinc-500'
            }`}
          >
            {p === 'preview' ? '▶' : p === 'timeline' ? '⏱' : '⚙'}
          </button>
        ))}
      </div>

      <VDivider />

      {/* Export */}
      <Btn
        variant="primary"
        onClick={() => {
          if (!clips.length) { toast('Import media first'); return; }
          setShowExport(true);
        }}
      >
        <Download className="w-3.5 h-3.5" />
        Export
      </Btn>
    </header>
  );
}
