import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterOutlet, Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { Unsubscribe } from 'firebase/firestore';
import { onAuthStateChanged, Unsubscribe as AuthUnsubscribe } from 'firebase/auth';
import { auth } from './firebase';
import { UsoAppService, RecordatorioTareaActivo } from './services/uso-app.service';
import { FirebaseService, TemaPastel } from './services/firebase.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterOutlet],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class AppComponent implements OnInit, OnDestroy {
  pantallaBloqueada: boolean = false;
  recordatorioActual: RecordatorioTareaActivo | null = null;
  numA: number = 28;
  numB: number = 17;
  respuestaTutor: number | null = null;
  errorTutor: string = '';

  private subs: Subscription[] = [];
  private unsubFirestore: Unsubscribe | null = null;
  private unsubAuth: AuthUnsubscribe | null = null;

  constructor(
    public usoApp: UsoAppService,
    private firebaseService: FirebaseService,
    private router: Router
  ) {}

  ngOnInit(): void {
    // 1. Aplicar de inmediato el último tema guardado para evitar parpadeos al navegar
    this.aplicarTemaGlobal(this.firebaseService.obtenerTemaActual());

    // 2. Escuchar cualquier cambio de tema emitido desde el Panel o desde Firebase
    this.subs.push(
      this.firebaseService.temaPastel$.subscribe((tema: TemaPastel) => {
        this.aplicarTemaGlobal(tema);
      })
    );

    // 3. Mantener sincronizado el listener de Firestore cuando el usuario inicia o recarga sesión
    this.unsubAuth = onAuthStateChanged(auth, (user) => {
      if (this.unsubFirestore) {
        this.unsubFirestore();
        this.unsubFirestore = null;
      }
      if (user?.uid) {
        this.unsubFirestore = this.firebaseService.escucharDatosUsuario((datos) => {
          if (datos.temaPastel) {
            this.aplicarTemaGlobal(datos.temaPastel);
          }
        }, user.uid);
      }
    });

    // 4. Monitoreo de tiempo de pantalla y recordatorios de tareas
    this.usoApp.iniciarMonitoreoGlobal();
    this.subs.push(
      this.usoApp.pantallaBloqueada$.subscribe((bloqueada: boolean) => {
        if (bloqueada && !this.pantallaBloqueada) {
          this.generarOperacionTutor();
        }
        this.pantallaBloqueada = bloqueada;
      }),
      this.usoApp.recordatorioTarea$.subscribe((rec: RecordatorioTareaActivo | null) => {
        this.recordatorioActual = rec;
      })
    );
  }

  ngOnDestroy(): void {
    this.subs.forEach((s) => s.unsubscribe());
    if (this.unsubFirestore) this.unsubFirestore();
    if (this.unsubAuth) this.unsubAuth();
    this.usoApp.detenerMonitoreo();
  }

  private aplicarTemaGlobal(tema: TemaPastel): void {
    const temaValido: TemaPastel = ['rosa', 'cielo', 'menta', 'lavanda'].includes(tema)
      ? tema
      : 'menta';
    localStorage.setItem('apilando_tema_pastel', temaValido);
    document.body.setAttribute('data-tema', temaValido);
    document.documentElement.setAttribute('data-tema', temaValido);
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
