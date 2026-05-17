'use client';

import React, { useState, useEffect } from 'react';
import { ChessBoard } from '@/components/chess/ChessBoard';
import { GameStatus } from '@/components/chess/GameStatus';
import { ClipGenerator } from '@/components/clips/ClipGenerator';
import { useChessGame } from '@/hooks/useChessGame';
import { useClipGeneration } from '@/hooks/useClipGeneration';
import { Move, GameConfig } from '@/lib/chess/types';

type GameMode = 'menu' | 'ai-select' | 'pvp' | 'ai-game' | 'online';

export default function ChessPage() {
  const [gameMode, setGameMode] = useState<GameMode>('menu');
  const [aiDifficulty, setAiDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium');
  const [timeControl, setTimeControl] = useState<'none' | 'blitz' | 'bullet' | 'classical'>('none');
  const [clipModalOpen, setClipModalOpen] = useState(false);
  const [selectedClipMoment, setSelectedClipMoment] = useState<any>(null);

  const gameConfig: GameConfig = {
    mode: gameMode === 'ai-game' ? 'ai' : 'pvp',
    difficulty: aiDifficulty,
    timeControl:
      timeControl === 'blitz'
        ? { initialTime: 300, increment: 0 }
        : timeControl === 'bullet'
          ? { initialTime: 60, increment: 0 }
          : timeControl === 'classical'
            ? { initialTime: 600, increment: 30 }
            : undefined,
  };

  const { engine, gameState, handleMove, isAIThinking, timers, startGame, resetGame, detectedMoments } = useChessGame(gameConfig);
  const { isGenerating, generatedClip, error, generateClip } = useClipGeneration();

  useEffect(() => {
    if (gameMode === 'ai-game' || gameMode === 'pvp') {
      startGame();
    }
  }, [gameMode, startGame]);

  const handleResetGame = () => {
    resetGame();
    setGameMode('menu');
  };

  const renderMenu = () => (
    <div className="flex flex-col items-center justify-center min-h-screen bg-background text-foreground relative overflow-hidden">
      {/* Animated background */}
      <div className="absolute inset-0 -z-10">
        <div className="absolute top-0 left-0 w-96 h-96 bg-purple-500/20 rounded-full blur-3xl animate-pulse" />
        <div className="absolute bottom-0 right-0 w-96 h-96 bg-cyan-500/20 rounded-full blur-3xl animate-pulse" />
      </div>

      <div className="max-w-md w-full mx-auto px-4 space-y-8 relative z-10">
        {/* Title */}
        <div className="text-center space-y-2">
          <h1 className="text-6xl font-bold bg-gradient-to-r from-cyan-400 via-purple-400 to-pink-400 bg-clip-text text-transparent drop-shadow-lg">
            QUANTUM KINGS
          </h1>
          <p className="text-gray-400 text-lg">Futuristic Chess Experience</p>
        </div>

        {/* Menu Buttons */}
        <div className="space-y-3">
          <button
            onClick={() => setGameMode('ai-select')}
            className="w-full cyber-border bg-slate-900/50 hover:bg-slate-800/50 text-cyan-300 hover:text-cyan-200 py-4 rounded font-bold transition-all hover:shadow-lg hover:shadow-cyan-500/70 active:scale-95"
          >
            Play vs AI
          </button>
          <button
            onClick={() => setGameMode('pvp')}
            className="w-full cyber-border bg-slate-900/50 hover:bg-slate-800/50 text-purple-300 hover:text-purple-200 py-4 rounded font-bold transition-all hover:shadow-lg hover:shadow-purple-500/70 active:scale-95"
          >
            Play vs Player
          </button>
          <button
            onClick={() => setGameMode('online')}
            disabled
            className="w-full cyber-border bg-slate-900/50 hover:bg-slate-800/50 text-pink-300 py-4 rounded font-bold transition-all opacity-50 cursor-not-allowed"
          >
            Online (Coming Soon)
          </button>
        </div>

        {/* Footer */}
        <div className="text-center text-xs text-gray-500 pt-4 border-t border-gray-700">
          Built with Next.js • Full Chess Engine
        </div>
      </div>
    </div>
  );

  const renderAiSelect = () => (
    <div className="flex flex-col items-center justify-center min-h-screen bg-background text-foreground">
      <div className="max-w-md w-full mx-auto px-4 space-y-8">
        <div className="text-center">
          <h2 className="text-3xl font-bold text-cyan-300">Select Difficulty</h2>
        </div>

        <div className="space-y-3">
          {(['easy', 'medium', 'hard'] as const).map(level => (
            <button
              key={level}
              onClick={() => {
                setAiDifficulty(level);
                setGameMode('ai-game');
              }}
              className="w-full cyber-border bg-slate-900/50 hover:bg-slate-800/50 text-cyan-300 py-3 rounded font-bold transition-all hover:shadow-lg hover:shadow-cyan-500/50 capitalize"
            >
              {level}
            </button>
          ))}
        </div>

        <button
          onClick={() => setGameMode('menu')}
          className="w-full text-gray-400 hover:text-gray-300 py-2 transition-colors"
        >
          Back
        </button>
      </div>
    </div>
  );

  const renderGame = () => (
    <div className="min-h-screen bg-background text-foreground py-8 px-4 relative overflow-hidden">
      {/* Animated background elements */}
      <div className="fixed inset-0 -z-10 pointer-events-none">
        <div className="absolute top-20 right-0 w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl animate-pulse" />
        <div className="absolute bottom-20 left-0 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl animate-pulse" />
      </div>

      <div className="max-w-6xl mx-auto space-y-8 relative z-10">
        {/* Header */}
        <div className="text-center space-y-2">
          <h1 className="text-4xl font-bold bg-gradient-to-r from-cyan-400 via-purple-400 to-pink-400 bg-clip-text text-transparent drop-shadow-lg">
            QUANTUM KINGS
          </h1>
          <p className="text-gray-400">
            {gameMode === 'ai-game' ? `Playing vs AI (${aiDifficulty.toUpperCase()})` : 'Player vs Player'}
          </p>
        </div>

        {/* Main Game Area */}
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Board */}
          <div className="lg:col-span-2">
            <ChessBoard
              engine={engine}
              onMove={handleMove}
              disabled={isAIThinking}
              playerColor="white"
              lastMove={gameState.lastMove}
            />
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            <GameStatus
              gameState={gameState}
              whiteTime={timers.white}
              blackTime={timers.black}
              playerColor="white"
            />

            {/* Controls */}
            <div className="space-y-2">
              {/* Clip Generation */}
              {detectedMoments.length > 0 && (
                <button
                  onClick={() => {
                    setSelectedClipMoment(detectedMoments[detectedMoments.length - 1]);
                    setClipModalOpen(true);
                  }}
                  className="w-full cyber-border bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-500 hover:to-purple-500 text-white py-3 rounded font-bold transition-all hover:shadow-lg hover:shadow-pink-500/50 active:scale-95"
                >
                  Create Viral Clip
                </button>
              )}
              <button
                onClick={() => {
                  resetGame();
                  setGameMode('menu');
                }}
                className="w-full cyber-border bg-slate-900/50 hover:bg-slate-800/50 text-cyan-300 hover:text-cyan-200 py-3 rounded font-bold transition-all hover:shadow-lg hover:shadow-cyan-500/50 active:scale-95 disabled:opacity-50"
                disabled={isAIThinking}
              >
                Back to Menu
              </button>
              <button
                onClick={resetGame}
                className="w-full cyber-border bg-slate-900/50 hover:bg-slate-800/50 text-purple-300 hover:text-purple-200 py-3 rounded font-bold transition-all hover:shadow-lg hover:shadow-purple-500/50 active:scale-95 disabled:opacity-50"
                disabled={isAIThinking}
              >
                New Game
              </button>
            </div>

            {/* Move History */}
            {gameState.moveHistory.length > 0 && (
              <div className="cyber-border bg-slate-900/50 backdrop-blur-sm p-4 rounded-lg max-h-64 overflow-y-auto">
                <h3 className="text-sm font-bold text-cyan-300 mb-3">Move History</h3>
                <div className="grid grid-cols-2 gap-2">
                  {gameState.moveHistory.map((move, i) => (
                    <div key={i} className="text-xs text-gray-300 hover:text-cyan-300 transition-colors">
                      {i + 1}. {String.fromCharCode(97 + move.from.col)}{8 - move.from.row} →{' '}
                      {String.fromCharCode(97 + move.to.col)}{8 - move.to.row}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* AI Status */}
            {isAIThinking && (
              <div className="cyber-border bg-purple-900/30 backdrop-blur-sm p-4 rounded-lg text-center">
                <div className="animate-pulse text-purple-300 font-semibold">
                  AI is thinking...
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  switch (gameMode) {
    case 'menu':
      return renderMenu();
    case 'ai-select':
      return renderAiSelect();
    case 'ai-game':
    case 'pvp':
      return (
        <>
          {renderGame()}
          <ClipGenerator
            moment={selectedClipMoment}
            isOpen={clipModalOpen}
            onClose={() => setClipModalOpen(false)}
            onGenerate={(format, watermark) =>
              generateClip(selectedClipMoment, format, watermark)
            }
            isGenerating={isGenerating}
            generatedClip={generatedClip}
            error={error}
          />
        </>
      );
    case 'online':
      return <div className="flex items-center justify-center min-h-screen">Coming Soon</div>;
  }
}
