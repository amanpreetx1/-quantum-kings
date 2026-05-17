import { useState, useCallback, useRef } from 'react';
import { GameMoment, GameMomentDetector, MomentType } from '@/lib/chess/moment-detector';
import { GeneratedClip } from '@/lib/video/types';

export interface ClipGenerationState {
  isGenerating: boolean;
  selectedMoment: GameMoment | null;
  generatedClip: GeneratedClip | null;
  error: string | null;
}

export function useClipGeneration() {
  const [state, setState] = useState<ClipGenerationState>({
    isGenerating: false,
    selectedMoment: null,
    generatedClip: null,
    error: null,
  });

  const detectorRef = useRef(new GameMomentDetector());

  const selectMoment = useCallback((moment: GameMoment) => {
    setState(prev => ({
      ...prev,
      selectedMoment: moment,
      error: null,
    }));
  }, []);

  const generateClip = useCallback(
    async (
      moment: GameMoment,
      format: 'vertical' | 'horizontal' = 'vertical',
      includeWatermark: boolean = true
    ) => {
      setState(prev => ({
        ...prev,
        isGenerating: true,
        error: null,
      }));

      try {
        const response = await fetch('/api/generate-clip', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            momentType: moment.type,
            moveSequence: moment.moveSequence,
            boardStates: moment.boardStates,
            format,
            playerColor: moment.playerColor,
            watermark: includeWatermark,
          }),
        });

        if (!response.ok) {
          throw new Error('Failed to generate clip');
        }

        const clip: GeneratedClip = await response.json();

        setState(prev => ({
          ...prev,
          generatedClip: clip,
          isGenerating: false,
        }));

        return clip;
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        setState(prev => ({
          ...prev,
          isGenerating: false,
          error: errorMessage,
        }));
        throw error;
      }
    },
    []
  );

  const detectMoment = useCallback((engine: any, move: any) => {
    return detectorRef.current.detectMoment(engine, move);
  }, []);

  const resetDetector = useCallback(() => {
    detectorRef.current.reset();
  }, []);

  return {
    ...state,
    generateClip,
    selectMoment,
    detectMoment,
    resetDetector,
  };
}
