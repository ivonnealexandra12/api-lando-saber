import { Component, OnInit, OnDestroy, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterOutlet, Router } from '@angular/router';
import { UsoAppService, RecordatorioTareaActivo } from './services/uso-app.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterOutlet],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class AppComponent implements OnInit, OnDestroy {
  private usoApp = inject(UsoAppService);
  private router = inject(Router);

  pantallaBloqueada: boolean = false;
  recordatorioActual: RecordatorioTareaActivo | null = null;

  numA: number = 28;
  numB: number = 17;
  respuestaTutor: number | null = null;
  errorTutor: string = '';

  ngOnInit(): void {
    this.usoApp.iniciarMonitoreoGlobal();

    this.usoApp.pantallaBloqueada$.subscribe((bloqueada: boolean) => {
      if (bloqueada && !this.pantallaBloqueada) {
        this.generarOperacionTutor();
      }
      this.pantallaBloqueada = bloqueada;
    });

    this.usoApp.recordatorioTarea$.subscribe((rec: RecordatorioTareaActivo | null) => {
      this.recordatorioActual = rec;
    });
  }

  ngOnDestroy(): void {
    this.usoApp.detenerMonitoreo();
  }

  private generarOperacionTutor(): void {
    this.numA = Math.floor(Math.random() * 35) + 15;
    this.numB = Math.floor(Math.random() * 30) + 12;
    this.respuestaTutor = null;
    this.errorTutor = '';
  }

  async desbloquearTiempoExtra(): Promise<void> {
    if (Number(this.respuestaTutor) === this.numA + this.numB) {
      await this.usoApp.actualizarLimiteDesdePadres(15);
      this.errorTutor = '';
    } else {
      this.errorTutor = 'Resultado incorrecto. Pide ayuda a un adulto.';
    }
  }

  irATareaRecordada(): void {
    const rec = this.recordatorioActual;
    this.usoApp.cerrarRecordatorioTarea();
    if (!rec) return;

    const mat = rec.materia.toLowerCase();
    if (mat.includes('matemática')) this.router.navigate(['/matematicas']);
    else if (mat.includes('lectura') || mat.includes('cuento')) this.router.navigate(['/cuentos']);
    else if (mat.includes('ambiente')) this.router.navigate(['/ambiente']);
    else if (mat.includes('ortografía') || mat.includes('escritura')) this.router.navigate(['/escritura']);
    else if (mat.includes('evaluaci')) this.router.navigate(['/tutor-ia']);
    else this.router.navigate(['/panel']);
  }

  posponerRecordatorio(): void {
    this.usoApp.cerrarRecordatorioTarea();
  }
}

export { AppComponent as App };