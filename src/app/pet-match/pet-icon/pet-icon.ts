import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import {
  MIRROR_TRANSFORM,
  PET_SHAPES,
  PET_STROKE,
  PET_STROKE_WIDTH,
  PetName,
} from './pet-icon-data';

/** 連連看寵物圖示：由 pet-icon-data.ts 的圖形資料繪製 */
@Component({
  selector: 'app-pet-icon',
  template: `
    <svg viewBox="0 0 24 24" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true" focusable="false">
      @for (shape of shapes(); track $index) {
        <path
          [attr.d]="shape.d"
          [attr.fill]="shape.fill"
          [attr.stroke]="shape.stroke === false ? 'none' : stroke"
          [attr.stroke-width]="strokeWidth"
        />
        @if (shape.mirror) {
          <path
            [attr.d]="shape.d"
            [attr.fill]="shape.fill"
            [attr.stroke]="shape.stroke === false ? 'none' : stroke"
            [attr.stroke-width]="strokeWidth"
            [attr.transform]="mirror"
          />
        }
      }
    </svg>
  `,
  host: { class: 'inline-block size-[1em] shrink-0 align-middle' },
  styles: ':host svg { display: block; width: 100%; height: 100%; overflow: visible; }',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PetIcon {
  readonly name = input.required<PetName>();

  protected readonly shapes = computed(() => PET_SHAPES[this.name()]);
  protected readonly stroke = PET_STROKE;
  protected readonly strokeWidth = PET_STROKE_WIDTH;
  protected readonly mirror = MIRROR_TRANSFORM;
}
