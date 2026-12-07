import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterOutlet, Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { doc, onSnapshot, Unsubscribe } from 'firebase/firestore';
import { onAuthStateChanged, Unsubscribe as AuthUnsubscribe } from 'firebase/auth';
import { auth, db } from './firebase';
import { UsoAppService, RecordatorioTareaActivo } from './services/uso-app.service';

type TemaPastel = 'rosa' | 'cielo' | 'menta' | 'lavanda';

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
  private intervaloTema: any = null;

  constructor(
    public usoApp: UsoAppService,
    private router: Router
  ) {}

  ngOnInit(): void {
    // 1. Aplicar inmediatamente el tema guardado
    this.sincronizarTemaDesdeLocal();

    // 2. Vigilar cambios locales de tema al instante en cualquier pantalla
    this.intervaloTema = setInterval(() => {
      this.sincronizarTemaDesdeLocal();
    }, 400);

    // 3. Escuchar cambios en tiempo real desde Firestore cuando haya sesión activa
    this.unsubAuth = onAuthStateChanged(auth, (user) => {
      if (this.unsubFirestore) {
        this.unsubFirestore();
        this.unsubFirestore = null;
      }
      if (user?.uid) {
        this.unsubFirestore = onSnapshot(doc(db, `usuarios/${user.uid}`), (snap) => {
          if (snap.exists()) {
            const data = snap.data() as any;
            if (data?.temaPastel) {
              this.aplicarTemaGlobal(data.temaPastel);
            }
          }
        });
      }
    });

    // 4. Monitoreo de tiempo de pantalla y recordatorios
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
    if (this.intervaloTema) clearInterval(this.intervaloTema);
    this.usoApp.detenerMonitoreo();
  }

  private sincronizarTemaDesdeLocal(): void {
    let tema: string | null = localStorage.getItem('apilando_tema_pastel');
    if (!tema) {
      const raw = localStorage.getItem('usuario_apilando');
      if (raw) {
        try {
          tema = JSON.parse(raw)?.temaPastel || null;
        } catch {}
      }
    }
    this.aplicarTemaGlobal((tema as TemaPastel) || 'menta');
  }

  private aplicarTemaGlobal(tema: string): void {
    const temaValido: TemaPastel = ['rosa', 'cielo', 'menta', 'lavanda'].includes(tema)
      ? (tema as TemaPastel)
      : 'menta';
    if (document.body.getAttribute('data-tema') !== temaValido) {
      localStorage.setItem('apilando_tema_pastel', temaValido);
      document.body.setAttribute('data-tema', temaValido);
      document.documentElement.setAttribute('data-tema', temaValido);
    }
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
