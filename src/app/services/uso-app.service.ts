import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { FirebaseService, DatosUsuarioFirebase } from './firebase.service';

export interface RecordatorioTareaActivo {
  id: string;
  titulo: string;
  materia: string;
  horaProgramada: string;
}

@Injectable({
  providedIn: 'root'
})
export class UsoAppService {
  segundosRestantes$ = new BehaviorSubject<number>(30 * 60);
  pantallaBloqueada$ = new BehaviorSubject<boolean>(false);
  recordatorioTarea$ = new BehaviorSubject<RecordatorioTareaActivo | null>(null);
  rachaActual$ = new BehaviorSubject<number>(0);

  private intervaloGlobal: any = null;
  private segundosUsoHoy: number = 0;
  private rachaAcreditadaHoy: boolean = false;
  private tareasYaNotificadas = new Set<string>();
  private ultimoTickMs: number = Date.now();
  private contadorGuardadoFirebase: number = 0;

  private readonly SEGUNDOS_MINIMOS_RACHA = 120;

  constructor(private firebaseService: FirebaseService) {}

  async iniciarMonitoreoGlobal(): Promise<void> {
    const datos = await this.firebaseService.obtenerDatosUsuario();
    const hoy = this.firebaseService.obtenerFechaHoyISO();

    if (datos) {
      const limiteMin = Number(datos.minutosLimitePantalla || 30);
      const segundosGuardados =
        datos.fechaTiempoRestante === hoy && typeof datos.tiempoRestanteSegundos === 'number'
          ? Math.max(0, datos.tiempoRestanteSegundos)
          : limiteMin * 60;

      this.segundosRestantes$.next(segundosGuardados);
      this.pantallaBloqueada$.next(segundosGuardados === 0);
      this.rachaActual$.next(Number(datos.racha ?? 0));
      this.rachaAcreditadaHoy = datos.ultimaFechaActividad === hoy;

      const limiteTotalSeg = limiteMin * 60;
      this.segundosUsoHoy = Math.max(0, limiteTotalSeg - segundosGuardados);
    }

    if (this.intervaloGlobal) clearInterval(this.intervaloGlobal);
    this.ultimoTickMs = Date.now();

    this.intervaloGlobal = setInterval(() => {
      this.procesarTickTiempo();
    }, 1000);
  }

  private async procesarTickTiempo(): Promise<void> {
    const ahora = Date.now();
    const deltaSeg = Math.max(1, Math.round((ahora - this.ultimoTickMs) / 1000));
    this.ultimoTickMs = ahora;

    if (document.hidden) return;

    this.verificarHoraDeTareas();

    if (!this.pantallaBloqueada$.value) {
      const actual = this.segundosRestantes$.value;
      const nuevoRestante = Math.max(0, actual - deltaSeg);
      this.segundosRestantes$.next(nuevoRestante);
      this.segundosUsoHoy += deltaSeg;

      if (!this.rachaAcreditadaHoy && this.segundosUsoHoy >= this.SEGUNDOS_MINIMOS_RACHA) {
        this.rachaAcreditadaHoy = true;
        await this.acreditarRachaPorUsoActivo();
      }

      if (nuevoRestante === 0) {
        this.pantallaBloqueada$.next(true);
        this.reproducirAlertaSuave();
        await this.firebaseService.actualizarDatosUsuario({
          tiempoRestanteSegundos: 0,
          fechaTiempoRestante: this.firebaseService.obtenerFechaHoyISO()
        });
        return;
      }

      this.contadorGuardadoFirebase += deltaSeg;
      if (this.contadorGuardadoFirebase >= 15) {
        this.contadorGuardadoFirebase = 0;
        await this.firebaseService.actualizarDatosUsuario({
          tiempoRestanteSegundos: nuevoRestante,
          fechaTiempoRestante: this.firebaseService.obtenerFechaHoyISO()
        });
      }
    }
  }

  private async acreditarRachaPorUsoActivo(): Promise<void> {
    const datos = await this.firebaseService.obtenerDatosUsuario();
    if (!datos) return;

    const hoy = this.firebaseService.obtenerFechaHoyISO();
    if (datos.ultimaFechaActividad === hoy) return;

    const nuevaRacha = Number(datos.racha ?? 0) + 1;
    this.rachaActual$.next(nuevaRacha);

    await this.firebaseService.actualizarDatosUsuario({
      racha: nuevaRacha,
      rachaDias: nuevaRacha,
      ultimaFechaActividad: hoy,
      ultimaFechaConexion: hoy
    });
  }

  private verificarHoraDeTareas(): void {
    const localRaw = localStorage.getItem('usuario_apilando');
    if (!localRaw) return;

    try {
      const datos: DatosUsuarioFirebase = JSON.parse(localRaw);
      const tareas = Array.isArray(datos.tareasDiaLista) ? datos.tareasDiaLista : [];
      if (tareas.length === 0) return;

      const ahora = new Date();
      const hoyISO = this.firebaseService.obtenerFechaHoyISO();
      const hh = String(ahora.getHours()).padStart(2, '0');
      const mm = String(ahora.getMinutes()).padStart(2, '0');
      const horaActual = `${hh}:${mm}`;

      for (const t of tareas) {
        if (t.completada) continue;
        const fechaTarea = t.fechaProgramada || hoyISO;
        const claveUnica = `${t.id}_${fechaTarea}_${t.horaProgramada}`;

        if (
          fechaTarea === hoyISO &&
          t.horaProgramada === horaActual &&
          !this.tareasYaNotificadas.has(claveUnica)
        ) {
          this.tareasYaNotificadas.add(claveUnica);
          this.recordatorioTarea$.next({
            id: t.id,
            titulo: t.titulo,
            materia: t.materia || 'Actividad',
            horaProgramada: t.horaProgramada
          });
          this.reproducirAlertaSuave();
          break;
        }
      }
    } catch {}
  }

  cerrarRecordatorioTarea(): void {
    this.recordatorioTarea$.next(null);
  }

  async actualizarLimiteDesdePadres(minutos: number): Promise<void> {
    const segs = Math.max(1, minutos) * 60;
    this.segundosRestantes$.next(segs);
    this.pantallaBloqueada$.next(false);
    this.ultimoTickMs = Date.now();
    await this.firebaseService.actualizarDatosUsuario({
      minutosLimitePantalla: minutos,
      tiempoRestanteSegundos: segs,
      fechaTiempoRestante: this.firebaseService.obtenerFechaHoyISO()
    });
  }

  reproducirAlertaSuave(): void {
    try {
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(587.33, ctx.currentTime);
      osc.frequency.setValueAtTime(880, ctx.currentTime + 0.18);
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.4);
    } catch {}
  }

  detenerMonitoreo(): void {
    if (this.intervaloGlobal) {
      clearInterval(this.intervaloGlobal);
      this.intervaloGlobal = null;
    }
  }
}