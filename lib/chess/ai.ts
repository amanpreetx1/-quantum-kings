import { ChessEngine } from './engine';
import { Move, Position, GameState, Color, Piece } from './types';

export class ChessAI {
  private maxDepth: number;
  private evaluationCache: Map<string, number>;

  constructor(difficulty: 'easy' | 'medium' | 'hard' = 'medium') {
    this.maxDepth = difficulty === 'easy' ? 2 : difficulty === 'medium' ? 3 : 4;
    this.evaluationCache = new Map();
  }

  getBestMove(engine: ChessEngine): Move | null {
    const state = engine.getState();
    if (state.legalMoves.size === 0) return null;

    let bestMove: Move | null = null;
    let bestScore = -Infinity;

    for (const [key, moves] of state.legalMoves) {
      const [row, col] = key.split(',').map(Number);
      for (const toPos of moves) {
        const move: Move = { from: { row, col }, to: toPos };
        const score = this.evaluateMove(engine, move, 0, -Infinity, Infinity);
        if (score > bestScore) {
          bestScore = score;
          bestMove = move;
        }
      }
    }

    return bestMove;
  }

  private evaluateMove(engine: ChessEngine, move: Move, depth: number, alpha: number, beta: number): number {
    const state = engine.getState();

    // Create a temporary engine clone to simulate the move
    const tempEngine = this.cloneEngine(engine);
    if (!tempEngine.makeMove(move)) {
      return -Infinity;
    }

    if (depth === this.maxDepth || this.isGameEnded(tempEngine)) {
      return this.evaluatePosition(tempEngine);
    }

    const tempState = tempEngine.getState();
    if (tempState.legalMoves.size === 0) {
      return this.evaluatePosition(tempEngine);
    }

    let score: number;
    if (tempState.turn === 'white') {
      score = -Infinity;
      for (const [key, moves] of tempState.legalMoves) {
        const [row, col] = key.split(',').map(Number);
        for (const toPos of moves) {
          const nextMove: Move = { from: { row, col }, to: toPos };
          const moveScore = this.evaluateMove(tempEngine, nextMove, depth + 1, alpha, beta);
          score = Math.max(score, moveScore);
          alpha = Math.max(alpha, score);
          if (beta <= alpha) break;
        }
        if (beta <= alpha) break;
      }
    } else {
      score = Infinity;
      for (const [key, moves] of tempState.legalMoves) {
        const [row, col] = key.split(',').map(Number);
        for (const toPos of moves) {
          const nextMove: Move = { from: { row, col }, to: toPos };
          const moveScore = this.evaluateMove(tempEngine, nextMove, depth + 1, alpha, beta);
          score = Math.min(score, moveScore);
          beta = Math.min(beta, score);
          if (beta <= alpha) break;
        }
        if (beta <= alpha) break;
      }
    }

    return score;
  }

  private evaluatePosition(engine: ChessEngine): number {
    const state = engine.getState();

    let score = 0;

    // Material value
    const materialValue = this.evaluateMaterial(state.board);
    score += materialValue;

    // Position value
    const positionValue = this.evaluatePositionValue(state.board);
    score += positionValue;

    // Mobility bonus
    const mobilityBonus = state.legalMoves.size * 5;
    score += state.turn === 'white' ? mobilityBonus : -mobilityBonus;

    // Check status
    if (state.isCheckmate) {
      score += state.turn === 'black' ? 10000 : -10000;
    } else if (state.isStalemate) {
      score += 100; // Stalemate is better than losing
    } else if (state.isCheck) {
      score += state.turn === 'black' ? 50 : -50;
    }

    // Pawn structure evaluation
    const pawnStructure = this.evaluatePawnStructure(state.board);
    score += pawnStructure;

    return score;
  }

  private evaluatePawnStructure(board: (Piece | null)[][]): number {
    let score = 0;

    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 8; col++) {
        const piece = board[row][col];
        if (piece && piece.type === 'pawn') {
          // Doubled pawns penalty
          if (col > 0 && board[row][col - 1]?.type === 'pawn' && board[row][col - 1]?.color === piece.color) {
            score += piece.color === 'white' ? -10 : 10;
          }

          // Passed pawn bonus
          let isPassed = true;
          const direction = piece.color === 'white' ? -1 : 1;
          for (let i = 1; i < 8; i++) {
            const checkRow = row + direction * i;
            if (checkRow < 0 || checkRow >= 8) break;
            if (board[checkRow][col]?.type === 'pawn' || 
                board[checkRow][col - 1]?.type === 'pawn' || 
                board[checkRow][col + 1]?.type === 'pawn') {
              isPassed = false;
              break;
            }
          }
          if (isPassed) {
            const distanceToPromotion = piece.color === 'white' ? row : 7 - row;
            score += piece.color === 'white' ? 50 - distanceToPromotion * 10 : -(50 - distanceToPromotion * 10);
          }
        }
      }
    }

    return score;
  }

  private evaluateMaterial(board: (Piece | null)[][]): number {
    const pieceValues: { [key: string]: number } = {
      pawn: 1,
      knight: 3,
      bishop: 3,
      rook: 5,
      queen: 9,
      king: 0,
    };

    let whiteValue = 0;
    let blackValue = 0;

    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 8; col++) {
        const piece = board[row][col];
        if (piece) {
          const value = pieceValues[piece.type] || 0;
          if (piece.color === 'white') {
            whiteValue += value;
          } else {
            blackValue += value;
          }
        }
      }
    }

    return whiteValue - blackValue;
  }

  private evaluatePositionValue(board: (Piece | null)[][]): number {
    const pawnTable = [
      0, 0, 0, 0, 0, 0, 0, 0, 5, 10, 10, -20, -20, 10, 10, 5, 5, -5, -10, 0, 0, -10, -5, 5, 0, 0, 0, 20,
      20, 0, 0, 0, 5, 5, 10, 25, 25, 10, 5, 5, 10, 10, 20, 30, 30, 20, 10, 10, 50, 50, 50, 50, 50, 50, 50,
      50, 0, 0, 0, 0, 0, 0, 0, 0,
    ];

    const knightTable = [
      -50, -40, -30, -30, -30, -30, -40, -50, -40, -20, 0, 0, 0, 0, -20, -40, -30, 0, 10, 15, 15, 10, 0,
      -30, -30, 5, 15, 20, 20, 15, 5, -30, -30, 0, 15, 20, 20, 15, 0, -30, -30, 5, 10, 15, 15, 10, 5, -30,
      -40, -20, 0, 5, 5, 0, -20, -40, -50, -40, -30, -30, -30, -30, -40, -50,
    ];

    let score = 0;

    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 8; col++) {
        const piece = board[row][col];
        if (piece) {
          let value = 0;
          if (piece.type === 'pawn') {
            value = pawnTable[row * 8 + col];
          } else if (piece.type === 'knight') {
            value = knightTable[row * 8 + col];
          }

          score += piece.color === 'white' ? value : -value;
        }
      }
    }

    return score;
  }

  private isGameEnded(engine: ChessEngine): boolean {
    const state = engine.getState();
    return state.isCheckmate || state.isStalemate;
  }

  private cloneEngine(engine: ChessEngine): ChessEngine {
    const state = engine.getState();
    const newEngine = new ChessEngine();

    // Apply all moves from history to new engine
    for (const move of state.moveHistory) {
      newEngine.makeMove(move);
    }

    return newEngine;
  }
}
