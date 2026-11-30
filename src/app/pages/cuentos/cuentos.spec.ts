import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Cuentos } from './cuentos';

describe('Cuentos', () => {
  let component: Cuentos;
  let fixture: ComponentFixture<Cuentos>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Cuentos],
    }).compileComponents();

    fixture = TestBed.createComponent(Cuentos);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});