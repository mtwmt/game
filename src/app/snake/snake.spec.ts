import { ComponentFixture, TestBed } from '@angular/core/testing';

import { provideRouter } from '@angular/router';
import { Snake } from './snake';

describe('Snake', () => {
  let component: Snake;
  let fixture: ComponentFixture<Snake>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Snake],
      providers: [provideRouter([])],
    })
    .compileComponents();

    fixture = TestBed.createComponent(Snake);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
