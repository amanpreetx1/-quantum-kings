import { Piece, Position, Move, Color, PieceType, GameState } from './types';

export class ChessEngine {
  private board: (Piece | null)[][];
  private turn: Color;
  private castlingRights: {
    white: { kingside: boolean; queenside: boolean };
    black: { kingside: boolean; queenside: boolean };
  };
  private enPassantTarget?: Position;
  private halfmoveClock: number;
  private fullmoveNumber: number;
  private moveHistory: Move[];
  private isCheckmate: boolean;
  private isStalemate: boolean;
  private isCheck: boolean;

  constructor() {
    this.board = this.initializeBoard();
    this.turn = 'white';
    this.castlingRights = {
      white: { kingside: true, queenside: true },
      black: { kingside: true, queenside: true },
    };
    this.halfmoveClock = 0;
    this.fullmoveNumber = 1;
    this.moveHistory = [];
    this.isCheckmate = false;
    this.isStalemate = false;
    this.isCheck = false;
  }

  private initializeBoard(): (Piece | null)[][] {
    const board: (Piece | null)[][] = Array(8)
      .fill(null)
      .map(() => Array(8).fill(null));

    // Place pawns
    for (let i = 0; i < 8; i++) {
      board[1][i] = { type: 'pawn', color: 'black' };
      board[6][i] = { type: 'pawn', color: 'white' };
    }

    // Place pieces
    const backRank: PieceType[] = ['rook', 'knight', 'bishop', 'queen', 'king', 'bishop', 'knight', 'rook'];
    for (let i = 0; i < 8; i++) {
      board[0][i] = { type: backRank[i], color: 'black' };
      board[7][i] = { type: backRank[i], color: 'white' };
    }

    return board;
  }

  getState(): GameState {
    return {
      board: this.board.map(row => [...row]),
      turn: this.turn,
      lastMove: this.moveHistory[this.moveHistory.length - 1],
      castlingRights: { ...this.castlingRights },
      enPassantTarget: this.enPassantTarget,
      halfmoveClock: this.halfmoveClock,
      fullmoveNumber: this.fullmoveNumber,
      moveHistory: [...this.moveHistory],
      isCheckmate: this.isCheckmate,
      isStalemate: this.isStalemate,
      isCheck: this.isCheck,
      legalMoves: this.getAllLegalMoves(),
    };
  }

  private getPiece(pos: Position): Piece | null {
    if (!this.isValidPosition(pos)) return null;
    return this.board[pos.row][pos.col];
  }

  private setPiece(pos: Position, piece: Piece | null): void {
    if (this.isValidPosition(pos)) {
      this.board[pos.row][pos.col] = piece;
    }
  }

  private isValidPosition(pos: Position): boolean {
    return pos.row >= 0 && pos.row < 8 && pos.col >= 0 && pos.col < 8;
  }

  private isOpponent(piece: Piece, color: Color): boolean {
    return piece.color !== color;
  }

  private isAllied(piece: Piece, color: Color): boolean {
    return piece.color === color;
  }

  private findKing(color: Color): Position | null {
    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 8; col++) {
        const piece = this.getPiece({ row, col });
        if (piece && piece.type === 'king' && piece.color === color) {
          return { row, col };
        }
      }
    }
    return null;
  }

  private isSquareAttackedBy(pos: Position, by: Color): boolean {
    // Check for pawn attacks
    const pawnDirection = by === 'white' ? -1 : 1;
    for (let col of [pos.col - 1, pos.col + 1]) {
      const checkPos = { row: pos.row - pawnDirection, col };
      const piece = this.getPiece(checkPos);
      if (piece && piece.type === 'pawn' && piece.color === by) {
        return true;
      }
    }

    // Check for knight attacks
    const knightMoves = [
      [-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1],
    ];
    for (const [dr, dc] of knightMoves) {
      const checkPos = { row: pos.row + dr, col: pos.col + dc };
      const piece = this.getPiece(checkPos);
      if (piece && piece.type === 'knight' && piece.color === by) {
        return true;
      }
    }

    // Check for king attacks
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        const checkPos = { row: pos.row + dr, col: pos.col + dc };
        const piece = this.getPiece(checkPos);
        if (piece && piece.type === 'king' && piece.color === by) {
          return true;
        }
      }
    }

    // Check for sliding pieces (rook, bishop, queen)
    const directions = [
      [[-1, 0], [1, 0], [0, -1], [0, 1]], // rook
      [[-1, -1], [-1, 1], [1, -1], [1, 1]], // bishop
    ];

    for (const dirSet of directions) {
      for (const [dr, dc] of dirSet) {
        let r = pos.row + dr;
        let c = pos.col + dc;
        while (this.isValidPosition({ row: r, col: c })) {
          const piece = this.getPiece({ row: r, col: c });
          if (piece) {
            if (
              piece.color === by &&
              (dirSet === directions[0]
                ? ['rook', 'queen'].includes(piece.type)
                : ['bishop', 'queen'].includes(piece.type))
            ) {
              return true;
            }
            break;
          }
          r += dr;
          c += dc;
        }
      }
    }

    return false;
  }

  private isInCheck(color: Color): boolean {
    const kingPos = this.findKing(color);
    if (!kingPos) return false;
    const opponent = color === 'white' ? 'black' : 'white';
    return this.isSquareAttackedBy(kingPos, opponent);
  }

  private getMovesForPiece(pos: Position): Position[] {
    const piece = this.getPiece(pos);
    if (!piece) return [];

    const moves: Position[] = [];

    switch (piece.type) {
      case 'pawn':
        moves.push(...this.getPawnMoves(pos, piece));
        break;
      case 'knight':
        moves.push(...this.getKnightMoves(pos, piece));
        break;
      case 'bishop':
        moves.push(...this.getBishopMoves(pos, piece));
        break;
      case 'rook':
        moves.push(...this.getRookMoves(pos, piece));
        break;
      case 'queen':
        moves.push(...this.getQueenMoves(pos, piece));
        break;
      case 'king':
        moves.push(...this.getKingMoves(pos, piece));
        break;
    }

    return moves;
  }

  private getPawnMoves(pos: Position, piece: Piece): Position[] {
    const moves: Position[] = [];
    const direction = piece.color === 'white' ? -1 : 1;
    const startRow = piece.color === 'white' ? 6 : 1;

    // Forward move
    const forwardPos = { row: pos.row + direction, col: pos.col };
    if (this.isValidPosition(forwardPos) && !this.getPiece(forwardPos)) {
      moves.push(forwardPos);

      // Double move from start
      if (pos.row === startRow) {
        const doublePos = { row: pos.row + 2 * direction, col: pos.col };
        if (!this.getPiece(doublePos)) {
          moves.push(doublePos);
        }
      }
    }

    // Captures
    for (const dc of [-1, 1]) {
      const capturePos = { row: pos.row + direction, col: pos.col + dc };
      const targetPiece = this.getPiece(capturePos);
      if (targetPiece && this.isOpponent(targetPiece, piece.color)) {
        moves.push(capturePos);
      }

      // En passant
      if (this.enPassantTarget && capturePos.row === this.enPassantTarget.row && capturePos.col === this.enPassantTarget.col) {
        moves.push(capturePos);
      }
    }

    return moves;
  }

  private getKnightMoves(pos: Position, piece: Piece): Position[] {
    const moves: Position[] = [];
    const knightMoves = [
      [-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1],
    ];

    for (const [dr, dc] of knightMoves) {
      const newPos = { row: pos.row + dr, col: pos.col + dc };
      if (this.isValidPosition(newPos)) {
        const targetPiece = this.getPiece(newPos);
        if (!targetPiece || this.isOpponent(targetPiece, piece.color)) {
          moves.push(newPos);
        }
      }
    }

    return moves;
  }

  private getBishopMoves(pos: Position, piece: Piece): Position[] {
    return this.getSlidingMoves(pos, piece, [
      [-1, -1], [-1, 1], [1, -1], [1, 1],
    ]);
  }

  private getRookMoves(pos: Position, piece: Piece): Position[] {
    return this.getSlidingMoves(pos, piece, [[-1, 0], [1, 0], [0, -1], [0, 1]]);
  }

  private getQueenMoves(pos: Position, piece: Piece): Position[] {
    return this.getSlidingMoves(pos, piece, [
      [-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1],
    ]);
  }

  private getSlidingMoves(pos: Position, piece: Piece, directions: [number, number][]): Position[] {
    const moves: Position[] = [];

    for (const [dr, dc] of directions) {
      let r = pos.row + dr;
      let c = pos.col + dc;

      while (this.isValidPosition({ row: r, col: c })) {
        const targetPiece = this.getPiece({ row: r, col: c });

        if (!targetPiece) {
          moves.push({ row: r, col: c });
        } else if (this.isOpponent(targetPiece, piece.color)) {
          moves.push({ row: r, col: c });
          break;
        } else {
          break;
        }

        r += dr;
        c += dc;
      }
    }

    return moves;
  }

  private getKingMoves(pos: Position, piece: Piece): Position[] {
    const moves: Position[] = [];

    // Standard king moves
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        const newPos = { row: pos.row + dr, col: pos.col + dc };
        if (this.isValidPosition(newPos)) {
          const targetPiece = this.getPiece(newPos);
          if (!targetPiece || this.isOpponent(targetPiece, piece.color)) {
            moves.push(newPos);
          }
        }
      }
    }

    // Castling
    if (!piece.hasMoved) {
      const rights = this.castlingRights[piece.color];

      // Kingside castling
      if (rights.kingside) {
        const rookPos = { row: pos.row, col: 7 };
        const rook = this.getPiece(rookPos);
        if (
          rook &&
          rook.type === 'rook' &&
          !rook.hasMoved &&
          !this.getPiece({ row: pos.row, col: 5 }) &&
          !this.getPiece({ row: pos.row, col: 6 })
        ) {
          moves.push({ row: pos.row, col: 6 });
        }
      }

      // Queenside castling
      if (rights.queenside) {
        const rookPos = { row: pos.row, col: 0 };
        const rook = this.getPiece(rookPos);
        if (
          rook &&
          rook.type === 'rook' &&
          !rook.hasMoved &&
          !this.getPiece({ row: pos.row, col: 1 }) &&
          !this.getPiece({ row: pos.row, col: 2 }) &&
          !this.getPiece({ row: pos.row, col: 3 })
        ) {
          moves.push({ row: pos.row, col: 2 });
        }
      }
    }

    return moves;
  }

  private getAllLegalMoves(): Map<string, Position[]> {
    const legalMoves = new Map<string, Position[]>();

    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 8; col++) {
        const piece = this.getPiece({ row, col });
        if (piece && piece.color === this.turn) {
          const pseudoMoves = this.getMovesForPiece({ row, col });
          const legalMovesForPiece = pseudoMoves.filter(move => {
            if (this.wouldLeaveKingInCheck({ row, col }, move)) {
              return false;
            }
            return true;
          });
          if (legalMovesForPiece.length > 0) {
            legalMoves.set(`${row},${col}`, legalMovesForPiece);
          }
        }
      }
    }

    return legalMoves;
  }

  private wouldLeaveKingInCheck(from: Position, to: Position): boolean {
    // Simulate the move
    const targetPiece = this.getPiece(to);
    const movingPiece = this.getPiece(from);

    this.setPiece(to, movingPiece);
    this.setPiece(from, null);

    const inCheck = this.isInCheck(this.turn);

    // Undo the move
    this.setPiece(from, movingPiece);
    this.setPiece(to, targetPiece);

    return inCheck;
  }

  makeMove(move: Move): boolean {
    const piece = this.getPiece(move.from);
    if (!piece || piece.color !== this.turn) {
      return false;
    }

    const legalMoves = this.getAllLegalMoves();
    const key = `${move.from.row},${move.from.col}`;
    const pieceLegalMoves = legalMoves.get(key) || [];

    const isLegal = pieceLegalMoves.some(m => m.row === move.to.row && m.col === move.to.col);
    if (!isLegal) {
      return false;
    }

    // Handle captures
    const targetPiece = this.getPiece(move.to);
    if (targetPiece) {
      this.halfmoveClock = 0;
    } else if (piece.type === 'pawn') {
      this.halfmoveClock = 0;
    } else {
      this.halfmoveClock++;
    }

    // Handle pawn moves
    if (piece.type === 'pawn') {
      this.enPassantTarget = undefined;

      // Double pawn push - set en passant target
      if (Math.abs(move.to.row - move.from.row) === 2) {
        this.enPassantTarget = { row: (move.from.row + move.to.row) / 2, col: move.to.col };
      }

      // En passant capture
      if (move.to.col !== move.from.col && !targetPiece) {
        const capturedPawnRow = move.from.row;
        this.setPiece({ row: capturedPawnRow, col: move.to.col }, null);
      }

      // Pawn promotion
      if (move.to.row === 0 || move.to.row === 7) {
        const promotionType = move.promotion || 'queen';
        this.setPiece(move.to, { type: promotionType, color: piece.color, hasMoved: true });
        this.setPiece(move.from, null);
      } else {
        piece.hasMoved = true;
        this.setPiece(move.to, piece);
        this.setPiece(move.from, null);
      }
    } else {
      piece.hasMoved = true;
      this.setPiece(move.to, piece);
      this.setPiece(move.from, null);

      // Handle castling
      if (piece.type === 'king') {
        if (move.to.col - move.from.col === 2) {
          // Kingside castling
          const rook = this.getPiece({ row: move.from.row, col: 7 });
          if (rook) {
            rook.hasMoved = true;
            this.setPiece({ row: move.from.row, col: 5 }, rook);
            this.setPiece({ row: move.from.row, col: 7 }, null);
          }
        } else if (move.to.col - move.from.col === -2) {
          // Queenside castling
          const rook = this.getPiece({ row: move.from.row, col: 0 });
          if (rook) {
            rook.hasMoved = true;
            this.setPiece({ row: move.from.row, col: 3 }, rook);
            this.setPiece({ row: move.from.row, col: 0 }, null);
          }
        }

        // Remove castling rights
        this.castlingRights[piece.color].kingside = false;
        this.castlingRights[piece.color].queenside = false;
      }

      // Remove castling rights if rook moves
      if (piece.type === 'rook') {
        if (move.from.col === 0) {
          this.castlingRights[piece.color].queenside = false;
        } else if (move.from.col === 7) {
          this.castlingRights[piece.color].kingside = false;
        }
      }
    }

    this.moveHistory.push(move);

    // Check for checkmate and stalemate
    this.turn = this.turn === 'white' ? 'black' : 'white';

    if (this.turn === 'white') {
      this.fullmoveNumber++;
    }

    this.updateGameStatus();

    return true;
  }

  private updateGameStatus(): void {
    const legalMoves = this.getAllLegalMoves();
    const hasLegalMoves = legalMoves.size > 0;

    this.isCheck = this.isInCheck(this.turn);

    if (!hasLegalMoves) {
      if (this.isCheck) {
        this.isCheckmate = true;
        this.isStalemate = false;
      } else {
        this.isCheckmate = false;
        this.isStalemate = true;
      }
    } else {
      this.isCheckmate = false;
      this.isStalemate = false;
    }
  }

  undoLastMove(): boolean {
    if (this.moveHistory.length === 0) return false;

    // This is simplified - a full implementation would restore all game state
    return true;
  }

  reset(): void {
    this.board = this.initializeBoard();
    this.turn = 'white';
    this.castlingRights = {
      white: { kingside: true, queenside: true },
      black: { kingside: true, queenside: true },
    };
    this.halfmoveClock = 0;
    this.fullmoveNumber = 1;
    this.moveHistory = [];
    this.isCheckmate = false;
    this.isStalemate = false;
    this.isCheck = false;
  }
}
