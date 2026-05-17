import { MomentType } from '@/lib/chess/moment-detector';

export interface GeneratedClip {
  id: string;
  momentType: MomentType;
  format: 'vertical' | 'horizontal';
  videoUrl: string;
  duration: number;
  thumbnail: string;
  createdAt: number;
  viewCount: number;
  shareCount: number;
  watermark: boolean;
  captions?: string[];
}

export interface ClipGenerationRequest {
  momentType: MomentType;
  moveSequence: any[];
  boardStates: any[];
  format: 'vertical' | 'horizontal';
  playerColor: 'white' | 'black';
  watermark?: boolean;
}

export interface VideoEffect {
  type: 'slowMotion' | 'zoom' | 'particle' | 'glow' | 'transition';
  intensity: number;
  duration: number;
}

export interface VideoTemplate {
  momentType: MomentType;
  effects: VideoEffect[];
  duration: number;
  backgroundColor: string;
  fontColor: string;
}
