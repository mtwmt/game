import { ChangeDetectionStrategy, Component, input, output, signal } from '@angular/core';

import { RouterLink } from '@angular/router';
import { Modal } from '../modal/modal.component';
import { Icon } from '../icon/icon';
import { SPONSOR_LINK } from '../sponsor/sponsor-link';

export interface GameRule {
  title: string;
  rules: string[];
}

@Component({
  selector: 'app-game-header',
  standalone: true,
  imports: [RouterLink, Modal, Icon],
  templateUrl: './game-header.html',
  styleUrl: './game-header.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GameHeader {
  title = input<string>('');
  gameRules = input<GameRule | null>(null);
  /** 首頁本身不顯示「首頁」按鈕 */
  showHome = input(true);
  /** GitHub Star 只放首頁（傳 true）；遊戲頁不顯示，2026-12-07 使用者決定 */
  showStar = input(false);
  /** 贊助鈕（每頁都有）：連結、看得到的字都和首頁的贊助區共用同一份 */
  protected readonly sponsor = SPONSOR_LINK;

  /** 規則彈窗開（true）、關（false）時送出；遊戲用它在看規則時暫停 */
  rulesOpenChange = output<boolean>();

  // 遊戲規則彈窗控制
  protected isGameRulesModalOpen = signal(false);

  // 打開遊戲規則彈窗
  openGameRulesModal(): void {
    this.setRulesOpen(true);
  }

  // 關閉遊戲規則彈窗
  closeGameRulesModal(): void {
    this.setRulesOpen(false);
  }

  /** 狀態真的改變才送出，重複開、關不會多送 */
  private setRulesOpen(open: boolean): void {
    if (this.isGameRulesModalOpen() === open) return;
    this.isGameRulesModalOpen.set(open);
    this.rulesOpenChange.emit(open);
  }
}
