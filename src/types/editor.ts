export type ClipType = 'video' | 'image';

export interface VideoClip {
  id: string;
  name: string;
  url: string;          // blob URL or server URL
  serverPath?: string;  // path on server after upload
  type: ClipType;
  origDur: number;
  startTrim: number;
  endTrim: number;
  duration: number;     // endTrim - startTrim
  element: HTMLVideoElement | HTMLImageElement | null;
  // per-clip overrides (future)
}

export interface AudioTrack {
  id: string;
  name: string;
  url: string;
  serverPath?: string;
  duration: number;
  audioEl: HTMLAudioElement | null;
  offset: number;   // seconds from timeline start
  volume: number;
}

export interface TextLayer {
  id: string;
  text: string;
  x: number;        // canvas coords
  y: number;
  size: number;
  color: string;
  weight: string;
  italic: string;
  bg: 'none' | 'black' | 'white';
  align: 'left' | 'center' | 'right';
}

export interface Subtitle {
  id: string;
  text: string;
  start: number;
  end: number;
}

export interface CanvasSize {
  w: number;
  h: number;
  label: string;
}

export interface ProjectData {
  id: string;
  name: string;
  canvasW: number;
  canvasH: number;
  clips: Omit<VideoClip, 'element'>[];
  audioTracks: Omit<AudioTrack, 'audioEl'>[];
  textLayers: TextLayer[];
  subtitles: Subtitle[];
  colorAdj: {
    brightness: number;
    contrast: number;
    saturation: number;
    hue: number;
  };
  transform: {
    scale: number;
    posX: number;
    posY: number;
    rotation: number;
    opacity: number;
  };
  fxFilter: string;
  speed: number;
  createdAt: string;
  updatedAt: string;
}

export const CANVAS_PRESETS: CanvasSize[] = [
  { label: '16:9 — 720p',    w: 1280, h: 720  },
  { label: '16:9 — 1080p',   w: 1920, h: 1080 },
  { label: '9:16 — Stories', w: 1080, h: 1920 },
  { label: '1:1 — Square',   w: 1080, h: 1080 },
  { label: '4:3 — Classic',  w: 960,  h: 720  },
];

export const FX_PRESETS = [
  { name: 'Original', f: '' },
  { name: 'B&W',      f: 'grayscale(100%)' },
  { name: 'Vintage',  f: 'sepia(70%) contrast(1.1)' },
  { name: 'Cool',     f: 'hue-rotate(200deg) saturate(1.2)' },
  { name: 'Warm',     f: 'hue-rotate(340deg) saturate(1.3)' },
  { name: 'Vivid',    f: 'saturate(2) contrast(1.1)' },
  { name: 'Drama',    f: 'contrast(1.5) brightness(0.85)' },
  { name: 'Fade',     f: 'contrast(0.8) brightness(1.2) saturate(0.7)' },
  { name: 'Invert',   f: 'invert(100%)' },
  { name: 'Neon',     f: 'hue-rotate(270deg) saturate(3) brightness(0.8)' },
  { name: 'Gold',     f: 'sepia(50%) hue-rotate(340deg) saturate(2)' },
  { name: 'Cinema',   f: 'contrast(1.3) saturate(0.8) brightness(0.9)' },
];
