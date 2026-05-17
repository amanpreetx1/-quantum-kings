export type PieceType = 'pawn' | 'rook' | 'knight' | 'bishop' | 'queen' | 'king';
export type Color = 'white' | 'black';

export interface Piece {
  type: PieceType;
  color: Color;
  hasMoved?: boolean;
}

export interface Position {
  row: number;
  col: number;
}

export interface Move {
  from: Position;
  to: Position;
  promotion?: PieceType;
}

export interface GameState {
  board: (Piece | null)[][];
  turn: Color;
  lastMove?: Move;
  castlingRights: {
    white: { kingside: boolean; queenside: boolean };
    black: { kingside: boolean; queenside: boolean };
  };
  enPassantTarget?: Position;
  halfmoveClock: number;
  fullmoveNumber: number;
  moveHistory: Move[];
  isCheckmate: boolean;
  isStalemate: boolean;
  isCheck: boolean;
  legalMoves: Map<string, Position[]>;
}

export interface GameConfig {
  mode: 'pvp' | 'ai' | 'online';
  timeControl?: {
    initialTime: number; // in seconds
    increment: number; // in seconds
  };
  difficulty?: 'easy' | 'medium' | 'hard';
  playerColors?: {
    player1: Color;
    player2: Color;
  };
}

export interface PlayerTimer {
  white: number;
  black: number;
  isActive: boolean;
  activePlayer?: Color;
}
