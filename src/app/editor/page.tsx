'use client';
import React, { useRef, useCallback } from 'react';
import { useEditorStore } from '@/store/editorStore';
import { Toast } from '@/components/ui/primitives';
import TopBar from '@/components/editor/TopBar';
import LeftPanel from '@/components/editor/LeftPanel';
import PreviewCanvas from '@/components/editor/PreviewCanvas';
import Transport from '@/components/editor/Transport';
import Timeline from '@/components/editor/Timeline';
import RightPanel from '@/components/editor/RightPanel';
import ExportModal from '@/components/editor/ExportModal';

export default function EditorPage() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const {
    toastMsg, mobilePanel,
    clips, audioTracks, textLayers, subtitles,
    projectName, projectId, canvasW, canvasH,
    brightness, contrast, saturation, hue,
    scale, posX, posY, rotation, opacity,
    fxFilter, speed, toast,
  } = useEditorStore();

  const saveProject = useCallback(async () => {
    const payload = {
      id: projectId || undefined,
      name: projectName,
      canvasW, canvasH,
      clips: clips.map((c) => ({
        id: c.id, name: c.name, url: c.serverPath || c.url,
        type: c.type, origDur: c.origDur,
        startTrim: c.startTrim, endTrim: c.endTrim, duration: c.duration,
        serverPath: c.serverPath,
      })),
      audioTracks: audioTracks.map((a) => ({
        id: a.id, name: a.name, url: a.serverPath || a.url,
        duration: a.duration, offset: a.offset, volume: a.volume,
        serverPath: a.serverPath,
      })),
      textLayers,
      subtitles,
      colorAdj: { brightness, contrast, saturation, hue },
      transform: { scale, posX, posY, rotation, opacity },
      fxFilter, speed,
    };
    try {
      const res = await fetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (data.id) {
        useEditorStore.setState({ projectId: data.id });
        toast('Project saved ✓');
      } else {
        toast('Save failed');
      }
    } catch {
      toast('Save failed — check server');
    }
  }, [projectId, projectName, canvasW, canvasH, clips, audioTracks,
      textLayers, subtitles, brightness, contrast, saturation, hue,
      scale, posX, posY, rotation, opacity, fxFilter, speed, toast]);

  return (
    <div
      className="flex flex-col h-screen bg-[#080810] text-white overflow-hidden select-none"
      style={{ fontFamily: "'DM Sans', sans-serif" }}
    >
      <TopBar onSave={saveProject} />

      <div className="flex flex-1 overflow-hidden min-h-0">
        {/* Left panel — desktop always visible */}
        <div className="hidden md:flex flex-col shrink-0">
          <LeftPanel />
        </div>

        {/* Center column */}
        <div className={`flex-1 flex flex-col overflow-hidden min-w-0 min-h-0 ${mobilePanel === 'props' ? 'hidden md:flex' : 'flex'}`}>
          {/* Preview — hide on mobile timeline view */}
          <div className={`flex-1 min-h-0 overflow-hidden ${mobilePanel === 'timeline' ? 'hidden md:flex' : 'flex'} flex-col`}>
            <PreviewCanvas canvasRef={canvasRef} />
          </div>

          {/* Transport — always show when preview visible */}
          <div className={mobilePanel === 'timeline' ? 'hidden md:block' : 'block'}>
            <Transport canvasRef={canvasRef} />
          </div>

          {/* Timeline */}
          <div className={mobilePanel === 'preview' ? 'hidden md:block' : 'block'}>
            <Timeline canvasRef={canvasRef} />
          </div>
        </div>

        {/* Right panel */}
        <div className={`${mobilePanel === 'props' ? 'flex' : 'hidden md:flex'} flex-col shrink-0`}>
          <RightPanel />
        </div>
      </div>

      {/* Mobile bottom sheet for left panel */}
      <div
        className={`md:hidden fixed inset-x-0 bottom-0 z-40 bg-[#0c0c18] border-t border-white/10 transition-transform duration-300 ${
          mobilePanel === 'preview' ? 'translate-y-full' : 'translate-y-0'
        }`}
        style={{ maxHeight: '48vh', overflowY: 'auto' }}
      >
        <LeftPanel />
      </div>

      <ExportModal canvasRef={canvasRef} />
      <Toast msg={toastMsg} />
    </div>
  );
}
