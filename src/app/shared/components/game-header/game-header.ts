import { ChangeDetectionStrategy, Component, input, signal } from '@angular/core';

import { RouterLink } from '@angular/router';
import { Modal } from '../modal/modal.component';
import { Icon } from '../icon/icon';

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

  // 遊戲規則彈窗控制
  protected isGameRulesModalOpen = signal(false);

  // 打開遊戲規則彈窗
  openGameRulesModal(): void {
    this.isGameRulesModalOpen.set(true);
  }

  // 關閉遊戲規則彈窗
  closeGameRulesModal(): void {
    this.isGameRulesModalOpen.set(false);
  }
}
