'use client';

import React from 'react';
import { GameState, Color } from '@/lib/chess/types';
import { formatTime } from '@/hooks/useChessGame';

interface GameStatusProps {
  gameState: GameState;
  whiteTime?: number;
  blackTime?: number;
  playerColor?: Color;
}

export function GameStatus({ gameState, whiteTime = 0, blackTime = 0, playerColor = 'white' }: GameStatusProps) {
  const getStatusMessage = () => {
    if (gameState.isCheckmate) {
      const winner = gameState.turn === 'white' ? 'Black' : 'White';
      return `${winner} wins by checkmate!`;
    }
    if (gameState.isStalemate) {
      return 'Stalemate - Draw!';
    }
    if (gameState.isCheck) {
      return `${gameState.turn.charAt(0).toUpperCase() + gameState.turn.slice(1)} is in check!`;
    }
    return `${gameState.turn.charAt(0).toUpperCase() + gameState.turn.slice(1)}'s turn`;
  };

  return (
    <div className="w-full space-y-4">
      {/* Status Display */}
      <div className="cyber-border bg-slate-900/50 backdrop-blur-sm p-4 rounded-lg">
        <p className="text-center text-lg font-bold text-cyan-300">
          {getStatusMessage()}
        </p>
      </div>

      {/* Timers */}
      {(whiteTime > 0 || blackTime > 0) && (
        <div className="grid grid-cols-2 gap-4">
          {/* White Timer */}
          <div className={`cyber-border bg-slate-900/50 backdrop-blur-sm p-4 rounded-lg transition-all
            ${gameState.turn === 'white' && gameState.isCheckmate === false && gameState.isStalemate === false 
              ? 'ring-2 ring-yellow-400 shadow-lg shadow-yellow-400/50' 
              : ''}`}>
            <p className="text-xs text-gray-400 mb-1">WHITE</p>
            <p className="text-2xl font-mono font-bold text-white">
              {formatTime(whiteTime)}
            </p>
          </div>

          {/* Black Timer */}
          <div className={`cyber-border bg-slate-900/50 backdrop-blur-sm p-4 rounded-lg transition-all
            ${gameState.turn === 'black' && gameState.isCheckmate === false && gameState.isStalemate === false 
              ? 'ring-2 ring-yellow-400 shadow-lg shadow-yellow-400/50' 
              : ''}`}>
            <p className="text-xs text-gray-400 mb-1">BLACK</p>
            <p className="text-2xl font-mono font-bold text-white">
              {formatTime(blackTime)}
            </p>
          </div>
        </div>
      )}

      {/* Move Count */}
      <div className="text-center text-sm text-gray-400">
        Move {gameState.fullmoveNumber} · {gameState.moveHistory.length} total moves
      </div>
    </div>
  );
}
