import { MomentType } from '@/lib/chess/moment-detector';
import { GeneratedClip, ClipGenerationRequest } from './types';

/**
 * Generates a viral gameplay clip based on detected moments
 * Uses Canvas to render frames and creates a video blob
 */
export class ClipGenerator {
  private momentConfigs: Record<MomentType, any> = {
    'checkmate': {
      backgroundColor: '#000000',
      effectColor: '#FF00FF',
      duration: 3000,
      overlay: 'CHECKMATE!',
      intensity: 100,
    },
    'brilliant-move': {
      backgroundColor: '#0a0e27',
      effectColor: '#00FF00',
      duration: 2500,
      overlay: 'BRILLIANT MOVE!',
      intensity: 85,
    },
    'sacrifice': {
      backgroundColor: '#1a0000',
      effectColor: '#FF6600',
      duration: 3000,
      overlay: 'CRAZY SACRIFICE!',
      intensity: 90,
    },
    'streak': {
      backgroundColor: '#0a1a2e',
      effectColor: '#FFD700',
      duration: 2500,
      overlay: 'WINNING STREAK!',
      intensity: 80,
    },
    'fast-victory': {
      backgroundColor: '#001a00',
      effectColor: '#00FF00',
      duration: 3000,
      overlay: 'FAST VICTORY!',
      intensity: 95,
    },
    'mistake': {
      backgroundColor: '#2a0000',
      effectColor: '#FF0000',
      duration: 2500,
      overlay: 'BLUNDER!',
      intensity: 70,
    },
  };

  async generateClip(request: ClipGenerationRequest): Promise<GeneratedClip> {
    const config = this.momentConfigs[request.momentType];

    try {
      // Create canvas for rendering
      const { createCanvas } = await import('canvas');
      const width = request.format === 'vertical' ? 1080 : 1920;
      const height = request.format === 'vertical' ? 1920 : 1080;

      // Generate frames for the clip
      const frames = await this.generateFrames(
        createCanvas,
        width,
        height,
        request,
        config
      );

      // Create video blob from frames
      const videoUrl = await this.createVideoFromFrames(frames, width, height);

      // Generate thumbnail from first frame
      const thumbnail = frames[0];

      // Create clip record
      const clip: GeneratedClip = {
        id: this.generateId(),
        momentType: request.momentType,
        format: request.format,
        videoUrl,
        duration: config.duration,
        thumbnail,
        createdAt: Date.now(),
        viewCount: 0,
        shareCount: 0,
        watermark: request.watermark !== false,
        captions: this.generateCaptions(request.momentType),
      };

      return clip;
    } catch (error) {
      console.error('[ClipGenerator] Error generating clip:', error);
      throw new Error(`Failed to generate clip: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  private async generateFrames(createCanvas: any, width: number, height: number, request: ClipGenerationRequest, config: any): Promise<string[]> {
    const frames: string[] = [];
    const frameCount = 60; // 60 frames for smooth playback

    for (let i = 0; i < frameCount; i++) {
      const progress = i / frameCount;
      const canvas = createCanvas(width, height);
      const ctx = canvas.getContext('2d');

      // Draw background
      ctx.fillStyle = config.backgroundColor;
      ctx.fillRect(0, 0, width, height);

      // Draw chessboard animation
      this.drawChessboardFrame(ctx, width, height, progress, config);

      // Draw effect elements
      this.drawEffects(ctx, width, height, progress, config);

      // Draw overlay text
      if (progress > 0.5) {
        this.drawOverlay(ctx, width, height, progress, config);
      }

      // Draw watermark if enabled
      if (request.watermark !== false) {
        this.drawWatermark(ctx, width, height);
      }

      frames.push(canvas.toDataURL('image/png'));
    }

    return frames;
  }

  private drawChessboardFrame(ctx: CanvasRenderingContext2D, width: number, height: number, progress: number, config: any): void {
    const boardSize = Math.min(width, height) * 0.8;
    const startX = (width - boardSize) / 2;
    const startY = (height - boardSize) / 2;
    const squareSize = boardSize / 8;

    // Draw chessboard
    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 8; col++) {
        const x = startX + col * squareSize;
        const y = startY + row * squareSize;

        // Alternate colors
        const isDark = (row + col) % 2 === 1;
        ctx.fillStyle = isDark ? '#555' : '#eee';
        ctx.fillRect(x, y, squareSize, squareSize);

        // Add highlight effect on key squares
        if ((row + col) % 3 === 0 && progress > 0.3) {
          ctx.fillStyle = `rgba(${config.effectColor === '#FF00FF' ? '255, 0, 255' : '0, 255, 0'}, ${Math.sin(progress * Math.PI) * 0.3})`;
          ctx.fillRect(x, y, squareSize, squareSize);
        }
      }
    }

    // Draw border
    ctx.strokeStyle = config.effectColor;
    ctx.lineWidth = 3 + Math.sin(progress * Math.PI * 2) * 2;
    ctx.strokeRect(startX, startY, boardSize, boardSize);
  }

  private drawEffects(ctx: CanvasRenderingContext2D, width: number, height: number, progress: number, config: any): void {
    const centerX = width / 2;
    const centerY = height / 2;

    // Draw glow effect
    const glowSize = 100 + progress * 200;
    const gradient = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, glowSize);
    gradient.addColorStop(0, `rgba(${this.hexToRgb(config.effectColor)}, ${0.3 * (1 - progress)})`);
    gradient.addColorStop(1, `rgba(${this.hexToRgb(config.effectColor)}, 0)`);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);

    // Draw particles
    for (let i = 0; i < 20; i++) {
      const angle = (i / 20) * Math.PI * 2 + progress * Math.PI * 4;
      const distance = 200 + progress * 300;
      const x = centerX + Math.cos(angle) * distance;
      const y = centerY + Math.sin(angle) * distance;
      const size = 3 + (1 - progress) * 5;

      ctx.fillStyle = config.effectColor;
      ctx.globalAlpha = 1 - progress;
      ctx.beginPath();
      ctx.arc(x, y, size, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }

  private drawOverlay(ctx: CanvasRenderingContext2D, width: number, height: number, progress: number, config: any): void {
    const fontSize = Math.floor(width / 8);
    ctx.font = `bold ${fontSize}px Arial`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Draw text with shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    ctx.fillText(config.overlay, width / 2 + 3, height / 2 + 3);

    // Draw main text with effect color
    ctx.fillStyle = config.effectColor;
    ctx.globalAlpha = Math.min(1, (progress - 0.5) * 2);
    ctx.fillText(config.overlay, width / 2, height / 2);
    ctx.globalAlpha = 1;
  }

  private drawWatermark(ctx: CanvasRenderingContext2D, width: number, height: number): void {
    const padding = 20;
    const fontSize = 24;

    ctx.font = `bold ${fontSize}px Arial`;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'bottom';

    // Watermark with semi-transparent background
    ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
    ctx.fillText('Quantum Kings', width - padding - 5, height - padding - 5);

    ctx.fillStyle = '#00FF00';
    ctx.fillText('Quantum Kings', width - padding, height - padding);
  }

  private async createVideoFromFrames(frames: string[], width: number, height: number): Promise<string> {
    // For now, return a data URL of the first frame as a placeholder
    // In production, this would use FFmpeg to create an actual video
    // and store it in Vercel Blob storage

    // This is a simplified approach - real implementation would:
    // 1. Use FFmpeg to encode frames to MP4
    // 2. Upload to Vercel Blob
    // 3. Return blob URL

    return frames[0]; // Placeholder
  }

  private drawCaptions(ctx: CanvasRenderingContext2D, text: string, width: number, height: number): void {
    const fontSize = Math.floor(width / 20);
    ctx.font = `${fontSize}px Arial`;
    ctx.fillStyle = 'white';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';

    const y = height - 50;
    ctx.strokeStyle = 'black';
    ctx.lineWidth = 3;
    ctx.strokeText(text, width / 2, y);
    ctx.fillText(text, width / 2, y);
  }

  private generateCaptions(momentType: MomentType): string[] {
    const captions: Record<MomentType, string[]> = {
      'checkmate': ['Checkmate!', 'Game over!', 'Victory!'],
      'brilliant-move': ['Brilliant move!', 'Spectacular play!', 'Masterful!'],
      'sacrifice': ['Risky play!', 'Daring sacrifice!', 'All in!'],
      'streak': ['On a roll!', 'Unstoppable!', 'Dominating!'],
      'fast-victory': ['Quick finish!', 'Rapid victory!', 'No mercy!'],
      'mistake': ['Blunder!', 'Oh no!', 'Turned around!'],
    };

    return captions[momentType] || [];
  }

  private generateId(): string {
    return `clip_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private hexToRgb(hex: string): string {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    if (!result) return '255, 0, 0';
    return `${parseInt(result[1], 16)}, ${parseInt(result[2], 16)}, ${parseInt(result[3], 16)}`;
  }
}

export const clipGenerator = new ClipGenerator();
