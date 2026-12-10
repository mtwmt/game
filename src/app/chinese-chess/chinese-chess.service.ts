import { Injectable, signal } from '@angular/core';
import {
  ChessPiece,
  PieceType,
  PlayerColor,
  Position,
  MoveResult,
  GameState,
} from './chinese-chess-piece.interface';
import { GAME_CONSTANTS } from './utils/chinese-chess-config';
import { PieceMovesManager } from './utils/chinese-chess-piece-moves';
import { ChessValidation } from './utils/chinese-chess-validation';


export const initialState: GameState = {
  board: [],
  currentPlayer: PlayerColor.RED,
  selectedPiece: null,
  validMoves: [],
  status: {
    gameOver: false,
    winner: null,
    isInCheck: false,
    isSelfInCheck: false,
    isCheckmate: false,
    isStalemate: false,
  },
  moveHistory: [],
  isVsAI: true,
  aiState: {
    isThinking: false,
    thinkingText: '',
  },
  hasApiKey: false,
};
@Injectable({
  providedIn: 'root',
})
export class ChineseChessService {

  // 統一的 API Key 狀態管理
  hasApiKey = signal(false);

  /**
   * 建構函數：初始化服務並更新 API Key 狀態
   */
  constructor() {
    this.updateApiKeyStatus();
  }

  /**
   * 驗證棋盤位置是否在有效範圍內
   * @param x X 座標 (0-8)
   * @param y Y 座標 (0-9)
   * @param context 錯誤訊息的上下文
   * @throws Error 如果位置無效
   */
  private validatePosition(x: number, y: number, context: string = 'position'): void {
    if (!this.isValidPosition(x, y)) {
      throw new Error(`Invalid chess ${context}: (${x}, ${y}). Valid range: x[0-8], y[0-9]`);
    }
  }

  /**
   * 驗證棋盤結構是否正確 (9x10)
   * @param board 要驗證的棋盤
   * @throws Error 如果棋盤結構無效
   */
  private validateBoard(board: (ChessPiece | null)[][]): void {
    if (!board || board.length !== GAME_CONSTANTS.BOARD_HEIGHT) {
      throw new Error(`Invalid board height: expected ${GAME_CONSTANTS.BOARD_HEIGHT}`);
    }
    for (let y = 0; y < board.length; y++) {
      if (!board[y] || board[y].length !== GAME_CONSTANTS.BOARD_WIDTH) {
        throw new Error(
          `Invalid board width at row ${y}: expected ${GAME_CONSTANTS.BOARD_WIDTH}`
        );
      }
    }
  }

  /**
   * 初始化象棋棋盤
   * 創建 9x10 的棋盤並放置初始棋子
   * @returns 初始化後的棋盤
   */
  initializeBoard(): (ChessPiece | null)[][] {
    const board: (ChessPiece | null)[][] = Array(GAME_CONSTANTS.BOARD_HEIGHT)
      .fill(null)
      .map(() => Array(GAME_CONSTANTS.BOARD_WIDTH).fill(null));

    this.setupInitialPieces(board);
    return board;
  }

  /**
   * 在棋盤上設置初始棋子位置
   * 包含紅黑雙方的所有棋子：將帥、士仕、象相、馬、車、砲、兵卒
   * @param board 要設置棋子的棋盤
   */
  private setupInitialPieces(board: (ChessPiece | null)[][]): void {
    // 紅方後排
    const redBackRow: PieceType[] = [
      PieceType.ROOK,
      PieceType.HORSE,
      PieceType.ELEPHANT,
      PieceType.ADVISOR,
      PieceType.KING,
      PieceType.ADVISOR,
      PieceType.ELEPHANT,
      PieceType.HORSE,
      PieceType.ROOK,
    ];
    redBackRow.forEach((type, x) => {
      const id = this.generatePieceId(type, PlayerColor.RED, x);
      board[9][x] = this.createPiece(id, type, PlayerColor.RED, x, 9);
    });

    // 黑方後排
    const blackBackRow: PieceType[] = [...redBackRow];
    blackBackRow.forEach((type, x) => {
      const id = this.generatePieceId(type, PlayerColor.BLACK, x);
      board[0][x] = this.createPiece(id, type, PlayerColor.BLACK, x, 0);
    });

    // 砲
    [1, 7].forEach((x, index) => {
      board[7][x] = this.createPiece(
        `r-cannon-${index + 1}`,
        PieceType.CANNON,
        PlayerColor.RED,
        x,
        7
      );
      board[2][x] = this.createPiece(
        `b-cannon-${index + 1}`,
        PieceType.CANNON,
        PlayerColor.BLACK,
        x,
        2
      );
    });

    // 兵/卒
    for (let x = 0; x < 9; x += 2) {
      board[6][x] = this.createPiece(`r-soldier-${x}`, PieceType.SOLDIER, PlayerColor.RED, x, 6);
      board[3][x] = this.createPiece(`b-soldier-${x}`, PieceType.SOLDIER, PlayerColor.BLACK, x, 3);
    }
  }

  private generatePieceId(type: PieceType, color: PlayerColor, position: number): string {
    const prefix = color === PlayerColor.RED ? 'r' : 'b';
    if (type === PieceType.KING) return `${prefix}-king`;
    return `${prefix}-${type}-${position < 4 ? '1' : '2'}`;
  }

  private createPiece(
    id: string,
    type: PieceType,
    color: PlayerColor,
    x: number,
    y: number
  ): ChessPiece {
    return {
      id,
      type,
      color,
      position: { x, y },
      isSelected: false,
      hasMoved: false,
    };
  }

  /**
   * 初始化完整的遊戲狀態
   * 包含棋盤、玩家、遊戲狀態、API Key 等所有初始設定
   * @returns 初始化的遊戲狀態
   */
  initializeGameState(): GameState {
    return {
      ...initialState,
      board: this.initializeBoard(),
      hasApiKey: this.checkHasApiKey(),
    };
  }

  /**
   * 檢查座標是否在棋盤有效範圍內
   * @param x X 座標 (應該在 0-8 之間)
   * @param y Y 座標 (應該在 0-9 之間)
   * @returns 位置是否有效
   */
  isValidPosition(x: number, y: number): boolean {
    return (
      x >= 0 && x < GAME_CONSTANTS.BOARD_WIDTH && y >= 0 && y < GAME_CONSTANTS.BOARD_HEIGHT
    );
  }

  /**
   * 檢查兩王是否會直接面對面（王見王情況）
   * 這是象棋中的重要規則：造成王見王的一方敗北
   * 每次都重新找將帥位置，不快取：走子模擬時棋盤一直在變，快取的位置會過期
   * @param board 棋盤狀態
   * @returns 是否會發生王見王
   */
  wouldKingsFaceEachOther(board: (ChessPiece | null)[][]): boolean {
    return ChessValidation.wouldKingsFaceEachOther(board);
  }

  /**
   * 獲取棋子的所有合法落點
   * 每次都照當下的盤面重算，不快取（只有玩家點棋子時才呼叫，一次只要幾微秒）
   * 包含王見王檢查，用於正常遊戲移動
   * @param piece 要分析的棋子
   * @param board 棋盤狀態
   * @returns 所有可能的移動位置
   * @throws Error 如果棋子為 null 或棋盤無效
   */
  getPossibleMoves(piece: ChessPiece, board: (ChessPiece | null)[][]): Position[] {
    if (!piece) {
      throw new Error('Cannot get possible moves for null piece');
    }
    this.validateBoard(board);
    this.validatePosition(piece.position.x, piece.position.y, 'piece position');

    // 只留合法的棋：走完不能仍被將軍，也不能讓兩個將帥照面（照面由 leavesOwnKingSafe 一併檢查）
    return PieceMovesManager.getPieceMoves(piece, board).filter((to) =>
      ChessValidation.leavesOwnKingSafe(board, piece, to)
    );
  }

  /**
   * 檢查指定顏色的王是否處於被將軍狀態
   * 通過檢查敵方棋子是否能攻擊到王的位置來判斷
   * @param board 棋盤狀態
   * @param color 要檢查的王的顏色
   * @returns 是否處於被將軍狀態
   */
  isInCheck(board: (ChessPiece | null)[][], color: PlayerColor): boolean {
    return ChessValidation.isInCheck(board, color);
  }

  /**
   * 執行棋子移動並驗證合法性
   * 這是遊戲邏輯的核心方法，處理移動驗證、執行和勝負判斷
   * @param gameState 當前遊戲狀態
   * @param from 起始位置
   * @param to 目標位置
   * @returns 移動結果，包含成功狀態和遊戲狀態
   */
  makeMove(gameState: GameState, from: Position, to: Position): MoveResult {
    this.validatePosition(from.x, from.y, 'source position');
    this.validatePosition(to.x, to.y, 'target position');
    this.validateBoard(gameState.board);

    const { board } = gameState;
    const piece = board[from.y][from.x];

    if (!piece) {
      return {
        success: false,
        status: {
          gameOver: false,
          winner: null,
          isInCheck: false,
          isSelfInCheck: false,
          isCheckmate: false,
          isStalemate: false,
        },
      };
    }

    const targetPiece = board[to.y][to.x];

    // 執行移動
    board[to.y][to.x] = piece;
    board[from.y][from.x] = null;
    piece.position = to;

    // 檢查是否吃掉對方的王 - 遊戲結束
    if (targetPiece && targetPiece.type === PieceType.KING) {
      piece.hasMoved = true;
      return {
        success: true,
        captured: targetPiece,
        status: {
          gameOver: true,
          winner: piece.color,
          winReason: '吃掉對方的王',
          isInCheck: false,
          isSelfInCheck: false,
          isCheckmate: true,
          isStalemate: false,
        },
      };
    }

    // 檢查是否造成王見王 - 造成王見王的一方敗北
    if (this.wouldKingsFaceEachOther(board)) {
      piece.hasMoved = true;
      return {
        success: true,
        captured: targetPiece || undefined,
        status: {
          gameOver: true,
          winner: piece.color === PlayerColor.RED ? PlayerColor.BLACK : PlayerColor.RED, // 對方獲勝
          winReason: '對方造成王見王',
          isInCheck: false,
          isSelfInCheck: false,
          isCheckmate: true, // 視為將死
          isStalemate: false,
        },
      };
    }

    // 信任 XQWLight 的判斷，只計算遊戲狀態用於顯示
    const oppositeColor = piece.color === PlayerColor.RED ? PlayerColor.BLACK : PlayerColor.RED;
    const isCheck = this.isInCheck(board, oppositeColor);
    const isSelfInCheck = this.isInCheck(board, piece.color);

    piece.hasMoved = true;

    // 對方無棋可走就輸：被將軍是將死，沒被將軍是困斃（象棋困斃判負，不是和棋）
    const noLegalMove = !ChessValidation.hasLegalMove(board, oppositeColor);
    const isCheckmate = isCheck && noLegalMove;
    const isStalemate = !isCheck && noLegalMove;

    return {
      success: true,
      captured: targetPiece || undefined,
      status: {
        gameOver: noLegalMove,
        winner: noLegalMove ? piece.color : null,
        winReason: isCheckmate ? '將死對方' : isStalemate ? '對方無棋可走' : undefined,
        isInCheck: isCheck,
        isSelfInCheck: isSelfInCheck,
        isCheckmate,
        isStalemate,
      },
    };
  }

  /**
   * 檢查是否存在有效的 Gemini API Key
   * 從 localStorage 讀取並驗證 API Key
   * @returns 是否有有效的 API Key
   */
  checkHasApiKey(): boolean {
    if (typeof localStorage !== 'undefined') {
      const apiKey = localStorage.getItem('gemini-api-key');
      return !!apiKey && apiKey !== 'YOUR_GEMINI_API_KEY_HERE';
    }
    return false;
  }

  /**
   * 更新 API Key 狀態信號
   * 檢查並更新內部 API Key 狀態
   */
  updateApiKeyStatus(): void {
    const hasKey = this.checkHasApiKey();
    this.hasApiKey.set(hasKey);
  }

  // ==========================================
  // 通用象棋邏輯方法 (委託給 ChessValidation)
  // ==========================================

  /**
   * 獲取隨機合法移動（委託給 ChessValidation）
   */
  getRandomLegalMove(gameState: GameState, color: PlayerColor): { from: Position; to: Position } | null {
    return ChessValidation.getRandomLegalMove(gameState, color);
  }

  /**
   * 檢查移動是否在可能移動列表中（委託給 ChessValidation）
   */
  isValidMove(
    move: { from: Position; to: Position },
    possibleMoves: { from: Position; to: Position }[]
  ): boolean {
    return ChessValidation.isValidMove(move, possibleMoves);
  }

  /**
   * 將棋盤狀態轉換為 FEN 格式
   * FEN (Forsyth-Edwards Notation) 是象棋局面的標準表示法
   * @param gameState 當前遊戲狀態
   * @returns FEN 格式字串
   */
  convertToFEN(gameState: GameState): string {
    const board = gameState.board;
    const fenRows: string[] = [];

    // 轉換棋盤 (從上到下，從左到右)
    for (let y = 0; y < GAME_CONSTANTS.BOARD_HEIGHT; y++) {
      let row = '';
      let emptyCount = 0;

      for (let x = 0; x < GAME_CONSTANTS.BOARD_WIDTH; x++) {
        const piece = board[y][x];

        if (!piece) {
          emptyCount++;
        } else {
          // 先輸出累積的空格數
          if (emptyCount > 0) {
            row += emptyCount.toString();
            emptyCount = 0;
          }

          // 添加棋子符號
          row += this.pieceToFEN(piece);
        }
      }

      // 行末如果有空格，也要輸出
      if (emptyCount > 0) {
        row += emptyCount.toString();
      }

      fenRows.push(row);
    }

    // 組合 FEN: 棋盤 + 當前玩家 + 其他資訊
    const boardFEN = fenRows.join('/');
    const activeColor = gameState.currentPlayer === PlayerColor.RED ? 'w' : 'b';

    // 簡化版 FEN：棋盤 + 當前玩家
    // 完整 FEN 還包括：回合數、無吃子回合數等，這裡暫時省略
    return `${boardFEN} ${activeColor}`;
  }

  /**
   * 將棋子轉換為 FEN 符號
   * 紅方用大寫，黑方用小寫
   */
  private pieceToFEN(piece: ChessPiece): string {
    const fenMap: Record<PieceType, string> = {
      [PieceType.KING]: 'k',
      [PieceType.ADVISOR]: 'a',
      [PieceType.ELEPHANT]: 'b', // bishop
      [PieceType.HORSE]: 'n',    // knight
      [PieceType.ROOK]: 'r',
      [PieceType.CANNON]: 'c',
      [PieceType.SOLDIER]: 'p',  // 兵/卒
    };

    const char = fenMap[piece.type];
    return piece.color === PlayerColor.RED ? char.toUpperCase() : char.toLowerCase();
  }
}
