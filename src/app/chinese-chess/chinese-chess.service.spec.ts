import { ChessPiece, PieceType, PlayerColor, Position } from './chinese-chess-piece.interface';
import { ChineseChessService } from './chinese-chess.service';
import { boardFromFen, toIccs } from './endgame/endgame-utils';
import { ChessValidation } from './utils/chinese-chess-validation';
import { PieceMovesManager } from './utils/chinese-chess-piece-moves';

type Board = (ChessPiece | null)[][];

function findPiece(board: Board, type: PieceType, color: PlayerColor): ChessPiece {
  const piece = board.flat().find((p) => p?.type === type && p.color === color);
  if (!piece) throw new Error(`找不到 ${color} ${type}`);
  return piece;
}

/** 複製棋盤（連同棋子與位置），在複本上走子不會動到原盤 */
function cloneBoard(board: Board): Board {
  return board.map((row) => row.map((p) => (p ? { ...p, position: { ...p.position } } : null)));
}

/**
 * 真正的合法棋，用和被測程式不同的作法算：照棋子走法列出候選落點，
 * 每個候選都在複製的棋盤上真的走一步，再問走完自己有沒有被將軍、將帥有沒有照面。
 * 不用 getPossibleMoves 內部的 leavesOwnKingSafe（它在原盤上走了再擺回去），兩邊才不會一起錯
 */
function legalTargets(board: Board, piece: ChessPiece): string[] {
  const { x, y } = piece.position;
  return PieceMovesManager.getPieceMoves(piece, board)
    .filter((to) => {
      const copy = cloneBoard(board);
      const moved = copy[y][x]!;
      copy[y][x] = null;
      copy[to.y][to.x] = moved;
      moved.position = { x: to.x, y: to.y };
      return !ChessValidation.isInCheck(copy, piece.color) && !ChessValidation.wouldKingsFaceEachOther(copy);
    })
    .map((to) => toIccs(piece.position, to))
    .sort();
}

function asIccs(piece: ChessPiece, moves: Position[]): string[] {
  return moves.map((to) => toIccs(piece.position, to)).sort();
}

describe('ChineseChessService.getPossibleMoves：帥／將的落點（B2）', () => {
  let service: ChineseChessService;

  beforeEach(() => {
    service = new ChineseChessService();
  });

  it('帥被仕擋住正前方、左邊會和將照面時，還能往右走（3k5/…/4A4/4K4）', () => {
    const board = boardFromFen('3k5/9/9/9/9/9/9/9/4A4/4K4', 'b2-a');
    const king = findPiece(board, PieceType.KING, PlayerColor.RED);

    const moves = asIccs(king, service.getPossibleMoves(king, board));

    expect(moves).toEqual(['e0f0']);
    expect(moves).toEqual(legalTargets(board, king));
  });

  it('卒貼著帥、將在同一路撐著時，帥能往兩側逃（4k4/…/4p4/4K4）', () => {
    const board = boardFromFen('4k4/9/9/9/9/9/9/9/4p4/4K4', 'b2-b');
    const king = findPiece(board, PieceType.KING, PlayerColor.RED);

    const moves = asIccs(king, service.getPossibleMoves(king, board));

    expect(moves).toEqual(['e0d0', 'e0f0']);
    expect(moves).toEqual(legalTargets(board, king));
  });

  it('連續問兩個不同局面的帥，答案互不影響', () => {
    const first = boardFromFen('3k5/9/9/9/9/9/9/9/4A4/4K4', 'b2-c');
    const second = boardFromFen('4k4/9/9/9/9/9/9/9/4p4/4K4', 'b2-d');
    const firstKing = findPiece(first, PieceType.KING, PlayerColor.RED);
    const secondKing = findPiece(second, PieceType.KING, PlayerColor.RED);

    expect(asIccs(firstKing, service.getPossibleMoves(firstKing, first))).toEqual(['e0f0']);
    expect(asIccs(secondKing, service.getPossibleMoves(secondKing, second))).toEqual(['e0d0', 'e0f0']);
  });
});

describe('ChineseChessService.getPossibleMoves：換了盤面不會拿到舊落點（B1）', () => {
  let service: ChineseChessService;

  beforeEach(() => {
    service = new ChineseChessService();
  });

  it('同一顆棋子、同位置、同 hasMoved，但盤面不同時，拿到的是新盤面的落點', () => {
    // 兩盤的車都在 a0、id 相同（同樣的前綴與座標）、hasMoved 都是 true；第二盤 a3 多了一顆紅兵擋路
    const open = boardFromFen('3k5/9/9/9/9/9/9/9/9/R3K4', 'same');
    const blocked = boardFromFen('3k5/9/9/9/9/9/P8/9/9/R3K4', 'same');
    const rookOpen = findPiece(open, PieceType.ROOK, PlayerColor.RED);
    const rookBlocked = findPiece(blocked, PieceType.ROOK, PlayerColor.RED);
    expect(rookBlocked.id).toBe(rookOpen.id);

    service.getPossibleMoves(rookOpen, open);
    const moves = asIccs(rookBlocked, service.getPossibleMoves(rookBlocked, blocked));

    expect(moves).toEqual(legalTargets(blocked, rookBlocked));
    expect(moves).not.toContain('a0a5');
  });

  it('同一盤問兩次，答案相同', () => {
    const board = boardFromFen('3k5/9/9/9/9/9/P8/9/9/R3K4', 'twice');
    const rook = findPiece(board, PieceType.ROOK, PlayerColor.RED);

    const first = asIccs(rook, service.getPossibleMoves(rook, board));
    const second = asIccs(rook, service.getPossibleMoves(rook, board));

    expect(second).toEqual(first);
    expect(first).toEqual(legalTargets(board, rook));
  });
});
