import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Escritura } from './escritura';

describe('Escritura', () => {
  let component: Escritura;
  let fixture: ComponentFixture<Escritura>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Escritura],
    }).compileComponents();

    fixture = TestBed.createComponent(Escritura);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
