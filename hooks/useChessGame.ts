'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import { ChessEngine } from '@/lib/chess/engine';
import { ChessAI } from '@/lib/chess/ai';
import { GameMomentDetector, GameMoment } from '@/lib/chess/moment-detector';
import { Move, GameConfig, Color, PlayerTimer } from '@/lib/chess/types';

export function useChessGame(config: GameConfig) {
  const [engine] = useState(() => new ChessEngine());
  const [aiEngine] = useState(() => (config.mode === 'ai' ? new ChessAI(config.difficulty || 'medium') : null));
  const [isAIThinking, setIsAIThinking] = useState(false);
  const [timers, setTimers] = useState<PlayerTimer>({
    white: config.timeControl?.initialTime || 0,
    black: config.timeControl?.initialTime || 0,
    isActive: false,
    activePlayer: undefined,
  });
  const [detectedMoments, setDetectedMoments] = useState<GameMoment[]>([]);

  const timerIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const gameStateRef = useRef(engine.getState());
  const momentDetectorRef = useRef(new GameMomentDetector());

  // Update game state reference
  useEffect(() => {
    gameStateRef.current = engine.getState();
  }, [engine]);

  // Handle move
  const handleMove = useCallback(
    (move: Move) => {
      if (config.mode === 'ai' && engine.getState().turn === 'black') {
        return; // Don't allow player moves when AI is thinking
      }

      if (engine.makeMove(move)) {
        gameStateRef.current = engine.getState();

        // Detect game moments
        const moment = momentDetectorRef.current.detectMoment(engine, move);
        if (moment) {
          setDetectedMoments(prev => [...prev, moment]);
        }

        // Update timers
        if (config.timeControl) {
          setTimers(prev => ({
            ...prev,
            activePlayer: engine.getState().turn,
          }));
        }

        // AI move after player move
        if (config.mode === 'ai' && engine.getState().turn === 'black' && !engine.getState().isCheckmate && !engine.getState().isStalemate) {
          setIsAIThinking(true);
          setTimeout(() => {
            const aiMove = aiEngine?.getBestMove(engine);
            if (aiMove) {
              engine.makeMove(aiMove);
              gameStateRef.current = engine.getState();

              // Detect moments for AI moves too
              const aiMoment = momentDetectorRef.current.detectMoment(engine, aiMove);
              if (aiMoment) {
                setDetectedMoments(prev => [...prev, aiMoment]);
              }
            }
            setIsAIThinking(false);
          }, 500);
        }
      }
    },
    [engine, aiEngine, config.mode, config.timeControl]
  );

  // Timer management
  useEffect(() => {
    if (!config.timeControl || timers.isActive === false) return;

    timerIntervalRef.current = setInterval(() => {
      setTimers(prev => {
        const active = prev.activePlayer;
        if (!active) return prev;

        const newTimers = { ...prev };
        newTimers[active] -= 1;

        if (newTimers[active] <= 0) {
          clearInterval(timerIntervalRef.current!);
          // Handle timeout
          return { ...newTimers, isActive: false };
        }

        return newTimers;
      });
    }, 1000);

    return () => {
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    };
  }, [timers.isActive, timers.activePlayer, config.timeControl]);

  const startGame = useCallback(() => {
    if (config.timeControl) {
      setTimers(prev => ({
        ...prev,
        isActive: true,
        activePlayer: 'white',
      }));
    }
  }, [config.timeControl]);

  const resetGame = useCallback(() => {
    engine.reset();
    gameStateRef.current = engine.getState();
    setIsAIThinking(false);
    setDetectedMoments([]);
    momentDetectorRef.current.reset();
    if (config.timeControl) {
      setTimers({
        white: config.timeControl.initialTime,
        black: config.timeControl.initialTime,
        isActive: false,
      });
    }
  }, [engine, config.timeControl]);

  return {
    engine,
    gameState: gameStateRef.current,
    handleMove,
    isAIThinking,
    timers,
    startGame,
    resetGame,
    detectedMoments,
  };
}

export function useGameTimer(initialTime: number, isActive: boolean) {
  const [timeRemaining, setTimeRemaining] = useState(initialTime);

  useEffect(() => {
    if (!isActive) return;

    const interval = setInterval(() => {
      setTimeRemaining(prev => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    return () => clearInterval(interval);
  }, [isActive]);

  return timeRemaining;
}

export function formatTime(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;

  if (hours > 0) {
    return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }
  return `${minutes}:${secs.toString().padStart(2, '0')}`;
}
