'use client';

import React, { useState, useCallback, useMemo } from 'react';
import { Position, Piece, Move, Color } from '@/lib/chess/types';
import { ChessEngine } from '@/lib/chess/engine';

interface ChessBoardProps {
  engine: ChessEngine;
  onMove: (move: Move) => void;
  disabled?: boolean;
  playerColor?: Color;
  lastMove?: Move;
}

const PIECE_SYMBOLS: { [key: string]: string } = {
  'white-pawn': '♙',
  'white-rook': '♜',
  'white-knight': '♞',
  'white-bishop': '♝',
  'white-queen': '♛',
  'white-king': '♚',
  'black-pawn': '♟',
  'black-rook': '♖',
  'black-knight': '♘',
  'black-bishop': '♗',
  'black-queen': '♕',
  'black-king': '♔',
};

export function ChessBoard({ engine, onMove, disabled = false, playerColor = 'white', lastMove }: ChessBoardProps) {
  const [selectedSquare, setSelectedSquare] = useState<Position | null>(null);
  const [draggedFrom, setDraggedFrom] = useState<Position | null>(null);
  const [draggedPiece, setDraggedPiece] = useState<Piece | null>(null);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });

  const state = engine.getState();
  const board = state.board;

  const availableMoves = useMemo(() => {
    if (!selectedSquare) return [];
    const key = `${selectedSquare.row},${selectedSquare.col}`;
    return state.legalMoves.get(key) || [];
  }, [selectedSquare, state.legalMoves]);

  const handleSquareClick = useCallback(
    (position: Position) => {
      if (disabled || state.turn !== playerColor) return;

      const piece = board[position.row][position.col];
      const key = `${position.row},${position.col}`;
      const legalMovesForSquare = state.legalMoves.get(key) || [];

      // If clicking on a legal destination
      if (selectedSquare && availableMoves.some(m => m.row === position.row && m.col === position.col)) {
        const move: Move = { from: selectedSquare, to: position };
        onMove(move);
        setSelectedSquare(null);
        return;
      }

      // If clicking on own piece
      if (piece && piece.color === playerColor && legalMovesForSquare.length > 0) {
        setSelectedSquare(position);
      } else {
        setSelectedSquare(null);
      }
    },
    [selectedSquare, availableMoves, board, state.turn, playerColor, state.legalMoves, disabled, onMove]
  );

  const handleDragStart = (position: Position, piece: Piece) => {
    if (disabled || state.turn !== playerColor || piece.color !== playerColor) return;

    const key = `${position.row},${position.col}`;
    const legalMovesForSquare = state.legalMoves.get(key) || [];

    if (legalMovesForSquare.length === 0) return;

    setDraggedFrom(position);
    setDraggedPiece(piece);
    setSelectedSquare(position);
  };

  const handleDragEnd = (position: Position) => {
    if (!draggedFrom || !draggedPiece) {
      setDraggedFrom(null);
      setDraggedPiece(null);
      return;
    }

    if (availableMoves.some(m => m.row === position.row && m.col === position.col)) {
      const move: Move = { from: draggedFrom, to: position };
      onMove(move);
    }

    setDraggedFrom(null);
    setDraggedPiece(null);
    setSelectedSquare(null);
  };

  const isHighlighted = (pos: Position): boolean => {
    if (selectedSquare && selectedSquare.row === pos.row && selectedSquare.col === pos.col) return true;
    if (lastMove) {
      if ((lastMove.from.row === pos.row && lastMove.from.col === pos.col) || 
          (lastMove.to.row === pos.row && lastMove.to.col === pos.col)) {
        return true;
      }
    }
    return false;
  };

  const isAvailableMove = (pos: Position): boolean => {
    return availableMoves.some(m => m.row === pos.row && m.col === pos.col);
  };

  const boardFlipped = playerColor === 'black';

  return (
    <div className="relative w-full max-w-2xl mx-auto">
      {/* Glow effect background */}
      <div className="absolute inset-0 rounded-lg blur-2xl bg-gradient-to-br from-cyan-500/20 via-purple-500/20 to-pink-500/20 -z-10" />
      
      {/* Board container */}
      <div className="relative bg-gradient-to-b from-slate-900 to-slate-950 rounded-lg border-2 border-cyan-500 shadow-2xl shadow-cyan-500/50 p-2">
        {/* Grid pattern overlay */}
        <div className="absolute inset-2 rounded pointer-events-none opacity-10 bg-[linear-gradient(45deg,_transparent_25%,_cyan_25%,_cyan_50%,_transparent_50%,_transparent_75%,_cyan_75%,_cyan)] bg-[length:20px_20px]" />
        
        <div className="grid grid-cols-8 gap-0 bg-slate-950 rounded border border-cyan-500/50 relative">
          {Array.from({ length: 8 }).map((_, rowIdx) => {
            const row = boardFlipped ? 7 - rowIdx : rowIdx;
            return Array.from({ length: 8 }).map((_, colIdx) => {
              const col = boardFlipped ? 7 - colIdx : colIdx;
              const piece = board[row][col];
              const isDark = (row + col) % 2 === 1;
              const isSelected = selectedSquare && selectedSquare.row === row && selectedSquare.col === col;
              const isAvailable = isAvailableMove({ row, col });
              const isLastMoveSquare = isHighlighted({ row, col });

              return (
                <div
                  key={`${row}-${col}`}
                  className={`relative aspect-square flex items-center justify-center cursor-pointer select-none transition-all duration-150 group
                    ${isDark ? 'bg-slate-700/60' : 'bg-slate-100/20'}
                    ${isSelected ? 'ring-4 ring-yellow-400 bg-yellow-300/20 shadow-lg shadow-yellow-400/50' : ''}
                    ${isAvailable ? 'ring-2 ring-green-400 bg-green-900/40 shadow-lg shadow-green-400/30' : ''}
                    ${isLastMoveSquare && !isSelected ? 'bg-cyan-600/40 shadow-lg shadow-cyan-400/30' : ''}
                    hover:brightness-125 hover:shadow-lg hover:shadow-cyan-500/30
                  `}
                  onClick={() => handleSquareClick({ row, col })}
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    handleDragEnd({ row, col });
                  }}
                >
                  {/* Row and column labels */}
                  {colIdx === 0 && (
                    <span className="absolute left-1 top-1 text-xs font-bold text-cyan-400 opacity-60 group-hover:opacity-100 transition-opacity">
                      {boardFlipped ? 8 - row : row + 1}
                    </span>
                  )}
                  {rowIdx === 7 && (
                    <span className="absolute right-1 bottom-1 text-xs font-bold text-cyan-400 opacity-60 group-hover:opacity-100 transition-opacity">
                      {String.fromCharCode(97 + (boardFlipped ? 7 - col : col))}
                    </span>
                  )}

                  {/* Piece rendering */}
                  {piece && (
                    <div
                      className={`text-6xl select-none transition-all duration-100 drop-shadow-lg
                        ${piece.color === 'white' ? 'text-white drop-shadow-lg drop-shadow-cyan-500/50' : 'text-gray-900 drop-shadow-lg drop-shadow-purple-500/50'}
                        ${draggedFrom?.row === row && draggedFrom?.col === col ? 'opacity-30' : ''}
                        hover:drop-shadow-2xl hover:drop-shadow-cyan-500/80 hover:scale-110
                      `}
                      draggable
                      onDragStart={(e) => {
                        handleDragStart({ row, col }, piece);
                        e.dataTransfer.effectAllowed = 'move';
                      }}
                    >
                      {PIECE_SYMBOLS[`${piece.color}-${piece.type}`] || ''}
                    </div>
                  )}

                  {/* Move indicator */}
                  {isAvailable && !piece && (
                    <div className="w-3 h-3 bg-gradient-to-r from-green-400 to-emerald-400 rounded-full shadow-lg shadow-green-400/70 animate-pulse" />
                  )}
                  {isAvailable && piece && (
                    <div className="absolute inset-0 border-4 border-red-400 rounded shadow-lg shadow-red-400/70 animate-pulse" />
                  )}
                </div>
              );
            });
          })}
        </div>
      </div>
    </div>
  );
}
