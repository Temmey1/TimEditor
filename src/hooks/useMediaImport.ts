'use client';
import { useCallback } from 'react';
import { useEditorStore } from '@/store/editorStore';
import { uid } from '@/lib/utils';
import type { VideoClip, AudioTrack } from '@/types/editor';

export function useMediaImport() {
  const { addClip, addAudioTrack, toast } = useEditorStore();

  const uploadToServer = async (file: File): Promise<string | null> => {
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/upload', { method: 'POST', body: fd });
      if (!res.ok) return null;
      const data = await res.json();
      return data.path as string;
    } catch { return null; }
  };

  const importMedia = useCallback(async (files: FileList | File[]) => {
    const arr = Array.from(files);
    for (const file of arr) {
      if (!file.type.startsWith('video/') && !file.type.startsWith('image/')) continue;
      const localUrl = URL.createObjectURL(file);
      const type = file.type.startsWith('video/') ? 'video' : 'image';
      const id = uid();

      if (type === 'video') {
        const vid = document.createElement('video');
        vid.src = localUrl;
        vid.preload = 'metadata';
        vid.crossOrigin = 'anonymous';
        vid.muted = false;
        await new Promise<void>((resolve) => {
          vid.onloadedmetadata = () => resolve();
          vid.onerror = () => resolve();
          setTimeout(resolve, 5000);
        });
        const dur = vid.duration || 0;
        const clip: VideoClip = {
          id, name: file.name, url: localUrl, type: 'video',
          origDur: dur, startTrim: 0, endTrim: dur, duration: dur, element: vid,
        };
        addClip(clip);
        toast('Added: ' + file.name.slice(0, 24));
        // Upload in background
        uploadToServer(file).then((path) => {
          if (path) useEditorStore.setState((s) => ({
            clips: s.clips.map((c) => c.id === id ? { ...c, serverPath: path } : c),
          }));
        });
      } else {
        const img = new Image();
        img.src = localUrl;
        await new Promise<void>((resolve) => {
          img.onload = () => resolve();
          img.onerror = () => resolve();
          setTimeout(resolve, 3000);
        });
        const clip: VideoClip = {
          id, name: file.name, url: localUrl, type: 'image',
          origDur: 6, startTrim: 0, endTrim: 6, duration: 6, element: img,
        };
        addClip(clip);
        toast('Added: ' + file.name.slice(0, 24));
        uploadToServer(file).then((path) => {
          if (path) useEditorStore.setState((s) => ({
            clips: s.clips.map((c) => c.id === id ? { ...c, serverPath: path } : c),
          }));
        });
      }
    }
  }, [addClip, toast]);

  const importAudio = useCallback(async (files: FileList | File[]) => {
    const arr = Array.from(files);
    for (const file of arr) {
      if (!file.type.startsWith('audio/')) continue;
      const localUrl = URL.createObjectURL(file);
      const id = uid();
      const ae = document.createElement('audio');
      ae.src = localUrl;
      ae.preload = 'metadata';
      ae.crossOrigin = 'anonymous';
      await new Promise<void>((resolve) => {
        ae.onloadedmetadata = () => resolve();
        ae.onerror = () => resolve();
        setTimeout(resolve, 4000);
      });
      const track: AudioTrack = {
        id, name: file.name, url: localUrl,
        duration: ae.duration || 0, audioEl: ae, offset: 0, volume: 1,
      };
      addAudioTrack(track);
      toast('Audio added: ' + file.name.slice(0, 24));
      uploadToServer(file).then((path) => {
        if (path) useEditorStore.setState((s) => ({
          audioTracks: s.audioTracks.map((t) => t.id === id ? { ...t, serverPath: path } : t),
        }));
      });
    }
  }, [addAudioTrack, toast]);

  return { importMedia, importAudio };
}
