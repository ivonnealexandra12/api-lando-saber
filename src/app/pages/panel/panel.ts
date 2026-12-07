import { Component, OnInit, OnDestroy, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Unsubscribe } from 'firebase/firestore';
import { Subscription } from 'rxjs';
import { FirebaseService } from '../../services/firebase.service';
import { UsoAppService } from '../../services/uso-app.service';

export type TipoArticuloTienda = 'accesorio' | 'mascota' | 'premium';

export interface ArticuloTienda {
  id: string;
  nombre: string;
  tipo: TipoArticuloTienda;
  imagenUrl: string;
  precio: number;
  comprado: boolean;
}

export interface ArticuloColocado {
  id: string;
  nombre: string;
  imagenUrl: string;
  xPercent: number;
  yPercent: number;
  tamanoPx: number;
  esPrueba?: boolean;
}

export interface TareaPanel {
  id: string;
  titulo: string;
  materia: string;
  icono: string;
  puntos: number;
  importancia: 'Alta' | 'Media' | 'Baja';
  fechaProgramada: string;
  horaProgramada: string;
  esPersonalizada: boolean;
  completada: boolean;
}

export interface InsigniaRacha {
  id: string;
  icono: string;
  nombre: string;
  diasRequeridos: number;
  puntosRequeridos?: number;
  descripcion: string;
}

export interface TipFamiliar {
  emoji: string;
  titulo: string;
  duracion: string;
  descripcion: string;
}

@Component({
  selector: 'app-panel',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './panel.html',
  styleUrl: './panel.css'
})
export class Panel implements OnInit, OnDestroy {
  private router = inject(Router);
  private firebaseService = inject(FirebaseService);
  private usoApp = inject(UsoAppService);
  private cdr = inject(ChangeDetectorRef);

  private unsubRealtime: Unsubscribe | null = null;
  private subs: Subscription[] = [];
  private renovandoTareas: boolean = false;
  private guardandoEstado: boolean = false;

  articuloArrastrandoMovil: ArticuloColocado | null = null;
  private contenedorVestidorRef: HTMLElement | null = null;

  iniciarArrastreTactil(event: PointerEvent, col: ArticuloColocado): void {
    event.stopPropagation();
    event.preventDefault();
    this.articuloArrastrandoMovil = col;
    const elemento = event.currentTarget as HTMLElement;
    this.contenedorVestidorRef = elemento.parentElement;
    elemento.setPointerCapture(event.pointerId);
  }

  moverArrastreTactil(event: PointerEvent): void {
    if (!this.articuloArrastrandoMovil || !this.contenedorVestidorRef) return;
    const rect = this.contenedorVestidorRef.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 100;
    const y = ((event.clientY - rect.top) / rect.height) * 100;
    this.articuloArrastrandoMovil.xPercent = Math.round(Math.min(92, Math.max(8, x)));
    this.articuloArrastrandoMovil.yPercent = Math.round(Math.min(92, Math.max(8, y)));
  }

  async soltarArrastreTactil(event: PointerEvent): Promise<void> {
    if (!this.articuloArrastrandoMovil) return;
    const elemento = event.currentTarget as HTMLElement;
    if (elemento.hasPointerCapture(event.pointerId)) {
      elemento.releasePointerCapture(event.pointerId);
    }
    this.articuloArrastrandoMovil = null;
    this.contenedorVestidorRef = null;
    this.reproducirSonido();
    await this.guardarTodoEnFirebase();
  }

  // Perfil del estudiante
  nombreUsuario: string = 'Estudiante';
  edadNino: number = 7;
  edadesDisponibles: number[] = [6, 7, 8, 9, 10, 11, 12];
  puntos: number = 0;
  diasRacha: number = 0;

  // Protector de Racha
  protectoresRacha: number = 0;
  actividadesParaProtector: number = 0;
  mensajeRacha: string = '';

  // Avatares (11 opciones en /public)
  avataresDisponibles: { id: string; nombre: string; imagenUrl: string }[] = Array.from(
    { length: 11 },
    (_, i) => ({
      id: `av_${i + 1}`,
      nombre: `Avatar ${i + 1}`,
      imagenUrl: `avatar ${i + 1}.png`
    })
  );
  avatarSeleccionado: string = 'avatar 1.png';

  // Catálogo Tiendita: 20 Accesorios (1.png..20.png) + 30 Mascotas + 16 Accesorios Premium
  catalogoTienda: ArticuloTienda[] = [
    ...Array.from({ length: 20 }, (_, i) => ({
      id: `acc_${i + 1}`,
      nombre: `Accesorio ${i + 1}`,
      tipo: 'accesorio' as const,
      imagenUrl: `${i + 1}.png`,
      precio: 100 + i * 25,
      comprado: false
    })),
    ...Array.from({ length: 30 }, (_, i) => ({
      id: `masc_${i + 1}`,
      nombre: `Mascota ${i + 1}`,
      tipo: 'mascota' as const,
      imagenUrl: `mascota ${i + 1}.png`,
      precio: 180 + i * 30,
      comprado: false
    })),
    ...Array.from({ length: 16 }, (_, i) => ({
      id: `prem_${i + 1}`,
      nombre: `Accesorio Premium ${i + 1}`,
      tipo: 'premium' as const,
      imagenUrl: `accesorio premium ${i + 1}.png`,
      precio: 400 + i * 50,
      comprado: false
    }))
  ];

  articulosColocados: ArticuloColocado[] = [];
  articuloSiendoArrastrado: {
    imagenUrl: string;
    nombre: string;
    id: string;
    esNuevoDesdeLista: boolean;
  } | null = null;

  modalPersonalizarAbierto: boolean = false;
  modalTienditaAbierto: boolean = false;
  tabTiendaActiva: TipoArticuloTienda = 'accesorio';
  mensajeTienda: string = '';
  tipoMensajeTienda: 'exito' | 'error' = 'exito';

  modalConfigAbierto: boolean = false;
  modalPrivacidadAbierto: boolean = false;
  temaPastel: 'rosa' | 'cielo' | 'menta' | 'lavanda' = 'menta';
  sonidoActivo: boolean = false;
  modalInsigniasAbierto: boolean = false;

  private audioMusicaFondo: HTMLAudioElement | null = null;
  private synthInterval: any = null;
  private audioCtxMusica: AudioContext | null = null;
  private manejadorVisibilidad = () => this.gestionarVisibilidadAudio();

  insigniasRacha: InsigniaRacha[] = [
    { id: 'r1', icono: '✨', nombre: 'Chispa Inicial', diasRequeridos: 1, descripcion: '¡Comenzaste tu aventura con 1 día de racha!' },
    { id: 'r2', icono: '⭐', nombre: 'Doble Estrella', diasRequeridos: 2, descripcion: 'Mantén tu estudio activo 2 días seguidos.' },
    { id: 'r3', icono: '🔥', nombre: 'Llama Constante', diasRequeridos: 3, descripcion: '3 días seguidos practicando y desbloquea Retos Premium.' },
    { id: 'r4', icono: '🧭', nombre: 'Explorador Imparable', diasRequeridos: 5, descripcion: '5 días consecutivos completando retos.' },
    { id: 'r5', icono: '👑', nombre: 'Corona Semanal', diasRequeridos: 7, descripcion: '¡Una semana entera de 7 días sin fallar!' },
    { id: 'r6', icono: '💡', nombre: 'Mente Brillante', diasRequeridos: 10, descripcion: '10 días seguidos aprendiendo cada día.' },
    { id: 'r7', icono: '🛡️', nombre: 'Guardián Legendario', diasRequeridos: 14, descripcion: '2 semanas completas de disciplina y juego.' },
    { id: 'r8', icono: '🏆', nombre: 'Campeón Supremo', diasRequeridos: 30, descripcion: '¡30 días de racha extraordinaria!' }
  ];

  // Padres y Tutores + Temporizador sincronizado con UsoAppService
  modalPadresAbierto: boolean = false;
  padresVerificado: boolean = false;
  numA: number = 45;
  numB: number = 24;
  respuestaVerificacionInput: number | null = null;
  errorVerificacion: string = '';

  minutosLimitePantalla: number = 30;
  segundosRestantes: number = 30 * 60;
  pantallaBloqueadaPorTiempo: boolean = false;
  respuestaDesbloqueoTiempo: number | null = null;
  errorDesbloqueoTiempo: string = '';
  metaFamiliarSemana: string = 'Completar 1 examen diario antes de jugar.';
  mensajeGuardadoPadres: string = '';

  progresoMaterias = {
    matematicas: 0,
    lectura: 0,
    ambiente: 0,
    ortografia: 0
  };

  porcentajesAlumno = {
    matematicas: 0,
    lectura: 0,
    ambiente: 0,
    ortografia: 0
  };

  bancoTipsFamilia: TipFamiliar[] = [
    { emoji: '🎲', titulo: 'Juego de Mesa en Familia', duracion: '30 min', descripcion: 'Jueguen basta, dominó o cartas para practicar cálculo mental sin pantallas.' },
    { emoji: '🧪', titulo: 'Experimento Agua y Aceite', duracion: '20 min', descripcion: 'Observen densidades en un vaso transparente y anoten qué ocurre.' },
    { emoji: '✉️', titulo: 'Carta Secreta sin Faltas', duracion: '15 min', descripcion: 'Escríbanse notas ocultas cuidando acentos y mayúsculas para buscarlas.' },
    { emoji: '🌱', titulo: 'Riego y Bitácora de Plantas', duracion: '15 min', descripcion: 'Cuiden una planta de casa y anoten en una libreta cuánto crece cada semana.' },
    { emoji: '🛒', titulo: 'El Súper en Casa', duracion: '20 min', descripcion: 'Etiqueten productos con precios y practiquen sumas, restas y cambio.' },
    { emoji: '🎭', titulo: 'Lectura Dramatizada', duracion: '25 min', descripcion: 'Lean un cuento turnándose las voces de cada personaje.' },
    { emoji: '♻️', titulo: 'Detective del Reciclaje', duracion: '15 min', descripcion: 'Clasifiquen juntos los envases limpios de la cocina.' },
    { emoji: '🧩', titulo: 'Rompecabezas Cronometrado', duracion: '20 min', descripcion: 'Armen juntos un rompecabezas trabajando en equipo.' },
    { emoji: '🎨', titulo: 'Museo en la Sala', duracion: '30 min', descripcion: 'Dibujen su animal favorito y expliquen dónde vive y qué come.' },
    { emoji: '💛', titulo: 'Círculo de Gratitud', duracion: '10 min', descripcion: 'Compartan antes de dormir 3 cosas buenas que aprendieron hoy.' }
  ];
  indiceInicioTips: number = 0;

  ordenTareas: 'importancia' | 'fecha' | 'puntos' = 'importancia';
  mostrarFormularioNuevaTarea: boolean = false;
  nuevaTareaTitulo: string = '';
  nuevaTareaMateria: string = 'Mi Meta Personal';
  nuevaTareaImportancia: 'Alta' | 'Media' | 'Baja' = 'Alta';
  nuevaTareaFecha: string = this.firebaseService.obtenerFechaHoyISO();
  nuevaTareaHora: string = '16:00';
  rondaTareasNumero: number = 0;

  private bancoMisionesRotativas = [
    [
      { id: 't1', titulo: 'Leer una historia y responder su quiz', materia: 'Lectura', icono: '📖', importancia: 'Alta' as const, horaProgramada: '15:00' },
      { id: 't2', titulo: 'Practicar una tabla de multiplicar en Matemáticas', materia: 'Matemáticas', icono: '🔢', importancia: 'Alta' as const, horaProgramada: '16:30' },
      { id: 't3', titulo: 'Completar un reto de Medio Ambiente', materia: 'Medio Ambiente', icono: '🌍', importancia: 'Media' as const, horaProgramada: '11:00' },
      { id: 't4', titulo: 'Resolver un juego de Ortografía y Escritura', materia: 'Ortografía y Escritura', icono: '✍️', importancia: 'Media' as const, horaProgramada: '17:00' },
      { id: 't5', titulo: 'Realizar una evaluación diagnóstica', materia: 'Evaluaciones', icono: '📝', importancia: 'Baja' as const, horaProgramada: '10:00' }
    ],
    [
      { id: 't6', titulo: 'Dominar la Tabla del 3 o del 4 en Matemáticas', materia: 'Matemáticas', icono: '✖️', importancia: 'Alta' as const, horaProgramada: '15:30' },
      { id: 't7', titulo: 'Descubrir una fábula o leyenda nueva en Lectura', materia: 'Lectura', icono: '🦊', importancia: 'Alta' as const, horaProgramada: '16:00' },
      { id: 't8', titulo: 'Practicar acentos y palabras con B/V', materia: 'Ortografía y Escritura', icono: '🔤', importancia: 'Media' as const, horaProgramada: '17:30' },
      { id: 't9', titulo: 'Explorar una manualidad ecológica en Ambiente', materia: 'Medio Ambiente', icono: '♻️', importancia: 'Media' as const, horaProgramada: '12:00' },
      { id: 't10', titulo: 'Superar un nuevo examen en Evaluaciones', materia: 'Evaluaciones', icono: '🎯', importancia: 'Baja' as const, horaProgramada: '18:00' }
    ],
    [
      { id: 't11', titulo: 'Aceptar el Reto Supremo de Tablas (2 al 10)', materia: 'Matemáticas', icono: '🚀', importancia: 'Alta' as const, horaProgramada: '15:00' },
      { id: 't12', titulo: 'Completar 15 ejercicios de un tema de Matemáticas', materia: 'Matemáticas', icono: '🧮', importancia: 'Alta' as const, horaProgramada: '16:15' },
      { id: 't13', titulo: 'Leer un poema y completar su actividad', materia: 'Lectura', icono: '📜', importancia: 'Media' as const, horaProgramada: '17:00' },
      { id: 't14', titulo: 'Completar 2 juegos seguidos de Ortografía', materia: 'Ortografía y Escritura', icono: '🖊️', importancia: 'Media' as const, horaProgramada: '18:00' },
      { id: 't15', titulo: 'Cuidar el planeta en Medio Ambiente', materia: 'Medio Ambiente', icono: '🌱', importancia: 'Baja' as const, horaProgramada: '11:30' }
    ]
  ];

  tareas: TareaPanel[] = this.generarListaTareasDia(0);

  private generarListaTareasDia(indiceRonda: number): TareaPanel[] {
    const hoy = this.firebaseService.obtenerFechaHoyISO();
    const grupo = this.bancoMisionesRotativas[indiceRonda % this.bancoMisionesRotativas.length];
    const sufijoRonda = indiceRonda > 0 ? `_r${indiceRonda}` : '';

    return grupo.map((m) => ({
      ...m,
      id: `${m.id}${sufijoRonda}`,
      puntos: 10,
      fechaProgramada: hoy,
      esPersonalizada: false,
      completada: false
    }));
  }

  get actividadesPremiumDesbloqueadas(): boolean {
    return (
      this.diasRacha >= 3 ||
      this.puntos >= 150 ||
      this.articulosDesbloqueados.some((a) => a.tipo === 'premium')
    );
  }

  async ngOnInit(): Promise<void> {
    this.pantallaBloqueadaPorTiempo = false;

    this.subs.push(
      this.firebaseService.puntos$.subscribe((pts) => {
        if (!this.guardandoEstado && typeof pts === 'number') {
          this.puntos = pts;
          this.cdr.detectChanges();
        }
      }),
      this.firebaseService.racha$.subscribe((racha) => {
        this.diasRacha = racha;
        this.cdr.detectChanges();
      }),
      this.usoApp.segundosRestantes$.subscribe((segs) => {
        this.segundosRestantes = segs;
        this.cdr.detectChanges();
      })
    );

    await this.cargarYSincronizarFirebase();

    this.unsubRealtime = this.firebaseService.escucharDatosUsuario((datosFb) => {
      if (this.guardandoEstado) return;
      this.aplicarDatosDesdeFirebase(datosFb);
      this.verificarYRenovarSiTodasCompletadas();
      this.cdr.detectChanges();
    });

    this.inicializarMusicaPublic();
    document.addEventListener('visibilitychange', this.manejadorVisibilidad);
  }

  ngOnDestroy(): void {
    this.subs.forEach((s) => s.unsubscribe());
    if (this.unsubRealtime) {
      this.unsubRealtime();
    }
    document.removeEventListener('visibilitychange', this.manejadorVisibilidad);
    this.detenerTodoAudio();
  }

  private aplicarDatosDesdeFirebase(datosFb: any): void {
    if (!datosFb) return;

    this.nombreUsuario = datosFb.nombre || 'Estudiante';
    this.edadNino = Number(datosFb.edad ?? 7);
    this.puntos = Number(datosFb.puntos ?? 0);
    this.protectoresRacha = Number(datosFb.protectoresRacha ?? 0);
    this.actividadesParaProtector = Number(datosFb.actividadesCompletadasCount ?? 0);
    this.diasRacha = Number(datosFb.racha ?? datosFb.rachaDias ?? this.diasRacha);

    if (typeof datosFb.rondaTareasNumero === 'number') {
      this.rondaTareasNumero = datosFb.rondaTareasNumero;
    }

    if (datosFb.avatarSeleccionado) {
      this.avatarSeleccionado = datosFb.avatarSeleccionado.replace(/^\//, '');
    }

    if (datosFb.temaPastel) {
      this.temaPastel = datosFb.temaPastel;
    }

    if (datosFb.metaFamiliarSemana) {
      this.metaFamiliarSemana = datosFb.metaFamiliarSemana;
    }

    const idsComprados: string[] = Array.from(
      new Set<string>([
        ...(Array.isArray(datosFb.desbloqueados) ? datosFb.desbloqueados : []),
        ...(Array.isArray(datosFb.comprasIds) ? datosFb.comprasIds : [])
      ])
    );

    this.catalogoTienda.forEach((item) => {
      item.comprado = idsComprados.includes(item.id);
    });

    if (Array.isArray(datosFb.articulosColocados)) {
      this.articulosColocados = datosFb.articulosColocados.map((c: any) => ({
        ...c,
        imagenUrl: String(c.imagenUrl || '').replace(/^\//, '')
      }));
    }

    if (Array.isArray(datosFb.tareasDiaLista) && datosFb.tareasDiaLista.length > 0) {
      this.tareas = datosFb.tareasDiaLista.map((t: any) => ({
        ...t,
        puntos: 10,
        completada: Boolean(t.completada)
      }));
    }

    this.actualizarProgresoRealPadres(datosFb);
  }

  private async cargarYSincronizarFirebase(): Promise<void> {
    const hoy = this.firebaseService.obtenerFechaHoyISO();
    const datosFb: any = await this.firebaseService.obtenerDatosUsuario();

    if (datosFb) {
      this.aplicarDatosDesdeFirebase(datosFb);

      if (
        datosFb.tareasDiaFecha !== hoy ||
        !Array.isArray(datosFb.tareasDiaLista) ||
        datosFb.tareasDiaLista.length === 0
      ) {
        this.rondaTareasNumero = 0;
        const custom = Array.isArray(datosFb.tareasPersonalizadas)
          ? datosFb.tareasPersonalizadas.map((t: any) => ({
              ...t,
              puntos: 10,
              completada: false,
              fechaProgramada: hoy
            }))
          : [];
        this.tareas = [...custom, ...this.generarListaTareasDia(0)];

        await this.firebaseService.actualizarDatosUsuario({
          tareasDiaFecha: hoy,
          tareasDiaLista: this.tareas,
          tareasCompletadasIds: [],
          rondaTareasNumero: 0
        } as any);
      } else {
        await this.verificarYRenovarSiTodasCompletadas();
      }

      if (typeof datosFb.minutosLimitePantalla === 'number' && datosFb.minutosLimitePantalla > 0) {
        this.minutosLimitePantalla = datosFb.minutosLimitePantalla;
      }

      const estadoRacha = await this.firebaseService.verificarYDescontarRacha(datosFb);
      this.diasRacha = estadoRacha.racha;
      this.protectoresRacha = estadoRacha.protectores;
      if (estadoRacha.mensaje) {
        this.mensajeRacha = estadoRacha.mensaje;
        setTimeout(() => (this.mensajeRacha = ''), 6000);
      }
    } else {
      this.puntos = 0;
      this.diasRacha = 0;
      this.protectoresRacha = 0;
      this.rondaTareasNumero = 0;
      this.segundosRestantes = this.minutosLimitePantalla * 60;
      this.tareas = this.generarListaTareasDia(0);
      await this.guardarTodoEnFirebase(hoy);
    }

    this.actualizarProgresoRealPadres(datosFb);
    this.cdr.detectChanges();
  }

  private async guardarTodoEnFirebase(fechaTiempo?: string): Promise<void> {
    this.guardandoEstado = true;
    try {
      const hoy = fechaTiempo || this.firebaseService.obtenerFechaHoyISO();
      const idsComprados = this.catalogoTienda.filter((i) => i.comprado).map((i) => i.id);
      const definitivosColocados = this.articulosColocados.filter((c) => !c.esPrueba);
      const tareasCustom = this.tareas.filter((t) => t.esPersonalizada);
      const tareasComplIds = this.tareas.filter((t) => t.completada).map((t) => t.id);

      await this.firebaseService.actualizarDatosUsuario({
        nombre: this.nombreUsuario.trim() || 'Estudiante',
        edad: Number(this.edadNino),
        puntos: Number(this.puntos),
        racha: Number(this.diasRacha),
        rachaDias: Number(this.diasRacha),
        protectoresRacha: Number(this.protectoresRacha),
        actividadesCompletadasCount: Number(this.actividadesParaProtector),
        avatarSeleccionado: this.avatarSeleccionado,
        desbloqueados: idsComprados,
        comprasIds: idsComprados,
        tiempoRestanteSegundos: this.segundosRestantes,
        fechaTiempoRestante: hoy,
        temaPastel: this.temaPastel,
        articulosColocados: definitivosColocados,
        tareasPersonalizadas: tareasCustom,
        tareasCompletadasIds: tareasComplIds,
        tareasDiaFecha: hoy,
        tareasDiaLista: this.tareas,
        rondaTareasNumero: this.rondaTareasNumero,
        minutosLimitePantalla: this.minutosLimitePantalla,
        metaFamiliarSemana: this.metaFamiliarSemana
      } as any);
    } finally {
      setTimeout(() => {
        this.guardandoEstado = false;
      }, 300);
    }
  }

  // ==================== PROTECTOR DE RACHA ====================
  get progresoHaciaProtector(): number {
    return this.actividadesParaProtector % 5;
  }

  get faltanActividadesProtector(): number {
    const resto = this.actividadesParaProtector % 5;
    return resto === 0 ? 5 : 5 - resto;
  }

  async comprarProtectorRacha(): Promise<void> {
    const costo = 1000;
    if (this.puntos < costo) {
      const faltan = costo - this.puntos;
      this.tipoMensajeTienda = 'error';
      this.mensajeTienda = `⚠️ No tienes puntos suficientes. Te faltan ${faltan} Pts para el Protector de Racha (cuesta ${costo} Pts). ¡Necesitas practicar más en las materias!`;
      this.mensajeRacha = `⚠️ Te faltan ${faltan} Pts para comprar el Protector de Racha. ¡Practica más para ganar puntos!`;
      setTimeout(() => {
        this.mensajeTienda = '';
        this.mensajeRacha = '';
      }, 4500);
      return;
    }

    this.puntos -= costo;
    this.protectoresRacha += 1;
    this.lanzarConfeti();
    this.reproducirSonido();
    this.tipoMensajeTienda = 'exito';
    this.mensajeTienda = '🛡️ ¡Protector de Racha desbloqueado y guardado!';
    setTimeout(() => (this.mensajeTienda = ''), 3500);
    await this.guardarTodoEnFirebase();
  }

  async reclamarProtectorPorActividades(): Promise<void> {
    if (this.actividadesParaProtector < 5) {
      this.mensajeRacha = `Completa ${this.faltanActividadesProtector} actividad(es) más para ganar un Protector de Racha gratis.`;
      setTimeout(() => (this.mensajeRacha = ''), 3500);
      return;
    }

    this.actividadesParaProtector -= 5;
    this.protectoresRacha += 1;
    this.lanzarConfeti();
    this.reproducirSonido();
    this.mensajeRacha = '🛡️ ¡Ganaste +1 Protector de Racha por completar 5 actividades!';
    setTimeout(() => (this.mensajeRacha = ''), 3500);
    await this.guardarTodoEnFirebase();
  }

  // ==================== IMÁGENES DESDE /public ====================
  obtenerUrlPublic(ruta: string): string {
    const limpia = String(ruta || '').replace(/^\/+/, '');
    return encodeURI(limpia);
  }

  manejarErrorImagen(event: Event, rutaOriginal: string): void {
    const img = event.target as HTMLImageElement;
    const intento = Number(img.dataset['intento'] || '0');
    const limpia = String(rutaOriginal || '').replace(/^\/+/, '');
    const baseSinExt = limpia.replace(/\.(png|jpg|jpeg|webp)$/i, '');

    if (intento === 0) {
      img.dataset['intento'] = '1';
      if (/^\d+$/.test(baseSinExt)) {
        img.src = encodeURI(`accesorio ${baseSinExt}.png`);
      } else if (/^accesorio\s+\d+$/i.test(baseSinExt)) {
        const num = baseSinExt.replace(/\D+/g, '');
        img.src = encodeURI(`${num}.png`);
      } else if (/^avatar\s*/i.test(baseSinExt)) {
        img.src = encodeURI(limpia.replace(/^avatar\s*/i, 'avar '));
      } else {
        img.src = encodeURI(`${baseSinExt}.jpg`);
      }
    } else if (intento === 1) {
      img.dataset['intento'] = '2';
      img.src = encodeURI(`${baseSinExt}.jpg`);
    } else if (intento === 2) {
      img.dataset['intento'] = '3';
      img.src = encodeURI(`${baseSinExt}.webp`);
    } else if (intento === 3) {
      img.dataset['intento'] = '4';
      img.src = encodeURI(limpia.replace(/\s+/g, ''));
    } else if (intento === 4) {
      img.dataset['intento'] = '5';
      img.src = 'logo.png';
    }
  }

  // ==================== MÚSICA DE FONDO GARANTIZADA ====================
  private inicializarMusicaPublic(): void {
    if (this.audioMusicaFondo) return;
    const audio = new Audio('musica.mp3');
    audio.loop = true;
    audio.preload = 'auto';
    audio.volume = 0.45;
    this.audioMusicaFondo = audio;
  }

  private iniciarMelodiaRespaldo(): void {
    this.detenerMelodiaRespaldo();
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      this.audioCtxMusica = new AudioCtx();
      const notas = [261.63, 329.63, 392.0, 523.25, 392.0, 329.63];
      let paso = 0;

      const tocarNota = () => {
        if (!this.sonidoActivo || !this.audioCtxMusica) return;
        const osc = this.audioCtxMusica.createOscillator();
        const gain = this.audioCtxMusica.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(notas[paso % notas.length], this.audioCtxMusica.currentTime);
        gain.gain.setValueAtTime(0.03, this.audioCtxMusica.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.0001, this.audioCtxMusica.currentTime + 0.45);
        osc.connect(gain);
        gain.connect(this.audioCtxMusica.destination);
        osc.start();
        osc.stop(this.audioCtxMusica.currentTime + 0.46);
        paso++;
      };

      tocarNota();
      this.synthInterval = setInterval(tocarNota, 500);
    } catch {
      // Silencio si el navegador bloquea audio sin gesto previo
    }
  }

  private detenerMelodiaRespaldo(): void {
    if (this.synthInterval) {
      clearInterval(this.synthInterval);
      this.synthInterval = null;
    }
    if (this.audioCtxMusica) {
      this.audioCtxMusica.close().catch(() => {});
      this.audioCtxMusica = null;
    }
  }

  private detenerTodoAudio(): void {
    if (this.audioMusicaFondo) {
      this.audioMusicaFondo.pause();
    }
    this.detenerMelodiaRespaldo();
  }

  private gestionarVisibilidadAudio(): void {
    if (document.hidden) {
      this.detenerTodoAudio();
    } else if (this.sonidoActivo) {
      this.reproducirMusicaActiva();
    }
  }

  private reproducirMusicaActiva(): void {
    this.inicializarMusicaPublic();
    const audio = this.audioMusicaFondo!;
    audio.play().catch(() => {
      this.iniciarMelodiaRespaldo();
    });
  }

  alternarSonido(): void {
    if (!this.sonidoActivo) {
      this.sonidoActivo = true;
      this.reproducirMusicaActiva();
    } else {
      this.sonidoActivo = false;
      this.detenerTodoAudio();
    }
    this.cdr.detectChanges();
  }

  // ==================== PROGRESO DIDÁCTICO ====================
  actualizarProgresoRealPadres(datosFb?: any): void {
    const tablasDom =
      datosFb?.tablasDominadas ||
      JSON.parse(localStorage.getItem('apilando_tablas_dominadas') || '[]');
    const matComp = datosFb?.matematicasCompletados || [];
    const ortComp =
      datosFb?.ortografiaCompletados ||
      JSON.parse(localStorage.getItem('apilando_ortografia_completados') || '[]');
    const resumenPadres =
      datosFb?.progresoPadres ||
      JSON.parse(localStorage.getItem('apilando_progreso_padres') || 'null');

    const tareasHechas = this.tareas.filter((t) => t.completada).length;

    const pctMat =
      resumenPadres?.porModulo?.matematicas?.porcentaje ||
      Math.min(100, Math.round(((tablasDom.length + matComp.length + tareasHechas) / 15) * 100));
    const pctLec =
      resumenPadres?.porModulo?.lectura?.porcentaje ||
      Number(localStorage.getItem('apilando_progreso_lectura') || 0);
    const pctAmb =
      resumenPadres?.porModulo?.ambiente?.porcentaje ||
      Number(localStorage.getItem('apilando_progreso_ambiente') || 0);
    const pctOrt =
      resumenPadres?.porModulo?.ortografia?.porcentaje ||
      Math.min(100, Math.round((ortComp.length / 15) * 100));

    this.porcentajesAlumno = {
      matematicas: pctMat,
      lectura: pctLec,
      ambiente: pctAmb,
      ortografia: pctOrt
    };

    this.progresoMaterias = {
      matematicas: Math.min(14, Math.round((pctMat / 100) * 14)),
      lectura: Math.min(14, Math.round((pctLec / 100) * 14)),
      ambiente: Math.min(14, Math.round((pctAmb / 100) * 14)),
      ortografia: Math.min(14, Math.round((pctOrt / 100) * 14))
    };
  }

  get porcentajeGlobalAlumno(): number {
    const { matematicas, lectura, ambiente, ortografia } = this.porcentajesAlumno;
    return Math.round((matematicas + lectura + ambiente + ortografia) / 4);
  }

  // ==================== PERSONALIZACIÓN ====================
  async actualizarNombreUsuario(nuevoNombre: string): Promise<void> {
    this.nombreUsuario = nuevoNombre;
    await this.guardarTodoEnFirebase();
  }

  async elegirAvatar(imagenUrl: string): Promise<void> {
    this.avatarSeleccionado = imagenUrl;
    this.reproducirSonido();
    this.lanzarConfeti();
    await this.guardarTodoEnFirebase();
  }

  async cambiarEdad(): Promise<void> {
    await this.guardarTodoEnFirebase();
  }

  async cambiarTema(tema: 'rosa' | 'cielo' | 'menta' | 'lavanda'): Promise<void> {
    this.temaPastel = tema;
    this.reproducirSonido();
    await this.guardarTodoEnFirebase();
  }

  estaInsigniaDesbloqueada(ins: InsigniaRacha): boolean {
    return this.diasRacha >= ins.diasRequeridos;
  }

  get insigniasDesbloqueadasCount(): number {
    return this.insigniasRacha.filter((i) => this.estaInsigniaDesbloqueada(i)).length;
  }

  abrirInsignias(): void {
    this.modalInsigniasAbierto = true;
    this.lanzarConfeti();
  }

  // ==================== TIENDITA VIRTUAL, PROBADOR Y CLOSET ====================
  abrirTiendita(): void {
    this.mensajeTienda = '';
    this.modalTienditaAbierto = true;
  }

  cerrarTiendita(): void {
    this.modalTienditaAbierto = false;
    this.articulosColocados = this.articulosColocados.filter((c) => !c.esPrueba);
  }

  probarArticuloEnVestidor(art: ArticuloTienda): void {
    this.reproducirSonido();
    const existenteIdx = this.articulosColocados.findIndex((c) => c.id === art.id);
    if (existenteIdx >= 0) {
      this.articulosColocados.splice(existenteIdx, 1);
      return;
    }

    this.articulosColocados = this.articulosColocados.filter((c) => !c.esPrueba);
    this.articulosColocados.push({
      id: art.id,
      nombre: art.nombre,
      imagenUrl: art.imagenUrl,
      xPercent: art.tipo === 'mascota' ? 76 : 50,
      yPercent: art.tipo === 'mascota' ? 76 : 22,
      tamanoPx: art.tipo === 'mascota' ? 76 : 72,
      esPrueba: !art.comprado
    });
  }

  get articulosDesbloqueados(): ArticuloTienda[] {
    return this.catalogoTienda.filter((item) => item.comprado);
  }

  estaArticuloColocado(id: string): boolean {
    return this.articulosColocados.some((c) => c.id === id);
  }

  get proximoArticuloDesbloqueable(): { item: ArticuloTienda; faltan: number } | null {
    const pendientes = this.catalogoTienda
      .filter((item) => !item.comprado)
      .sort((a, b) => a.precio - b.precio);
    if (pendientes.length === 0) return null;
    const masCercano = pendientes[0];
    const faltan = Math.max(0, masCercano.precio - this.puntos);
    return { item: masCercano, faltan };
  }

  get articulosTiendaFiltrados(): ArticuloTienda[] {
    return this.catalogoTienda.filter((item) => item.tipo === this.tabTiendaActiva);
  }

  async comprarArticulo(art: ArticuloTienda): Promise<void> {
    if (art.comprado) {
      if (this.estaArticuloColocado(art.id)) {
        await this.quitarArticuloDelAvatar(art.id);
      } else {
        await this.colocarArticuloEnCentro(art);
      }
      return;
    }

    const precio = Number(art.precio);
    if (this.puntos >= precio) {
      this.puntos = Number(this.puntos) - precio;
      art.comprado = true;
      await this.colocarArticuloEnCentro(art);
      this.tipoMensajeTienda = 'exito';
      this.mensajeTienda = `🎉 ¡Compraste ${art.nombre}! Se descontaron ${precio} Pts y ya está en tu personaje.`;
      this.lanzarConfeti();
      this.reproducirSonido();
      await this.guardarTodoEnFirebase();
      this.cdr.detectChanges();
      setTimeout(() => (this.mensajeTienda = ''), 4000);
    } else {
      const faltan = precio - this.puntos;
      this.tipoMensajeTienda = 'error';
      this.mensajeTienda = `⚠️ ¡No tienes dinero suficiente! Te faltan ${faltan} Pts para comprar "${art.nombre}". Necesitas practicar más en las materias o completar tareas para ganar puntos.`;
      this.cdr.detectChanges();
      setTimeout(() => (this.mensajeTienda = ''), 5000);
    }
  }

  async colocarArticuloEnCentro(art: ArticuloTienda): Promise<void> {
    const yaExiste = this.articulosColocados.find((c) => c.id === art.id);
    if (yaExiste) {
      yaExiste.esPrueba = false;
      await this.guardarTodoEnFirebase();
    } else {
      this.articulosColocados.push({
        id: art.id,
        nombre: art.nombre,
        imagenUrl: art.imagenUrl,
        xPercent: art.tipo === 'mascota' ? 76 : 50,
        yPercent: art.tipo === 'mascota' ? 76 : 22,
        tamanoPx: art.tipo === 'mascota' ? 76 : 72,
        esPrueba: false
      });
      await this.guardarTodoEnFirebase();
    }
    this.reproducirSonido();
  }

  async quitarArticuloDelAvatar(id: string): Promise<void> {
    this.articulosColocados = this.articulosColocados.filter((item) => item.id !== id);
    this.reproducirSonido();
    await this.guardarTodoEnFirebase();
  }

  iniciarArrastreNuevo(art: ArticuloTienda): void {
    this.articuloSiendoArrastrado = {
      id: art.id,
      nombre: art.nombre,
      imagenUrl: art.imagenUrl,
      esNuevoDesdeLista: true
    };
  }

  iniciarArrastreColocado(col: ArticuloColocado): void {
    this.articuloSiendoArrastrado = {
      id: col.id,
      nombre: col.nombre,
      imagenUrl: col.imagenUrl,
      esNuevoDesdeLista: false
    };
  }

  permitirSoltarEnAvatar(event: DragEvent): void {
    event.preventDefault();
  }

  async soltarEnEscenarioAvatar(event: DragEvent): Promise<void> {
    event.preventDefault();
    if (!this.articuloSiendoArrastrado) return;

    const contenedor = event.currentTarget as HTMLElement;
    const rect = contenedor.getBoundingClientRect();
    const xPercent = Math.min(92, Math.max(8, ((event.clientX - rect.left) / rect.width) * 100));
    const yPercent = Math.min(92, Math.max(8, ((event.clientY - rect.top) / rect.height) * 100));

    const existente = this.articulosColocados.find(
      (c) => c.id === this.articuloSiendoArrastrado!.id
    );

    if (existente) {
      existente.xPercent = Math.round(xPercent);
      existente.yPercent = Math.round(yPercent);
    } else {
      const itemTienda = this.catalogoTienda.find(
        (i) => i.id === this.articuloSiendoArrastrado!.id
      );
      this.articulosColocados.push({
        id: this.articuloSiendoArrastrado.id,
        nombre: this.articuloSiendoArrastrado.nombre,
        imagenUrl: this.articuloSiendoArrastrado.imagenUrl,
        xPercent: Math.round(xPercent),
        yPercent: Math.round(yPercent),
        tamanoPx: 74,
        esPrueba: itemTienda ? !itemTienda.comprado : false
      });
    }

    this.articuloSiendoArrastrado = null;
    this.reproducirSonido();
    await this.guardarTodoEnFirebase();
  }

  // ==================== TABLÓN DE TAREAS (10 PTS CADA UNA Y RENOVACIÓN CADA 5 COMPLETADAS) ====================
  async crearTareaPropia(): Promise<void> {
    const titulo = this.nuevaTareaTitulo.trim();
    if (!titulo) return;

    const nueva: TareaPanel = {
      id: 'custom_' + Date.now(),
      titulo,
      materia: this.nuevaTareaMateria || 'Mi Tarea',
      icono: '⭐',
      puntos: 10,
      importancia: this.nuevaTareaImportancia,
      fechaProgramada: this.nuevaTareaFecha || this.firebaseService.obtenerFechaHoyISO(),
      horaProgramada: this.nuevaTareaHora || '16:00',
      esPersonalizada: true,
      completada: false
    };

    this.tareas = [nueva, ...this.tareas];
    this.nuevaTareaTitulo = '';
    this.mostrarFormularioNuevaTarea = false;
    this.lanzarConfeti();
    await this.guardarTodoEnFirebase();
  }

  async eliminarTareaPropia(id: string, event: Event): Promise<void> {
    event.stopPropagation();
    this.tareas = this.tareas.filter((t) => t.id !== id);
    await this.guardarTodoEnFirebase();
  }

  get tareasOrdenadas(): TareaPanel[] {
    const peso = { Alta: 3, Media: 2, Baja: 1 };
    return [...this.tareas].sort((a, b) => {
      if (this.ordenTareas === 'importancia') {
        return peso[b.importancia] - peso[a.importancia];
      }
      if (this.ordenTareas === 'fecha') {
        return `${a.fechaProgramada} ${a.horaProgramada}`.localeCompare(
          `${b.fechaProgramada} ${b.horaProgramada}`
        );
      }
      return b.puntos - a.puntos;
    });
  }

  get tareasCompletadasCount(): number {
    return this.tareas.filter((t) => t.completada).length;
  }

  private async verificarYRenovarSiTodasCompletadas(): Promise<void> {
    if (this.renovandoTareas) return;
    const completadas = this.tareas.filter((t) => t.completada).length;
    if (this.tareas.length > 0 && (completadas >= 5 || completadas === this.tareas.length)) {
      this.renovandoTareas = true;
      try {
        await this.renovarTareasNuevas();
      } finally {
        this.renovandoTareas = false;
      }
    }
  }

  async renovarTareasNuevas(): Promise<void> {
    this.rondaTareasNumero += 1;
    const customPendientes = this.tareas.filter((t) => t.esPersonalizada && !t.completada);
    this.tareas = [...customPendientes, ...this.generarListaTareasDia(this.rondaTareasNumero)];
    this.mensajeRacha = `🎉 ¡Completaste 5 misiones! Se desbloqueó la Ronda #${this.rondaTareasNumero + 1} con nuevas tareas.`;
    setTimeout(() => (this.mensajeRacha = ''), 4500);
    this.lanzarConfeti();
    this.reproducirSonido();
    await this.guardarTodoEnFirebase();
    this.cdr.detectChanges();
  }

  async alternarTarea(tarea: TareaPanel): Promise<void> {
    const nuevoEstado = !tarea.completada;
    this.tareas = this.tareas.map((t) =>
      t.id === tarea.id ? { ...t, completada: nuevoEstado } : t
    );

    const valorTarea = 10;
    const protectoresAntes = this.protectoresRacha;

    if (nuevoEstado) {
      this.lanzarConfeti();
      this.reproducirSonido();

      const actualizado = await this.firebaseService.registrarActividadCompletada(valorTarea);
      if (actualizado) {
        this.puntos = Number(actualizado.puntos ?? this.puntos + valorTarea);
        this.diasRacha = Number(actualizado.racha ?? actualizado.rachaDias ?? this.diasRacha);
        this.protectoresRacha = Number(actualizado.protectoresRacha ?? this.protectoresRacha);
        this.actividadesParaProtector = Number(
          actualizado.actividadesCompletadasCount ?? this.actividadesParaProtector + 1
        );

        if (this.protectoresRacha > protectoresAntes) {
          this.mensajeRacha =
            '🛡️ ¡Felicidades! Ganaste +1 Protector de Racha automático por completar 5 actividades.';
          setTimeout(() => (this.mensajeRacha = ''), 5000);
        }
      } else {
        this.puntos += valorTarea;
        this.actividadesParaProtector += 1;
        if (this.actividadesParaProtector % 5 === 0) {
          this.protectoresRacha += 1;
          this.mensajeRacha =
            '🛡️ ¡Felicidades! Ganaste +1 Protector de Racha automático por completar 5 actividades.';
          setTimeout(() => (this.mensajeRacha = ''), 5000);
        }
      }
    } else {
      this.puntos = Math.max(0, this.puntos - valorTarea);
      this.actividadesParaProtector = Math.max(0, this.actividadesParaProtector - 1);
    }

    this.actualizarProgresoRealPadres();
    await this.guardarTodoEnFirebase();
    this.cdr.detectChanges();

    const totalHechas = this.tareas.filter((t) => t.completada).length;
    if (this.tareas.length > 0 && (totalHechas >= 5 || totalHechas === this.tareas.length)) {
      setTimeout(async () => {
        await this.verificarYRenovarSiTodasCompletadas();
      }, 650);
    }
  }

  // ==================== PADRES Y TUTORES + TEMPORIZADOR + CIERRE DE SESIÓN SEGURO ====================
  abrirModalPadres(): void {
    this.actualizarProgresoRealPadres();
    this.generarRetoMatematicoPadres();
    this.padresVerificado = false;
    this.modalPadresAbierto = true;
  }

  private generarRetoMatematicoPadres(): void {
    this.numA = Math.floor(Math.random() * 40) + 15;
    this.numB = Math.floor(Math.random() * 35) + 12;
    this.respuestaVerificacionInput = null;
    this.errorVerificacion = '';
    this.respuestaDesbloqueoTiempo = null;
    this.errorDesbloqueoTiempo = '';
  }

  verificarAccesoPadres(): void {
    if (Number(this.respuestaVerificacionInput) === this.numA + this.numB) {
      this.padresVerificado = true;
      this.errorVerificacion = '';
    } else {
      this.errorVerificacion = 'Resultado incorrecto. Intenta de nuevo.';
    }
  }

  async guardarAjustesPadres(): Promise<void> {
    const minutos = Math.max(1, Number(this.minutosLimitePantalla) || 30);
    this.minutosLimitePantalla = minutos;
    this.segundosRestantes = minutos * 60;
    this.pantallaBloqueadaPorTiempo = false;
    this.mensajeGuardadoPadres = `Límite actualizado a ${minutos} minutos y guardado en Firebase.`;

    await this.usoApp.actualizarLimiteDesdePadres(minutos);
    await this.guardarTodoEnFirebase();
    setTimeout(() => (this.mensajeGuardadoPadres = ''), 2500);
  }

  async cerrarSesionSegura(): Promise<void> {
    this.detenerTodoAudio();
    this.usoApp.detenerMonitoreo();
    await this.firebaseService.cerrarSesion();
    this.modalPadresAbierto = false;
    this.modalPrivacidadAbierto = false;
    this.router.navigate(['/login']);
  }

  get tiempoFormateado(): string {
    const min = Math.floor(this.segundosRestantes / 60);
    const seg = this.segundosRestantes % 60;
    return `${min}:${seg < 10 ? '0' : ''}${seg}`;
  }

  async desbloquearTiempoExtra(): Promise<void> {
    if (Number(this.respuestaDesbloqueoTiempo) === this.numA + this.numB) {
      this.pantallaBloqueadaPorTiempo = false;
      this.segundosRestantes = this.minutosLimitePantalla * 60;
      this.errorDesbloqueoTiempo = '';
      await this.usoApp.actualizarLimiteDesdePadres(this.minutosLimitePantalla);
      await this.guardarTodoEnFirebase();
    } else {
      this.errorDesbloqueoTiempo = 'Operación incorrecta. Solo el tutor puede ampliar el tiempo.';
    }
  }

  get tipsVisibles(): TipFamiliar[] {
    return this.bancoTipsFamilia.slice(this.indiceInicioTips, this.indiceInicioTips + 5);
  }

  rotarTipsFamilia(): void {
    this.indiceInicioTips = this.indiceInicioTips === 0 ? 5 : 0;
  }

  navegarA(ruta: string): void {
    this.reproducirSonido();
    this.router.navigate([ruta]);
  }

  reproducirSonido(): void {
    if (!this.sonidoActivo) return;
    try {
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(520, ctx.currentTime);
      gain.gain.setValueAtTime(0.06, ctx.currentTime);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.12);
    } catch {}
  }

  lanzarConfeti(): void {
    const confettiFn = (window as any).confetti;
    if (typeof confettiFn === 'function') {
      confettiFn({ particleCount: 80, spread: 65, origin: { y: 0.6 } });
      return;
    }

    const colores = ['#f9a8d4', '#fde047', '#86efac', '#93c5fd', '#d8b4fe'];
    for (let i = 0; i < 36; i++) {
      const pieza = document.createElement('div');
      pieza.style.position = 'fixed';
      pieza.style.left = `${Math.random() * 100}vw`;
      pieza.style.top = '-12px';
      pieza.style.width = '10px';
      pieza.style.height = '10px';
      pieza.style.borderRadius = i % 2 === 0 ? '50%' : '2px';
      pieza.style.backgroundColor = colores[i % colores.length];
      pieza.style.zIndex = '99999';
      pieza.style.pointerEvents = 'none';
      pieza.style.transition = 'transform 1.6s ease-out, opacity 1.6s ease-out';
      document.body.appendChild(pieza);

      requestAnimationFrame(() => {
        const xDesvio = (Math.random() - 0.5) * 200;
        pieza.style.transform = `translate(${xDesvio}px, 100vh) rotate(${Math.random() * 720}deg)`;
        pieza.style.opacity = '0';
      });

      setTimeout(() => pieza.remove(), 1700);
    }
  }
}
