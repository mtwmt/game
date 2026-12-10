"""把 xiangqi-coach 的殘局題目檔轉成本站的題庫 src/app/chinese-chess/endgame/endgame-puzzles.ts。

輸入檔
    xiangqi-coach（https://github.com/Amadeus-ddc/xiangqi-coach）的 server/ccpd-puzzles.json。
    目前的題庫用的是版本 2026-10-12.1，題目取自 CCPD commit 368a47a947773dd8692c026e286dd19b6277b993
    （這兩個值記在輸入檔的 version、commit 欄位，會原樣寫進輸出檔的檔頭）。

用法（在專案根目錄）
    python3 scripts/endgame/convert-puzzles.py <ccpd-puzzles.json 的路徑> src/app/chinese-chess/endgame/endgame-puzzles.ts

    跑完會印出「題數 一步殺題數 解法條數」，例如「75 10 4232」。

    轉完要跑 `npm test`：endgame-puzzles.spec.ts 會用本站的規則把每一條解法重播一次，
    檢查每一步合法、輪到誰走正確、最後一步之後對方被將死或困斃。

轉檔規則
    - 每一題只保留 id、主題、難度、局面、先走的一方、限制手數、全部解法、出處。
    - 主題、難度由簡體轉為繁體（THEME、LEVEL 對照表；遇到表裡沒有的值會直接報錯）。
    - 依限制手數、來源難度評分 rating、id 排序。
    - 局面只留 FEN 的棋子擺法，先走的一方另存成 first；每條解法改成以空格分開的 ICCS 字串。
    局面與解法的內容不做任何更動。

授權
    題目（局面與限制手數）來自 CCPD，CC BY 4.0；必勝解法由 xiangqi-coach 重建，MIT。
    兩者的版權聲明寫在輸出檔的檔頭（HEADER），MIT 全文在 src/app/chinese-chess/endgame/README.md。
    重新產生時這些聲明會跟著寫回去，不要手動刪掉。
"""
import json
import sys

THEME = {'车马': '車馬', '马炮': '馬炮', '车炮': '車炮', '炮兵': '炮兵', '车兵': '車兵', '马兵': '馬兵', '双炮': '雙炮'}
LEVEL = {'入门': '入門', '基础': '基礎', '进阶': '進階'}

HEADER = '''// 殘局題庫（自動產生，請勿手動編輯；產生方式見 scripts/endgame/convert-puzzles.py）
//
// 題目（局面、限制手數）：Chinese Chess Practical Dataset (CCPD)
//   Copyright (c) 2026 Yu-Han Tseng
//   署名：Yu-Han Tseng and Bo-Nian Chen (2026), Chinese Chess Practical Dataset (CCPD)
//   https://github.com/Yvonne761/Chinese-Chess-Practical-Dataset （commit {commit}）
//   授權：CC BY 4.0 https://creativecommons.org/licenses/by/4.0/
//   本站的修改：只保留局面、限制手數、主題、難度與出處；主題、難度轉為繁體；依手數與難度重新排序。
//
// 必勝解法（lines）：xiangqi-coach 從 CCPD 截取局面後，以引擎窮舉重建（ccpd-puzzles.json，版本 {version}）
//   https://github.com/Amadeus-ddc/xiangqi-coach
//   Copyright (c) 2026 Amadeus and Xiangqi Coach contributors
//   Copyright (c) 2026 XiangqiNotebook Contributors
//   授權：MIT；授權全文見同資料夾的 README.md
//
// fen：棋子擺法（大寫紅方）；first：先走的一方；moves：玩家幾手內取勝
// lines：所有必勝變化，每條是以空格分開的 ICCS 著法（a–i 為紅方視角由左到右，0–9 由紅方底線往上），
//        玩家與對方輪流；source：CCPD 內的檔案路徑#截取的手數
import type {{ EndgamePuzzle }} from './endgame.interface';

export const ENDGAME_PUZZLES: readonly EndgamePuzzle[] = '''


def build_header(commit: str, version: str) -> str:
    return HEADER.format(commit=commit, version=version)


def convert(data: dict) -> list:
    puzzles = sorted(data['puzzles'], key=lambda p: (p['maxPlayerMoves'], p['rating'], p['id']))
    rows = []
    for p in puzzles:
        fen, side = p['fen'].split()
        assert side in ('r', 'b') and p['goal'] == 'mate', p['id']
        rows.append({
            'id': p['id'],
            'theme': THEME[p['theme']],
            'level': LEVEL[p['difficulty']],
            'fen': fen,
            'first': 'red' if side == 'r' else 'black',
            'moves': p['maxPlayerMoves'],
            'lines': [' '.join(line) for line in p['solutions']],
            'source': p['source']['path'] + '#' + str(p['source']['sourcePly']),
        })
    return rows


def main(src: str, out: str) -> None:
    with open(src, encoding='utf-8') as f:
        data = json.load(f)
    rows = convert(data)
    with open(out, 'w', encoding='utf-8') as f:
        f.write(build_header(data['commit'], data['version']) + json.dumps(rows, ensure_ascii=False, indent=1) + ';\n')
    print(len(rows), [r['moves'] for r in rows].count(1), sum(len(r['lines']) for r in rows))


if __name__ == '__main__':
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    main(sys.argv[1], sys.argv[2])
