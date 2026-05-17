import { ChessEngine } from './engine';
import { ChessAI } from './ai';
import { Move, Color, GameState } from './types';

export type MomentType = 'brilliant-move' | 'checkmate' | 'sacrifice' | 'streak' | 'fast-victory' | 'mistake';

export interface GameMoment {
  type: MomentType;
  intensity: number; // 0-100
  moveSequence: Move[];
  boardStates: GameState[];
  timestamp: number;
  playerColor: Color;
  description: string;
  moveCount: number;
}

export class GameMomentDetector {
  private engine: ChessAI;
  private moveHistory: Move[] = [];
  private stateHistory: GameState[] = [];
  private positionEvaluations: number[] = [];
  private consecutiveGoodMoves: number = 0;
  private lastEvaluationTime: number = 0;

  constructor() {
    this.engine = new ChessAI('hard');
  }

  /**
   * Analyze a move and detect if it's a significant moment
   */
  detectMoment(chessEngine: ChessEngine, move: Move): GameMoment | null {
    const stateBefore = chessEngine.getState();
    
    // Store board state before move
    const boardStateBefore = JSON.parse(JSON.stringify(stateBefore));

    // Simulate move to analyze
    const testEngine = this.cloneEngine(chessEngine);
    if (!testEngine.makeMove(move)) {
      return null;
    }

    const stateAfter = testEngine.getState();

    // Check for different moment types
    if (stateAfter.isCheckmate) {
      return this.createCheckmateMoment(move, boardStateBefore, stateAfter, stateBefore.turn);
    }

    if (stateAfter.moveHistory.length < 15 && stateAfter.isCheckmate) {
      return this.createFastVictoryMoment(move, boardStateBefore, stateAfter, stateBefore.turn);
    }

    const evaluationBefore = this.evaluatePosition(chessEngine, stateBefore);
    const evaluationAfter = this.evaluatePosition(testEngine, stateAfter);
    const evaluationDifference = evaluationAfter - evaluationBefore;

    // Brilliant move: significant evaluation improvement
    if (evaluationDifference > 2.0) {
      return this.createBrilliantMoveMoment(move, boardStateBefore, stateAfter, stateBefore.turn, evaluationDifference);
    }

    // Sacrifice: losing material but improving position
    const materialBefore = this.calculateMaterial(stateBefore.board);
    const materialAfter = this.calculateMaterial(stateAfter.board);
    const materialLoss = materialBefore - materialAfter;

    if (materialLoss > 2 && evaluationDifference > 1.5) {
      return this.createSacrificeMoment(move, boardStateBefore, stateAfter, stateBefore.turn, materialLoss, evaluationDifference);
    }

    // Mistake: significant position loss
    if (evaluationDifference < -2.0) {
      return this.createMistakeMoment(move, boardStateBefore, stateAfter, stateBefore.turn, Math.abs(evaluationDifference));
    }

    // Track for streak detection
    if (evaluationDifference > 0.5) {
      this.consecutiveGoodMoves++;
      if (this.consecutiveGoodMoves >= 3) {
        return this.createStreakMoment(move, boardStateBefore, stateAfter, stateBefore.turn, this.consecutiveGoodMoves);
      }
    } else {
      this.consecutiveGoodMoves = 0;
    }

    return null;
  }

  private createCheckmateMoment(move: Move, boardBefore: GameState, stateAfter: GameState, playerColor: Color): GameMoment {
    const moveCount = stateAfter.moveHistory.length;
    return {
      type: 'checkmate',
      intensity: 100,
      moveSequence: [move],
      boardStates: [boardBefore, stateAfter],
      timestamp: Date.now(),
      playerColor,
      description: `Checkmate! Game finished in ${moveCount} moves.`,
      moveCount,
    };
  }

  private createFastVictoryMoment(move: Move, boardBefore: GameState, stateAfter: GameState, playerColor: Color): GameMoment {
    const moveCount = stateAfter.moveHistory.length;
    const intensity = Math.max(80, 100 - moveCount); // More intense for faster checkmates
    return {
      type: 'fast-victory',
      intensity,
      moveSequence: [move],
      boardStates: [boardBefore, stateAfter],
      timestamp: Date.now(),
      playerColor,
      description: `Fast victory in just ${moveCount} moves!`,
      moveCount,
    };
  }

  private createBrilliantMoveMoment(
    move: Move,
    boardBefore: GameState,
    stateAfter: GameState,
    playerColor: Color,
    evalDiff: number
  ): GameMoment {
    const intensity = Math.min(100, 60 + evalDiff * 10);
    return {
      type: 'brilliant-move',
      intensity,
      moveSequence: [move],
      boardStates: [boardBefore, stateAfter],
      timestamp: Date.now(),
      playerColor,
      description: `Brilliant move! Position improved by ${evalDiff.toFixed(2)} points.`,
      moveCount: stateAfter.fullmoveNumber,
    };
  }

  private createSacrificeMoment(
    move: Move,
    boardBefore: GameState,
    stateAfter: GameState,
    playerColor: Color,
    materialLoss: number,
    evalDiff: number
  ): GameMoment {
    const intensity = Math.min(100, 50 + materialLoss * 15 + evalDiff * 5);
    return {
      type: 'sacrifice',
      intensity,
      moveSequence: [move],
      boardStates: [boardBefore, stateAfter],
      timestamp: Date.now(),
      playerColor,
      description: `Crazy sacrifice! Lost ${materialLoss} points of material for position.`,
      moveCount: stateAfter.fullmoveNumber,
    };
  }

  private createMistakeMoment(
    move: Move,
    boardBefore: GameState,
    stateAfter: GameState,
    playerColor: Color,
    evalLoss: number
  ): GameMoment {
    const intensity = Math.min(100, Math.abs(evalLoss) * 20);
    return {
      type: 'mistake',
      intensity,
      moveSequence: [move],
      boardStates: [boardBefore, stateAfter],
      timestamp: Date.now(),
      playerColor,
      description: `Blunder! Position lost ${evalLoss.toFixed(2)} points.`,
      moveCount: stateAfter.fullmoveNumber,
    };
  }

  private createStreakMoment(
    move: Move,
    boardBefore: GameState,
    stateAfter: GameState,
    playerColor: Color,
    streakCount: number
  ): GameMoment {
    const intensity = Math.min(100, 60 + streakCount * 10);
    return {
      type: 'streak',
      intensity,
      moveSequence: [move],
      boardStates: [boardBefore, stateAfter],
      timestamp: Date.now(),
      playerColor,
      description: `${streakCount} consecutive excellent moves!`,
      moveCount: stateAfter.fullmoveNumber,
    };
  }

  private evaluatePosition(engine: ChessEngine, state: GameState): number {
    let score = 0;

    // Material value
    score += this.calculateMaterial(state.board);

    // Piece activity and positioning bonus
    score += this.calculatePieceActivity(state.board);

    // Checkmate/Stalemate values
    if (state.isCheckmate) {
      score += state.turn === 'black' ? -10000 : 10000;
    } else if (state.isStalemate) {
      score += 0;
    } else if (state.isCheck) {
      score += state.turn === 'black' ? -50 : 50;
    }

    return score;
  }

  private calculateMaterial(board: (any | null)[][]): number {
    const values: Record<string, number> = {
      pawn: 1,
      knight: 3,
      bishop: 3,
      rook: 5,
      queen: 9,
      king: 0,
    };

    let whiteScore = 0;
    let blackScore = 0;

    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 8; col++) {
        const piece = board[row][col];
        if (piece) {
          const value = values[piece.type] || 0;
          if (piece.color === 'white') {
            whiteScore += value;
          } else {
            blackScore += value;
          }
        }
      }
    }

    return whiteScore - blackScore;
  }

  private calculatePieceActivity(board: (any | null)[][]): number {
    let score = 0;

    // Center control bonus - pieces controlling central squares
    const centerSquares = [
      [3, 3], [3, 4], [4, 3], [4, 4],
      [2, 3], [2, 4], [3, 2], [3, 5], [4, 2], [4, 5], [5, 3], [5, 4],
    ];

    for (const [row, col] of centerSquares) {
      const piece = board[row][col];
      if (piece) {
        const bonus = piece.type === 'queen' ? 3 : piece.type === 'knight' ? 2 : 1;
        score += piece.color === 'white' ? bonus : -bonus;
      }
    }

    return score;
  }

  private cloneEngine(engine: ChessEngine): ChessEngine {
    const state = engine.getState();
    const newEngine = new ChessEngine();

    // Recreate the game state by replaying moves
    for (const move of state.moveHistory) {
      newEngine.makeMove(move);
    }

    return newEngine;
  }

  reset(): void {
    this.moveHistory = [];
    this.stateHistory = [];
    this.positionEvaluations = [];
    this.consecutiveGoodMoves = 0;
  }
}
