import { ChangeDetectionStrategy, Component } from '@angular/core';
import { Icon } from '../icon/icon';
import { SPONSOR_LINK } from './sponsor-link';

/** 隨喜贊助卡片：只放在首頁的遊戲列表與留言之間；標題列另有一顆贊助鈕（GameHeader，首頁與遊戲頁都有） */
@Component({
  selector: 'app-sponsor',
  standalone: true,
  imports: [Icon],
  templateUrl: './sponsor.html',
  styleUrl: './sponsor.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Sponsor {
  protected readonly link = SPONSOR_LINK;
}
