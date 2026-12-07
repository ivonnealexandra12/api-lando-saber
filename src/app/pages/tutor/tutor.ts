import { Component, OnInit, OnDestroy, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { FirebaseService } from '../../services/firebase.service';

export type ModuloId = 'matematicas' | 'lectura' | 'ambiente' | 'ortografia';

export interface PreguntaEvaluacion {
  enunciado: string;
  opciones: string[];
  indiceCorrecto: number;
  explicacion: string;
}

export interface TestTematico {
  id: string;
  numero: number;
  titulo: string;
  icono: string;
  esPorRacha?: boolean;
  semanaDesbloqueo?: number;
  rachaRequerida?: number;
  actividadesRequeridas?: number;
  preguntas: PreguntaEvaluacion[];
}

export interface ModuloEvaluacion {
  id: ModuloId;
  nombre: string;
  icono: string;
  colorTema: 'azul' | 'morado' | 'verde' | 'naranja';
  descripcion: string;
  tests: TestTematico[];
}

export interface RegistroTemaProgreso {
  testId: string;
  moduloId: ModuloId;
  moduloNombre: string;
  temaTitulo: string;
  aciertos: number;
  total: number;
  porcentaje: number;
  estado: 'fuerte' | 'debil' | 'en_proceso';
  fecha: string;
}

export interface ResumenProgresoPadres {
  actualizadoEl: string;
  totalEvaluacionesRealizadas: number;
  porcentajeGlobal: number;
  porModulo: Record<ModuloId, {
    nombre: string;
    testsCompletados: number;
    totalTests: number;
    aciertosAcumulados: number;
    preguntasRespondidas: number;
    porcentaje: number;
  }>;
  puntosFuertes: RegistroTemaProgreso[];
  puntosDebiles: RegistroTemaProgreso[];
  historialReciente: RegistroTemaProgreso[];
}

@Component({
  selector: 'app-tutor',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './tutor.html',
  styleUrl: './tutor.css'
})
export class Tutor implements OnInit, OnDestroy {
  private router = inject(Router);
  private firebaseService = inject(FirebaseService);
  private cdr = inject(ChangeDetectorRef);

  private subs: Subscription[] = [];

  nombreEstudiante: string = 'Estudiante';
  edadNino: number = 7;
  nivelTexto: string = 'Nivel 6-7';
  puntosTotales: number = 0;
  diasRacha: number = 0;
  actividadesCompletadasCount: number = 0;
  mensajeBloqueoRacha: string = '';

  moduloSeleccionado: ModuloEvaluacion | null = null;
  testActivo: TestTematico | null = null;
  indicePregunta: number = 0;
  opcionSeleccionada: number | null = null;
  esCorrectaActual: boolean | null = null;
  aciertosTest: number = 0;
  testFinalizado: boolean = false;

  testsCompletados: Set<string> = new Set<string>();
  resultadosPorTest: Record<string, RegistroTemaProgreso> = {};

  modulos: ModuloEvaluacion[] = [
    // ==================== MÓDULO 1: MATEMÁTICAS (7 BASE + 4 POR RACHA = 11 x 15 INCISOS) ====================
    {
      id: 'matematicas',
      nombre: 'Matemáticas',
      icono: '🔢',
      colorTema: 'azul',
      descripcion: '7 evaluaciones base de 15 incisos + 4 evaluaciones semanales desbloqueables por racha.',
      tests: [
        this.crearTestMat1(),
        this.crearTestMat2(),
        this.crearTestMat3(),
        this.crearTestMat4(),
        this.crearTestMat5(),
        this.crearTestMat6(),
        this.crearTestMat7(),
        // Evaluaciones desbloqueables por racha semanal (2 nuevas por semana cumpliendo 5 días de racha y uso real)
        this.crearTestExtraRacha('mat-8', 8, 'Desafío Semanal 1: Cálculo Mental Veloz', '⚡', 1, 5, 5, 'matematicas'),
        this.crearTestExtraRacha('mat-9', 9, 'Desafío Semanal 1: Problemas de la Vida Real', '🧠', 1, 5, 5, 'matematicas'),
        this.crearTestExtraRacha('mat-10', 10, 'Desafío Semanal 2: Series y Lógica Numérica', '🏆', 2, 10, 12, 'matematicas'),
        this.crearTestExtraRacha('mat-11', 11, 'Desafío Semanal 2: Maestro de Operaciones Mixtas', '👑', 2, 10, 12, 'matematicas')
      ]
    },

    // ==================== MÓDULO 2: COMPRENSIÓN LECTORA (7 BASE + 4 POR RACHA = 11 x 15 INCISOS) ====================
    {
      id: 'lectura',
      nombre: 'Comprensión Lectora',
      icono: '📚',
      colorTema: 'morado',
      descripcion: '7 evaluaciones base de 15 incisos + 4 evaluaciones semanales desbloqueables por racha.',
      tests: [
        this.crearTestLec1(),
        this.crearTestLec2(),
        this.crearTestLec3(),
        this.crearTestLec4(),
        this.crearTestLec5(),
        this.crearTestLec6(),
        this.crearTestLec7(),
        this.crearTestExtraRacha('lec-8', 8, 'Desafío Semanal 1: Detectives de Lectura', '🔍', 1, 5, 5, 'lectura'),
        this.crearTestExtraRacha('lec-9', 9, 'Desafío Semanal 1: Refranes y Dichos Populares', '💬', 1, 5, 5, 'lectura'),
        this.crearTestExtraRacha('lec-10', 10, 'Desafío Semanal 2: Mitos y Aventuras del Mundo', '🌎', 2, 10, 12, 'lectura'),
        this.crearTestExtraRacha('lec-11', 11, 'Desafío Semanal 2: Lectura Crítica Avanzada', '🏅', 2, 10, 12, 'lectura')
      ]
    },

    // ==================== MÓDULO 3: CIENCIAS Y MEDIO AMBIENTE (7 BASE + 4 POR RACHA = 11 x 15 INCISOS) ====================
    {
      id: 'ambiente',
      nombre: 'Ciencias y Medio Ambiente',
      icono: '🌿',
      colorTema: 'verde',
      descripcion: '7 evaluaciones base de 15 incisos + 4 evaluaciones semanales desbloqueables por racha.',
      tests: [
        this.crearTestAmb1(),
        this.crearTestAmb2(),
        this.crearTestAmb3(),
        this.crearTestAmb4(),
        this.crearTestAmb5(),
        this.crearTestAmb6(),
        this.crearTestAmb7(),
        this.crearTestExtraRacha('amb-8', 8, 'Desafío Semanal 1: Guardianes de los Océanos', '🐋', 1, 5, 5, 'ambiente'),
        this.crearTestExtraRacha('amb-9', 9, 'Desafío Semanal 1: Exploradores del Sistema Solar', '🪐', 1, 5, 5, 'ambiente'),
        this.crearTestExtraRacha('amb-10', 10, 'Desafío Semanal 2: Biodiversidad de México', '🦅', 2, 10, 12, 'ambiente'),
        this.crearTestExtraRacha('amb-11', 11, 'Desafío Semanal 2: Científicos del Clima', '🔬', 2, 10, 12, 'ambiente')
      ]
    },

    // ==================== MÓDULO 4: ORTOGRAFÍA Y GRAMÁTICA (7 BASE + 4 POR RACHA = 11 x 15 INCISOS) ====================
    {
      id: 'ortografia',
      nombre: 'Ortografía y Gramática',
      icono: '✍️',
      colorTema: 'naranja',
      descripcion: '7 evaluaciones base de 15 incisos + 4 evaluaciones semanales desbloqueables por racha.',
      tests: [
        this.crearTestOrt1(),
        this.crearTestOrt2(),
        this.crearTestOrt3(),
        this.crearTestOrt4(),
        this.crearTestOrt5(),
        this.crearTestOrt6(),
        this.crearTestOrt7(),
        this.crearTestExtraRacha('ort-8', 8, 'Desafío Semanal 1: Duelo de C, S y Z', '🎯', 1, 5, 5, 'ortografia'),
        this.crearTestExtraRacha('ort-9', 9, 'Desafío Semanal 1: Uso de G, J y Diéresis', '✨', 1, 5, 5, 'ortografia'),
        this.crearTestExtraRacha('ort-10', 10, 'Desafío Semanal 2: Palabras Homófonas', '🧩', 2, 10, 12, 'ortografia'),
        this.crearTestExtraRacha('ort-11', 11, 'Desafío Semanal 2: Maestro de Redacción', '📜', 2, 10, 12, 'ortografia')
      ]
    }
  ];

  async ngOnInit(): Promise<void> {
    this.subs.push(
      this.firebaseService.puntos$.subscribe((pts) => {
        this.puntosTotales = pts;
        this.cdr.detectChanges();
      }),
      this.firebaseService.racha$.subscribe((racha) => {
        this.diasRacha = racha;
        this.cdr.detectChanges();
      })
    );

    const datosFb = await this.firebaseService.obtenerDatosUsuario();
    if (datosFb) {
      this.nombreEstudiante = datosFb.nombre || 'Estudiante';
      this.edadNino = datosFb.edad ?? 7;
      this.puntosTotales = datosFb.puntos ?? 0;
      this.diasRacha = Number(datosFb.racha ?? datosFb.rachaDias ?? 0);
      this.actividadesCompletadasCount = datosFb.actividadesCompletadasCount ?? 0;
      if (datosFb.resultadosEvaluador) {
        this.resultadosPorTest = datosFb.resultadosEvaluador;
        Object.keys(this.resultadosPorTest).forEach((id) => this.testsCompletados.add(id));
      }
    } else {
      const uRaw = localStorage.getItem('usuario_apilando');
      if (uRaw) {
        const u = JSON.parse(uRaw);
        this.nombreEstudiante = u.nombre || 'Estudiante';
        this.edadNino = u.edad ?? 7;
        this.puntosTotales = u.puntos ?? 0;
        this.diasRacha = Number(u.racha ?? u.rachaDias ?? 0);
        this.actividadesCompletadasCount = u.actividadesCompletadasCount ?? 0;
      } else {
        const pts = localStorage.getItem('apilando_puntos');
        this.puntosTotales = pts !== null ? Number(pts) : 0;
      }
    }

    if (this.edadNino <= 7) this.nivelTexto = 'Nivel 6-7';
    else if (this.edadNino <= 9) this.nivelTexto = 'Nivel 8-9';
    else this.nivelTexto = 'Nivel 10-12';

    const guardadoLocal = localStorage.getItem('apilando_resultados_evaluador');
    if (guardadoLocal && Object.keys(this.resultadosPorTest).length === 0) {
      this.resultadosPorTest = JSON.parse(guardadoLocal);
      Object.keys(this.resultadosPorTest).forEach((id) => this.testsCompletados.add(id));
    }
    this.cdr.detectChanges();
  }

  ngOnDestroy(): void {
    this.subs.forEach((s) => s.unsubscribe());
  }

  // ==================== LÓGICA DE DESBLOQUEO SEMANAL POR RACHA Y USO REAL ====================
  estaTestDesbloqueado(test: TestTematico): boolean {
    if (!test.esPorRacha) return true;
    const rachaReq = test.rachaRequerida ?? 5;
    const actReq = test.actividadesRequeridas ?? 5;
    // Requiere cumplir tanto los días de racha de la semana como el uso activo real (actividades/evaluaciones)
    const usosReales = Math.max(this.actividadesCompletadasCount, this.testsCompletados.size);
    return this.diasRacha >= rachaReq && usosReales >= actReq;
  }

  motivoBloqueoTest(test: TestTematico): string {
    const rachaReq = test.rachaRequerida ?? 5;
    const actReq = test.actividadesRequeridas ?? 5;
    const usosReales = Math.max(this.actividadesCompletadasCount, this.testsCompletados.size);
    return `Semana ${test.semanaDesbloqueo}: Requiere ${rachaReq} días de racha (llevas ${this.diasRacha}) y ${actReq} actividades completadas (llevas ${usosReales}).`;
  }

  abrirModulo(modulo: ModuloEvaluacion): void {
    this.moduloSeleccionado = modulo;
    this.testActivo = null;
    this.mensajeBloqueoRacha = '';
  }

  volverAModulos(): void {
    this.moduloSeleccionado = null;
    this.testActivo = null;
    this.mensajeBloqueoRacha = '';
  }

  iniciarTest(test: TestTematico): void {
    if (!this.estaTestDesbloqueado(test)) {
      this.mensajeBloqueoRacha = `🔒 Evaluación bloqueada: ${this.motivoBloqueoTest(test)} ¡Practica cada día en la app para desbloquear 2 nuevas cada semana!`;
      setTimeout(() => (this.mensajeBloqueoRacha = ''), 5500);
      return;
    }

    this.mensajeBloqueoRacha = '';
    this.testActivo = test;
    this.indicePregunta = 0;
    this.opcionSeleccionada = null;
    this.esCorrectaActual = null;
    this.aciertosTest = 0;
    this.testFinalizado = false;
  }

  cerrarTest(): void {
    this.testActivo = null;
  }

  async responderPregunta(indiceOpcion: number): Promise<void> {
    if (!this.testActivo || this.opcionSeleccionada !== null) return;
    this.opcionSeleccionada = indiceOpcion;
    const pregunta = this.testActivo.preguntas[this.indicePregunta];
    if (indiceOpcion === pregunta.indiceCorrecto) {
      this.esCorrectaActual = true;
      this.aciertosTest++;
      this.puntosTotales = await this.firebaseService.sumarPuntos(10);
    } else {
      this.esCorrectaActual = false;
    }
  }

  async siguientePregunta(): Promise<void> {
    if (!this.testActivo || !this.moduloSeleccionado) return;
    if (this.indicePregunta + 1 < this.testActivo.preguntas.length) {
      this.indicePregunta++;
      this.opcionSeleccionada = null;
      this.esCorrectaActual = null;
    } else {
      this.testFinalizado = true;
      this.testsCompletados.add(this.testActivo.id);
      this.actividadesCompletadasCount += 1;

      const bonoAprobado = this.aciertosTest >= 11 ? 30 : this.aciertosTest >= 8 ? 15 : 0;
      if (bonoAprobado > 0) {
        this.puntosTotales = await this.firebaseService.sumarPuntos(bonoAprobado);
      }
      await this.sincronizarConProgresoPadres();
    }
  }

  private async sincronizarConProgresoPadres(): Promise<void> {
    if (!this.testActivo || !this.moduloSeleccionado) return;

    const totalPreguntas = this.testActivo.preguntas.length;
    const porcentaje = Math.round((this.aciertosTest / totalPreguntas) * 100);
    const estado: 'fuerte' | 'debil' | 'en_proceso' =
      porcentaje >= 80 ? 'fuerte' : porcentaje < 60 ? 'debil' : 'en_proceso';

    this.resultadosPorTest[this.testActivo.id] = {
      testId: this.testActivo.id,
      moduloId: this.moduloSeleccionado.id,
      moduloNombre: this.moduloSeleccionado.nombre,
      temaTitulo: this.testActivo.titulo,
      aciertos: this.aciertosTest,
      total: totalPreguntas,
      porcentaje,
      estado,
      fecha: new Date().toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' })
    };

    localStorage.setItem('apilando_resultados_evaluador', JSON.stringify(this.resultadosPorTest));

    const todos = Object.values(this.resultadosPorTest);
    const resumenPadres: ResumenProgresoPadres = {
      actualizadoEl: new Date().toISOString(),
      totalEvaluacionesRealizadas: todos.length,
      porcentajeGlobal: todos.length
        ? Math.round((todos.reduce((s, r) => s + r.aciertos, 0) / todos.reduce((s, r) => s + r.total, 0)) * 100)
        : 0,
      porModulo: {
        matematicas: this.resumenMod('matematicas', 'Matemáticas', todos),
        lectura: this.resumenMod('lectura', 'Comprensión Lectora', todos),
        ambiente: this.resumenMod('ambiente', 'Ciencias y Medio Ambiente', todos),
        ortografia: this.resumenMod('ortografia', 'Ortografía y Gramática', todos)
      },
      puntosFuertes: todos.filter((r) => r.porcentaje >= 80),
      puntosDebiles: todos.filter((r) => r.porcentaje < 80),
      historialReciente: [...todos].reverse().slice(0, 10)
    };

    localStorage.setItem('apilando_progreso_padres', JSON.stringify(resumenPadres));

    const actualizado = await this.firebaseService.registrarActividadCompletada(
      0,
      {
        puntos: this.puntosTotales,
        resultadosEvaluador: this.resultadosPorTest,
        progresoPadres: resumenPadres
      },
      'Evaluaciones'
    );

    if (actualizado) {
      this.diasRacha = Number(actualizado.racha ?? actualizado.rachaDias ?? this.diasRacha);
      this.actividadesCompletadasCount = Number(
        actualizado.actividadesCompletadasCount ?? this.actividadesCompletadasCount
      );
    }
  }

  private resumenMod(id: ModuloId, nombre: string, todos: RegistroTemaProgreso[]) {
    const lista = todos.filter((r) => r.moduloId === id);
    const aciertos = lista.reduce((s, r) => s + r.aciertos, 0);
    const total = lista.reduce((s, r) => s + r.total, 0);
    return {
      nombre,
      testsCompletados: lista.length,
      totalTests: 11,
      aciertosAcumulados: aciertos,
      preguntasRespondidas: total,
      porcentaje: total > 0 ? Math.round((aciertos / total) * 100) : 0
    };
  }

  contarTestsCompletadosModulo(modulo: ModuloEvaluacion): number {
    return modulo.tests.filter((t) => this.testsCompletados.has(t.id)).length;
  }

  volverAlPanel(): void {
    this.router.navigate(['/panel']);
  }

  // ==================== GENERADORES DE 7 EVALUACIONES POR MATERIA (15 INCISOS CADA UNA) ====================
  private crearTestMat1(): TestTematico {
    return {
      id: 'mat-1',
      numero: 1,
      titulo: 'Sumas y Restas Rápidas',
      icono: '➕',
      preguntas: [
        { enunciado: '¿Cuánto es 28 + 15?', opciones: ['43', '33', '53'], indiceCorrecto: 0, explicacion: '20 + 10 = 30, y 8 + 5 = 13; 30 + 13 = 43.' },
        { enunciado: 'Si tienes 50 canicas y regalas 18, ¿cuántas te quedan?', opciones: ['32', '42', '28'], indiceCorrecto: 0, explicacion: '50 - 18 = 32 canicas.' },
        { enunciado: '¿Cuál es el resultado de 14 + 19 + 6?', opciones: ['39', '29', '41'], indiceCorrecto: 0, explicacion: '14 + 6 = 20, y 20 + 19 = 39.' },
        { enunciado: '¿Qué número falta en: 45 - ___ = 27?', opciones: ['18', '22', '16'], indiceCorrecto: 0, explicacion: '45 - 27 = 18.' },
        { enunciado: 'En una cesta hay 24 manzanas rojas y 17 verdes. ¿Cuántas hay en total?', opciones: ['41', '31', '43'], indiceCorrecto: 0, explicacion: '24 + 17 = 41 manzanas.' },
        { enunciado: '¿Cuánto es 64 + 29?', opciones: ['93', '83', '95'], indiceCorrecto: 0, explicacion: '64 + 30 = 94, menos 1 = 93.' },
        { enunciado: 'Tenías 80 estampas y pegaste 35 en tu álbum. ¿Cuántas faltan por pegar?', opciones: ['45', '55', '35'], indiceCorrecto: 0, explicacion: '80 - 35 = 45 estampas.' },
        { enunciado: '¿Cuánto es 125 + 75?', opciones: ['200', '190', '210'], indiceCorrecto: 0, explicacion: '25 + 75 = 100, más 100 = 200.' },
        { enunciado: 'Si un libro tiene 92 páginas y ya leíste 48, ¿cuántas te faltan?', opciones: ['44', '54', '46'], indiceCorrecto: 0, explicacion: '92 - 48 = 44 páginas.' },
        { enunciado: '¿Cuánto es 37 + 46?', opciones: ['83', '73', '85'], indiceCorrecto: 0, explicacion: '30 + 40 = 70, y 7 + 6 = 13; total 83.' },
        { enunciado: 'En un autobús viajan 38 personas y suben 14 más. ¿Cuántas van ahora?', opciones: ['52', '42', '54'], indiceCorrecto: 0, explicacion: '38 + 14 = 52 pasajeros.' },
        { enunciado: '¿Cuánto es 100 - 37?', opciones: ['63', '73', '67'], indiceCorrecto: 0, explicacion: '63 + 37 = 100.' },
        { enunciado: 'Suma: 15 + 25 + 35 =', opciones: ['75', '65', '85'], indiceCorrecto: 0, explicacion: '15 + 25 = 40, más 35 = 75.' },
        { enunciado: '¿Qué número falta en: ___ + 29 = 60?', opciones: ['31', '41', '29'], indiceCorrecto: 0, explicacion: '60 - 29 = 31.' },
        { enunciado: 'Si ahorraste $45 el lunes y $38 el martes, ¿cuánto juntaste?', opciones: ['$83', '$73', '$85'], indiceCorrecto: 0, explicacion: '45 + 38 = $83.' }
      ]
    };
  }

  private crearTestMat2(): TestTematico {
    return {
      id: 'mat-2',
      numero: 2,
      titulo: 'Tablas de Multiplicar',
      icono: '✖️',
      preguntas: [
        { enunciado: '¿Cuánto es 3 x 8?', opciones: ['24', '21', '27'], indiceCorrecto: 0, explicacion: '3 x 8 = 24.' },
        { enunciado: '¿Cuál es el resultado de 6 x 7?', opciones: ['42', '36', '48'], indiceCorrecto: 0, explicacion: '6 x 7 = 42.' },
        { enunciado: '¿Cuánto es 8 x 9?', opciones: ['72', '81', '64'], indiceCorrecto: 0, explicacion: '8 x 9 = 72.' },
        { enunciado: 'Si compras 4 paquetes con 6 lápices cada uno, ¿cuántos lápices tienes?', opciones: ['24', '10', '20'], indiceCorrecto: 0, explicacion: '4 x 6 = 24 lápices.' },
        { enunciado: '¿Cuánto es 7 x 8?', opciones: ['56', '54', '49'], indiceCorrecto: 0, explicacion: '7 x 8 = 56.' },
        { enunciado: '¿Cuánto es 9 x 6?', opciones: ['54', '45', '63'], indiceCorrecto: 0, explicacion: '9 x 6 = 54.' },
        { enunciado: '¿Cuál es el resultado de 4 x 9?', opciones: ['36', '32', '40'], indiceCorrecto: 0, explicacion: '4 x 9 = 36.' },
        { enunciado: 'Una araña tiene 8 patas. ¿Cuántas patas tienen 5 arañas?', opciones: ['40 patas', '35 patas', '45 patas'], indiceCorrecto: 0, explicacion: '8 x 5 = 40 patas.' },
        { enunciado: '¿Cuánto es 7 x 7?', opciones: ['49', '42', '56'], indiceCorrecto: 0, explicacion: '7 x 7 = 49.' },
        { enunciado: '¿Qué número multiplicado por 6 da 48?', opciones: ['8', '7', '9'], indiceCorrecto: 0, explicacion: '6 x 8 = 48.' },
        { enunciado: '¿Cuánto es 9 x 9?', opciones: ['81', '72', '90'], indiceCorrecto: 0, explicacion: '9 x 9 = 81.' },
        { enunciado: 'En un huerto hay 7 filas con 5 árboles cada una. ¿Cuántos árboles hay?', opciones: ['35 árboles', '30 árboles', '40 árboles'], indiceCorrecto: 0, explicacion: '7 x 5 = 35 árboles.' },
        { enunciado: '¿Cuánto es 8 x 6?', opciones: ['48', '42', '54'], indiceCorrecto: 0, explicacion: '8 x 6 = 48.' },
        { enunciado: '¿Cuál es el doble de 3 x 7?', opciones: ['42', '21', '28'], indiceCorrecto: 0, explicacion: '3 x 7 = 21, y el doble es 42.' },
        { enunciado: '¿Cuánto es 10 x 9?', opciones: ['90', '80', '99'], indiceCorrecto: 0, explicacion: '10 x 9 = 90.' }
      ]
    };
  }

  private crearTestMat3(): TestTematico {
    return {
      id: 'mat-3',
      numero: 3,
      titulo: 'Reparto y Divisiones Exactas',
      icono: '➗',
      preguntas: [
        { enunciado: 'Si repartes 24 dulces entre 4 amigos en partes iguales, ¿cuántos recibe cada uno?', opciones: ['6 dulces', '5 dulces', '8 dulces'], indiceCorrecto: 0, explicacion: '24 ÷ 4 = 6 dulces.' },
        { enunciado: '¿Cuánto es 35 ÷ 5?', opciones: ['7', '6', '8'], indiceCorrecto: 0, explicacion: '5 x 7 = 35.' },
        { enunciado: 'Tienes 27 flores y haces ramos de 3 flores. ¿Cuántos ramos armas?', opciones: ['9 ramos', '8 ramos', '7 ramos'], indiceCorrecto: 0, explicacion: '27 ÷ 3 = 9 ramos.' },
        { enunciado: '¿Cuánto es 48 ÷ 6?', opciones: ['8', '7', '9'], indiceCorrecto: 0, explicacion: '6 x 8 = 48.' },
        { enunciado: 'Si 36 alumnos forman 6 equipos iguales, ¿cuántos niños hay en cada equipo?', opciones: ['6 niños', '5 niños', '7 niños'], indiceCorrecto: 0, explicacion: '36 ÷ 6 = 6 niños.' },
        { enunciado: '¿Cuánto es 63 ÷ 9?', opciones: ['7', '8', '6'], indiceCorrecto: 0, explicacion: '9 x 7 = 63.' },
        { enunciado: 'Repartes 40 galletas en 8 platos iguales. ¿Cuántas van en cada plato?', opciones: ['5 galletas', '4 galletas', '6 galletas'], indiceCorrecto: 0, explicacion: '40 ÷ 8 = 5 galletas.' },
        { enunciado: '¿Cuánto es 54 ÷ 6?', opciones: ['9', '8', '7'], indiceCorrecto: 0, explicacion: '6 x 9 = 54.' },
        { enunciado: 'Si 32 lápices se guardan en cajas de 8, ¿cuántas cajas se llenan?', opciones: ['4 cajas', '5 cajas', '3 cajas'], indiceCorrecto: 0, explicacion: '32 ÷ 8 = 4 cajas.' },
        { enunciado: '¿Cuánto es 45 ÷ 9?', opciones: ['5', '6', '4'], indiceCorrecto: 0, explicacion: '9 x 5 = 45.' },
        { enunciado: '¿Cuál es la mitad de 68?', opciones: ['34', '32', '36'], indiceCorrecto: 0, explicacion: '68 ÷ 2 = 34.' },
        { enunciado: '¿Cuánto es 72 ÷ 8?', opciones: ['9', '8', '7'], indiceCorrecto: 0, explicacion: '8 x 9 = 72.' },
        { enunciado: 'Tienes 21 fresas para 3 pasteles. ¿Cuántas fresas lleva cada pastel?', opciones: ['7 fresas', '6 fresas', '8 fresas'], indiceCorrecto: 0, explicacion: '21 ÷ 3 = 7 fresas.' },
        { enunciado: '¿Cuánto es 56 ÷ 7?', opciones: ['8', '7', '9'], indiceCorrecto: 0, explicacion: '7 x 8 = 56.' },
        { enunciado: 'Si 81 canicas se reparten entre 9 niños, ¿cuántas le tocan a cada uno?', opciones: ['9 canicas', '8 canicas', '10 canicas'], indiceCorrecto: 0, explicacion: '81 ÷ 9 = 9 canicas.' }
      ]
    };
  }

  private crearTestMat4(): TestTematico {
    return {
      id: 'mat-4',
      numero: 4,
      titulo: 'Fracciones Divertidas',
      icono: '🍕',
      preguntas: [
        { enunciado: 'Si cortas una pizza en 4 rebanadas iguales y te comes 1, ¿qué fracción comiste?', opciones: ['1/4 (un cuarto)', '1/2 (un medio)', '4/1'], indiceCorrecto: 0, explicacion: '1 rebanada de 4 partes iguales es 1/4.' },
        { enunciado: '¿Cuántos medios (1/2) forman una naranja entera?', opciones: ['2 medios', '4 medios', '3 medios'], indiceCorrecto: 0, explicacion: '1/2 + 1/2 = 1 entero.' },
        { enunciado: '¿Qué fracción es mayor: 1/2 de pastel o 1/4 del mismo pastel?', opciones: ['1/2 de pastel', '1/4 de pastel', 'Son iguales'], indiceCorrecto: 0, explicacion: '1/2 es el doble de 1/4.' },
        { enunciado: '¿Cuánto es 2/5 + 1/5?', opciones: ['3/5', '3/10', '2/5'], indiceCorrecto: 0, explicacion: '2/5 + 1/5 = 3/5.' },
        { enunciado: 'Si un chocolate tiene 8 cuadritos y compartes 4, ¿qué parte regalaste?', opciones: ['La mitad (4/8)', 'Un cuarto (2/8)', 'Todo (8/8)'], indiceCorrecto: 0, explicacion: '4 de 8 es la mitad.' },
        { enunciado: '¿Cuántos cuartos (1/4) forman un entero?', opciones: ['4 cuartos', '2 cuartos', '3 cuartos'], indiceCorrecto: 0, explicacion: '4/4 = 1 entero.' },
        { enunciado: '¿Cuánto es 3/6 + 2/6?', opciones: ['5/6', '5/12', '1/6'], indiceCorrecto: 0, explicacion: '3 + 2 = 5 sextos.' },
        { enunciado: 'Si de 10 globos 3 son azules, ¿qué fracción son azules?', opciones: ['3/10', '7/10', '10/3'], indiceCorrecto: 0, explicacion: '3 de un total de 10 es 3/10.' },
        { enunciado: '¿Qué fracción equivale a 1/2?', opciones: ['2/4', '1/4', '3/4'], indiceCorrecto: 0, explicacion: '2/4 representa exactamente la mitad.' },
        { enunciado: '¿Cuánto es 4/7 - 1/7?', opciones: ['3/7', '5/7', '3/14'], indiceCorrecto: 0, explicacion: '4 - 1 = 3 séptimos.' },
        { enunciado: 'Una hora tiene 60 minutos. ¿Cuántos minutos son 1/2 hora?', opciones: ['30 minutos', '15 minutos', '45 minutos'], indiceCorrecto: 0, explicacion: 'La mitad de 60 es 30.' },
        { enunciado: '¿Cuántos minutos son 1/4 de hora?', opciones: ['15 minutos', '30 minutos', '20 minutos'], indiceCorrecto: 0, explicacion: '60 ÷ 4 = 15 minutos.' },
        { enunciado: 'Si una barra se divide en 3 partes iguales, cada parte se llama:', opciones: ['Un tercio (1/3)', 'Un cuarto (1/4)', 'Un medio (1/2)'], indiceCorrecto: 0, explicacion: 'Dividir entre 3 produce tercios.' },
        { enunciado: '¿Cuánto es 5/8 + 3/8?', opciones: ['8/8 (1 entero)', '8/16', '2/8'], indiceCorrecto: 0, explicacion: '5/8 + 3/8 = 8/8 = 1.' },
        { enunciado: 'De 12 manzanas, te comes 1/3. ¿Cuántas manzanas comiste?', opciones: ['4 manzanas', '3 manzanas', '6 manzanas'], indiceCorrecto: 0, explicacion: '12 ÷ 3 = 4 manzanas.' }
      ]
    };
  }

  private crearTestMat5(): TestTematico {
    return {
      id: 'mat-5',
      numero: 5,
      titulo: 'Figuras Geométricas y Cuerpos',
      icono: '📐',
      preguntas: [
        { enunciado: '¿Cuántos lados iguales tiene un cuadrado?', opciones: ['4 lados iguales', '3 lados iguales', '5 lados iguales'], indiceCorrecto: 0, explicacion: 'El cuadrado tiene 4 lados iguales.' },
        { enunciado: '¿Qué figura geométrica tiene 3 lados y 3 vértices?', opciones: ['Triángulo', 'Rectángulo', 'Pentágono'], indiceCorrecto: 0, explicacion: 'Triángulo significa tres ángulos y tres lados.' },
        { enunciado: '¿Cuántos lados tiene un hexágono como las celdas de las abejas?', opciones: ['6 lados', '5 lados', '8 lados'], indiceCorrecto: 0, explicacion: 'Un hexágono tiene 6 lados.' },
        { enunciado: '¿A qué cuerpo geométrico se parece un dado?', opciones: ['Cubo', 'Esfera', 'Cilindro'], indiceCorrecto: 0, explicacion: 'Un dado es un cubo.' },
        { enunciado: '¿Cuánto mide el perímetro de un triángulo cuyos lados miden 5 cm cada uno?', opciones: ['15 cm', '10 cm', '25 cm'], indiceCorrecto: 0, explicacion: '5 + 5 + 5 = 15 cm.' },
        { enunciado: '¿A qué cuerpo geométrico se parece una pelota de fútbol?', opciones: ['Esfera', 'Cono', 'Prisma'], indiceCorrecto: 0, explicacion: 'Una pelota es una esfera.' },
        { enunciado: '¿Cuántos lados tiene un pentágono?', opciones: ['5 lados', '6 lados', '4 lados'], indiceCorrecto: 0, explicacion: 'Penta significa cinco.' },
        { enunciado: '¿Cuántos vértices (esquinas) tiene un rectángulo?', opciones: ['4 vértices', '3 vértices', '6 vértices'], indiceCorrecto: 0, explicacion: 'Tiene 4 esquinas.' },
        { enunciado: '¿Cuál es el perímetro de un cuadrado de 7 cm por lado?', opciones: ['28 cm', '14 cm', '49 cm'], indiceCorrecto: 0, explicacion: '7 x 4 = 28 cm.' },
        { enunciado: '¿Qué figura no tiene lados rectos ni vértices?', opciones: ['Círculo', 'Rombo', 'Trapecio'], indiceCorrecto: 0, explicacion: 'El círculo es una línea curva cerrada.' },
        { enunciado: '¿A qué cuerpo geométrico se parece una lata de refresco?', opciones: ['Cilindro', 'Pirámide', 'Cubo'], indiceCorrecto: 0, explicacion: 'Tiene dos bases circulares: es un cilindro.' },
        { enunciado: '¿Cuántos lados tiene un octágono (como la señal de ALTO)?', opciones: ['8 lados', '6 lados', '10 lados'], indiceCorrecto: 0, explicacion: 'Octa significa ocho.' },
        { enunciado: '¿Cómo se llama el ángulo que mide exactamente 90 grados (como la esquina de un libro)?', opciones: ['Ángulo recto', 'Ángulo agudo', 'Ángulo obtuso'], indiceCorrecto: 0, explicacion: '90° es un ángulo recto.' },
        { enunciado: '¿Cuántas caras cuadradas tiene un cubo?', opciones: ['6 caras', '4 caras', '8 caras'], indiceCorrecto: 0, explicacion: 'Un cubo tiene 6 caras iguales.' },
        { enunciado: '¿Cuál es el perímetro de un rectángulo de 6 cm de largo y 4 cm de ancho?', opciones: ['20 cm', '10 cm', '24 cm'], indiceCorrecto: 0, explicacion: '6 + 4 + 6 + 4 = 20 cm.' }
      ]
    };
  }

  private crearTestMat6(): TestTematico {
    return {
      id: 'mat-6',
      numero: 6,
      titulo: 'Reloj, Dinero y Medidas',
      icono: '⏰',
      preguntas: [
        { enunciado: '¿Cuántos minutos tiene 1 hora completa?', opciones: ['60 minutos', '30 minutos', '100 minutos'], indiceCorrecto: 0, explicacion: '1 hora = 60 minutos.' },
        { enunciado: 'Si un cuaderno cuesta $17 y pagas con un billete de $20, ¿cuánto cambio te dan?', opciones: ['$3', '$4', '$5'], indiceCorrecto: 0, explicacion: '20 - 17 = $3.' },
        { enunciado: '¿Cuántos centímetros hay en 1 metro?', opciones: ['100 cm', '10 cm', '1,000 cm'], indiceCorrecto: 0, explicacion: '1 metro = 100 cm.' },
        { enunciado: 'Si la clase empieza a las 9:00 y dura 45 minutos, ¿a qué hora termina?', opciones: ['9:45', '9:30', '10:00'], indiceCorrecto: 0, explicacion: '9:00 + 45 min = 9:45.' },
        { enunciado: '¿Qué unidad usas para medir el agua de una botella grande?', opciones: ['Litros', 'Kilómetros', 'Gramos'], indiceCorrecto: 0, explicacion: 'Los líquidos se miden en litros.' },
        { enunciado: '¿Cuántos gramos hay en 1 kilogramo?', opciones: ['1,000 gramos', '100 gramos', '500 gramos'], indiceCorrecto: 0, explicacion: '1 kg = 1,000 g.' },
        { enunciado: 'Si tienes 3 monedas de $10 y 4 monedas de $5, ¿cuánto dinero tienes?', opciones: ['$50', '$45', '$35'], indiceCorrecto: 0, explicacion: '30 + 20 = $50.' },
        { enunciado: '¿Cuántos días tiene una semana completa?', opciones: ['7 días', '5 días', '10 días'], indiceCorrecto: 0, explicacion: 'Lunes a domingo son 7 días.' },
        { enunciado: '¿Cuántos meses tiene 1 año?', opciones: ['12 meses', '10 meses', '14 meses'], indiceCorrecto: 0, explicacion: '1 año tiene 12 meses.' },
        { enunciado: '¿Qué instrumento sirve para medir la longitud de tu lápiz?', opciones: ['Regla graduada', 'Báscula', 'Reloj'], indiceCorrecto: 0, explicacion: 'La regla mide centímetros y milímetros.' },
        { enunciado: 'Si son las 3:30 y pasan 30 minutos, ¿qué hora es?', opciones: ['4:00', '3:60', '4:30'], indiceCorrecto: 0, explicacion: '30 + 30 min = 1 hora más (4:00).' },
        { enunciado: '¿Cuántos metros hay en 1 kilómetro?', opciones: ['1,000 metros', '100 metros', '500 metros'], indiceCorrecto: 0, explicacion: 'Kilo significa mil (1,000 m).' },
        { enunciado: 'Un jugo cuesta $12 y una torta $25. ¿Cuánto pagas por los dos?', opciones: ['$37', '$35', '$47'], indiceCorrecto: 0, explicacion: '12 + 25 = $37.' },
        { enunciado: '¿Cuántos segundos tiene 1 minuto?', opciones: ['60 segundos', '30 segundos', '100 segundos'], indiceCorrecto: 0, explicacion: '1 minuto = 60 segundos.' },
        { enunciado: '¿Qué pesa más: 1 kilogramo de hierro o 1 kilogramo de algodón?', opciones: ['Pesan lo mismo (1 kg)', 'El hierro', 'El algodón'], indiceCorrecto: 0, explicacion: 'Ambos pesan exactamente 1 kilogramo.' }
      ]
    };
  }

  private crearTestMat7(): TestTematico {
    return {
      id: 'mat-7',
      numero: 7,
      titulo: 'Valor Posicional y Series Numéricas',
      icono: '🔢',
      preguntas: [
        { enunciado: 'En el número 482, ¿qué valor tiene el dígito 8?', opciones: ['80 (8 decenas)', '8 (8 unidades)', '800 (8 centenas)'], indiceCorrecto: 0, explicacion: 'El 8 está en las decenas: vale 80.' },
        { enunciado: '¿Qué número sigue en la serie: 5, 10, 15, 20, ___?', opciones: ['25', '22', '30'], indiceCorrecto: 0, explicacion: 'La serie avanza de 5 en 5.' },
        { enunciado: '¿Cómo se escribe con cifras "trescientos nueve"?', opciones: ['309', '390', '3009'], indiceCorrecto: 0, explicacion: '3 centenas, 0 decenas y 9 unidades = 309.' },
        { enunciado: '¿Cuál es el número mayor: 789, 798 o 879?', opciones: ['879', '798', '789'], indiceCorrecto: 0, explicacion: '879 tiene 8 centenas.' },
        { enunciado: '¿Qué número sigue en: 100, 90, 80, 70, ___?', opciones: ['60', '50', '65'], indiceCorrecto: 0, explicacion: 'Desciende de 10 en 10.' },
        { enunciado: '¿Cuántas centenas tiene el número 650?', opciones: ['6 centenas', '5 centenas', '65 centenas'], indiceCorrecto: 0, explicacion: '600 = 6 centenas.' },
        { enunciado: '¿Qué número se forma con 5 centenas, 4 decenas y 2 unidades?', opciones: ['542', '524', '452'], indiceCorrecto: 0, explicacion: '500 + 40 + 2 = 542.' },
        { enunciado: '¿Cuál es el número anterior a 1,000?', opciones: ['999', '990', '1,001'], indiceCorrecto: 0, explicacion: '1,000 - 1 = 999.' },
        { enunciado: '¿Qué número sigue en: 3, 6, 9, 12, ___?', opciones: ['15', '14', '18'], indiceCorrecto: 0, explicacion: 'Avanza de 3 en 3.' },
        { enunciado: '¿Cuál de estos números es PAR?', opciones: ['46', '35', '71'], indiceCorrecto: 0, explicacion: 'Termina en 6, por lo tanto es par.' },
        { enunciado: '¿Cuál de estos números es IMPAR?', opciones: ['83', '24', '90'], indiceCorrecto: 0, explicacion: 'Termina en 3, es impar.' },
        { enunciado: 'Redondea 68 a la decena más cercana:', opciones: ['70', '60', '65'], indiceCorrecto: 0, explicacion: '68 está más cerca de 70.' },
        { enunciado: '¿Qué número está justo a la mitad entre 20 y 30?', opciones: ['25', '24', '26'], indiceCorrecto: 0, explicacion: '25 está a 5 unidades de ambos.' },
        { enunciado: '¿Cuántas unidades hay en 4 decenas?', opciones: ['40 unidades', '4 unidades', '400 unidades'], indiceCorrecto: 0, explicacion: '4 x 10 = 40 unidades.' },
        { enunciado: '¿Qué número sigue en: 2, 4, 8, 16, ___?', opciones: ['32', '20', '24'], indiceCorrecto: 0, explicacion: 'Cada número se multiplica por 2.' }
      ]
    };
  }

  private crearTestLec1(): TestTematico {
    return {
      id: 'lec-1',
      numero: 1,
      titulo: 'Cuentos Clásicos',
      icono: '📖',
      preguntas: [
        { enunciado: 'En "Los Tres Cerditos", ¿por qué resistió la casa del hermano mayor?', opciones: ['Porque la construyó con ladrillos y dedicación', 'Porque era de madera', 'Porque estaba escondida'], indiceCorrecto: 0, explicacion: 'Los ladrillos resistieron los soplidos del lobo.' },
        { enunciado: '¿Qué llevaba Caperucita Roja en su cesta para su abuela?', opciones: ['Pan y miel', 'Frutas y queso', 'Libros'], indiceCorrecto: 0, explicacion: 'Llevaba pan y miel.' },
        { enunciado: 'En "El Patito Feo", ¿en qué ave se transformó?', opciones: ['En un cisne blanco', 'En un águila', 'En un flamenco'], indiceCorrecto: 0, explicacion: 'Descubrió que era un cisne.' },
        { enunciado: '¿Cómo se llamaba el fiel escudero de Don Quijote?', opciones: ['Sancho Panza', 'Guillermo Tell', 'Geppetto'], indiceCorrecto: 0, explicacion: 'Sancho Panza lo acompañó.' },
        { enunciado: '¿Qué enseñanza deja "La Tortuga y la Liebre"?', opciones: ['La constancia vence a la arrogancia', 'Es mejor dormir en la carrera', 'Correr sin mirar'], indiceCorrecto: 0, explicacion: 'Paso a paso llegó a la meta.' },
        { enunciado: '¿Quién fabricó a Pinocho de un tronco de madera?', opciones: ['Geppetto', 'Merlín', 'Simbad'], indiceCorrecto: 0, explicacion: 'El carpintero Geppetto lo talló con cariño.' },
        { enunciado: '¿Qué le ocurría a Pinocho cada vez que decía una mentira?', opciones: ['Le crecía la nariz', 'Se volvía invisible', 'Se dormía'], indiceCorrecto: 0, explicacion: 'Su nariz crecía al mentir.' },
        { enunciado: 'En "Ricitos de Oro", ¿de quién era la silla y la cama que le quedaron perfectas?', opciones: ['Del Osito pequeño', 'De Papá Oso', 'De Mamá Osa'], indiceCorrecto: 0, explicacion: 'Eran justo de su tamaño.' },
        { enunciado: '¿Qué perdió Cenicienta al salir corriendo del baile a medianoche?', opciones: ['Una zapatilla de cristal', 'Su corona', 'Su bolso'], indiceCorrecto: 0, explicacion: 'Dejó una zapatilla en la escalinata.' },
        { enunciado: 'En "Hansel y Gretel", ¿de qué estaba hecha la casita del bosque?', opciones: ['De pan de jengibre, dulces y caramelos', 'De piedras preciosas', 'De hielo'], indiceCorrecto: 0, explicacion: 'Estaba cubierta de golosinas.' },
        { enunciado: '¿Quién ayudó a Aladdín al frotar una lámpara antigua?', opciones: ['Un Genio mágico', 'Un dragón', 'Un duende'], indiceCorrecto: 0, explicacion: 'El Genio le concedió deseos.' },
        { enunciado: 'En "Pedro y el Lobo", ¿qué instrumento representa a Pedro en el cuento musical?', opciones: ['Los violines (cuerdas)', 'Los tambores', 'La tuba'], indiceCorrecto: 0, explicacion: 'Cada personaje tiene su instrumento.' },
        { enunciado: '¿Qué fruta mordió Blancanieves en el bosque?', opciones: ['Una manzana envenenada', 'Una pera', 'Una naranja'], indiceCorrecto: 0, explicacion: 'La reina disfrazada le dio una manzana.' },
        { enunciado: 'En "El Gato con Botas", ¿qué pidió el gato a su amo para ayudarlo?', opciones: ['Un par de botas y un saco', 'Un castillo', 'Un caballo blanco'], indiceCorrecto: 0, explicacion: 'Con botas y un saco usó su ingenio.' },
        { enunciado: '¿Cómo terminan tradicionalmente muchos cuentos clásicos?', opciones: ['"Colorín colorado, este cuento se ha acabado"', '"Había una vez"', '"Érase que se era"'], indiceCorrecto: 0, explicacion: 'Es la fórmula clásica de cierre.' }
      ]
    };
  }

  private crearTestLec2(): TestTematico {
    return {
      id: 'lec-2',
      numero: 2,
      titulo: 'Fábulas y Moralejas',
      icono: '🦊',
      preguntas: [
        { enunciado: '¿Qué es la moraleja de una fábula?', opciones: ['La enseñanza o consejo que deja la historia', 'El nombre del autor', 'El dibujo de la portada'], indiceCorrecto: 0, explicacion: 'Las fábulas dejan una enseñanza moral.' },
        { enunciado: 'En "El León y el Ratón", ¿cómo ayudó el pequeño ratón al león?', opciones: ['Royendo la red de los cazadores para liberarlo', 'Trayéndole comida', 'Llamando a otros leones'], indiceCorrecto: 0, explicacion: 'Hasta los más pequeños pueden ayudar a los grandes.' },
        { enunciado: 'En "La Cigarra y la Hormiga", ¿qué hacía la hormiga durante el verano?', opciones: ['Guardaba alimento para el invierno', 'Dormía todo el día', 'Tocaba la guitarra'], indiceCorrecto: 0, explicacion: 'Trabajó con previsión.' },
        { enunciado: 'En "El Pastorcito Mentiroso", ¿por qué nadie le creyó cuando llegó el lobo de verdad?', opciones: ['Porque había dicho muchas mentiras antes', 'Porque estaba muy lejos', 'Porque nadie tenía teléfono'], indiceCorrecto: 0, explicacion: 'Quien miente pierde la confianza.' },
        { enunciado: '¿Quiénes suelen ser los protagonistas de las fábulas?', opciones: ['Animales que hablan y actúan como personas', 'Robots espaciales', 'Automóviles'], indiceCorrecto: 0, explicacion: 'Usan animales personificados.' },
        { enunciado: 'En "La Zorra y las Uvas", ¿qué dijo la zorra al no alcanzar las uvas altas?', opciones: ['"No importa, seguro están verdes"', '"Pediré ayuda"', '"Construiré una escalera"'], indiceCorrecto: 0, explicacion: 'Enseña a no despreciar lo que cuesta esfuerzo lograr.' },
        { enunciado: 'En "El Cuervo y la Jarra", ¿cómo logró el cuervo beber el agua del fondo?', opciones: ['Echando piedritas hasta que subió el nivel del agua', 'Rompiendo la jarra', 'Volando lejos'], indiceCorrecto: 0, explicacion: 'El ingenio y la paciencia resuelven problemas difíciles.' },
        { enunciado: '¿Qué famoso escritor griego escribió cientos de fábulas como "La Tortuga y la Liebre"?', opciones: ['Esopo', 'Homero', 'Arquímedes'], indiceCorrecto: 0, explicacion: 'Esopo es el fabulista más célebre de la antigüedad.' },
        { enunciado: 'En "La Gallina de los Huevos de Oro", ¿qué pasó por la codicia de sus dueños?', opciones: ['Se quedaron sin la gallina y sin más oro', 'Se volvieron reyes', 'Tuvieron cien gallinas'], indiceCorrecto: 0, explicacion: 'La avaricia hace perder lo que ya se tiene.' },
        { enunciado: 'En "El Ratón de Campo y el Ratón de Ciudad", ¿qué prefirió el ratón de campo?', opciones: ['Vivir tranquilo y seguro aunque con comida sencilla', 'Quedarse entre peligros', 'Vivir en un barco'], indiceCorrecto: 0, explicacion: 'Vale más la paz que el lujo con peligro.' },
        { enunciado: 'En "La Paloma y la Hormiga", ¿cómo salvó la paloma a la hormiga del río?', opciones: ['Dejando caer una hoja para que subiera en ella', 'Nadando bajo el agua', 'Llamando al viento'], indiceCorrecto: 0, explicacion: 'Una buena acción siempre trae otra de vuelta.' },
        { enunciado: '¿Qué cualidad representa casi siempre el zorro en las fábulas?', opciones: ['Astucia', 'Lentitud', 'Pereza'], indiceCorrecto: 0, explicacion: 'El zorro simboliza la astucia.' },
        { enunciado: '¿Qué valor enseña "El Congreso de los Ratones" (ponerle el cascabel al gato)?', opciones: ['Es fácil proponer ideas, lo difícil es llevarlas a cabo', 'Los gatos usan cascabel', 'Hay que hacer fiestas'], indiceCorrecto: 0, explicacion: 'Hablar es más fácil que actuar.' },
        { enunciado: 'En "El Perro y su Reflejo", ¿por qué perdió su hueso el perro?', opciones: ['Por ladrar al reflejo del agua queriendo otro hueso', 'Porque se lo regaló a un amigo', 'Porque lo enterró'], indiceCorrecto: 0, explicacion: 'Por querer lo ajeno perdió lo suyo.' },
        { enunciado: '¿Cuál es la diferencia principal entre una fábula y una noticia?', opciones: ['La fábula es un relato ficticio con moraleja; la noticia informa hechos reales', 'La noticia tiene animales que hablan', 'Son exactamente iguales'], indiceCorrecto: 0, explicacion: 'La fábula es literaria y didáctica.' }
      ]
    };
  }

  private crearTestLec3(): TestTematico {
    return {
      id: 'lec-3',
      numero: 3,
      titulo: 'Leyendas Tradicionales',
      icono: '🌋',
      preguntas: [
        { enunciado: 'Según la leyenda mexicana, ¿qué animal le regaló el fuego a los humanos?', opciones: ['El tlacuache (con su cola)', 'El colibrí', 'La lechuza'], indiceCorrecto: 0, explicacion: 'Por eso su cola quedó sin pelo según la leyenda.' },
        { enunciado: 'En la leyenda del Popocatépetl e Iztaccíhuatl, ¿quiénes eran los protagonistas?', opciones: ['Un valiente guerrero y una princesa', 'Dos hermanos pescadores', 'Un rey y un dragón'], indiceCorrecto: 0, explicacion: 'Fueron convertidos en dos volcanes.' },
        { enunciado: 'Según la leyenda maya, ¿para qué crearon los dioses al colibrí?', opciones: ['Para llevar buenos deseos y pensamientos de un lugar a otro', 'Para cuidar el oro', 'Para hacer llover'], indiceCorrecto: 0, explicacion: 'Es el mensajero de buenos deseos.' },
        { enunciado: '¿Qué es una leyenda?', opciones: ['Un relato tradicional que mezcla hechos reales con fantasía', 'Una noticia del periódico de hoy', 'Una receta de cocina'], indiceCorrecto: 0, explicacion: 'Se transmite de generación en generación.' },
        { enunciado: 'En la leyenda del Conejo en la Luna, ¿por qué Quetzalcóatl puso su figura en la Luna?', opciones: ['Por la generosidad del conejo al ofrecerse para ayudarlo', 'Porque el conejo sabía volar', 'Porque era muy rápido'], indiceCorrecto: 0, explicacion: 'Premió su bondad y generosidad.' },
        { enunciado: 'Según la leyenda del maíz, ¿qué insecto ayudó a Quetzalcóatl a sacar los granos de la montaña?', opciones: ['La hormiga roja', 'La mariposa', 'El grillo'], indiceCorrecto: 0, explicacion: 'La hormiga conocía el camino al Tonacatépetl.' },
        { enunciado: 'En la leyenda del callejón del Beso en Guanajuato, ¿de qué color eran los balcones?', opciones: ['Muy cercanos casi tocándose', 'De oro puro', 'Subterráneos'], indiceCorrecto: 0, explicacion: 'Es una leyenda famosa de Guanajuato.' },
        { enunciado: '¿Cómo se transmitían originalmente las leyendas antes de imprimirse en libros?', opciones: ['De forma oral, contadas de abuelos a nietos', 'Por correo electrónico', 'Por televisión'], indiceCorrecto: 0, explicacion: 'Forman parte de la tradición oral.' },
        { enunciado: 'Según la leyenda, ¿por qué el cempasúchil tiene color naranja brillante como el sol?', opciones: ['Para iluminar el camino de regreso en Día de Muertos', 'Porque crece en el mar', 'Porque es de plástico'], indiceCorrecto: 0, explicacion: 'Es la flor tradicional de veinte pétalos.' },
        { enunciado: 'En la leyenda del Espantapájaros, ¿qué deseaba más que nada el muñeco de paja?', opciones: ['Tener un corazón para sentir y hacer amigos', 'Tener alas de hierro', 'Vivir bajo el mar'], indiceCorrecto: 0, explicacion: 'Valora la amistad y la bondad.' },
        { enunciado: '¿Qué elemento de la naturaleza explican muchas leyendas indígenas?', opciones: ['El origen de volcanes, flores, aves y estrellas', 'Cómo reparar computadoras', 'Los horarios del tren'], indiceCorrecto: 0, explicacion: 'Explican fenómenos naturales de forma poética.' },
        { enunciado: 'En la leyenda de la Tortuga Gigante, ¿por qué se formaron las islas?', opciones: ['Sobre el caparazón de una tortuga ancestral', 'Con cajas de cartón', 'Con nubes'], indiceCorrecto: 0, explicacion: 'Es un mito tradicional de creación.' },
        { enunciado: '¿Qué diferencia a una leyenda de un cuento totalmente inventado?', opciones: ['La leyenda suele situarse en un lugar real y tiempo histórico', 'La leyenda no tiene personajes', 'El cuento no tiene inicio'], indiceCorrecto: 0, explicacion: 'Parte de un lugar o personaje real.' },
        { enunciado: 'Según la leyenda, ¿qué anuncia el canto del cenzontle?', opciones: ['Cuatrocientas voces que alegran el campo', 'Una tormenta de nieve', 'El fin del verano'], indiceCorrecto: 0, explicacion: 'Cenzontle significa "ave de las cuatrocientas voces".' },
        { enunciado: '¿Por qué es valioso leer leyendas de nuestro país?', opciones: ['Porque conservan nuestra cultura, historia e imaginación', 'Para olvidar nuestras raíces', 'Para no leer cuentos'], indiceCorrecto: 0, explicacion: 'Fortalecen la identidad cultural.' }
      ]
    };
  }

  private crearTestLec4(): TestTematico {
    return {
      id: 'lec-4',
      numero: 4,
      titulo: 'Poemas y Rimas',
      icono: '🎵',
      preguntas: [
        { enunciado: '¿Qué palabra rima con "estrella"?', opciones: ['Bella', 'Sol', 'Nube'], indiceCorrecto: 0, explicacion: 'Estrella y bella terminan en -ella.' },
        { enunciado: '¿Cómo se llama cada línea de un poema?', opciones: ['Verso', 'Párrafo', 'Capítulo'], indiceCorrecto: 0, explicacion: 'Cada línea es un verso.' },
        { enunciado: '¿Cómo se llama el conjunto de versos separados por un espacio en un poema?', opciones: ['Estrofa', 'Oración', 'Índice'], indiceCorrecto: 0, explicacion: 'Los versos se agrupan en estrofas.' },
        { enunciado: '¿Qué palabra rima con "canción"?', opciones: ['Corazón', 'Guitarra', 'Canto'], indiceCorrecto: 0, explicacion: 'Terminan en -ón.' },
        { enunciado: '¿Para qué sirven los poemas principalmente?', opciones: ['Para expresar emociones, belleza y sentimientos con ritmo', 'Para dar instrucciones de armado', 'Para listar precios'], indiceCorrecto: 0, explicacion: 'La poesía transmite sentimientos con arte.' },
        { enunciado: '¿Qué palabra rima con "mariposa"?', opciones: ['Rosa', 'Vuelo', 'Jardín'], indiceCorrecto: 0, explicacion: 'Mariposa y rosa terminan en -osa.' },
        { enunciado: 'Completa el verso: "Cultivo una rosa blanca, en junio como en ___"', opciones: ['Enero', 'Verano', 'Abril'], indiceCorrecto: 0, explicacion: 'Famoso poema de José Martí.' },
        { enunciado: '¿Qué palabra rima con "luna"?', opciones: ['Cuna', 'Estrella', 'Noche'], indiceCorrecto: 0, explicacion: 'Luna y cuna terminan en -una.' },
        { enunciado: '¿Cómo se llama la coincidencia de sonidos al final de dos versos?', opciones: ['Rima', 'Título', 'Acento'], indiceCorrecto: 0, explicacion: 'La rima da musicalidad al poema.' },
        { enunciado: '¿Qué palabra rima con "alegría"?', opciones: ['Día', 'Tristeza', 'Juego'], indiceCorrecto: 0, explicacion: 'Alegría y día terminan en -ía.' },
        { enunciado: 'En "Tus ojos son dos luceros", ¿qué recurso poético se usa?', opciones: ['Metáfora (comparación poética)', 'Suma matemática', 'Instrucción'], indiceCorrecto: 0, explicacion: 'Compara los ojos con estrellas brillantes.' },
        { enunciado: '¿Qué palabra rima con "camino"?', opciones: ['Destino', 'Paso', 'Calle'], indiceCorrecto: 0, explicacion: 'Camino y destino terminan en -ino.' },
        { enunciado: '¿Qué tipo de poema breve japonés tiene 3 versos sobre la naturaleza?', opciones: ['Haiku', 'Novela', 'Fábula'], indiceCorrecto: 0, explicacion: 'El haiku captura un instante natural.' },
        { enunciado: '¿Qué palabra rima con "ventana"?', opciones: ['Mañana', 'Puerta', 'Casa'], indiceCorrecto: 0, explicacion: 'Ventana y mañana terminan en -ana.' },
        { enunciado: 'Al recitar un poema en voz alta, ¿qué debemos cuidar?', opciones: ['La entonación, las pausas y la expresión', 'Leer lo más rápido posible sin respirar', 'Gritar'], indiceCorrecto: 0, explicacion: 'La entonación transmite la emoción del poema.' }
      ]
    };
  }

  private crearTestLec5(): TestTematico {
    return {
      id: 'lec-5',
      numero: 5,
      titulo: 'Estructura del Cuento',
      icono: '🧩',
      preguntas: [
        { enunciado: '¿Cuáles son las 3 partes principales de un cuento?', opciones: ['Inicio, desarrollo (nudo) y desenlace (final)', 'Título, índice y portada', 'Suma, resta y total'], indiceCorrecto: 0, explicacion: 'Inicio, nudo y desenlace.' },
        { enunciado: '¿En qué parte del cuento aparece el problema o conflicto principal?', opciones: ['En el desarrollo o nudo', 'En los agradecimientos', 'En el código de barras'], indiceCorrecto: 0, explicacion: 'El nudo presenta el reto.' },
        { enunciado: '¿Con qué frase suelen comenzar muchos cuentos tradicionales?', opciones: ['"Había una vez..."', '"Colorín colorado..."', '"En resumen..."'], indiceCorrecto: 0, explicacion: '"Había una vez..." introduce el inicio.' },
        { enunciado: '¿Cómo se llama el personaje principal de una historia?', opciones: ['Protagonista', 'Narrador', 'Ilustrador'], indiceCorrecto: 0, explicacion: 'Vive la aventura principal.' },
        { enunciado: '¿Quién es el narrador en un cuento?', opciones: ['La voz que cuenta lo que sucede en la historia', 'Quien imprime el libro', 'Quien vende el libro'], indiceCorrecto: 0, explicacion: 'Relata los hechos.' },
        { enunciado: '¿En qué parte del cuento se resuelve el problema?', opciones: ['En el desenlace', 'En el título', 'En la portada'], indiceCorrecto: 0, explicacion: 'El desenlace cierra la historia.' },
        { enunciado: '¿Qué se presenta en el inicio de un cuento?', opciones: ['Los personajes, el lugar y el tiempo', 'Solo el final', 'Las preguntas del examen'], indiceCorrecto: 0, explicacion: 'Sitúa al lector en la historia.' },
        { enunciado: '¿Quién dibuja las escenas que acompañan un cuento infantil?', opciones: ['El ilustrador', 'El panadero', 'El piloto'], indiceCorrecto: 0, explicacion: 'Las ilustraciones dan vida visual al texto.' },
        { enunciado: '¿Cómo se llama el lugar donde ocurre la historia (bosque, castillo, ciudad)?', opciones: ['Escenario o ambiente', 'Índice', 'Capítulo'], indiceCorrecto: 0, explicacion: 'Es el espacio físico del relato.' },
        { enunciado: '¿Qué signo se usa en los cuentos cuando habla un personaje?', opciones: ['Guion largo (—)', 'Signo de porcentaje (%)', 'Asterisco (*)'], indiceCorrecto: 0, explicacion: 'El guion largo indica diálogos.' },
        { enunciado: '¿Cómo se llama el personaje que se opone al protagonista?', opciones: ['Antagonista', 'Narrador', 'Autor'], indiceCorrecto: 0, explicacion: 'Crea el obstáculo que el héroe debe superar.' },
        { enunciado: '¿Qué son los personajes secundarios?', opciones: ['Quienes acompañan o ayudan al protagonista', 'Los que no aparecen nunca', 'Los números de página'], indiceCorrecto: 0, explicacion: 'Apoyan el desarrollo de la trama.' },
        { enunciado: '¿Para qué sirve el título de un cuento?', opciones: ['Para atraer al lector y dar idea de la historia', 'Para contar las letras', 'Para cerrar el libro'], indiceCorrecto: 0, explicacion: 'Es el nombre de la obra.' },
        { enunciado: 'Si un cuento está escrito en primera persona ("Yo caminé por el bosque"), ¿quién narra?', opciones: ['El propio protagonista', 'Un extraño fuera del cuento', 'Nadie'], indiceCorrecto: 0, explicacion: 'Usa el pronombre "yo".' },
        { enunciado: '¿Qué elemento hace más emocionante el nudo de un cuento?', opciones: ['La aventura, el misterio o el reto a resolver', 'Una lista de compras', 'Una página en blanco'], indiceCorrecto: 0, explicacion: 'Mantiene el interés del lector.' }
      ]
    };
  }

  private crearTestLec6(): TestTematico {
    return {
      id: 'lec-6',
      numero: 6,
      titulo: 'Idea Principal y Detalles',
      icono: '🔎',
      preguntas: [
        { enunciado: 'Lee: "Las abejas visitan las flores para recoger néctar y llevar polen de una planta a otra". ¿De qué trata el texto?', opciones: ['Del trabajo de las abejas en las flores', 'De cómo hacer pasteles', 'De los peces del mar'], indiceCorrecto: 0, explicacion: 'Trata de las abejas y la polinización.' },
        { enunciado: 'Lee: "Sofía guardó su paraguas y sus botas porque el cielo estaba despejado". ¿Cómo estaba el clima?', opciones: ['Soleado y sin lluvia', 'Tormentoso', 'Nevando'], indiceCorrecto: 0, explicacion: 'El cielo despejado indica buen clima.' },
        { enunciado: '¿Para qué sirve el título de una lectura?', opciones: ['Para darnos una pista del tema principal', 'Para adornar la última página', 'Para contar las palabras'], indiceCorrecto: 0, explicacion: 'Anticipa el tema.' },
        { enunciado: 'Lee: "El camaleón cambia el color de su piel para esconderse de sus depredadores". ¿Por qué cambia de color?', opciones: ['Para protegerse y camuflarse', 'Porque tiene frío', 'Porque quiere dormir'], indiceCorrecto: 0, explicacion: 'Se camufla para protegerse.' },
        { enunciado: 'Si no entiendes una palabra mientras lees, ¿qué debes hacer?', opciones: ['Leer la oración completa o buscarla en el diccionario', 'Cerrar el libro y rendirte', 'Saltarte toda la página'], indiceCorrecto: 0, explicacion: 'El contexto y el diccionario ayudan.' },
        { enunciado: 'Lee: "Mateo preparó su mochila, revisó sus lápices y puso su despertador". ¿Qué hará Mateo mañana?', opciones: ['Irá a la escuela', 'Irá a nadar al mar', 'Se irá de vacaciones sin mochila'], indiceCorrecto: 0, explicacion: 'Prepara sus útiles escolares.' },
        { enunciado: 'Lee: "Los pingüinos tienen plumas muy juntas y una capa de grasa bajo la piel". ¿Para qué les sirve esto?', opciones: ['Para resistir el frío helado', 'Para volar muy alto', 'Para vivir en el desierto'], indiceCorrecto: 0, explicacion: 'Los protege de temperaturas bajo cero.' },
        { enunciado: '¿Qué es un resumen de un texto?', opciones: ['Contar con pocas palabras las ideas más importantes', 'Copiar todo el libro letra por letra', 'Inventar otro cuento'], indiceCorrecto: 0, explicacion: 'Sintetiza lo esencial.' },
        { enunciado: 'Lee: "Aunque era pequeño, el colibrí batió sus alas velozmente y cruzó el jardín". ¿Cómo volaba el colibrí?', opciones: ['Muy rápido', 'Muy lento', 'Caminando'], indiceCorrecto: 0, explicacion: '"Velozmente" significa muy rápido.' },
        { enunciado: 'Lee: "Las raíces sostienen al árbol y absorben agua de la tierra". ¿Cuál es la idea principal?', opciones: ['Las funciones importantes de las raíces', 'El color de las hojas', 'Cómo cortar madera'], indiceCorrecto: 0, explicacion: 'Explica qué hacen las raíces.' },
        { enunciado: 'Lee: "Elena sonrió al ver el pastel con ocho velitas encendidas". ¿Qué celebraba Elena?', opciones: ['Su cumpleaños número 8', 'Año Nuevo', 'El día del árbol'], indiceCorrecto: 0, explicacion: 'Ocho velitas representan 8 años.' },
        { enunciado: '¿Qué son los "detalles" en un párrafo?', opciones: ['Datos que explican o amplían la idea principal', 'Los errores de impresión', 'Solo los dibujos'], indiceCorrecto: 0, explicacion: 'Aportan información específica.' },
        { enunciado: 'Lee: "El delfín sale a la superficie del mar cada pocos minutos porque respira aire". ¿Qué tipo de animal es el delfín?', opciones: ['Un mamífero marino', 'Un pez con branquias', 'Un reptil'], indiceCorrecto: 0, explicacion: 'Respira aire por su espiráculo.' },
        { enunciado: '¿Qué debes hacer después de leer un texto para comprobar que lo comprendiste?', opciones: ['Explicarlo con tus propias palabras', 'Olvidarlo de inmediato', 'Contar las comas'], indiceCorrecto: 0, explicacion: 'Parafrasear demuestra comprensión.' },
        { enunciado: 'Lee: "Gracias a la lluvia de primavera, el campo se llenó de flores silvestres". ¿Cuál fue la causa de que nacieran flores?', opciones: ['La lluvia de primavera', 'El invierno frío', 'El viento fuerte'], indiceCorrecto: 0, explicacion: 'La lluvia permitió que florecieran.' }
      ]
    };
  }

  private crearTestLec7(): TestTematico {
    return {
      id: 'lec-7',
      numero: 7,
      titulo: 'Textos Informativos y Enciclopedias',
      icono: '📰',
      preguntas: [
        { enunciado: '¿Cuál es el propósito principal de un texto informativo?', opciones: ['Enseñar datos reales y verdaderos sobre un tema', 'Contar un cuento de hadas', 'Hacer reír con chistes'], indiceCorrecto: 0, explicacion: 'Transmite conocimiento objetivo.' },
        { enunciado: '¿Dónde buscas el significado y la ortografía de una palabra?', opciones: ['En el diccionario', 'En un libro de cuentos', 'En un mapa'], indiceCorrecto: 0, explicacion: 'El diccionario ordena las palabras alfabéticamente.' },
        { enunciado: '¿Para qué sirve el índice al principio de un libro?', opciones: ['Para encontrar rápido en qué página está cada tema', 'Para saber el precio del libro', 'Para dibujar'], indiceCorrecto: 0, explicacion: 'Organiza los capítulos y páginas.' },
        { enunciado: '¿Qué son los subtítulos en un artículo informativo?', opciones: ['Títulos pequeños que dividen el texto por subtemas', 'Los nombres de los lectores', 'Los números de página'], indiceCorrecto: 0, explicacion: 'Facilitan localizar información específica.' },
        { enunciado: '¿Para qué sirven las fotografías y esquemas en una enciclopedia?', opciones: ['Para visualizar mejor lo que explica el texto', 'Para ocupar espacio vacío', 'Para reemplazar toda la lectura'], indiceCorrecto: 0, explicacion: 'Apoyan la comprensión visual.' },
        { enunciado: '¿Cómo están ordenadas las palabras en un diccionario?', opciones: ['En orden alfabético (de la A a la Z)', 'Por tamaño de letra', 'Al azar'], indiceCorrecto: 0, explicacion: 'El orden alfabético permite buscar rápido.' },
        { enunciado: '¿Qué es una biografía?', opciones: ['La historia de la vida real de una persona', 'Un cuento de animales', 'Una receta de cocina'], indiceCorrecto: 0, explicacion: 'Narra hechos reales de alguien.' },
        { enunciado: '¿Qué es un instructivo?', opciones: ['Un texto que explica paso a paso cómo hacer o armar algo', 'Una canción de cuna', 'Una leyenda antigua'], indiceCorrecto: 0, explicacion: 'Guía con materiales y pasos ordenados.' },
        { enunciado: '¿Qué palabras suelen iniciar cada paso de un instructivo?', opciones: ['Verbos de acción (Recorta, Pega, Mezcla)', 'Había una vez', 'Colorín colorado'], indiceCorrecto: 0, explicacion: 'Indican la acción exacta a realizar.' },
        { enunciado: '¿Qué es una infografía?', opciones: ['Una lámina visual que combina imágenes breves y datos clave', 'Un libro sin dibujos', 'Una carta personal'], indiceCorrecto: 0, explicacion: 'Resume información de forma gráfica.' },
        { enunciado: '¿Qué significa la palabra "glosario" al final de un libro de ciencias?', opciones: ['Lista de palabras difíciles con su definición', 'Lista de autores', 'Índice de dibujos'], indiceCorrecto: 0, explicacion: 'Aclara términos técnicos del libro.' },
        { enunciado: '¿Cuál de estos es un texto informativo?', opciones: ['Un artículo sobre cómo viven las tortugas marinas', 'El cuento de Caperucita Roja', 'Un poema a la luna'], indiceCorrecto: 0, explicacion: 'Brinda datos reales de la naturaleza.' },
        { enunciado: '¿Qué es el "pie de foto" debajo de una imagen?', opciones: ['Una breve oración que explica lo que muestra la foto', 'El nombre de la imprenta', 'La fecha de hoy'], indiceCorrecto: 0, explicacion: 'Describe la ilustración.' },
        { enunciado: 'Si quieres saber cómo estará el clima mañana, ¿qué sección del periódico lees?', opciones: ['Pronóstico del tiempo', 'Deportes', 'Clasificados'], indiceCorrecto: 0, explicacion: 'Informa temperatura y lluvias.' },
        { enunciado: '¿Por qué es importante verificar que un texto informativo sea confiable?', opciones: ['Para aprender datos verdaderos y comprobados', 'Porque no importa si es mentira', 'Para leer menos'], indiceCorrecto: 0, explicacion: 'Las fuentes confiables garantizan información real.' }
      ]
    };
  }

  private crearTestAmb1(): TestTematico {
    return {
      id: 'amb-1',
      numero: 1,
      titulo: 'Reciclaje y Cuidado del Agua',
      icono: '♻️',
      preguntas: [
        { enunciado: '¿En qué contenedor va una cáscara de plátano?', opciones: ['Orgánico', 'Reciclable', 'Peligroso'], indiceCorrecto: 0, explicacion: 'Los restos de fruta sirven para composta.' },
        { enunciado: '¿Qué debes hacer mientras te cepillas los dientes?', opciones: ['Cerrar la llave del agua', 'Dejarla abierta', 'Abrir dos llaves'], indiceCorrecto: 0, explicacion: 'Ahorra hasta 12 litros por minuto.' },
        { enunciado: '¿Qué energía aprovecha la luz del Sol?', opciones: ['Energía Solar', 'Energía Eólica', 'Energía de Carbón'], indiceCorrecto: 0, explicacion: 'Los paneles solares captan luz solar.' },
        { enunciado: '¿Qué gas absorben los árboles para limpiar el aire?', opciones: ['Dióxido de carbono (CO2)', 'Helio', 'Vapor'], indiceCorrecto: 0, explicacion: 'Absorben CO2 y liberan oxígeno.' },
        { enunciado: '¿Por qué son vitales las abejas para las plantas?', opciones: ['Porque polinizan las flores', 'Porque hacen ruido', 'Porque comen hojas'], indiceCorrecto: 0, explicacion: 'Polinizan flores y cultivos.' },
        { enunciado: '¿En qué contenedor se deposita una botella de plástico limpia?', opciones: ['Reciclable', 'Orgánico', 'Peligroso'], indiceCorrecto: 0, explicacion: 'El PET es 100% reciclable.' },
        { enunciado: '¿Cuál es la mejor hora para regar las plantas sin desperdiciar agua?', opciones: ['Temprano en la mañana o al anochecer', 'Al mediodía con sol fuerte', 'A las 2 de la tarde'], indiceCorrecto: 0, explicacion: 'Evita la evaporación rápida.' },
        { enunciado: '¿Qué sucede si tiras aceite de cocina por el fregadero?', opciones: ['Contamina miles de litros de agua de ríos y mares', 'Limpia las tuberías', 'Se convierte en agua potable'], indiceCorrecto: 0, explicacion: 'Debe guardarse en una botella cerrada.' },
        { enunciado: '¿Qué residuo se considera PELIGROSO y requiere acopio especial?', opciones: ['Pilas alcalinas y medicinas caducadas', 'Hojas secas de árbol', 'Cajas de cartón limpias'], indiceCorrecto: 0, explicacion: 'Contienen sustancias tóxicas.' },
        { enunciado: '¿Cuánto tiempo tarda una botella de plástico en degradarse en el ambiente?', opciones: ['Entre 100 y 500 años', 'Dos días', 'Un mes'], indiceCorrecto: 0, explicacion: 'Por eso debemos reducir y reciclar plásticos.' },
        { enunciado: '¿Cómo puedes aprovechar el agua de lluvia en casa?', opciones: ['Recolectándola en cubetas para regar plantas o limpiar', 'Dejándola ir con basura', 'No sirve para nada'], indiceCorrecto: 0, explicacion: 'El agua pluvial es un recurso valioso.' },
        { enunciado: '¿Qué material puede reciclarse infinitas veces sin perder calidad?', opciones: ['El vidrio', 'El unicel sucio', 'Las servilletas usadas'], indiceCorrecto: 0, explicacion: 'Los frascos de vidrio son 100% reciclables.' },
        { enunciado: '¿Qué debes hacer si ves una llave de agua goteando en la escuela o casa?', opciones: ['Avisar a un adulto para repararla de inmediato', 'Ignorarla', 'Abrirla más'], indiceCorrecto: 0, explicacion: 'Una gotera pierde decenas de litros al día.' },
        { enunciado: '¿Cómo ahorras agua al lavar frutas y verduras?', opciones: ['Lavándolas en un recipiente con agua en lugar de chorro abierto', 'Dejando la llave abierta 10 minutos', 'Con manguera'], indiceCorrecto: 0, explicacion: 'Luego puedes usar esa agua para regar macetas.' },
        { enunciado: '¿Qué significa separar la basura desde casa?', opciones: ['Clasificar orgánica, reciclable y no reciclable para aprovechar materiales', 'Mezclar todo en una bolsa', 'Quemar la basura'], indiceCorrecto: 0, explicacion: 'Facilita el reciclaje y reduce rellenos sanitarios.' }
      ]
    };
  }

  private crearTestAmb2(): TestTematico {
    return {
      id: 'amb-2',
      numero: 2,
      titulo: 'Las 3 Erres: Reduce, Reutiliza, Recicla',
      icono: '🌱',
      preguntas: [
        { enunciado: '¿Qué significa "Reducir"?', opciones: ['Usar menos bolsas, plásticos y desperdiciar menos', 'Comprar el doble de cosas', 'Tirar todo a la calle'], indiceCorrecto: 0, explicacion: 'Evita generar basura innecesaria.' },
        { enunciado: 'Si usas un frasco de vidrio limpio para guardar lápices, ¿qué estás haciendo?', opciones: ['Reutilizar', 'Contaminar', 'Desperdiciar'], indiceCorrecto: 0, explicacion: 'Darle un segundo uso es reutilizar.' },
        { enunciado: '¿De qué material se fabrica el papel y el cartón?', opciones: ['De la celulosa de los árboles', 'De plástico', 'De metal'], indiceCorrecto: 0, explicacion: 'Reciclar papel salva bosques.' },
        { enunciado: '¿Qué debes hacer con las pilas o baterías usadas?', opciones: ['Llevarlas a un centro de acopio especial', 'Tirarlas al río', 'Enterrarlas en el jardín'], indiceCorrecto: 0, explicacion: 'Evita que sus metales contaminen el suelo.' },
        { enunciado: '¿Cuál es mejor opción para ir de compras con tu familia?', opciones: ['Llevar bolsas de tela reutilizables', 'Pedir 10 bolsas de plástico desechables', 'Tirar las cajas'], indiceCorrecto: 0, explicacion: 'Una bolsa de tela reemplaza cientos de plásticas.' },
        { enunciado: '¿Cuál es el orden más importante de las 3R para cuidar el planeta?', opciones: ['1° Reducir, 2° Reutilizar, 3° Reciclar', 'Solo tirar basura', 'Comprar más plástico'], indiceCorrecto: 0, explicacion: 'El mejor residuo es el que no se produce.' },
        { enunciado: 'Si usas un termo rellenable en lugar de comprar botellas de agua diarias, ¿qué aplicas?', opciones: ['Reducir y Reutilizar', 'Desperdiciar', 'Contaminar'], indiceCorrecto: 0, explicacion: 'Evitas cientos de botellas desechables al año.' },
        { enunciado: '¿Qué puedes hacer con la ropa y juguetes en buen estado que ya no usas?', opciones: ['Donarlos o compartirlos con otros niños', 'Tirarlos a la basura', 'Quemarlos'], indiceCorrecto: 0, explicacion: 'Alarga su vida útil.' },
        { enunciado: '¿Cómo debes entregar las latas y botellas antes de llevarlas a reciclar?', opciones: ['Limpias, vacías y aplastadas para ahorrar espacio', 'Llenas de comida', 'Rotas'], indiceCorrecto: 0, explicacion: 'Facilita el transporte y reciclaje.' },
        { enunciado: '¿Qué símbolo internacional identifica los productos reciclables?', opciones: ['Un triángulo formado por tres flechas verdes', 'Una calavera', 'Un rayo rojo'], indiceCorrecto: 0, explicacion: 'Representa el ciclo continuo de las 3R.' },
        { enunciado: 'Usar las hojas de cuaderno por ambos lados ayuda a:', opciones: ['Salvar árboles y reducir residuos de papel', 'Gastar más lápices', 'Ensuciar la mochila'], indiceCorrecto: 0, explicacion: 'Aprovecha al máximo cada hoja.' },
        { enunciado: '¿Qué es el "suprareciclaje" (upcycling)?', opciones: ['Transformar residuos en manualidades u objetos de mayor valor', 'Tirar basura al mar', 'Comprar cosas nuevas'], indiceCorrecto: 0, explicacion: 'Como las 21 manualidades de esta app.' },
        { enunciado: '¿Por qué es importante aplastar las cajas de cartón antes de reciclarlas?', opciones: ['Ocupan mucho menos volumen en los contenedores', 'Para romperlas', 'Para mojarlas'], indiceCorrecto: 0, explicacion: 'Optimiza el espacio de almacenamiento.' },
        { enunciado: '¿Qué ocurre cuando reciclamos latas de aluminio?', opciones: ['Se ahorra hasta 95% de energía comparado con fabricar aluminio nuevo', 'No sirve de nada', 'Se contamina el aire'], indiceCorrecto: 0, explicacion: 'El aluminio se recicla indefinidamente.' },
        { enunciado: 'En la lonchera escolar, ¿qué opción genera cero basura?', opciones: ['Recipientes lavables y servilleta de tela', 'Envolturas de plástico y popotes desechables', 'Bolsas de un solo uso'], indiceCorrecto: 0, explicacion: 'Una lonchera ecológica cuida el planeta cada día.' }
      ]
    };
  }

  private crearTestAmb3(): TestTematico {
    return {
      id: 'amb-3',
      numero: 3,
      titulo: 'Plantas y Fotosíntesis',
      icono: '🌻',
      preguntas: [
        { enunciado: '¿Cómo se llama el proceso por el cual las plantas fabrican su alimento con luz solar?', opciones: ['Fotosíntesis', 'Evaporación', 'Digestión'], indiceCorrecto: 0, explicacion: 'La fotosíntesis usa luz solar, agua y CO2.' },
        { enunciado: '¿Qué parte de la planta absorbe agua y minerales de la tierra?', opciones: ['La raíz', 'La flor', 'La semilla'], indiceCorrecto: 0, explicacion: 'Las raíces sujetan y nutren la planta.' },
        { enunciado: '¿Qué gas liberan las plantas que todos los seres vivos necesitamos para respirar?', opciones: ['Oxígeno', 'Humo', 'Gasolina'], indiceCorrecto: 0, explicacion: 'Los árboles producen oxígeno vital.' },
        { enunciado: '¿Qué necesita una semilla para germinar y crecer sana?', opciones: ['Agua, tierra fértil, aire y luz del sol', 'Solo oscuridad y plástico', 'Refresco'], indiceCorrecto: 0, explicacion: 'Son los 4 elementos esenciales.' },
        { enunciado: '¿Qué parte de la planta se convierte en fruto con semillas?', opciones: ['La flor polinizada', 'La raíz', 'La corteza'], indiceCorrecto: 0, explicacion: 'La flor desarrolla el fruto tras la polinización.' },
        { enunciado: '¿Qué pigmento verde en las hojas captura la luz del Sol?', opciones: ['Clorofila', 'Melanina', 'Caroteno'], indiceCorrecto: 0, explicacion: 'La clorofila da el color verde a las plantas.' },
        { enunciado: '¿Qué parte de la planta transporta el agua desde la raíz hasta las hojas?', opciones: ['El tallo o tronco', 'Los pétalos', 'La semilla'], indiceCorrecto: 0, explicacion: 'El tallo funciona como tubería interna.' },
        { enunciado: '¿Por qué los cactus tienen espinas en lugar de hojas anchas?', opciones: ['Para evitar perder agua en el desierto y protegerse', 'Para volar', 'Para nadar'], indiceCorrecto: 0, explicacion: 'Adaptación al clima seco.' },
        { enunciado: '¿Cómo ayudan las lombrices de tierra a las plantas?', opciones: ['Airean el suelo y producen humus nutritivo', 'Se comen todas las raíces', 'Secan la tierra'], indiceCorrecto: 0, explicacion: 'Son grandes aliadas del huerto.' },
        { enunciado: '¿Qué ocurre si una planta pasa muchos días en total oscuridad?', opciones: ['Sus hojas se ponen amarillas y se debilita por falta de fotosíntesis', 'Crece más fuerte', 'Se vuelve de piedra'], indiceCorrecto: 0, explicacion: 'Necesita luz solar para producir energía.' },
        { enunciado: '¿Qué son las plantas medicinales como la manzanilla o sábila?', opciones: ['Plantas naturales que ayudan a aliviar malestares', 'Plantas venenosas', 'Plantas artificiales'], indiceCorrecto: 0, explicacion: 'Se usan tradicionalmente para la salud.' },
        { enunciado: '¿Cómo se dispersan las semillas del diente de león?', opciones: ['Volando suavemente con el viento', 'Nadando en lava', 'Con motores'], indiceCorrecto: 0, explicacion: 'Sus pelillos actúan como paracaídas.' },
        { enunciado: '¿Qué es un árbol de hoja perenne (como el pino)?', opciones: ['Un árbol que conserva sus hojas verdes todo el año', 'Un árbol sin hojas', 'Un árbol de plástico'], indiceCorrecto: 0, explicacion: 'No pierde todo su follaje en otoño.' },
        { enunciado: '¿Por qué es importante plantar árboles nativos de nuestra región?', opciones: ['Porque están adaptados al clima local y alimentan a la fauna nativa', 'Porque no necesitan agua nunca', 'Porque crecen en un día'], indiceCorrecto: 0, explicacion: 'Mantienen el equilibrio ecológico local.' },
        { enunciado: '¿Qué función cumplen los bosques en las montañas cuando llueve?', opciones: ['Retienen el agua en el suelo y evitan deslaves e inundaciones', 'Aumentan la erosión', 'Secan los ríos'], indiceCorrecto: 0, explicacion: 'Las raíces sujetan la tierra.' }
      ]
    };
  }

  private crearTestAmb4(): TestTematico {
    return {
      id: 'amb-4',
      numero: 4,
      titulo: 'Ecosistemas y Animales',
      icono: '🦋',
      preguntas: [
        { enunciado: '¿Dónde vive de forma natural el ajolote mexicano?', opciones: ['En los canales y lagos de Xochimilco', 'En el desierto seco', 'En el Polo Norte'], indiceCorrecto: 0, explicacion: 'Es endémico de los lagos del Valle de México.' },
        { enunciado: '¿Cómo se llaman los animales que solo comen plantas?', opciones: ['Herbívoros', 'Carnívoros', 'Omnívoros'], indiceCorrecto: 0, explicacion: 'Comen hojas, pasto y frutos.' },
        { enunciado: '¿Qué tipo de ecosistema tiene muy poca lluvia, arena y cactus?', opciones: ['El desierto', 'La selva tropical', 'El arrecife de coral'], indiceCorrecto: 0, explicacion: 'Es un ecosistema árido.' },
        { enunciado: '¿Por qué es importante proteger a los animales en peligro de extinción?', opciones: ['Porque cada especie mantiene el equilibrio de la naturaleza', 'Porque no sirven para nada', 'Para encerrarlos en jaulas pequeñas'], indiceCorrecto: 0, explicacion: 'Todos tienen un rol en el ecosistema.' },
        { enunciado: '¿Cómo se llaman los animales que nacen de un huevo (como aves y tortugas)?', opciones: ['Ovíparos', 'Vivíparos', 'Mamíferos'], indiceCorrecto: 0, explicacion: 'Nacen de huevos.' },
        { enunciado: '¿Qué animal viaja miles de kilómetros desde Canadá hasta los bosques de Michoacán en México?', opciones: ['La mariposa Monarca', 'El pingüino', 'El canguro'], indiceCorrecto: 0, explicacion: 'Realiza una migración asombrosa.' },
        { enunciado: '¿Cómo se llaman los animales que comen tanto plantas como carne (como el oso o el ser humano)?', opciones: ['Omnívoros', 'Herbívoros', 'Insectívoros'], indiceCorrecto: 0, explicacion: 'Omni significa "todo".' },
        { enunciado: '¿Qué ecosistema marino es conocido como "la selva del mar" por su gran variedad de peces?', opciones: ['El arrecife de coral', 'El glaciar', 'La tundra'], indiceCorrecto: 0, explicacion: 'Alberga miles de especies marinas.' },
        { enunciado: '¿Qué significa que una especie sea "endémica"?', opciones: ['Que habita únicamente en una región geográfica específica del mundo', 'Que vive en todos los planetas', 'Que es doméstica'], indiceCorrecto: 0, explicacion: 'Como el ajolote o la vaquita marina en México.' },
        { enunciado: '¿Qué función cumplen los buitres y hongos en la naturaleza?', opciones: ['Limpian el ecosistema descomponiendo materia muerta', 'Contaminan los bosques', 'Cazan ballenas'], indiceCorrecto: 0, explicacion: 'Son recicladores naturales.' },
        { enunciado: '¿Qué es la cadena alimentaria?', opciones: ['La relación de quién se alimenta de quién en un ecosistema', 'Una cadena de metal', 'Un supermercado'], indiceCorrecto: 0, explicacion: 'Transfiere energía entre seres vivos.' },
        { enunciado: '¿Qué diferencia a los animales vertebrados de los invertebrados?', opciones: ['Los vertebrados tienen columna vertebral y esqueleto interno', 'Los invertebrados tienen alas', 'No hay diferencia'], indiceCorrecto: 0, explicacion: 'Perros, aves y peces son vertebrados.' },
        { enunciado: '¿Cuál es el mamífero terrestre más grande del mundo?', opciones: ['El elefante africano', 'La jirafa', 'El oso polar'], indiceCorrecto: 0, explicacion: 'Puede pesar más de 6 toneladas.' },
        { enunciado: '¿Qué hacen algunos animales como los osos durante el invierno frío?', opciones: ['Hibernan para ahorrar energía', 'Viajan a la Luna', 'Cambian de especie'], indiceCorrecto: 0, explicacion: 'Reducen su actividad durante meses fríos.' },
        { enunciado: '¿Cómo puedes ayudar a las aves y polinizadores en tu casa o escuela?', opciones: ['Plantando flores locales y poniendo bebederos con agua limpia', 'Usando pesticidas fuertes', 'Cortando todos los árboles'], indiceCorrecto: 0, explicacion: 'Crea refugios urbanos para la fauna.' }
      ]
    };
  }

  private crearTestAmb5(): TestTematico {
    return {
      id: 'amb-5',
      numero: 5,
      titulo: 'El Ciclo del Agua',
      icono: '💧',
      preguntas: [
        { enunciado: '¿Qué pasa con el agua del mar cuando el Sol la calienta?', opciones: ['Se evapora y sube en forma de vapor', 'Se convierte en piedra', 'Desaparece para siempre'], indiceCorrecto: 0, explicacion: 'Es la evaporación.' },
        { enunciado: '¿Cómo se forman las nubes en el cielo?', opciones: ['Cuando el vapor de agua se enfría y se condensa en gotitas', 'Con humo de fábricas', 'Con algodón'], indiceCorrecto: 0, explicacion: 'Es la condensación.' },
        { enunciado: '¿Cómo se llama cuando el agua de las nubes cae en forma de lluvia o nieve?', opciones: ['Precipitación', 'Evaporación', 'Filtración'], indiceCorrecto: 0, explicacion: 'Es la precipitación.' },
        { enunciado: '¿Qué porcentaje aproximado de la Tierra está cubierto por agua?', opciones: ['Alrededor del 70%', 'Solo el 5%', 'El 100%'], indiceCorrecto: 0, explicacion: 'Tres cuartas partes del planeta son agua.' },
        { enunciado: '¿Por qué debemos cuidar el agua dulce de ríos y lagos?', opciones: ['Porque es muy escasa y la necesitamos para vivir', 'Porque sobra demasiada', 'Porque es salada'], indiceCorrecto: 0, explicacion: 'Menos del 3% es agua dulce.' },
        { enunciado: '¿Cómo se llama el paso en que el agua de lluvia penetra en la tierra para llenar acuíferos?', opciones: ['Infiltración', 'Congelación', 'Ebullición'], indiceCorrecto: 0, explicacion: 'Recarga los depósitos subterráneos.' },
        { enunciado: '¿En qué tres estados físicos encontramos el agua en la naturaleza?', opciones: ['Sólido (hielo), líquido (agua) y gaseoso (vapor)', 'Solo líquido', 'Metal, madera y aire'], indiceCorrecto: 0, explicacion: 'El agua cambia de estado según la temperatura.' },
        { enunciado: '¿A qué temperatura se congela el agua pura?', opciones: ['A 0 grados Celsius (0 °C)', 'A 100 grados Celsius', 'A 50 grados Celsius'], indiceCorrecto: 0, explicacion: '0 °C es el punto de congelación.' },
        { enunciado: '¿A qué temperatura hierve el agua al nivel del mar?', opciones: ['A 100 grados Celsius (100 °C)', 'A 10 grados Celsius', 'A 0 grados Celsius'], indiceCorrecto: 0, explicacion: '100 °C es el punto de ebullición.' },
        { enunciado: '¿Dónde se encuentra la mayor reserva de agua dulce congelada del planeta?', opciones: ['En los glaciares y casquetes polares', 'En las albercas', 'En las botellas'], indiceCorrecto: 0, explicacion: 'Los polos guardan gran parte del agua dulce.' },
        { enunciado: '¿Qué es una cuenca hidrográfica?', opciones: ['El territorio donde el agua de lluvia escurre hacia un mismo río o lago', 'Una cubeta de plástico', 'Un barco'], indiceCorrecto: 0, explicacion: 'Conecta montañas, bosques y ríos.' },
        { enunciado: '¿Por qué el agua del océano es salada?', opciones: ['Porque los ríos arrastran sales minerales de las rocas hacia el mar durante millones de años', 'Porque alguien le echa sal', 'Por los peces'], indiceCorrecto: 0, explicacion: 'Al evaporarse el agua, la sal se queda en el mar.' },
        { enunciado: '¿Qué pasa si tiramos basura en las calles cuando llueve?', opciones: ['Tapa las coladeras, provoca inundaciones y contamina los ríos', 'Se convierte en abono', 'Limpia el drenaje'], indiceCorrecto: 0, explicacion: 'Los desechos viajan por el drenaje hasta los ríos.' },
        { enunciado: '¿Cómo ayudan los árboles al ciclo del agua?', opciones: ['Liberan humedad al aire (transpiración) y ayudan a atraer lluvias', 'Secan las nubes', 'Bloquean los ríos'], indiceCorrecto: 0, explicacion: 'Los bosques mantienen el ciclo húmedo.' },
        { enunciado: '¿Qué es el agua potable?', opciones: ['Agua limpia y segura que podemos beber sin enfermarnos', 'Agua del mar', 'Agua con jabón'], indiceCorrecto: 0, explicacion: 'Es vital para la salud humana.' }
      ]
    };
  }

  private crearTestAmb6(): TestTematico {
    return {
      id: 'amb-6',
      numero: 6,
      titulo: 'Energías Limpias y Planeta Verde',
      icono: '⚡',
      preguntas: [
        { enunciado: '¿Qué energía limpia produce electricidad gracias a la fuerza del viento?', opciones: ['Energía Eólica', 'Energía Solar', 'Gasolina'], indiceCorrecto: 0, explicacion: 'Los aerogeneradores giran con el viento.' },
        { enunciado: '¿Qué acción ayuda a ahorrar electricidad en casa?', opciones: ['Apagar las luces y aparatos que no estás usando', 'Dejar la TV prendida toda la noche', 'Abrir el refrigerador a cada rato'], indiceCorrecto: 0, explicacion: 'Reduce el consumo eléctrico.' },
        { enunciado: '¿Qué transporte NO contamina el aire con humo?', opciones: ['La bicicleta', 'Un camión viejo con humo negro', 'Una motocicleta sin filtro'], indiceCorrecto: 0, explicacion: 'La bicicleta es limpia y saludable.' },
        { enunciado: '¿Para qué sirve plantar árboles en parques y bosques?', opciones: ['Dan sombra, limpian el aire y son hogar de aves', 'Para ensuciar las calles', 'Para gastar agua'], indiceCorrecto: 0, explicacion: 'Combate el calentamiento global.' },
        { enunciado: '¿Qué es la composta?', opciones: ['Abono natural hecho con cáscaras y hojas secas', 'Un tipo de plástico', 'Un refresco'], indiceCorrecto: 0, explicacion: 'Nutre la tierra sin químicos.' },
        { enunciado: '¿Qué energía aprovecha el calor interno de la Tierra (volcanes y géiseres)?', opciones: ['Energía Geotérmica', 'Energía Eólica', 'Energía Química'], indiceCorrecto: 0, explicacion: 'Geo = tierra, térmica = calor.' },
        { enunciado: '¿Qué energía utiliza la fuerza de las corrientes de agua de los ríos?', opciones: ['Energía Hidroeléctrica', 'Energía Nuclear', 'Energía de Carbón'], indiceCorrecto: 0, explicacion: 'Hidro significa agua.' },
        { enunciado: '¿Qué tipo de focos ahorran más electricidad en casa?', opciones: ['Focos LED', 'Focos incandescentes antiguos', 'Velas'], indiceCorrecto: 0, explicacion: 'Consumen hasta 80% menos energía.' },
        { enunciado: '¿Qué es la "energía vampiro" o fantasma?', opciones: ['La electricidad que gastan los aparatos apagados pero enchufados', 'La energía de los murciélagos', 'La luz de la luna'], indiceCorrecto: 0, explicacion: 'Desconectar cargadores ahorra energía.' },
        { enunciado: '¿Por qué se llaman energías "renovables"?', opciones: ['Porque provienen de fuentes naturales inagotables como el Sol y el viento', 'Porque se acaban en un año', 'Porque usan petróleo'], indiceCorrecto: 0, explicacion: 'Se regeneran continuamente en la naturaleza.' },
        { enunciado: '¿Qué gas provoca principalmente el efecto invernadero excesivo cuando quemamos combustibles?', opciones: ['Dióxido de carbono (CO2)', 'Oxígeno puro', 'Helio'], indiceCorrecto: 0, explicacion: 'Calienta la atmósfera del planeta.' },
        { enunciado: '¿Cómo ayuda abrir las cortinas de día en casa?', opciones: ['Aprovecha la luz natural del Sol sin prender focos', 'Gasta más luz', 'Calienta el refrigerador'], indiceCorrecto: 0, explicacion: 'La luz solar es gratuita y limpia.' },
        { enunciado: '¿Qué es la huella ecológica?', opciones: ['El impacto que nuestras acciones diarias dejan sobre la naturaleza', 'Una pisada en el lodo', 'Una marca de zapatos'], indiceCorrecto: 0, explicacion: 'Podemos reducirla con buenos hábitos.' },
        { enunciado: '¿Qué ventaja tiene secar la ropa al Sol en lugar de usar secadora eléctrica?', opciones: ['Ahorra mucha electricidad y aprovecha el calor solar', 'La ropa se rompe', 'Gasta más agua'], indiceCorrecto: 0, explicacion: 'Usa energía solar directa.' },
        { enunciado: '¿Qué podemos hacer en familia para cuidar el clima cada semana?', opciones: ['Caminar en distancias cortas, reciclar y cuidar plantas', 'Dejar todas las luces prendidas', 'Tirar basura en los parques'], indiceCorrecto: 0, explicacion: 'Pequeñas acciones suman grandes cambios.' }
      ]
    };
  }

  private crearTestAmb7(): TestTematico {
    return {
      id: 'amb-7',
      numero: 7,
      titulo: 'El Suelo, Huertos y Alimentación Sostenible',
      icono: '🥕',
      preguntas: [
        { enunciado: '¿De qué está compuesto un suelo fértil y sano?', opciones: ['Minerales, materia orgánica, agua, aire y microorganismos', 'Solo piedras secas', 'Plástico molido'], indiceCorrecto: 0, explicacion: 'Permite que crezcan plantas fuertes.' },
        { enunciado: '¿Qué es un huerto escolar o familiar?', opciones: ['Un espacio donde cultivamos hortalizas, hierbas y frutas en casa o escuela', 'Una tienda de juguetes', 'Un estacionamiento'], indiceCorrecto: 0, explicacion: 'Nos conecta con el origen de los alimentos.' },
        { enunciado: '¿Qué restos de cocina SÍ puedes poner en una composta casera?', opciones: ['Cáscaras de frutas, verduras, posos de café y cáscaras de huevo', 'Bolsas de plástico y pilas', 'Vidrio roto'], indiceCorrecto: 0, explicacion: 'Son materiales biodegradables.' },
        { enunciado: '¿Por qué es mejor consumir frutas y verduras de temporada y locales?', opciones: ['Son más frescas, nutritivas y contaminan menos al transportarse', 'Porque vienen de otro continente', 'Porque son artificiales'], indiceCorrecto: 0, explicacion: 'Apoya a agricultores locales y reduce emisiones.' },
        { enunciado: '¿Qué es la erosión del suelo?', opciones: ['El desgaste y pérdida de tierra fértil por viento o lluvia sin árboles', 'El crecimiento de flores', 'La lluvia limpia'], indiceCorrecto: 0, explicacion: 'Las plantas protegen el suelo contra la erosión.' },
        { enunciado: '¿Qué insecto rojo con puntitos negros ayuda a proteger los huertos comiendo plagas como pulgones?', opciones: ['La catarina (mariquita)', 'La langosta', 'El mosquito'], indiceCorrecto: 0, explicacion: 'Es un controlador biológico natural.' },
        { enunciado: '¿Cómo puedes hacer un semillero ecológico en casa sin gastar dinero?', opciones: ['Usando cascarones de huevo o cartones de huevo con tierra', 'Comprando macetas de plástico nuevo', 'En bolsas de basura'], indiceCorrecto: 0, explicacion: 'Luego se plantan directo en la tierra.' },
        { enunciado: '¿Qué ocurre cuando desperdiciamos comida en casa?', opciones: ['También desperdiciamos el agua, tierra y energía usados para cultivarla', 'No pasa nada', 'Se produce oxígeno'], indiceCorrecto: 0, explicacion: 'Servir solo lo que vamos a comer cuida el planeta.' },
        { enunciado: '¿Qué significa que un material sea "biodegradable"?', opciones: ['Que la naturaleza puede desintegrarlo en poco tiempo sin contaminar', 'Que dura mil años', 'Que es radioactivo'], indiceCorrecto: 0, explicacion: 'Como las hojas, madera y cáscaras.' },
        { enunciado: '¿Qué planta aromática se puede cultivar fácilmente en una lata reciclada en la ventana?', opciones: ['Albahaca, menta o cilantro', 'Un pino gigante', 'Una palmera'], indiceCorrecto: 0, explicacion: 'Crecen muy bien en macetas pequeñas.' },
        { enunciado: '¿Por qué no debemos pisar los jardines y áreas verdes sembradas?', opciones: ['Porque compacta la tierra y aplasta los brotes tiernos', 'Porque el pasto muerde', 'Porque hace ruido'], indiceCorrecto: 0, explicacion: 'Las raíces necesitan tierra suelta con aire.' },
        { enunciado: '¿Qué nutriente aportan las cáscaras de huevo trituradas a las plantas?', opciones: ['Calcio', 'Plástico', 'Sal marina'], indiceCorrecto: 0, explicacion: 'Fortalece el crecimiento vegetal.' },
        { enunciado: '¿Cuál es el mejor momento para trasplantar una plantita a una maceta más grande?', opciones: ['Por la tarde cuando baja el Sol para que no se estrese', 'Bajo el sol más fuerte del mediodía', 'En medio de una helada'], indiceCorrecto: 0, explicacion: 'Facilita que sus raíces se adapten.' },
        { enunciado: '¿Qué función tienen las flores coloridas en un huerto de verduras?', opciones: ['Atraen abejas y mariposas que polinizan los cultivos', 'Asustan a las plantas', 'Secan la tierra'], indiceCorrecto: 0, explicacion: 'Aumentan la cosecha de frutos.' },
        { enunciado: '¿Qué significa ser un "Guardián del Planeta"?', opciones: ['Cuidar el agua, las plantas, los animales y reducir residuos cada día', 'Solo ver videos', 'Tirar basura cuando nadie mira'], indiceCorrecto: 0, explicacion: 'Es un compromiso diario con la Tierra.' }
      ]
    };
  }

  private crearTestOrt1(): TestTematico {
    return {
      id: 'ort-1',
      numero: 1,
      titulo: 'Reglas de Ortografía y Acentos',
      icono: '🅱️',
      preguntas: [
        { enunciado: 'Después de la letra M (como en ta_or), siempre se escribe:', opciones: ['B (tambor)', 'V (tamvor)'], indiceCorrecto: 0, explicacion: 'Siempre se escribe B después de M.' },
        { enunciado: '¿Cuál es el plural correcto de "pez"?', opciones: ['Peces', 'Pezes', 'Peses'], indiceCorrecto: 0, explicacion: 'La Z cambia a C antes de E.' },
        { enunciado: '¿Qué palabras llevan tilde SIEMPRE sin excepción?', opciones: ['Las esdrújulas (pájaro, música)', 'Las agudas', 'Las graves'], indiceCorrecto: 0, explicacion: 'Todas las esdrújulas llevan tilde.' },
        { enunciado: 'En español, ¿cómo se escriben los signos de pregunta?', opciones: ['Al principio y al final (¿Cómo estás?)', 'Solo al final (Cómo estás?)', 'Solo al principio'], indiceCorrecto: 0, explicacion: 'Siempre abrimos (¿) y cerramos (?).' },
        { enunciado: '¿Cuál palabra está bien escrita?', opciones: ['Pingüino', 'Pinguino', 'Pinjüino'], indiceCorrecto: 0, explicacion: 'Lleva diéresis (ü) para que suene la u.' },
        { enunciado: '¿Cuál de estas palabras es AGUDA y lleva tilde por terminar en vocal?', opciones: ['Canción / Sofá', 'Árbol', 'Lápiz'], indiceCorrecto: 0, explicacion: 'Las agudas terminadas en n, s o vocal llevan tilde.' },
        { enunciado: '¿Cuál de estas palabras es GRAVE y lleva tilde por NO terminar en n, s o vocal?', opciones: ['Árbol', 'Casa', 'Perro'], indiceCorrecto: 0, explicacion: 'Árbol lleva tilde porque termina en L.' },
        { enunciado: '¿Cuál es el plural correcto de "lápiz"?', opciones: ['Lápices', 'Lápizes', 'Lápises'], indiceCorrecto: 0, explicacion: 'La Z cambia a C antes de E.' },
        { enunciado: '¿Qué palabra está bien escrita?', opciones: ['Canción', 'Cansión', 'Canzión'], indiceCorrecto: 0, explicacion: 'Termina en -ción.' },
        { enunciado: '¿Qué signo se usa al iniciar y terminar una exclamación de alegría?', opciones: ['¡Qué alegría!', 'Qué alegría!', '¿Qué alegría?'], indiceCorrecto: 0, explicacion: 'Se abre (¡) y se cierra (!).' },
        { enunciado: '¿Cuál palabra es ESDRÚJULA?', opciones: ['Teléfono', 'Camión', 'Reloj'], indiceCorrecto: 0, explicacion: 'La sílaba tónica es la antepenúltima (te-lé-fo-no).' },
        { enunciado: 'Antes de P y B siempre se escribe:', opciones: ['M (campo, sombra)', 'N (canpo, sonbra)'], indiceCorrecto: 0, explicacion: 'Regla fundamental: MP y MB.' },
        { enunciado: '¿Cuál palabra está escrita correctamente?', opciones: ['Cigüeña', 'Cigueña', 'Siguena'], indiceCorrecto: 0, explicacion: 'Lleva diéresis en la ü.' },
        { enunciado: '¿Cuál es el plural de "luz"?', opciones: ['Luces', 'Luzes', 'Luses'], indiceCorrecto: 0, explicacion: 'Luz -> luces.' },
        { enunciado: '¿Qué palabra lleva tilde diacrítica cuando es pregunta: "___ te llamas?"', opciones: ['Cómo', 'Como', 'Comó'], indiceCorrecto: 0, explicacion: 'Los interrogativos llevan tilde.' }
      ]
    };
  }

  private crearTestOrt2(): TestTematico {
    return {
      id: 'ort-2',
      numero: 2,
      titulo: 'Uso Correcto de B y V',
      icono: '🔤',
      preguntas: [
        { enunciado: 'Completa correctamente: "El perro es muy ama_le".', opciones: ['amable (con b)', 'amavle (con v)'], indiceCorrecto: 0, explicacion: 'Terminaciones en -ble van con B.' },
        { enunciado: 'Después de la letra N (como en i_ierno), se escribe:', opciones: ['V (invierno)', 'B (inbierno)'], indiceCorrecto: 0, explicacion: 'Después de N siempre va V.' },
        { enunciado: '¿Cuál palabra está escrita correctamente?', opciones: ['Bicicleta', 'Vicicleta', 'Bisicleta'], indiceCorrecto: 0, explicacion: 'El prefijo bi- va con B.' },
        { enunciado: 'Completa: "Ayer nosotros jugá_amos en el parque".', opciones: ['jugábamos (con b)', 'jugávamos (con v)'], indiceCorrecto: 0, explicacion: 'Terminación -ábamos va con B.' },
        { enunciado: '¿Cómo se escribe el animal que nos da leche?', opciones: ['Vaca', 'Baca'], indiceCorrecto: 0, explicacion: 'Vaca se escribe con V.' },
        { enunciado: 'Completa: "La _ruja volaba en su escoba".', opciones: ['bruja (con b)', 'vruja (con v)'], indiceCorrecto: 0, explicacion: 'Antes de R siempre va B (br-).' },
        { enunciado: 'Completa: "El cielo está _lanco con nubes".', opciones: ['blanco (con b)', 'vlanco (con v)'], indiceCorrecto: 0, explicacion: 'Antes de L siempre va B (bl-).' },
        { enunciado: '¿Cómo se escribe la estación del año después del invierno?', opciones: ['Primavera', 'Primabera'], indiceCorrecto: 0, explicacion: 'Primavera se escribe con V.' },
        { enunciado: 'Completa: "Debemos cuidar el medio am_iente".', opciones: ['ambiente (con b)', 'amviente (con v)'], indiceCorrecto: 0, explicacion: 'Después de M va B.' },
        { enunciado: '¿Cuál palabra está bien escrita?', opciones: ['Responsabilidad', 'Responsavilidad', 'Responsabilidat'], indiceCorrecto: 0, explicacion: 'Las palabras terminadas en -bilidad van con B.' },
        { enunciado: 'Completa: "Mi hermano es muy creati_o".', opciones: ['creativo (con v)', 'creatibo (con b)'], indiceCorrecto: 0, explicacion: 'Los adjetivos terminados en -ivo van con V.' },
        { enunciado: '¿Cómo se escribe el vehículo grande de pasajeros?', opciones: ['Autobús', 'Autovús'], indiceCorrecto: 0, explicacion: 'Bus / autobús va con B.' },
        { enunciado: 'Completa: "El león es un animal carní_oro".', opciones: ['carnívoro (con v)', 'carníboro (con b)'], indiceCorrecto: 0, explicacion: 'Las palabras terminadas en -ívoro van con V.' },
        { enunciado: '¿Cuál palabra está bien escrita?', opciones: ['Biblioteca', 'Vivlioteca', 'Biblioteka'], indiceCorrecto: 0, explicacion: 'Biblio- (libro) se escribe con B.' },
        { enunciado: 'Completa: "Me gusta mucho e_itar errores".', opciones: ['evitar (con v)', 'ebitar (con b)'], indiceCorrecto: 0, explicacion: 'Evitar se escribe con V.' }
      ]
    };
  }

  private crearTestOrt3(): TestTematico {
    return {
      id: 'ort-3',
      numero: 3,
      titulo: 'Palabras con H y Sin H',
      icono: '🏠',
      preguntas: [
        { enunciado: 'Las palabras que empiezan con "hue-" (como _evo y _eso) se escriben:', opciones: ['Con H (huevo, hueso)', 'Sin H (uevo, ueso)'], indiceCorrecto: 0, explicacion: 'Todas las palabras con hue-, hie-, hui- llevan H.' },
        { enunciado: '¿Cuál palabra está bien escrita?', opciones: ['Helado', 'Elado', 'Heladoo'], indiceCorrecto: 0, explicacion: 'Helado lleva H inicial.' },
        { enunciado: 'Completa: "La _ormiga lleva una hoja".', opciones: ['hormiga (con h)', 'ormiga (sin h)'], indiceCorrecto: 0, explicacion: 'Hormiga lleva H.' },
        { enunciado: '¿Cómo se escribe el saludo cordial?', opciones: ['¡Hola!', '¡Ola!'], indiceCorrecto: 0, explicacion: '¡Hola! de saludo lleva H.' },
        { enunciado: 'Completa: "En el jardín crecen muchas _ierbas".', opciones: ['hierbas (con h)', 'ierbas (sin h)'], indiceCorrecto: 0, explicacion: 'Empieza por hie-, lleva H.' },
        { enunciado: 'Completa: "El agua fría se convirtió en _ielo".', opciones: ['hielo (con h)', 'ielo (sin h)'], indiceCorrecto: 0, explicacion: 'Hielo lleva H.' },
        { enunciado: '¿Cómo se escribe el objeto que sirve para clavar?', opciones: ['Herramienta', 'Erramienta'], indiceCorrecto: 0, explicacion: 'Herramienta lleva H.' },
        { enunciado: 'Completa: "Hoy _emos aprendido mucho".', opciones: ['hemos (con h)', 'emos (sin h)'], indiceCorrecto: 0, explicacion: 'Del verbo haber, lleva H.' },
        { enunciado: '¿Cuál palabra NO lleva H?', opciones: ['Árbol', 'Hoja', 'Huerto'], indiceCorrecto: 0, explicacion: 'Árbol se escribe sin H.' },
        { enunciado: 'Completa: "El _ipopótamo nada en el río".', opciones: ['hipopótamo (con h)', 'ipopótamo (sin h)'], indiceCorrecto: 0, explicacion: 'Hipo- lleva H.' },
        { enunciado: '¿Cómo se escribe el lugar donde curan enfermos?', opciones: ['Hospital', 'Ospital'], indiceCorrecto: 0, explicacion: 'Hospital lleva H inicial.' },
        { enunciado: 'Completa: "La _istoria de México es fascinante".', opciones: ['historia (con h)', 'istoria (sin h)'], indiceCorrecto: 0, explicacion: 'Historia se escribe con H.' },
        { enunciado: '¿Cuál palabra está bien escrita?', opciones: ['Zanahoria', 'Zanaoria', 'Sanahoria'], indiceCorrecto: 0, explicacion: 'Lleva H intercalada: zanahoria.' },
        { enunciado: 'Completa: "El _umo de la fogata subía al cielo".', opciones: ['humo (con h)', 'umo (sin h)'], indiceCorrecto: 0, explicacion: 'Humo lleva H.' },
        { enunciado: '¿Cuál palabra está bien escrita?', opciones: ['Cohete', 'Coete', 'Kohete'], indiceCorrecto: 0, explicacion: 'Cohete lleva H intercalada.' }
      ]
    };
  }

  private crearTestOrt4(): TestTematico {
    return {
      id: 'ort-4',
      numero: 4,
      titulo: 'Uso de R, RR y Mayúsculas',
      icono: '🖊️',
      preguntas: [
        { enunciado: '¿Cuándo se escribe doble "rr"?', opciones: ['Entre dos vocales cuando suena fuerte (perro, carro)', 'Al principio de una palabra (rrosa)', 'Después de N (enrrique)'], indiceCorrecto: 0, explicacion: 'Solo entre dos vocales con sonido fuerte.' },
        { enunciado: '¿Cuál palabra está escrita correctamente?', opciones: ['Alrededor', 'Alrrededor', 'Arededor'], indiceCorrecto: 0, explicacion: 'Después de L se escribe una sola R.' },
        { enunciado: '¿Qué palabras deben empezar SIEMPRE con letra Mayúscula?', opciones: ['Los nombres propios de personas, ciudades y países', 'Todos los animales', 'Todos los colores'], indiceCorrecto: 0, explicacion: 'Nombres propios van con mayúscula.' },
        { enunciado: '¿Qué se escribe inmediatamente después de un punto y seguido?', opciones: ['Letra Mayúscula', 'Letra minúscula', 'Una coma'], indiceCorrecto: 0, explicacion: 'Después de punto siempre va mayúscula.' },
        { enunciado: '¿Cuál oración usa bien las mayúsculas?', opciones: ['Mi amigo Carlos vive en Guanajuato.', 'mi amigo carlos vive en guanajuato.', 'Mi Amigo Carlos Vive En Guanajuato.'], indiceCorrecto: 0, explicacion: 'Inicio de oración y nombres propios.' },
        { enunciado: '¿Cómo se escribe la flor roja con espinas?', opciones: ['Rosa (con una r al inicio)', 'Rrosa'], indiceCorrecto: 0, explicacion: 'Nunca se escribe rr al inicio de palabra.' },
        { enunciado: '¿Cuál palabra está bien escrita?', opciones: ['Sonrisa', 'Sonrrisa', 'Zonrisa'], indiceCorrecto: 0, explicacion: 'Después de N se escribe una sola R.' },
        { enunciado: '¿Cuál palabra lleva doble RR?', opciones: ['Ferrocarril', 'Enrique', 'Israel'], indiceCorrecto: 0, explicacion: 'Va entre vocales con sonido fuerte.' },
        { enunciado: '¿Cuál palabra lleva una sola R con sonido suave?', opciones: ['Caracol', 'Carro', 'Perro'], indiceCorrecto: 0, explicacion: 'En ca-ra-col suena suave.' },
        { enunciado: '¿Cómo se escribe el nombre de nuestro planeta?', opciones: ['Tierra (con mayúscula)', 'tierra (cuando es planeta)'], indiceCorrecto: 0, explicacion: 'Como nombre propio de planeta va con mayúscula.' },
        { enunciado: '¿Cuál nombre propio está bien escrito?', opciones: ['México', 'méxico', 'MÉJICO'], indiceCorrecto: 0, explicacion: 'Lleva mayúscula inicial y tilde.' },
        { enunciado: 'Completa: "El _atón come queso".', opciones: ['ratón (una r)', 'rratón (doble rr)'], indiceCorrecto: 0, explicacion: 'Al principio siempre va una sola R.' },
        { enunciado: '¿Cuál palabra está bien escrita?', opciones: ['Guitarra', 'Guitara', 'Juitarra'], indiceCorrecto: 0, explicacion: 'Entre vocales con sonido fuerte va rr.' },
        { enunciado: '¿Cuál palabra está bien escrita?', opciones: ['Subrayar', 'Subrrayar', 'Suvrayar'], indiceCorrecto: 0, explicacion: 'Después del prefijo sub- va una sola R.' },
        { enunciado: 'Al escribir el título de tu cuento, ¿con qué letra empiezas?', opciones: ['Con letra Mayúscula', 'Con un número', 'Con minúscula'], indiceCorrecto: 0, explicacion: 'Todo título inicia con mayúscula.' }
      ]
    };
  }

  private crearTestOrt5(): TestTematico {
    return {
      id: 'ort-5',
      numero: 5,
      titulo: 'Sinónimos y Antónimos',
      icono: '🔄',
      preguntas: [
        { enunciado: '¿Cuál es un SINÓNIMO (significado parecido) de "feliz"?', opciones: ['Contento', 'Triste', 'Enojado'], indiceCorrecto: 0, explicacion: 'Feliz y contento significan lo mismo.' },
        { enunciado: '¿Cuál es el ANTÓNIMO (significado opuesto) de "gigante"?', opciones: ['Diminuto', 'Enorme', 'Alto'], indiceCorrecto: 0, explicacion: 'Lo contrario de gigante es diminuto.' },
        { enunciado: '¿Cuál es un sinónimo de "rápido"?', opciones: ['Veloz', 'Lento', 'Pesado'], indiceCorrecto: 0, explicacion: 'Rápido y veloz son sinónimos.' },
        { enunciado: '¿Cuál es el antónimo de "abrir"?', opciones: ['Cerrar', 'Destapar', 'Iniciar'], indiceCorrecto: 0, explicacion: 'Abrir y cerrar son opuestos.' },
        { enunciado: '¿Cuál es un sinónimo de "bonito"?', opciones: ['Hermoso', 'Feo', 'Sucio'], indiceCorrecto: 0, explicacion: 'Bonito y hermoso son sinónimos.' },
        { enunciado: '¿Cuál es el antónimo de "subir"?', opciones: ['Bajar', 'Trepar', 'Volar'], indiceCorrecto: 0, explicacion: 'Subir y bajar son contrarios.' },
        { enunciado: '¿Cuál es un sinónimo de "comenzar"?', opciones: ['Iniciar', 'Terminar', 'Acabar'], indiceCorrecto: 0, explicacion: 'Comenzar e iniciar significan lo mismo.' },
        { enunciado: '¿Cuál es el antónimo de "valiente"?', opciones: ['Cobarde', 'Audaz', 'Fuerte'], indiceCorrecto: 0, explicacion: 'Valiente y cobarde son opuestos.' },
        { enunciado: '¿Cuál es un sinónimo de "alumno"?', opciones: ['Estudiante', 'Maestro', 'Director'], indiceCorrecto: 0, explicacion: 'Alumno y estudiante son sinónimos.' },
        { enunciado: '¿Cuál es el antónimo de "oscuro"?', opciones: ['Claro / Luminoso', 'Negro', 'Sombreado'], indiceCorrecto: 0, explicacion: 'Lo opuesto a oscuro es claro.' },
        { enunciado: '¿Cuál es un sinónimo de "regalo"?', opciones: ['Obsequio', 'Compra', 'Deuda'], indiceCorrecto: 0, explicacion: 'Regalo y obsequio son sinónimos.' },
        { enunciado: '¿Cuál es el antónimo de "antiguo"?', opciones: ['Moderno / Nuevo', 'Viejo', 'Pasado'], indiceCorrecto: 0, explicacion: 'Antiguo y moderno son opuestos.' },
        { enunciado: '¿Cuál es un sinónimo de "caminar"?', opciones: ['Andar', 'Correr', 'Dormir'], indiceCorrecto: 0, explicacion: 'Caminar y andar son sinónimos.' },
        { enunciado: '¿Cuál es el antónimo de "dulce"?', opciones: ['Amargo / Salado', 'Azucarado', 'Miel'], indiceCorrecto: 0, explicacion: 'Son sabores opuestos.' },
        { enunciado: '¿Para qué sirven los sinónimos cuando escribimos un cuento?', opciones: ['Para no repetir siempre la misma palabra y enriquecer el texto', 'Para hacer el texto más difícil', 'Para borrar oraciones'], indiceCorrecto: 0, explicacion: 'Hacen la escritura más variada y elegante.' }
      ]
    };
  }

  private crearTestOrt6(): TestTematico {
    return {
      id: 'ort-6',
      numero: 6,
      titulo: 'Sustantivos, Adjetivos y Verbos',
      icono: '🏷️',
      preguntas: [
        { enunciado: '¿Qué clase de palabra indica una ACCIÓN (como correr, saltar, leer)?', opciones: ['Verbo', 'Sustantivo', 'Adjetivo'], indiceCorrecto: 0, explicacion: 'Los verbos expresan acciones.' },
        { enunciado: 'En "El gato negro duerme", ¿qué palabra es el ADJETIVO (cualidad)?', opciones: ['Negro', 'Gato', 'Duerme'], indiceCorrecto: 0, explicacion: '"Negro" describe cómo es el gato.' },
        { enunciado: '¿Cuál de estas palabras es un SUSTANTIVO (nombra persona, animal o cosa)?', opciones: ['Montaña', 'Cantar', 'Alegre'], indiceCorrecto: 0, explicacion: 'Montaña nombra un lugar/elemento.' },
        { enunciado: 'En "Los niños juegan en el patio", ¿cuál es el verbo?', opciones: ['Juegan', 'Niños', 'Patio'], indiceCorrecto: 0, explicacion: 'Juegan es la acción.' },
        { enunciado: '¿Qué adjetivo completa mejor: "La tortuga es muy ___"?', opciones: ['lenta', 'correr', 'caparazón'], indiceCorrecto: 0, explicacion: '"Lenta" califica a la tortuga.' },
        { enunciado: '¿Cuál de estos es un SUSTANTIVO PROPIO?', opciones: ['Sofía', 'niña', 'ciudad'], indiceCorrecto: 0, explicacion: 'Nombra a una persona específica.' },
        { enunciado: 'En "¿Ayer comimos fruta fresca?", ¿en qué tiempo está el verbo "comimos"?', opciones: ['Pasado (pretérito)', 'Futuro', 'Presente'], indiceCorrecto: 0, explicacion: 'Ocurrió ayer (pasado).' },
        { enunciado: '¿En qué tiempo está el verbo en: "Mañana viajaré a la playa"?', opciones: ['Futuro', 'Pasado', 'Presente'], indiceCorrecto: 0, explicacion: 'Ocurrirá mañana (futuro).' },
        { enunciado: '¿Cuál de estas palabras es un ADJETIVO?', opciones: ['Brillante', 'Estrella', 'Brillar'], indiceCorrecto: 0, explicacion: 'Describe una cualidad.' },
        { enunciado: '¿Cuál es el artículo correcto para "___ abejas producen miel"?', opciones: ['Las', 'Los', 'El'], indiceCorrecto: 0, explicacion: 'Femenino plural: Las abejas.' },
        { enunciado: 'En "El árbol alto da sombra", ¿cuál es el sustantivo?', opciones: ['Árbol', 'Alto', 'Da'], indiceCorrecto: 0, explicacion: 'Árbol es el sustantivo.' },
        { enunciado: '¿Cuál de estas palabras es un VERBO en infinitivo (terminado en -ar, -er, -ir)?', opciones: ['Escribir', 'Lápiz', 'Bonito'], indiceCorrecto: 0, explicacion: 'Termina en -ir.' },
        { enunciado: '¿Qué pronombres reemplazan a "María y Juan"?', opciones: ['Ellos', 'Yo', 'Tú'], indiceCorrecto: 0, explicacion: 'Tercera persona plural: Ellos.' },
        { enunciado: 'En "La flor roja creció rápido", ¿cuál es el verbo?', opciones: ['Creció', 'Flor', 'Roja'], indiceCorrecto: 0, explicacion: 'Creció indica la acción.' },
        { enunciado: '¿Cuál oración concuerda bien en género y número?', opciones: ['Los perros juguetones corren', 'Los perros juguetona corre', 'El perros juguetones'], indiceCorrecto: 0, explicacion: 'Todo está en masculino plural.' }
      ]
    };
  }

  private crearTestOrt7(): TestTematico {
    return {
      id: 'ort-7',
      numero: 7,
      titulo: 'Sílabas, Diptongos y Puntuación',
      icono: '✂️',
      preguntas: [
        { enunciado: '¿Cuántas sílabas tiene la palabra "ma-ri-po-sa"?', opciones: ['4 sílabas', '3 sílabas', '5 sílabas'], indiceCorrecto: 0, explicacion: 'Ma-ri-po-sa tiene 4 golpes de voz.' },
        { enunciado: '¿Para qué sirve la coma (,) en una lista como: "Compré manzanas, peras, uvas y plátanos"?', opciones: ['Para separar los elementos de una enumeración', 'Para terminar el libro', 'Para hacer una pregunta'], indiceCorrecto: 0, explicacion: 'La coma indica una pausa breve y separa listas.' },
        { enunciado: '¿Cuál de estas palabras es MONOSÍLABA (tiene 1 sola sílaba)?', opciones: ['Sol', 'Casa', 'Pelota'], indiceCorrecto: 0, explicacion: 'Sol se pronuncia en un solo golpe.' },
        { enunciado: '¿Cómo se divide correctamente en sílabas "escuela"?', opciones: ['es-cue-la', 'e-scu-e-la', 'esc-ue-la'], indiceCorrecto: 0, explicacion: 'La unión "ue" forma diptongo y va junta.' },
        { enunciado: '¿Qué signo se coloca al final de todo párrafo u oración terminada?', opciones: ['El punto (.)', 'La coma (,)', 'El guion (-)'], indiceCorrecto: 0, explicacion: 'El punto marca el cierre de una idea.' },
        { enunciado: '¿Cuántas sílabas tiene "elefante"?', opciones: ['4 sílabas (e-le-fan-te)', '3 sílabas', '5 sílabas'], indiceCorrecto: 0, explicacion: 'E-le-fan-te = 4 sílabas.' },
        { enunciado: '¿Qué signo se usa antes de empezar una lista como: "Mis colores favoritos son: azul, verde y rosa"?', opciones: ['Dos puntos (:)', 'Punto final (.)', 'Signo de pregunta (?)'], indiceCorrecto: 0, explicacion: 'Los dos puntos introducen enumeraciones.' },
        { enunciado: '¿Cuál es la sílaba tónica (la que suena más fuerte) en "ca-mi-sa"?', opciones: ['mi', 'ca', 'sa'], indiceCorrecto: 0, explicacion: 'Pronunciamos ca-MI-sa.' },
        { enunciado: '¿Cuál palabra tiene 3 sílabas (trisílaba)?', opciones: ['Cuaderno (cua-der-no)', 'Pan', 'Computadora'], indiceCorrecto: 0, explicacion: 'Cua-der-no tiene 3 sílabas.' },
        { enunciado: '¿Para qué sirven los puntos suspensivos (...)?', opciones: ['Para dejar una idea en suspenso o incompleta', 'Para sumar números', 'Para separar sílabas'], indiceCorrecto: 0, explicacion: 'Son siempre tres puntos (...).' },
        { enunciado: '¿Cómo se divide en sílabas "árbol"?', opciones: ['ár-bol', 'á-rbol', 'árbo-l'], indiceCorrecto: 0, explicacion: 'Tiene 2 sílabas (bisílaba).' },
        { enunciado: '¿Qué signo se usa para encerrar una aclaración dentro de una oración?', opciones: ['Paréntesis ( )', 'Signo de exclamación ¡ !', 'Punto y coma ;'], indiceCorrecto: 0, explicacion: 'Los paréntesis añaden datos extra.' },
        { enunciado: '¿Cuál de estas palabras tiene un diptongo (dos vocales en la misma sílaba)?', opciones: ['Cielo (cie-lo)', 'Poeta (po-e-ta)', 'León (le-ón)'], indiceCorrecto: 0, explicacion: 'La i y la e van juntas en "cie".' },
        { enunciado: '¿Qué tipo de punto separa dos párrafos distintos en un texto?', opciones: ['Punto y aparte', 'Punto y seguido', 'Dos puntos'], indiceCorrecto: 0, explicacion: 'Indica cambio de párrafo.' },
        { enunciado: '¿Cuál oración está mejor puntuada?', opciones: ['¡Hola, Sofía! ¿Cómo estás hoy?', 'Hola Sofía como estas hoy', '¡Hola Sofía? ¿Cómo estás!'], indiceCorrecto: 0, explicacion: 'Usa coma vocativa y signos dobles correctos.' }
      ]
    };
  }

  // ==================== GENERADOR DE EVALUACIONES EXTRA POR RACHA SEMANAL (15 INCISOS) ====================
  private crearTestExtraRacha(
    id: string,
    numero: number,
    titulo: string,
    icono: string,
    semana: number,
    rachaReq: number,
    actReq: number,
    materia: ModuloId
  ): TestTematico {
    const bancos: Record<ModuloId, PreguntaEvaluacion[]> = {
      matematicas: [
        { enunciado: '¿Cuánto es (4 x 5) + 12?', opciones: ['32', '28', '36'], indiceCorrecto: 0, explicacion: '20 + 12 = 32.' },
        { enunciado: 'Si un tren lleva 6 vagones con 9 pasajeros cada uno, ¿cuántos van en total?', opciones: ['54 pasajeros', '45 pasajeros', '63 pasajeros'], indiceCorrecto: 0, explicacion: '6 x 9 = 54.' },
        { enunciado: '¿Qué fracción de una semana representan 3 días?', opciones: ['3/7', '7/3', '3/5'], indiceCorrecto: 0, explicacion: 'La semana tiene 7 días.' },
        { enunciado: '¿Cuánto es 250 + 375?', opciones: ['625', '525', '615'], indiceCorrecto: 0, explicacion: '250 + 375 = 625.' },
        { enunciado: 'Si repartes 64 cartas entre 8 jugadores, ¿cuántas recibe cada uno?', opciones: ['8 cartas', '7 cartas', '9 cartas'], indiceCorrecto: 0, explicacion: '64 ÷ 8 = 8.' },
        { enunciado: '¿Cuál es el triple de 15?', opciones: ['45', '30', '60'], indiceCorrecto: 0, explicacion: '15 x 3 = 45.' },
        { enunciado: '¿Cuántos minutos hay en 2 horas y media?', opciones: ['150 minutos', '120 minutos', '180 minutos'], indiceCorrecto: 0, explicacion: '120 + 30 = 150 min.' },
        { enunciado: '¿Cuánto es 900 - 455?', opciones: ['445', '545', '455'], indiceCorrecto: 0, explicacion: '445 + 455 = 900.' },
        { enunciado: 'Un cuadrado tiene un perímetro de 36 cm. ¿Cuánto mide cada lado?', opciones: ['9 cm', '6 cm', '12 cm'], indiceCorrecto: 0, explicacion: '36 ÷ 4 = 9 cm.' },
        { enunciado: '¿Cuánto es 7 x 9 + 7?', opciones: ['70', '63', '77'], indiceCorrecto: 0, explicacion: '63 + 7 = 70.' },
        { enunciado: 'Si compras 3 juguetes de $24 cada uno, ¿cuánto pagas?', opciones: ['$72', '$62', '$74'], indiceCorrecto: 0, explicacion: '3 x 24 = $72.' },
        { enunciado: '¿Qué número sigue: 1, 4, 9, 16, 25, ___?', opciones: ['36', '30', '35'], indiceCorrecto: 0, explicacion: 'Son cuadrados: 6 x 6 = 36.' },
        { enunciado: '¿Cuánto es la cuarta parte de 100?', opciones: ['25', '50', '20'], indiceCorrecto: 0, explicacion: '100 ÷ 4 = 25.' },
        { enunciado: 'Si tienes $100 y gastas $38 y luego $22, ¿cuánto te queda?', opciones: ['$40', '$50', '$30'], indiceCorrecto: 0, explicacion: '38 + 22 = 60; 100 - 60 = $40.' },
        { enunciado: '¿Cuánto es 12 x 5?', opciones: ['60', '50', '72'], indiceCorrecto: 0, explicacion: '12 x 5 = 60.' }
      ],
      lectura: [
        { enunciado: 'Lee: "El faro encendía su luz giratoria cada noche para guiar a los barcos entre la niebla". ¿Para qué servía el faro?', opciones: ['Para evitar que los barcos chocaran en la oscuridad', 'Para pescar', 'Para calentar el mar'], indiceCorrecto: 0, explicacion: 'Guiaba a los navegantes.' },
        { enunciado: '¿Qué significa el refrán "Al que madruga, Dios le ayuda"?', opciones: ['Ser puntual y empezar temprano trae buenos resultados', 'Hay que dormir todo el día', 'No hay que desayunar'], indiceCorrecto: 0, explicacion: 'Valora la diligencia.' },
        { enunciado: '¿Qué significa "Camarón que se duerme se lo lleva la corriente"?', opciones: ['Hay que estar atentos y no descuidar nuestras metas', 'Los camarones saben nadar', 'Es bueno dormirse en clase'], indiceCorrecto: 0, explicacion: 'Invita a estar alerta.' },
        { enunciado: 'Lee: "A pesar de la lluvia, los exploradores armaron su tienda y encendieron sus linternas". ¿Cómo eran los exploradores?', opciones: ['Preparados y perseverantes', 'Miedosos', 'Descuidados'], indiceCorrecto: 0, explicacion: 'Supieron adaptarse al clima.' },
        { enunciado: '¿Qué palabra significa "persona que siente gran amor por los libros"?', opciones: ['Bibliófilo', 'Astrónomo', 'Biólogo'], indiceCorrecto: 0, explicacion: 'Biblio = libro, filo = amor.' },
        { enunciado: 'En una obra de teatro, ¿cómo se llaman las indicaciones entre paréntesis sobre cómo deben moverse los actores?', opciones: ['Acotaciones', 'Estrofas', 'Moralejas'], indiceCorrecto: 0, explicacion: 'Guían la actuación.' },
        { enunciado: 'Lee: "La biblioteca estaba tan silenciosa que se oía el pasar de las hojas". ¿Qué ambiente describe?', opciones: ['Calma y concentración', 'Mucho ruido', 'Una fiesta'], indiceCorrecto: 0, explicacion: 'Describe silencio absoluto.' },
        { enunciado: '¿Qué es una metáfora?', opciones: ['Nombrar algo con otra imagen poética por su parecido ("perlas de rocío")', 'Una lista de precios', 'Una pregunta'], indiceCorrecto: 0, explicacion: 'Embellece el lenguaje.' },
        { enunciado: '¿Cuál es el propósito de una carta formal?', opciones: ['Comunicar un mensaje claro y respetuoso a una persona o institución', 'Contar un chiste', 'Escribir una receta'], indiceCorrecto: 0, explicacion: 'Usa saludo, cuerpo y despedida.' },
        { enunciado: 'Lee: "Tras meses de ensayo, la orquesta tocó sin una sola nota fuera de lugar". ¿Qué logró la orquesta?', opciones: ['Una presentación perfecta gracias a la práctica', 'Olvidar la canción', 'Romper los instrumentos'], indiceCorrecto: 0, explicacion: 'La constancia dio frutos.' },
        { enunciado: '¿Qué significa inferir cuando leemos?', opciones: ['Deducir información que no está escrita literalmente usando pistas del texto', 'Leer al revés', 'Saltar capítulos'], indiceCorrecto: 0, explicacion: 'Es leer entre líneas.' },
        { enunciado: '¿Qué elemento distingue a una historieta o cómic?', opciones: ['Viñetas con dibujos y globos de diálogo', 'Solo párrafos largos sin dibujos', 'Tablas numéricas'], indiceCorrecto: 0, explicacion: 'Combina narración gráfica y texto.' },
        { enunciado: '¿Qué indica un globo de diálogo con forma de nube en un cómic?', opciones: ['Que el personaje está pensando', 'Que está gritando', 'Que está llorando'], indiceCorrecto: 0, explicacion: 'Representa pensamientos.' },
        { enunciado: '¿Por qué es útil subrayar las ideas clave mientras estudias?', opciones: ['Ayuda a recordar y repasar lo más importante', 'Para rayar todo el libro', 'Para leer más lento'], indiceCorrecto: 0, explicacion: 'Es una gran técnica de estudio.' },
        { enunciado: '¿Qué enseñanza deja leer todos los días al menos 15 minutos?', opciones: ['Amplía tu vocabulario, imaginación y comprensión', 'Cansa la mente sin beneficio', 'No sirve de nada'], indiceCorrecto: 0, explicacion: 'La lectura diaria fortalece el cerebro.' }
      ],
      ambiente: [
        { enunciado: '¿Cuál es el planeta más grande del Sistema Solar?', opciones: ['Júpiter', 'Marte', 'Mercurio'], indiceCorrecto: 0, explicacion: 'Es un gigante gaseoso.' },
        { enunciado: '¿Por qué los océanos son fundamentales para el clima de la Tierra?', opciones: ['Absorben calor y CO2 y producen más de la mitad del oxígeno', 'Porque no tienen vida', 'Porque son de agua dulce'], indiceCorrecto: 0, explicacion: 'Regulan la temperatura global.' },
        { enunciado: '¿Qué animal mexicano es el felino más grande de América?', opciones: ['El jaguar', 'El ocelote', 'El gato montés'], indiceCorrecto: 0, explicacion: 'Habita en selvas del sur de México.' },
        { enunciado: '¿Qué ocurre con los corales cuando sube demasiado la temperatura del mar?', opciones: ['Sufren blanqueamiento y pierden sus algas simbióticas', 'Crecen el doble', 'Se vuelven de hierro'], indiceCorrecto: 0, explicacion: 'Por eso debemos frenar el calentamiento global.' },
        { enunciado: '¿Qué instrumento mide la temperatura ambiental?', opciones: ['Termómetro', 'Barómetro', 'Brújula'], indiceCorrecto: 0, explicacion: 'Mide grados Celsius.' },
        { enunciado: '¿Qué fenómeno ocurre cuando la Luna se interpone entre el Sol y la Tierra?', opciones: ['Eclipse solar', 'Eclipse lunar', 'Marea baja'], indiceCorrecto: 0, explicacion: 'La Luna proyecta su sombra sobre la Tierra.' },
        { enunciado: '¿Qué son los microplásticos en el mar?', opciones: ['Fragmentos diminutos de plástico que dañan a peces y aves marinas', 'Algas comestibles', 'Cristales de sal'], indiceCorrecto: 0, explicacion: 'Provienen de basura plástica degradada.' },
        { enunciado: '¿Qué capa de la Tierra contiene el aire que respiramos?', opciones: ['La atmósfera', 'La litosfera', 'El núcleo'], indiceCorrecto: 0, explicacion: 'Envuelve todo el planeta.' },
        { enunciado: '¿Cuál es el satélite natural de la Tierra?', opciones: ['La Luna', 'Marte', 'El Sol'], indiceCorrecto: 0, explicacion: 'Gira alrededor de nuestro planeta.' },
        { enunciado: '¿Qué tipo de bosque mexicano tiene neblina constante, helechos y quetzales?', opciones: ['Bosque mesófilo de montaña (bosque de niebla)', 'Desierto', 'Sabana'], indiceCorrecto: 0, explicacion: 'Es uno de los ecosistemas más ricos en biodiversidad.' },
        { enunciado: '¿Por qué los manglares protegen las costas?', opciones: ['Frenan la fuerza de huracanes y sirven de criadero de peces', 'Secan el océano', 'Contaminan la playa'], indiceCorrecto: 0, explicacion: 'Son barreras naturales vitales.' },
        { enunciado: '¿Qué planeta es conocido como el "planeta rojo" por el óxido de hierro en su suelo?', opciones: ['Marte', 'Venus', 'Saturno'], indiceCorrecto: 0, explicacion: 'Marte tiene ese color característico.' },
        { enunciado: '¿Qué acción protege a las tortugas marinas cuando nacen en la playa?', opciones: ['Mantener las playas limpias y sin luces artificiales brillantes de noche', 'Dejar basura en la arena', 'Encender fogatas sobre los nidos'], indiceCorrecto: 0, explicacion: 'Las crías se guían por la luz natural del mar.' },
        { enunciado: '¿Qué es la biodiversidad?', opciones: ['La gran variedad de seres vivos (plantas, animales, hongos) en la Tierra', 'Un solo tipo de árbol', 'Un edificio'], indiceCorrecto: 0, explicacion: 'Bio = vida, diversidad = variedad.' },
        { enunciado: '¿Cuánto tarda la Tierra en dar una vuelta completa alrededor del Sol?', opciones: ['365 días (1 año)', '24 horas', '30 días'], indiceCorrecto: 0, explicacion: 'Es el movimiento de traslación.' }
      ],
      ortografia: [
        { enunciado: '¿Cuál palabra es homófona de "bello" (hermoso)?', opciones: ['Vello (pelo fino)', 'Belo', 'Velo'], indiceCorrecto: 0, explicacion: 'Suenan igual pero se escriben distinto.' },
        { enunciado: '¿Cuál es la diferencia entre "ay", "hay" y "ahí"?', opciones: ['"Hay" es de haber, "ahí" es lugar y "¡ay!" es exclamación', 'Todas significan lo mismo', 'Ninguna lleva H'], indiceCorrecto: 0, explicacion: 'Son palabras homófonas muy importantes.' },
        { enunciado: '¿Cuál palabra se escribe con Z?', opciones: ['Zanahoria / Zapato', 'Zilla', 'Zelva'], indiceCorrecto: 0, explicacion: 'Zapato y zanahoria van con Z.' },
        { enunciado: '¿Cuál palabra se escribe con G suave antes de E (usando U muda)?', opciones: ['Guitarra / Juguete', 'Juguete con j', 'Girasol'], indiceCorrecto: 0, explicacion: 'Gue, gui llevan U muda para sonar suave.' },
        { enunciado: '¿Cuál palabra lleva J?', opciones: ['Jirafa / Reloj', 'Jente', 'Jigante'], indiceCorrecto: 0, explicacion: 'Jirafa y reloj se escriben con J.' },
        { enunciado: '¿Cómo se escribe correctamente el número después del quince?', opciones: ['Dieciséis', 'Diesiseis', 'Diez y seis'], indiceCorrecto: 0, explicacion: 'Va en una palabra con C, S y tilde.' },
        { enunciado: '¿Cuál palabra está bien escrita?', opciones: ['Excursión', 'Escursión', 'Excurción'], indiceCorrecto: 0, explicacion: 'Ex- y -sión.' },
        { enunciado: '¿Qué significa la palabra "tubo" con B?', opciones: ['Pieza cilíndrica hueca', 'Del verbo tener (él tuvo)', 'Un animal'], indiceCorrecto: 0, explicacion: 'Tubo (objeto) con B; tuvo (tener) con V.' },
        { enunciado: '¿Cuál palabra está bien escrita?', opciones: ['Maravilloso', 'Marabilloso', 'Maraviyoso'], indiceCorrecto: 0, explicacion: 'V y LL: maravilloso.' },
        { enunciado: '¿Cuál es el superlativo correcto de "bueno"?', opciones: ['Buenísimo', 'Buenícimo', 'Vuenísimo'], indiceCorrecto: 0, explicacion: 'Terminación -ísimo va con S y tilde.' },
        { enunciado: '¿Cuál palabra lleva C?', opciones: ['Paciencia', 'Pasiencia', 'Pasienzia'], indiceCorrecto: 0, explicacion: 'Paciencia se escribe con C.' },
        { enunciado: 'Completa: "El niño ___ (verbo hacer) su tarea ayer".', opciones: ['hizo', 'izo', 'hiso'], indiceCorrecto: 0, explicacion: 'Hizo lleva H y Z.' },
        { enunciado: '¿Cuál palabra está bien escrita?', opciones: ['Atención', 'Atensión', 'Atenzión'], indiceCorrecto: 0, explicacion: 'Atención va con C.' },
        { enunciado: '¿Cuál palabra lleva LL?', opciones: ['Lluvia / Llave', 'Yuvia', 'Lluvyia'], indiceCorrecto: 0, explicacion: 'Lluvia y llave se escriben con LL.' },
        { enunciado: 'Completa: "Vamos ___ ver una película" (preposición).', opciones: ['a', 'ha', 'ah'], indiceCorrecto: 0, explicacion: 'La preposición "a" va sin H.' }
      ]
    };

    return {
      id,
      numero,
      titulo,
      icono,
      esPorRacha: true,
      semanaDesbloqueo: semana,
      rachaRequerida: rachaReq,
      actividadesRequeridas: actReq,
      preguntas: bancos[materia]
    };
  }
}
