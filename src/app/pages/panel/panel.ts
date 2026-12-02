import { Component, OnInit, OnDestroy, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { FirebaseService } from '../../services/firebase.service';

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

  articuloArrastrandoMovil: ArticuloColocado | null = null;
  private contenedorVestidorRef: HTMLElement | null = null;

  iniciarArrastreTactil(event: PointerEvent, col: ArticuloColocado): void {
    event.stopPropagation();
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

  // Catálogo Tiendita: 20 Accesorios + 30 Mascotas + 16 Accesorios Premium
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
  modalConfigAbierto: boolean = false;
  modalPrivacidadAbierto: boolean = false;
  temaPastel: 'rosa' | 'cielo' | 'menta' | 'lavanda' = 'menta';
  sonidoActivo: boolean = true;
  modalInsigniasAbierto: boolean = false;

  private audioMusicaFondo: HTMLAudioElement | null = null;
  private manejadorVisibilidad = () => this.gestionarVisibilidadAudio();

  insigniasRacha: InsigniaRacha[] = [
    { id: 'r1', icono: '✨', nombre: 'Chispa Inicial', diasRequeridos: 1, descripcion: '¡Comenzaste tu aventura con 1 día de racha!' },
    { id: 'r2', icono: '⭐', nombre: 'Doble Estrella', diasRequeridos: 2, descripcion: 'Mantén tu estudio activo 2 días seguidos.' },
    { id: 'r3', icono: '🔥', nombre: 'Llama Constante', diasRequeridos: 3, descripcion: '3 días seguidos practicando y desbloquea Leyendas.' },
    { id: 'r4', icono: '🧭', nombre: 'Explorador Imparable', diasRequeridos: 5, descripcion: '5 días consecutivos completando retos.' },
    { id: 'r5', icono: '👑', nombre: 'Corona Semanal', diasRequeridos: 7, descripcion: '¡Una semana entera de 7 días sin fallar!' },
    { id: 'r6', icono: '💡', nombre: 'Mente Brillante', diasRequeridos: 10, descripcion: '10 días seguidos aprendiendo cada día.' },
    { id: 'r7', icono: '🛡️', nombre: 'Guardián Legendario', diasRequeridos: 14, descripcion: '2 semanas completas de disciplina y juego.' },
    { id: 'r8', icono: '🏆', nombre: 'Campeón Supremo', diasRequeridos: 30, descripcion: '¡30 días de racha extraordinaria!' }
  ];

  // Padres y Tutores + Temporizador real de pantalla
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
  private intervaloTemporizador: any;
  private contadorSyncTiempo: number = 0;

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

  tareas: TareaPanel[] = [
    {
      id: 't1',
      titulo: 'Leer "Los tres cerditos" y responder el quiz',
      materia: 'Lectura',
      icono: '📚',
      puntos: 30,
      importancia: 'Alta',
      fechaProgramada: this.firebaseService.obtenerFechaHoyISO(),
      horaProgramada: '15:00',
      esPersonalizada: false,
      completada: false
    },
    {
      id: 't2',
      titulo: 'Practicar la Tabla del 2 en Matemáticas',
      materia: 'Matemáticas',
      icono: '🔢',
      puntos: 40,
      importancia: 'Alta',
      fechaProgramada: this.firebaseService.obtenerFechaHoyISO(),
      horaProgramada: '16:30',
      esPersonalizada: false,
      completada: false
    },
    {
      id: 't3',
      titulo: 'Clasificar 5 objetos en Limpieza del Bosque',
      materia: 'Medio Ambiente',
      icono: '🌱',
      puntos: 35,
      importancia: 'Media',
      fechaProgramada: this.firebaseService.obtenerFechaHoyISO(),
      horaProgramada: '11:00',
      esPersonalizada: false,
      completada: false
    },
    {
      id: 't4',
      titulo: 'Completar un juego de Ortografía y Escritura',
      materia: 'Ortografía y Escritura',
      icono: '✏️',
      puntos: 25,
      importancia: 'Media',
      fechaProgramada: this.firebaseService.obtenerFechaHoyISO(),
      horaProgramada: '17:00',
      esPersonalizada: false,
      completada: false
    },
    {
      id: 't5',
      titulo: 'Realizar una evaluación en Evaluaciones',
      materia: 'Evaluaciones',
      icono: '📝',
      puntos: 20,
      importancia: 'Baja',
      fechaProgramada: this.firebaseService.obtenerFechaHoyISO(),
      horaProgramada: '10:00',
      esPersonalizada: false,
      completada: false
    }
  ];

  async ngOnInit(): Promise<void> {
    this.pantallaBloqueadaPorTiempo = false;
    await this.cargarYSincronizarFirebase();
    this.iniciarTemporizadorPantalla();
    this.inicializarMusicaPublic();
    document.addEventListener('visibilitychange', this.manejadorVisibilidad);
  }

  ngOnDestroy(): void {
    if (this.intervaloTemporizador) {
      clearInterval(this.intervaloTemporizador);
    }
    document.removeEventListener('visibilitychange', this.manejadorVisibilidad);
    if (this.audioMusicaFondo) {
      this.audioMusicaFondo.pause();
    }
  }

  // =========================================================
  // 1. CARGA Y SINCRONIZACIÓN REAL CON FIREBASE FIRESTORE
  // =========================================================
  private async cargarYSincronizarFirebase(): Promise<void> {
    const hoy = this.firebaseService.obtenerFechaHoyISO();
    const datosFb: any = await this.firebaseService.obtenerDatosUsuario();

    if (datosFb) {
      this.nombreUsuario = datosFb.nombre || 'Estudiante';
      this.edadNino = Number(datosFb.edad ?? 7);
      this.puntos = Number(datosFb.puntos ?? 0);
      this.protectoresRacha = Number(datosFb.protectoresRacha ?? 0);
      this.actividadesParaProtector = Number(datosFb.actividadesCompletadasCount ?? 0);

      if (datosFb.avatarSeleccionado) {
        this.avatarSeleccionado = datosFb.avatarSeleccionado.replace(/^\//, '');
      }
      if (datosFb.temaPastel) {
        this.temaPastel = datosFb.temaPastel;
      }
      if (datosFb.metaFamiliarSemana) {
        this.metaFamiliarSemana = datosFb.metaFamiliarSemana;
      }

      const idsComprados: string[] = Array.isArray(datosFb.desbloqueados) ? datosFb.desbloqueados : [];
      this.catalogoTienda.forEach(item => {
        item.comprado = idsComprados.includes(item.id);
      });

      if (Array.isArray(datosFb.articulosColocados)) {
        this.articulosColocados = datosFb.articulosColocados;
      }
      if (Array.isArray(datosFb.tareasPersonalizadas)) {
        this.tareas = [...datosFb.tareasPersonalizadas, ...this.tareas];
      }
      if (Array.isArray(datosFb.tareasCompletadasIds)) {
        const compSet = new Set<string>(datosFb.tareasCompletadasIds);
        this.tareas.forEach(t => {
          if (compSet.has(t.id)) t.completada = true;
        });
      }

      if (typeof datosFb.minutosLimitePantalla === 'number' && datosFb.minutosLimitePantalla > 0) {
        this.minutosLimitePantalla = datosFb.minutosLimitePantalla;
      }

      if (datosFb.fechaTiempoRestante === hoy && typeof datosFb.tiempoRestanteSegundos === 'number') {
        this.segundosRestantes = Math.max(0, datosFb.tiempoRestanteSegundos);
        if (this.segundosRestantes === 0) {
          this.generarRetoMatematicoPadres();
          this.pantallaBloqueadaPorTiempo = true;
        }
      } else {
        this.segundosRestantes = this.minutosLimitePantalla * 60;
        this.pantallaBloqueadaPorTiempo = false;
      }

      const estadoRacha = await this.firebaseService.verificarYDescontarRacha(datosFb);
      this.diasRacha = estadoRacha.racha;
      this.protectoresRacha = estadoRacha.protectores;
      if (estadoRacha.mensaje) {
        this.mensajeRacha = estadoRacha.mensaje;
      }
    } else {
      this.puntos = 0;
      this.diasRacha = 0;
      this.protectoresRacha = 0;
      this.segundosRestantes = this.minutosLimitePantalla * 60;
      this.pantallaBloqueadaPorTiempo = false;
      await this.guardarTodoEnFirebase(hoy);
    }

    this.actualizarProgresoRealPadres(datosFb);
  }

  private async guardarTodoEnFirebase(fechaTiempo?: string): Promise<void> {
    const hoy = fechaTiempo || this.firebaseService.obtenerFechaHoyISO();
    const idsComprados = this.catalogoTienda.filter(i => i.comprado).map(i => i.id);
    const tareasCustom = this.tareas.filter(t => t.esPersonalizada);
    const tareasCompIds = this.tareas.filter(t => t.completada).map(t => t.id);

    await this.firebaseService.actualizarDatosUsuario({
      nombre: this.nombreUsuario.trim() || 'Estudiante',
      edad: Number(this.edadNino),
      puntos: this.puntos,
      racha: this.diasRacha,
      rachaDias: this.diasRacha,
      protectoresRacha: this.protectoresRacha,
      actividadesCompletadasCount: this.actividadesParaProtector,
      avatarSeleccionado: this.avatarSeleccionado,
      desbloqueados: idsComprados,
      tiempoRestanteSegundos: this.segundosRestantes,
      fechaTiempoRestante: hoy,
      temaPastel: this.temaPastel,
      articulosColocados: this.articulosColocados,
      tareasPersonalizadas: tareasCustom,
      tareasCompletadasIds: tareasCompIds,
      minutosLimitePantalla: this.minutosLimitePantalla,
      metaFamiliarSemana: this.metaFamiliarSemana
    });
  }

  // =========================================================
  // 2. PROTECTOR DE RACHA
  // =========================================================
  async comprarProtectorRacha(): Promise<void> {
    const costo = 1000;
    if (this.puntos < costo) {
      this.mensajeTienda = `Necesitas ${costo} Pts para comprar un Protector de Racha (te faltan ${costo - this.puntos} Pts).`;
      setTimeout(() => (this.mensajeTienda = ''), 3000);
      return;
    }

    this.puntos -= costo;
    this.protectoresRacha += 1;
    this.lanzarConfeti();
    this.reproducirSonido();
    this.mensajeTienda = '🛡️ ¡Protector de Racha desbloqueado y guardado!';
    setTimeout(() => (this.mensajeTienda = ''), 3000);
    await this.guardarTodoEnFirebase();
  }

  async reclamarProtectorPorActividades(): Promise<void> {
    if (this.actividadesParaProtector < 5) return;
    this.actividadesParaProtector -= 5;
    this.protectoresRacha += 1;
    this.lanzarConfeti();
    this.reproducirSonido();
    this.mensajeRacha = '🛡️ ¡Ganaste +1 Protector de Racha por completar 5 actividades!';
    setTimeout(() => (this.mensajeRacha = ''), 3500);
    await this.guardarTodoEnFirebase();
  }

  // =========================================================
  // 3. IMÁGENES DESDE /public
  // =========================================================
  obtenerUrlPublic(ruta: string): string {
    const limpia = ruta.replace(/^\//, '');
    return encodeURI(limpia);
  }

  manejarErrorImagen(event: Event, rutaOriginal: string): void {
    const img = event.target as HTMLImageElement;
    const intento = Number(img.dataset['intento'] || '0');
    const limpia = rutaOriginal.replace(/^\//, '');

    if (intento === 0) {
      img.dataset['intento'] = '1';
      img.src = encodeURI(limpia.replace(/^avatar\s*/i, 'avar '));
    } else if (intento === 1) {
      img.dataset['intento'] = '2';
      img.src = encodeURI(limpia.replace(/\s+/g, ''));
    } else if (intento === 2) {
      img.dataset['intento'] = '3';
      img.src = encodeURI(limpia.replace(/^avatar\s*/i, 'avar').replace(/\s+/g, ''));
    } else if (intento === 3) {
      img.dataset['intento'] = '4';
      img.src = 'logo.png';
    }
  }

  // =========================================================
  // 4. MÚSICA DESDE public/musica.mp3 (WEB Y ANDROID APK)
  // =========================================================
  private inicializarMusicaPublic(): void {
    if (this.audioMusicaFondo) return;

    const audio = new Audio('./musica.mp3');
    audio.loop = true;
    audio.preload = 'auto';
    audio.volume = 0.45;
    audio.load();
    this.audioMusicaFondo = audio;

    const desbloquearEnPrimerToque = () => {
      if (this.sonidoActivo && this.audioMusicaFondo && this.audioMusicaFondo.paused) {
        this.audioMusicaFondo.play().catch(() => {});
      }
      document.removeEventListener('pointerdown', desbloquearEnPrimerToque);
      document.removeEventListener('keydown', desbloquearEnPrimerToque);
    };

    document.addEventListener('pointerdown', desbloquearEnPrimerToque);
    document.addEventListener('keydown', desbloquearEnPrimerToque);

    if (this.sonidoActivo) {
      this.audioMusicaFondo.play().catch(() => {
        // El navegador espera el primer clic/toque para iniciar el audio
      });
    }
  }

  private gestionarVisibilidadAudio(): void {
    if (!this.audioMusicaFondo) return;
    if (document.hidden) {
      this.audioMusicaFondo.pause();
    } else if (this.sonidoActivo) {
      this.audioMusicaFondo.play().catch(() => {});
    }
  }

  alternarSonido(): void {
    if (!this.audioMusicaFondo) {
      this.inicializarMusicaPublic();
    }

    const audio = this.audioMusicaFondo!;
    if (audio.paused) {
      this.sonidoActivo = true;
      audio
        .play()
        .then(() => {
          this.reproducirSonido();
        })
        .catch(() => {
          // Respaldo con ruta sin './' en caso de servidor estático estricto
          audio.src = 'musica.mp3';
          audio.load();
          audio.play().catch(err => console.error('Error reproduciendo public/musica.mp3:', err));
        });
    } else {
      this.sonidoActivo = false;
      audio.pause();
    }
  }

  // =========================================================
  // 5. PROGRESO DIDÁCTICO DEL ALUMNO Y RUTA VISUAL
  // =========================================================
  actualizarProgresoRealPadres(datosFb?: any): void {
    const tablasDom = JSON.parse(localStorage.getItem('apilando_tablas_dominadas') || '[]');
    const ortComp =
      datosFb?.ortografiaCompletados ||
      JSON.parse(localStorage.getItem('apilando_ortografia_completados') || '[]');
    const resumenPadres =
      datosFb?.progresoPadres ||
      JSON.parse(localStorage.getItem('apilando_progreso_padres') || 'null');
    const tareasHechas = this.tareas.filter(t => t.completada).length;

    const pctMat =
      resumenPadres?.porModulo?.matematicas?.porcentaje ||
      Math.min(100, Math.round(((tablasDom.length + tareasHechas) / 14) * 100));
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

  // =========================================================
  // 6. PERSONALIZACIÓN DE AVATAR, NOMBRE, EDAD Y TEMA
  // =========================================================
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
    return this.insigniasRacha.filter(i => this.estaInsigniaDesbloqueada(i)).length;
  }

  abrirInsignias(): void {
    this.modalInsigniasAbierto = true;
    this.lanzarConfeti();
  }

  // =========================================================
  // 7. TIENDITA VIRTUAL Y CLOSET
  // =========================================================
  get articulosDesbloqueados(): ArticuloTienda[] {
    return this.catalogoTienda.filter(item => item.comprado);
  }

  get proximoArticuloDesbloqueable(): { item: ArticuloTienda; faltan: number } | null {
    const pendientes = this.catalogoTienda
      .filter(item => !item.comprado)
      .sort((a, b) => a.precio - b.precio);
    if (pendientes.length === 0) return null;
    const masCercano = pendientes[0];
    const faltan = Math.max(0, masCercano.precio - this.puntos);
    return { item: masCercano, faltan };
  }

  get articulosTiendaFiltrados(): ArticuloTienda[] {
    return this.catalogoTienda.filter(item => item.tipo === this.tabTiendaActiva);
  }

  async comprarArticulo(art: ArticuloTienda): Promise<void> {
    if (art.comprado) {
      await this.colocarArticuloEnCentro(art);
      return;
    }

    if (this.puntos >= art.precio) {
      this.puntos -= art.precio;
      art.comprado = true;
      await this.colocarArticuloEnCentro(art);
      this.mensajeTienda = `¡Desbloqueaste ${art.nombre}! Guardado en tu cuenta.`;
      this.lanzarConfeti();
      await this.guardarTodoEnFirebase();
    } else {
      this.mensajeTienda = `Te faltan ${art.precio - this.puntos} Pts para desbloquear ${art.nombre}.`;
      setTimeout(() => (this.mensajeTienda = ''), 2800);
    }
  }

  async colocarArticuloEnCentro(art: ArticuloTienda): Promise<void> {
    const yaExiste = this.articulosColocados.find(c => c.id === art.id);
    if (!yaExiste) {
      this.articulosColocados.push({
        id: art.id,
        nombre: art.nombre,
        imagenUrl: art.imagenUrl,
        xPercent: art.tipo === 'mascota' ? 76 : 50,
        yPercent: art.tipo === 'mascota' ? 76 : 18,
        tamanoPx: art.tipo === 'mascota' ? 76 : 72
      });
      await this.guardarTodoEnFirebase();
    }
    this.reproducirSonido();
  }

  async quitarArticuloDelAvatar(id: string): Promise<void> {
    this.articulosColocados = this.articulosColocados.filter(item => item.id !== id);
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

    const existente = this.articulosColocados.find(c => c.id === this.articuloSiendoArrastrado!.id);
    if (existente) {
      existente.xPercent = Math.round(xPercent);
      existente.yPercent = Math.round(yPercent);
    } else {
      this.articulosColocados.push({
        id: this.articuloSiendoArrastrado.id,
        nombre: this.articuloSiendoArrastrado.nombre,
        imagenUrl: this.articuloSiendoArrastrado.imagenUrl,
        xPercent: Math.round(xPercent),
        yPercent: Math.round(yPercent),
        tamanoPx: 74
      });
    }

    this.articuloSiendoArrastrado = null;
    this.reproducirSonido();
    await this.guardarTodoEnFirebase();
  }

  // =========================================================
  // 8. TABLÓN DE TAREAS
  // =========================================================
  async crearTareaPropia(): Promise<void> {
    const titulo = this.nuevaTareaTitulo.trim();
    if (!titulo) return;

    const nueva: TareaPanel = {
      id: 'custom_' + Date.now(),
      titulo,
      materia: this.nuevaTareaMateria || 'Mi Tarea',
      icono: '⭐',
      puntos: this.nuevaTareaImportancia === 'Alta' ? 35 : this.nuevaTareaImportancia === 'Media' ? 25 : 15,
      importancia: this.nuevaTareaImportancia,
      fechaProgramada: this.nuevaTareaFecha || this.firebaseService.obtenerFechaHoyISO(),
      horaProgramada: this.nuevaTareaHora || '16:00',
      esPersonalizada: true,
      completada: false
    };

    this.tareas.unshift(nueva);
    this.nuevaTareaTitulo = '';
    this.mostrarFormularioNuevaTarea = false;
    this.lanzarConfeti();
    await this.guardarTodoEnFirebase();
  }

  async eliminarTareaPropia(id: string, event: Event): Promise<void> {
    event.stopPropagation();
    this.tareas = this.tareas.filter(t => t.id !== id);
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
    return this.tareas.filter(t => t.completada).length;
  }

  async alternarTarea(tarea: TareaPanel): Promise<void> {
    tarea.completada = !tarea.completada;
    if (tarea.completada) {
      this.lanzarConfeti();
      const actualizado = await this.firebaseService.registrarActividadCompletada(tarea.puntos);
      if (actualizado) {
        this.puntos = actualizado.puntos;
        this.diasRacha = actualizado.racha;
        this.protectoresRacha = actualizado.protectoresRacha;
        this.actividadesParaProtector = actualizado.actividadesCompletadasCount;
      } else {
        this.puntos += tarea.puntos;
        this.actividadesParaProtector += 1;
      }
    } else {
      this.puntos = Math.max(0, this.puntos - tarea.puntos);
      this.actividadesParaProtector = Math.max(0, this.actividadesParaProtector - 1);
    }

    this.actualizarProgresoRealPadres();
    await this.guardarTodoEnFirebase();
  }

  // =========================================================
  // 9. PADRES Y TUTORES + TEMPORIZADOR + CIERRE DE SESIÓN SEGURO
  // =========================================================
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
    await this.guardarTodoEnFirebase();
    this.iniciarTemporizadorPantalla();
    setTimeout(() => (this.mensajeGuardadoPadres = ''), 2500);
  }

  async cerrarSesionSegura(): Promise<void> {
    if (this.audioMusicaFondo) {
      this.audioMusicaFondo.pause();
    }
    await this.firebaseService.cerrarSesion();
    this.modalPadresAbierto = false;
    this.modalPrivacidadAbierto = false;
    this.router.navigate(['/login']);
  }

  private iniciarTemporizadorPantalla(): void {
    if (this.intervaloTemporizador) clearInterval(this.intervaloTemporizador);
    this.intervaloTemporizador = setInterval(() => {
      if (!this.pantallaBloqueadaPorTiempo && this.segundosRestantes > 0) {
        this.segundosRestantes--;
        this.contadorSyncTiempo++;

        if (this.contadorSyncTiempo >= 15) {
          this.contadorSyncTiempo = 0;
          this.firebaseService.actualizarDatosUsuario({
            tiempoRestanteSegundos: this.segundosRestantes,
            fechaTiempoRestante: this.firebaseService.obtenerFechaHoyISO()
          });
        }

        if (this.segundosRestantes === 0) {
          this.generarRetoMatematicoPadres();
          this.pantallaBloqueadaPorTiempo = true;
          clearInterval(this.intervaloTemporizador);
          this.firebaseService.actualizarDatosUsuario({
            tiempoRestanteSegundos: 0,
            fechaTiempoRestante: this.firebaseService.obtenerFechaHoyISO()
          });
        }
      }
    }, 1000);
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
      await this.guardarTodoEnFirebase();
      this.iniciarTemporizadorPantalla();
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