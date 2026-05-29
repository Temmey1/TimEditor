import { create } from 'zustand';
import { subscribeWithSelector } from 'zustand/middleware';
import type { VideoClip, AudioTrack, TextLayer, Subtitle } from '@/types/editor';
import { uid, clamp } from '@/lib/utils';

interface EditorState {
  projectId: string | null;
  projectName: string;
  clips: VideoClip[];
  audioTracks: AudioTrack[];
  textLayers: TextLayer[];
  subtitles: Subtitle[];
  globalTime: number;
  playing: boolean;
  volume: number;
  muted: boolean;
  speed: number;
  brightness: number;
  contrast: number;
  saturation: number;
  hue: number;
  scale: number;
  posX: number;
  posY: number;
  rotation: number;
  opacity: number;
  fxFilter: string;
  activeFxIdx: number;
  canvasW: number;
  canvasH: number;
  pxPerSec: number;
  selClipId: string | null;
  selTextId: string | null;
  leftTab: 'media' | 'audio' | 'fx' | 'text';
  mobilePanel: 'preview' | 'timeline' | 'props';
  showExport: boolean;
  txtContent: string;
  txtSize: number;
  txtColor: string;
  txtWeight: string;
  txtItalic: 'normal' | 'italic';
  txtBg: 'none' | 'black' | 'white';
  toastMsg: string;

  // actions
  addClip: (clip: VideoClip) => void;
  removeClip: (id: string) => void;
  reorderClips: (from: number, to: number) => void;
  trimClip: (id: string, side: 'left'|'right', delta: number) => void;
  splitClip: () => void;
  addAudioTrack: (t: AudioTrack) => void;
  removeAudioTrack: (id: string) => void;
  setAudioOffset: (id: string, offset: number) => void;
  addTextLayer: (l: TextLayer) => void;
  updateTextLayer: (id: string, patch: Partial<TextLayer>) => void;
  removeTextLayer: (id: string) => void;
  moveTextLayer: (id: string, x: number, y: number) => void;
  addSubtitle: (s: Subtitle) => void;
  removeSubtitle: (id: string) => void;
  moveSubtitle: (id: string, start: number, end: number) => void;
  setPlaying: (v: boolean) => void;
  setGlobalTime: (v: number) => void;
  setVolume: (v: number) => void;
  setMuted: (v: boolean) => void;
  setSpeed: (v: number) => void;
  setBrightness: (v: number) => void;
  setContrast: (v: number) => void;
  setSaturation: (v: number) => void;
  setHue: (v: number) => void;
  setScale: (v: number) => void;
  setPosX: (v: number) => void;
  setPosY: (v: number) => void;
  setRotation: (v: number) => void;
  setOpacity: (v: number) => void;
  setFxFilter: (f: string, idx: number) => void;
  setCanvasSize: (w: number, h: number) => void;
  setPxPerSec: (v: number) => void;
  setSelClipId: (id: string|null) => void;
  setSelTextId: (id: string|null) => void;
  setLeftTab: (t: EditorState['leftTab']) => void;
  setMobilePanel: (p: EditorState['mobilePanel']) => void;
  setShowExport: (v: boolean) => void;
  setTxtContent: (v: string) => void;
  setTxtSize: (v: number) => void;
  setTxtColor: (v: string) => void;
  setTxtWeight: (v: string) => void;
  setTxtItalic: (v: 'normal'|'italic') => void;
  setTxtBg: (v: 'none'|'black'|'white') => void;
  toast: (msg: string, dur?: number) => void;
  setProjectName: (n: string) => void;
  getTotalDuration: () => number;
  getClipStartTime: (idx: number) => number;
  getActiveClip: (gt?: number) => { clip: VideoClip; idx: number; localTime: number } | null;
}

export const useEditorStore = create<EditorState>()(
  subscribeWithSelector((set, get) => ({
    projectId: null,
    projectName: 'Untitled Project',
    clips: [],
    audioTracks: [],
    textLayers: [],
    subtitles: [],
    globalTime: 0,
    playing: false,
    volume: 1,
    muted: false,
    speed: 1,
    brightness: 1,
    contrast: 1,
    saturation: 1,
    hue: 0,
    scale: 1,
    posX: 0,
    posY: 0,
    rotation: 0,
    opacity: 1,
    fxFilter: '',
    activeFxIdx: 0,
    canvasW: 1280,
    canvasH: 720,
    pxPerSec: 80,
    selClipId: null,
    selTextId: null,
    leftTab: 'media',
    mobilePanel: 'preview',
    showExport: false,
    txtContent: '',
    txtSize: 36,
    txtColor: '#ffffff',
    txtWeight: '700',
    txtItalic: 'normal',
    txtBg: 'none',
    toastMsg: '',

    addClip: (clip) => set((s) => ({ clips: [...s.clips, clip] })),
    removeClip: (id) => set((s) => ({ clips: s.clips.filter((c) => c.id !== id), selClipId: s.selClipId === id ? null : s.selClipId })),
    reorderClips: (from, to) => set((s) => {
      const arr = [...s.clips];
      const [item] = arr.splice(from, 1);
      arr.splice(to, 0, item);
      return { clips: arr };
    }),
    trimClip: (id, side, delta) => set((s) => ({
      clips: s.clips.map((c) => {
        if (c.id !== id) return c;
        if (side === 'left') {
          const ns = clamp(c.startTrim + delta, 0, c.endTrim - 0.15);
          return { ...c, startTrim: ns, duration: c.endTrim - ns };
        } else {
          const ne = clamp(c.endTrim + delta, c.startTrim + 0.15, c.origDur);
          return { ...c, endTrim: ne, duration: ne - c.startTrim };
        }
      }),
    })),
    splitClip: () => {
      const { clips, getActiveClip, globalTime, toast } = get();
      const active = getActiveClip(globalTime);
      if (!active) return;
      const { clip, idx, localTime } = active;
      if (localTime < 0.1 || localTime > clip.duration - 0.1) { toast('Too close to edge'); return; }
      const c1: VideoClip = { ...clip, id: uid(), endTrim: clip.startTrim + localTime, duration: localTime };
      let el2: HTMLVideoElement | HTMLImageElement | null = clip.element;
      if (clip.type === 'video') {
        const v = document.createElement('video');
        v.src = clip.url; v.preload = 'metadata'; v.crossOrigin = 'anonymous';
        el2 = v;
      }
      const c2: VideoClip = { ...clip, id: uid(), startTrim: clip.startTrim + localTime, duration: clip.duration - localTime, element: el2 };
      const arr = [...clips]; arr.splice(idx, 1, c1, c2);
      set({ clips: arr });
      toast('Clip split at ' + localTime.toFixed(2) + 's');
    },

    addAudioTrack: (t) => set((s) => ({ audioTracks: [...s.audioTracks, t] })),
    removeAudioTrack: (id) => set((s) => {
      s.audioTracks.find((x) => x.id === id)?.audioEl?.pause();
      return { audioTracks: s.audioTracks.filter((x) => x.id !== id) };
    }),
    setAudioOffset: (id, offset) => set((s) => ({
      audioTracks: s.audioTracks.map((t) => t.id === id ? { ...t, offset: Math.max(0, offset) } : t),
    })),

    addTextLayer: (l) => set((s) => ({ textLayers: [...s.textLayers, l] })),
    updateTextLayer: (id, patch) => set((s) => ({
      textLayers: s.textLayers.map((t) => t.id === id ? { ...t, ...patch } : t),
    })),
    removeTextLayer: (id) => set((s) => ({
      textLayers: s.textLayers.filter((t) => t.id !== id),
      selTextId: s.selTextId === id ? null : s.selTextId,
    })),
    moveTextLayer: (id, x, y) => set((s) => ({
      textLayers: s.textLayers.map((t) => t.id === id ? { ...t, x, y } : t),
    })),

    addSubtitle: (sub) => set((s) => ({ subtitles: [...s.subtitles, sub] })),
    removeSubtitle: (id) => set((s) => ({ subtitles: s.subtitles.filter((x) => x.id !== id) })),
    moveSubtitle: (id, start, end) => set((s) => ({
      subtitles: s.subtitles.map((x) => x.id === id ? { ...x, start, end } : x),
    })),

    setPlaying: (v) => set({ playing: v }),
    setGlobalTime: (v) => set({ globalTime: v }),
    setVolume: (v) => set({ volume: v }),
    setMuted: (v) => set({ muted: v }),
    setSpeed: (v) => set({ speed: v }),
    setBrightness: (v) => set({ brightness: v }),
    setContrast: (v) => set({ contrast: v }),
    setSaturation: (v) => set({ saturation: v }),
    setHue: (v) => set({ hue: v }),
    setScale: (v) => set({ scale: v }),
    setPosX: (v) => set({ posX: v }),
    setPosY: (v) => set({ posY: v }),
    setRotation: (v) => set({ rotation: v }),
    setOpacity: (v) => set({ opacity: v }),
    setFxFilter: (f, idx) => set({ fxFilter: f, activeFxIdx: idx }),
    setCanvasSize: (w, h) => set({ canvasW: w, canvasH: h }),
    setPxPerSec: (v) => set({ pxPerSec: v }),
    setSelClipId: (id) => set({ selClipId: id }),
    setSelTextId: (id) => set({ selTextId: id }),
    setLeftTab: (t) => set({ leftTab: t }),
    setMobilePanel: (p) => set({ mobilePanel: p }),
    setShowExport: (v) => set({ showExport: v }),
    setTxtContent: (v) => set({ txtContent: v }),
    setTxtSize: (v) => set({ txtSize: v }),
    setTxtColor: (v) => set({ txtColor: v }),
    setTxtWeight: (v) => set({ txtWeight: v }),
    setTxtItalic: (v) => set({ txtItalic: v }),
    setTxtBg: (v) => set({ txtBg: v }),
    toast: (msg, dur = 2400) => {
      set({ toastMsg: msg });
      setTimeout(() => set({ toastMsg: '' }), dur);
    },
    setProjectName: (n) => set({ projectName: n }),

    getTotalDuration: () => get().clips.reduce((s, c) => s + c.duration, 0),
    getClipStartTime: (idx) => get().clips.slice(0, idx).reduce((s, c) => s + c.duration, 0),
    getActiveClip: (gt?: number) => {
      const time = gt !== undefined ? gt : get().globalTime;
      const clips = get().clips;
      let t = time;
      for (let i = 0; i < clips.length; i++) {
        const c = clips[i];
        if (t <= c.duration || i === clips.length - 1) {
          return { clip: c, idx: i, localTime: clamp(t, 0, c.duration) };
        }
        t -= c.duration;
      }
      return null;
    },
  }))
);
