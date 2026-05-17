import { Move, Color, GameState } from './types';

export interface MultiplayerMessage {
  type: 'move' | 'game_state' | 'player_join' | 'game_start' | 'error' | 'ping';
  playerId?: string;
  gameId?: string;
  move?: Move;
  state?: GameState;
  playerColor?: Color;
  message?: string;
}

export class MultiplayerClient {
  private ws: WebSocket | null = null;
  private gameId: string = '';
  private playerId: string = '';
  private playerColor: Color = 'white';
  private messageHandlers: Map<string, (data: MultiplayerMessage) => void> = new Map();

  connect(url: string, gameId: string, playerId: string): Promise<void> {
    return new Promise((resolve, reject) => {
      try {
        this.ws = new WebSocket(url);
        this.gameId = gameId;
        this.playerId = playerId;

        this.ws.onopen = () => {
          console.log('[Chess] Connected to multiplayer server');
          this.sendMessage({
            type: 'player_join',
            gameId,
            playerId,
          });
          resolve();
        };

        this.ws.onmessage = (event) => {
          try {
            const message: MultiplayerMessage = JSON.parse(event.data);
            this.handleMessage(message);
          } catch (error) {
            console.error('[Chess] Failed to parse message', error);
          }
        };

        this.ws.onerror = (error) => {
          console.error('[Chess] WebSocket error', error);
          reject(error);
        };

        this.ws.onclose = () => {
          console.log('[Chess] Disconnected from multiplayer server');
        };
      } catch (error) {
        reject(error);
      }
    });
  }

  private sendMessage(message: MultiplayerMessage): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(message));
    }
  }

  sendMove(move: Move): void {
    this.sendMessage({
      type: 'move',
      gameId: this.gameId,
      playerId: this.playerId,
      move,
    });
  }

  sendGameState(state: GameState): void {
    this.sendMessage({
      type: 'game_state',
      gameId: this.gameId,
      playerId: this.playerId,
      state,
    });
  }

  on(eventType: string, handler: (data: MultiplayerMessage) => void): void {
    this.messageHandlers.set(eventType, handler);
  }

  private handleMessage(message: MultiplayerMessage): void {
    console.log('[Chess] Received message:', message.type);

    // Handle player color assignment
    if (message.type === 'player_join' && message.playerColor) {
      this.playerColor = message.playerColor;
    }

    const handler = this.messageHandlers.get(message.type);
    if (handler) {
      handler(message);
    }
  }

  getPlayerColor(): Color {
    return this.playerColor;
  }

  disconnect(): void {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
  }

  isConnected(): boolean {
    return this.ws !== null && this.ws.readyState === WebSocket.OPEN;
  }
}

export class MultiplayerGameServer {
  private activeGames: Map<string, GameSession> = new Map();
  private wss: any = null;

  private gameIdCounter = 1000;

  createGame(): string {
    const gameId = `game_${this.gameIdCounter++}`;
    this.activeGames.set(gameId, {
      id: gameId,
      players: [],
      state: null,
      createdAt: Date.now(),
    });
    return gameId;
  }

  joinGame(gameId: string, playerId: string, ws: WebSocket): boolean {
    const game = this.activeGames.get(gameId);
    if (!game || game.players.length >= 2) {
      return false;
    }

    const playerColor = game.players.length === 0 ? 'white' : 'black';
    game.players.push({ id: playerId, color: playerColor, ws });

    // Notify both players
    game.players.forEach(player => {
      player.ws.send(
        JSON.stringify({
          type: 'player_join',
          gameId,
          playerId: player.id,
          playerColor: player.color,
        })
      );
    });

    // Start game when both players joined
    if (game.players.length === 2) {
      game.players.forEach(player => {
        player.ws.send(JSON.stringify({ type: 'game_start', gameId }));
      });
    }

    return true;
  }

  handleMove(gameId: string, playerId: string, move: Move): void {
    const game = this.activeGames.get(gameId);
    if (!game) return;

    // Broadcast move to all players
    game.players.forEach(player => {
      player.ws.send(
        JSON.stringify({
          type: 'move',
          gameId,
          playerId,
          move,
        })
      );
    });
  }

  removeGame(gameId: string): void {
    this.activeGames.delete(gameId);
  }
}

interface GameSession {
  id: string;
  players: Array<{ id: string; color: Color; ws: WebSocket }>;
  state: GameState | null;
  createdAt: number;
}
