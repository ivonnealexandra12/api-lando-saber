import { Component, OnInit, OnDestroy, inject, ChangeDetectorRef, NgZone } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { Subscription } from 'rxjs';
import { FirebaseService } from '../../services/firebase.service';

export type GrupoEdadMate = '6-7' | '8-9' | '10-12';

export interface EjercicioTema {
  pregunta: string;
  respuestaCorrecta: number;
  opciones: number[];
}

export interface TemaMatematicas {
  id: string;
  titulo: string;
  grupoEdad: GrupoEdadMate;
  videosEmbed: string[];
  explicacion500Palabras: string;
  ejercicios: EjercicioTema[];
}

export interface RetoTabla {
  tabla: number;
  multiplicador: number;
  resultado: number;
  opciones: number[];
}

@Component({
  selector: 'app-matematicas',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './matematicas.html',
  styleUrl: './matematicas.css'
})
export class Matematicas implements OnInit, OnDestroy {
  private router = inject(Router);
  private sanitizer = inject(DomSanitizer);
  private firebaseService = inject(FirebaseService);
  private cdr = inject(ChangeDetectorRef);
  private ngZone = inject(NgZone);

  private puntosSub: Subscription | null = null;

  puntos: number = Number(localStorage.getItem('apilando_puntos') || 0);
  edadNino: number = 8;
  grupoEdadActivo: GrupoEdadMate = '8-9';
  temasCompletadosIds: string[] = [];

  vistaActiva: 'clases' | 'tablas' = 'clases';
  temaSeleccionado: TemaMatematicas | null = null;
  mostrarExplicacionCompleta: boolean = false;
  indiceEjercicioTema: number = 0;
  respuestaEjercicioInput: number | null = null;
  mensajeFeedbackTema: string = '';
  esCorrectoTema: boolean | null = null;
  aciertosTema: number = 0;

  tablasDisponibles: number[] = [2, 3, 4, 5, 6, 7, 8, 9, 10];
  tablasDominadas: number[] = [];
  tablaElegida: number | 'todas' = 2;
  modoRespuesta: 'botones' | 'escribir' = 'botones';
  mostrandoRepasoTabla: boolean = false;

  jugandoTablas: boolean = false;
  retosTablas: RetoTabla[] = [];
  indiceRetoTabla: number = 0;
  respuestaTablaInput: number | null = null;
  aciertosPartidaTablas: number = 0;
  feedbackTabla: string = '';
  estadoRespuestaTabla: 'correcto' | 'incorrecto' | null = null;
  partidaTablasTerminada: boolean = false;
  private timerAvanceTabla: any = null;

  bancoTemas: TemaMatematicas[] = [
    // ==================== GRUPO 6 A 7 AÑOS ====================
    {
      id: 'm_6_1',
      grupoEdad: '6-7',
      titulo: '1. Los Números del 1 al 100 y Conteo',
      videosEmbed: [
        'https://www.youtube.com/embed/ulM81mUTbbo',
        'https://www.youtube.com/embed/e1oVA_pY2PY'
      ],
      explicacion500Palabras:
        'Contar del 1 al 100 es como subir una gran escalera mágica donde cada escalón tiene su propio nombre y lugar especial. Al principio comenzamos con los números más pequeños, del 1 al 9, que caben en los dedos de nuestras manos y nos ayudan a contar juguetes, frutas o pasos. Cuando llegamos al número 10, descubrimos algo maravilloso: hemos formado nuestra primera decena completa. A partir de ahí, los números empiezan a trabajar en equipo, juntando una cifra para los grupos de diez y otra cifra para los elementos sueltos que quedan a la derecha.\n\nEntre el 11 y el 19 encontramos nombres muy divertidos como once, doce, trece, catorce y quince, que parecen palabras únicas, y luego vienen dieciséis, diecisiete, dieciocho y diecinueve, que literalmente significan "diez y seis", "diez y siete", "diez y ocho" y "diez y nueve". Una vez que llegamos al 20, la familia del veinte nos acompaña hasta el 29: veintiuno, veintidós, veintitrés... ¡todos pegaditos en una sola palabra!\n\nA partir del número 30, contar se vuelve todavía más ordenado y sencillo porque las familias siguen exactamente el mismo patrón. Tenemos la familia del treinta (30), cuarenta (40), cincuenta (50), sesenta (60), setenta (70), ochenta (80) y noventa (90). En todas estas familias solo tienes que decir el nombre de la decena, agregar la letra "y" y mencionar el número del 1 al 9 que le acompaña, por ejemplo: cuarenta y cinco, sesenta y ocho o noventa y dos.\n\nAdemás de contar de uno en uno hacia adelante, dominar los números hasta el 100 significa aprender a contar hacia atrás como en el despegue de un cohete espacial (10, 9, 8, 7...) y a dar saltos rápidos de 2 en 2, de 5 en 5 o de 10 en 10. Cuando finalmente llegas al 100, has completado una centena entera, formada por diez grupos de diez.',
      ejercicios: this.generarEjerciciosConteo67()
    },
    {
      id: 'm_6_2',
      grupoEdad: '6-7',
      titulo: '2. Sumas Sencillas con Objetos',
      videosEmbed: ['https://www.youtube.com/embed/FY5oSo9bFwM'],
      explicacion500Palabras:
        'Sumar significa juntar, reunir o agregar cosas para saber cuántas tenemos en total. Imagina que tienes 3 manzanas rojas en tu lonchera y tu mamá te regala 2 manzanas verdes más. Si las pones todas juntas sobre la mesa y las cuentas una por una, descubrirás que ahora tienes 5 manzanas. En matemáticas, esa acción se escribe con el signo de más (+), y el signo de igual (=): 3 + 2 = 5.\n\nCada número que juntamos en una suma recibe el nombre de sumando, y el resultado final se llama suma o total. No importa el orden en que juntes los grupos: siempre obtendrás exactamente la misma cantidad. Otro truco fantástico para sumar más rápido sin volver a contar desde el uno es guardar el número más grande en tu cabeza y seguir contando hacia adelante.',
      ejercicios: this.generarEjerciciosSuma67()
    },
    {
      id: 'm_6_3',
      grupoEdad: '6-7',
      titulo: '3. Restas Básicas: Quitar y Contar',
      videosEmbed: ['https://www.youtube.com/embed/42vjqtleG9E'],
      explicacion500Palabras:
        'Restar es la operación contraria a sumar: en lugar de juntar o agregar elementos, restar significa quitar, regalar, gastar o averiguar cuánto falta para llegar a una cantidad. Su símbolo es una rayita horizontal llamada signo menos (-). Si tienes un plato con 7 galletas recién horneadas y te comes 2 galletas, quedan 5 galletas: 7 - 2 = 5.\n\nEn una resta, el número más grande siempre va al principio porque representa el total que teníamos antes de quitar nada. Cuando restamos cero a cualquier número, el resultado sigue siendo el mismo número, y cuando restamos un número consigo mismo, el resultado siempre es 0.',
      ejercicios: this.generarEjerciciosResta67()
    },
    {
      id: 'm_6_4',
      grupoEdad: '6-7',
      titulo: '4. Figuras Geométricas Básicas',
      videosEmbed: ['https://www.youtube.com/embed/CC_SXuBXu_U'],
      explicacion500Palabras:
        'Las cuatro figuras geométricas básicas planas son el círculo, el cuadrado, el triángulo y el rectángulo. El círculo es una figura completamente redonda y curva que no tiene ningún lado recto ni ninguna esquina. El triángulo tiene 3 lados rectos y 3 esquinas o vértices.\n\nEl cuadrado tiene 4 lados rectos iguales y 4 esquinas. El rectángulo también tiene 4 lados rectos y 4 esquinas, pero tiene dos lados largos iguales y dos lados cortos iguales.',
      ejercicios: this.generarEjerciciosFiguras67()
    },
    {
      id: 'm_6_5',
      grupoEdad: '6-7',
      titulo: '5. Decenas y Unidades',
      videosEmbed: ['https://www.youtube.com/embed/eC6-OOfx1tQ'],
      explicacion500Palabras:
        'Cada elemento individual se llama unidad y vale 1. Cuando juntas 10 unidades, formas una decena. En un número de dos cifras como el 34, el número de la derecha representa las unidades sueltas (4) y el número de la izquierda representa cuántas decenas completas tenemos (3 decenas = 30 unidades).',
      ejercicios: this.generarEjerciciosDecenas67()
    },
    {
      id: 'm_6_6',
      grupoEdad: '6-7',
      titulo: '6. Patrones y Secuencias Lógicas',
      videosEmbed: ['https://www.youtube.com/embed/TlxG2HGcQRA'],
      explicacion500Palabras:
        'Un patrón es una regla oculta que se repite una y otra vez de forma ordenada. En secuencias numéricas como 2, 4, 6, 8, 10, cada número se obtiene sumando 2 al anterior, por lo que el siguiente número será 12.',
      ejercicios: this.generarEjerciciosPatrones67()
    },

    // ==================== GRUPO 8 A 9 AÑOS ====================
    {
      id: 'm_8_1',
      grupoEdad: '8-9',
      titulo: '1. Tablas de Multiplicar Facilitadas',
      videosEmbed: ['https://www.youtube.com/embed/stDJ0k6i1mQ'],
      explicacion500Palabras:
        'Multiplicar es una forma rápida de hacer sumas donde todos los números son iguales. Por ejemplo, 4 × 3 significa "4 veces el 3" y da 12. Gracias a la propiedad conmutativa, el orden de los factores no altera el producto: 3 × 7 es lo mismo que 7 × 3 (21).',
      ejercicios: this.generarEjerciciosTablas89()
    },
    {
      id: 'm_8_2',
      grupoEdad: '8-9',
      titulo: '2. Introducción a la División',
      videosEmbed: ['https://www.youtube.com/embed/xNCGGEKh14s'],
      explicacion500Palabras:
        'Dividir es repartir una cantidad en partes exactamente iguales. Si tienes 12 rebanadas de pizza entre 3 amigos, cada uno recibe 4 rebanadas (12 ÷ 3 = 4). La división es la operación inversa a la multiplicación.',
      ejercicios: this.generarEjerciciosDivision89()
    },
    {
      id: 'm_8_3',
      grupoEdad: '8-9',
      titulo: '3. Fracciones Básicas (Medios y cuartos)',
      videosEmbed: ['https://www.youtube.com/embed/37DTLwh8sUc'],
      explicacion500Palabras:
        'Una fracción representa partes iguales de un entero. El numerador (arriba) indica cuántas partes tomamos y el denominador (abajo) en cuántas partes se dividió el entero. Dos medios (2/2) o cuatro cuartos (4/4) forman un entero.',
      ejercicios: this.generarEjerciciosFracciones89()
    },
    {
      id: 'm_8_4',
      grupoEdad: '8-9',
      titulo: '4. Sumas y Restas con Llevada',
      videosEmbed: ['https://www.youtube.com/embed/k46QCr1GofU'],
      explicacion500Palabras:
        'Al sumar columnas empezando por las unidades, si el resultado llega a 10 o más, dejamos la unidad y llevamos la decena a la siguiente columna. En la resta con llevada pedimos prestada 1 decena a la columna vecina.',
      ejercicios: this.generarEjerciciosLlevada89()
    },
    {
      id: 'm_8_5',
      grupoEdad: '8-9',
      titulo: '5. Perímetro y Geometría Plana',
      videosEmbed: ['https://www.youtube.com/embed/d3rI0ONOMMY'],
      explicacion500Palabras:
        'El perímetro es la medida del contorno exterior de una figura. Para calcularlo sumamos la longitud de todos sus lados. En un cuadrado, multiplicamos la medida de un lado por 4.',
      ejercicios: this.generarEjerciciosPerimetro89()
    },
    {
      id: 'm_8_6',
      grupoEdad: '8-9',
      titulo: '6. Unidades de Medida (Metro, litro y kilo)',
      videosEmbed: ['https://www.youtube.com/embed/u3Yz4HCF4uQ'],
      explicacion500Palabras:
        '1 metro equivale a 100 centímetros. 1 litro equivale a 1,000 mililitros. 1 kilogramo equivale a 1,000 gramos (y medio kilo son 500 gramos).',
      ejercicios: this.generarEjerciciosMedidas89()
    },

    // ==================== GRUPO 10 A 12 AÑOS ====================
    {
      id: 'm_10_1',
      grupoEdad: '10-12',
      titulo: '1. Operaciones con Fracciones y Decimales',
      videosEmbed: ['https://www.youtube.com/embed/zBAOT2vUFPI'],
      explicacion500Palabras:
        'Las fracciones y los decimales representan cantidades fraccionarias (por ejemplo, 1/2 = 0.5 y 3/4 = 0.75). Al sumar o restar decimales siempre alineamos verticalmente el punto decimal.',
      ejercicios: this.generarEjerciciosDecimales1012()
    },
    {
      id: 'm_10_2',
      grupoEdad: '10-12',
      titulo: '2. Porcentajes y Regla de Tres',
      videosEmbed: ['https://www.youtube.com/embed/N1vl94ySy94'],
      explicacion500Palabras:
        'Un porcentaje significa "por cada cien". Para calcular el 10% de una cantidad basta con dividirla entre 10, o multiplicar por 10 y dividir entre 100.',
      ejercicios: this.generarEjerciciosPorcentajes1012()
    },
    {
      id: 'm_10_3',
      grupoEdad: '10-12',
      titulo: '3. Potenciación y Raíz Cuadrada',
      videosEmbed: ['https://www.youtube.com/embed/-K0ZSm9IPeY'],
      explicacion500Palabras:
        'Elevar un número al cuadrado significa multiplicarlo por sí mismo (por ejemplo, 5² = 5 × 5 = 25). La raíz cuadrada es la operación inversa: √25 = 5.',
      ejercicios: this.generarEjerciciosPotencias1012()
    },
    {
      id: 'm_10_4',
      grupoEdad: '10-12',
      titulo: '4. Áreas y Volúmenes de Cuerpos Geométricos',
      videosEmbed: ['https://www.youtube.com/embed/yY5beo7bXao'],
      explicacion500Palabras:
        'El área mide la superficie interior de una figura en unidades cuadradas (cm²). Para un rectángulo multiplicamos base por altura (A = b × h).',
      ejercicios: this.generarEjerciciosAreas1012()
    },
    {
      id: 'm_10_5',
      grupoEdad: '10-12',
      titulo: '5. Ecuaciones de Primer Grado con una Incógnita',
      videosEmbed: ['https://www.youtube.com/embed/IHblqjW8RY8'],
      explicacion500Palabras:
        'Resolver una ecuación consiste en despejar la incógnita x usando operaciones inversas: lo que está sumando pasa restando al otro lado de la igualdad.',
      ejercicios: this.generarEjerciciosEcuaciones1012()
    },
    {
      id: 'm_10_6',
      grupoEdad: '10-12',
      titulo: '6. Estadística Básica: Promedio, Moda y Mediana',
      videosEmbed: ['https://www.youtube.com/embed/0DA7Wtz1ddg'],
      explicacion500Palabras:
        'El promedio se obtiene sumando todos los datos y dividiendo entre el total de elementos. La moda es el valor que más se repite y la mediana es el dato central al ordenar de menor a mayor.',
      ejercicios: this.generarEjerciciosEstadistica1012()
    }
  ];

  async ngOnInit(): Promise<void> {
    this.puntosSub = this.firebaseService.puntos$.subscribe((pts) => {
      this.puntos = pts;
      this.cdr.detectChanges();
    });

    const datosFb = await this.firebaseService.obtenerDatosUsuario();
    if (datosFb) {
      this.puntos = Number(datosFb.puntos ?? this.puntos ?? 0);
      this.edadNino = Number(datosFb.edad ?? 8);
      this.asignarGrupoPorEdad(this.edadNino);
      if (Array.isArray(datosFb.matematicasCompletados)) {
        this.temasCompletadosIds = datosFb.matematicasCompletados;
      }
      if (Array.isArray(datosFb.tablasDominadas)) {
        this.tablasDominadas = datosFb.tablasDominadas;
      }
    } else {
      const edadGuardada = localStorage.getItem('apilando_edad');
      if (edadGuardada) {
        this.edadNino = Number(edadGuardada);
        this.asignarGrupoPorEdad(this.edadNino);
      }
      const dominadasGuardadas = localStorage.getItem('apilando_tablas_dominadas');
      if (dominadasGuardadas) {
        this.tablasDominadas = JSON.parse(dominadasGuardadas);
      }
    }
    this.cdr.detectChanges();
  }

  ngOnDestroy(): void {
    if (this.puntosSub) {
      this.puntosSub.unsubscribe();
    }
    if (this.timerAvanceTabla) {
      clearTimeout(this.timerAvanceTabla);
    }
  }

  asignarGrupoPorEdad(edad: number): void {
    if (edad <= 7) this.grupoEdadActivo = '6-7';
    else if (edad <= 9) this.grupoEdadActivo = '8-9';
    else this.grupoEdadActivo = '10-12';
  }

  cambiarGrupoEdad(grupo: GrupoEdadMate): void {
    this.grupoEdadActivo = grupo;
    this.temaSeleccionado = null;
  }

  get temasFiltradosPorEdad(): TemaMatematicas[] {
    return this.bancoTemas.filter((t) => t.grupoEdad === this.grupoEdadActivo);
  }

  getUrlSegura(url: string): SafeResourceUrl {
    return this.sanitizer.bypassSecurityTrustResourceUrl(url);
  }

  abrirTema(tema: TemaMatematicas): void {
    this.temaSeleccionado = tema;
    this.mostrarExplicacionCompleta = false;
    this.indiceEjercicioTema = 0;
    this.respuestaEjercicioInput = null;
    this.mensajeFeedbackTema = '';
    this.esCorrectoTema = null;
    this.aciertosTema = 0;
  }

  async comprobarEjercicioTema(valorEnviado?: number): Promise<void> {
    if (!this.temaSeleccionado || this.esCorrectoTema !== null) return;
    const valor = valorEnviado !== undefined ? valorEnviado : Number(this.respuestaEjercicioInput);
    if ((this.respuestaEjercicioInput === null && valorEnviado === undefined) || isNaN(valor)) {
      this.mensajeFeedbackTema = 'Escribe o selecciona un número para comprobar.';
      this.esCorrectoTema = false;
      return;
    }

    const ejercicioActual = this.temaSeleccionado.ejercicios[this.indiceEjercicioTema];
    if (valor === ejercicioActual.respuestaCorrecta) {
      this.esCorrectoTema = true;
      this.aciertosTema++;
      this.mensajeFeedbackTema = `¡Excelente! ${valor} es correcto (+10 Pts)`;
      this.lanzarConfeti();
      this.puntos = await this.firebaseService.sumarPuntos(10);
    } else {
      this.esCorrectoTema = false;
      this.mensajeFeedbackTema = `Casi... La respuesta correcta era ${ejercicioActual.respuestaCorrecta}. ¡Sigue intentando!`;
    }
    this.cdr.detectChanges();
  }

  async siguienteEjercicioTema(): Promise<void> {
    if (!this.temaSeleccionado) return;
    if (this.indiceEjercicioTema < this.temaSeleccionado.ejercicios.length - 1) {
      this.indiceEjercicioTema++;
      this.respuestaEjercicioInput = null;
      this.mensajeFeedbackTema = '';
      this.esCorrectoTema = null;
    } else {
      this.mensajeFeedbackTema = `¡Completaste los 15 ejercicios con ${this.aciertosTema} aciertos!`;
      if (!this.temasCompletadosIds.includes(this.temaSeleccionado.id)) {
        this.temasCompletadosIds.push(this.temaSeleccionado.id);
      }
      const actualizado = await this.firebaseService.registrarActividadCompletada(
        0,
        { matematicasCompletados: this.temasCompletadosIds },
        'Matemáticas'
      );
      if (actualizado) {
        this.puntos = actualizado.puntos ?? this.puntos;
      }
    }
    this.cdr.detectChanges();
  }

  // ==================== JUEGO INTERACTIVO DE TABLAS (AVANCE FLUIDO Y SIN BLOQUEOS) ====================
  esTablaDominada(tabla: number): boolean {
    return this.tablasDominadas.includes(tabla);
  }

  seleccionarTabla(tabla: number | 'todas'): void {
    this.tablaElegida = tabla;
    this.mostrandoRepasoTabla = false;
  }

  get filasRepasoTablaActual(): { a: number; b: number; res: number }[] {
    const base = this.tablaElegida === 'todas' ? 2 : this.tablaElegida;
    return Array.from({ length: 10 }, (_, i) => ({
      a: base,
      b: i + 1,
      res: base * (i + 1)
    }));
  }

  comenzarPartidaTablas(): void {
    if (this.timerAvanceTabla) {
      clearTimeout(this.timerAvanceTabla);
      this.timerAvanceTabla = null;
    }

    const multiplicadores = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].sort(() => Math.random() - 0.5);
    this.retosTablas = [];

    for (let i = 0; i < 10; i++) {
      const tabla =
        this.tablaElegida === 'todas'
          ? Math.floor(Math.random() * 9) + 2
          : this.tablaElegida;
      const mult = multiplicadores[i];
      const res = tabla * mult;

      const opcionesSet = new Set<number>([res]);
      const candidatos = [
        res + tabla,
        res - tabla,
        res + 1,
        res + 2,
        res + 3,
        res + 4,
        res + 5,
        res - 1,
        res - 2,
        tabla * (mult + 1),
        tabla + mult
      ].filter((n) => n > 0 && n !== res);

      for (const cand of candidatos.sort(() => Math.random() - 0.5)) {
        if (opcionesSet.size < 4) {
          opcionesSet.add(cand);
        }
      }
      let extra = res + 6;
      while (opcionesSet.size < 4) {
        opcionesSet.add(extra++);
      }

      this.retosTablas.push({
        tabla,
        multiplicador: mult,
        resultado: res,
        opciones: Array.from(opcionesSet).sort(() => Math.random() - 0.5)
      });
    }

    this.indiceRetoTabla = 0;
    this.respuestaTablaInput = null;
    this.aciertosPartidaTablas = 0;
    this.feedbackTabla = '';
    this.estadoRespuestaTabla = null;
    this.partidaTablasTerminada = false;
    this.jugandoTablas = true;
    this.cdr.detectChanges();
  }

  comprobarRespuestaTabla(valorDirecto?: number): void {
    if (this.estadoRespuestaTabla !== null || !this.retosTablas[this.indiceRetoTabla]) return;

    const retoActual = this.retosTablas[this.indiceRetoTabla];
    const valorIngresado =
      valorDirecto !== undefined ? valorDirecto : Number(this.respuestaTablaInput);

    if (
      valorDirecto === undefined &&
      (this.respuestaTablaInput === null ||
        String(this.respuestaTablaInput).trim() === '' ||
        isNaN(valorIngresado))
    ) {
      this.feedbackTabla = 'Escribe un número antes de presionar Comprobar.';
      this.cdr.detectChanges();
      return;
    }

    if (valorIngresado === retoActual.resultado) {
      this.estadoRespuestaTabla = 'correcto';
      this.aciertosPartidaTablas++;
      this.feedbackTabla = `¡Muy bien! ${retoActual.tabla} × ${retoActual.multiplicador} = ${retoActual.resultado} (+10 Pts)`;
      this.lanzarConfeti();
      this.firebaseService.sumarPuntos(10).then((nuevoTotal) => {
        this.puntos = nuevoTotal;
        this.cdr.detectChanges();
      });
    } else {
      this.estadoRespuestaTabla = 'incorrecto';
      this.feedbackTabla = `Incorrecto. ${retoActual.tabla} × ${retoActual.multiplicador} = ${retoActual.resultado}`;
    }

    this.cdr.detectChanges();

    if (this.timerAvanceTabla) {
      clearTimeout(this.timerAvanceTabla);
    }

    // Avanza automáticamente al siguiente reto después de 1 segundo dentro de NgZone
    this.timerAvanceTabla = setTimeout(() => {
      this.ngZone.run(() => {
        this.avanzarSiguientePreguntaTabla();
      });
    }, 1000);
  }

  avanzarSiguientePreguntaTabla(): void {
    if (this.timerAvanceTabla) {
      clearTimeout(this.timerAvanceTabla);
      this.timerAvanceTabla = null;
    }

    if (this.indiceRetoTabla < this.retosTablas.length - 1) {
      this.indiceRetoTabla++;
      this.respuestaTablaInput = null;
      this.estadoRespuestaTabla = null;
      this.feedbackTabla = '';
      this.cdr.detectChanges();
    } else {
      this.finalizarPartidaTablas();
    }
  }

  async finalizarPartidaTablas(): Promise<void> {
    this.partidaTablasTerminada = true;
    if (
      this.aciertosPartidaTablas >= 8 &&
      this.tablaElegida !== 'todas' &&
      !this.esTablaDominada(this.tablaElegida)
    ) {
      this.tablasDominadas.push(this.tablaElegida);
      localStorage.setItem('apilando_tablas_dominadas', JSON.stringify(this.tablasDominadas));
      this.lanzarConfeti();
    }
    this.cdr.detectChanges();

    const actualizado = await this.firebaseService.registrarActividadCompletada(
      0,
      { tablasDominadas: this.tablasDominadas },
      'Matemáticas'
    );
    if (actualizado) {
      this.puntos = actualizado.puntos ?? this.puntos;
      this.cdr.detectChanges();
    }
  }

  lanzarConfeti(): void {
    const confettiFn = (window as any).confetti;
    if (typeof confettiFn === 'function') {
      confettiFn({ particleCount: 70, spread: 60, origin: { y: 0.6 } });
    }
  }

  volverAlPanel(): void {
    if (this.timerAvanceTabla) {
      clearTimeout(this.timerAvanceTabla);
    }
    this.router.navigate(['/panel']);
  }

  // GENERADORES DE EJERCICIOS POR TEMA
  private generarEjerciciosConteo67(): EjercicioTema[] {
    return Array.from({ length: 15 }, (_, i) => {
      const base = (i + 1) * 5;
      return {
        pregunta: `¿Qué número sigue después del ${base - 1}?`,
        respuestaCorrecta: base,
        opciones: [base - 2, base, base + 1, base + 10]
      };
    });
  }

  private generarEjerciciosSuma67(): EjercicioTema[] {
    return Array.from({ length: 15 }, (_, i) => {
      const a = (i % 9) + 2;
      const b = ((i * 2) % 8) + 1;
      const res = a + b;
      return {
        pregunta: `Si tienes ${a} manzanas y te dan ${b} más, ¿cuántas tienes? (${a} + ${b})`,
        respuestaCorrecta: res,
        opciones: [res - 1, res, res + 1, res + 2]
      };
    });
  }

  private generarEjerciciosResta67(): EjercicioTema[] {
    return Array.from({ length: 15 }, (_, i) => {
      const a = 10 + (i % 10);
      const b = (i % 7) + 2;
      const res = a - b;
      return {
        pregunta: `Había ${a} globos y se volaron ${b}. ¿Cuántos quedan? (${a} - ${b})`,
        respuestaCorrecta: res,
        opciones: [res - 1, res, res + 1, res + 3]
      };
    });
  }

  private generarEjerciciosFiguras67(): EjercicioTema[] {
    const banco: EjercicioTema[] = [
      { pregunta: '¿Cuántos lados rectos tiene un triángulo?', respuestaCorrecta: 3, opciones: [0, 3, 4, 5] },
      { pregunta: '¿Cuántas esquinas o vértices tiene un cuadrado?', respuestaCorrecta: 4, opciones: [2, 3, 4, 6] },
      { pregunta: '¿Cuántos lados rectos tiene un círculo?', respuestaCorrecta: 0, opciones: [0, 1, 2, 4] },
      { pregunta: '¿Cuántos lados tiene un rectángulo?', respuestaCorrecta: 4, opciones: [3, 4, 5, 6] }
    ];
    return Array.from({ length: 15 }, (_, i) => banco[i % banco.length]);
  }

  private generarEjerciciosDecenas67(): EjercicioTema[] {
    return Array.from({ length: 15 }, (_, i) => {
      const dec = (i % 8) + 1;
      const uni = (i * 3) % 10;
      const res = dec * 10 + uni;
      return {
        pregunta: `¿Qué número se forma con ${dec} decenas y ${uni} unidades?`,
        respuestaCorrecta: res,
        opciones: [res, uni * 10 + dec, res + 10, res - 1]
      };
    });
  }

  private generarEjerciciosPatrones67(): EjercicioTema[] {
    return Array.from({ length: 15 }, (_, i) => {
      const paso = (i % 3) + 2;
      const inicio = i + 1;
      const res = inicio + paso * 3;
      return {
        pregunta: `Completa la secuencia: ${inicio}, ${inicio + paso}, ${inicio + paso * 2}, ...`,
        respuestaCorrecta: res,
        opciones: [res - 1, res, res + paso, res + 1]
      };
    });
  }

  private generarEjerciciosTablas89(): EjercicioTema[] {
    return Array.from({ length: 15 }, (_, i) => {
      const a = (i % 8) + 2;
      const b = ((i + 3) % 9) + 2;
      const res = a * b;
      return {
        pregunta: `Calcula sin pistas: ${a} × ${b} = ?`,
        respuestaCorrecta: res,
        opciones: [res - a, res, res + a, res + 2]
      };
    });
  }

  private generarEjerciciosDivision89(): EjercicioTema[] {
    return Array.from({ length: 15 }, (_, i) => {
      const divisor = (i % 7) + 2;
      const cociente = ((i + 2) % 8) + 2;
      const dividendo = divisor * cociente;
      return {
        pregunta: `Reparte ${dividendo} en ${divisor} partes iguales: ${dividendo} ÷ ${divisor} = ?`,
        respuestaCorrecta: cociente,
        opciones: [cociente - 1, cociente, cociente + 1, cociente + 2]
      };
    });
  }

  private generarEjerciciosFracciones89(): EjercicioTema[] {
    const banco: EjercicioTema[] = [
      { pregunta: '¿Cuántos medios (1/2) forman una pizza entera?', respuestaCorrecta: 2, opciones: [1, 2, 3, 4] },
      { pregunta: '¿Cuántos cuartos (1/4) forman un pastel entero?', respuestaCorrecta: 4, opciones: [2, 3, 4, 8] },
      { pregunta: 'Si partes una barra en 4 y comes 1 pedazo, ¿cuántos cuartos quedan?', respuestaCorrecta: 3, opciones: [1, 2, 3, 4] },
      { pregunta: '¿Cuántos cuartos equivalen a medio litro (1/2)?', respuestaCorrecta: 2, opciones: [1, 2, 3, 4] }
    ];
    return Array.from({ length: 15 }, (_, i) => banco[i % banco.length]);
  }

  private generarEjerciciosLlevada89(): EjercicioTema[] {
    return Array.from({ length: 15 }, (_, i) => {
      const a = 27 + i * 3;
      const b = 15 + (i % 9);
      const res = a + b;
      return {
        pregunta: `Resuelve la suma con llevada: ${a} + ${b} = ?`,
        respuestaCorrecta: res,
        opciones: [res - 10, res, res + 10, res + 1]
      };
    });
  }

  private generarEjerciciosPerimetro89(): EjercicioTema[] {
    return Array.from({ length: 15 }, (_, i) => {
      const lado = i + 3;
      const res = lado * 4;
      return {
        pregunta: `¿Cuál es el perímetro de un cuadrado cuyos lados miden ${lado} cm?`,
        respuestaCorrecta: res,
        opciones: [lado * 2, res, res + 4, lado + 4]
      };
    });
  }

  private generarEjerciciosMedidas89(): EjercicioTema[] {
    const banco: EjercicioTema[] = [
      { pregunta: '¿Cuántos centímetros tiene 1 metro?', respuestaCorrecta: 100, opciones: [10, 50, 100, 1000] },
      { pregunta: '¿Cuántos gramos tiene 1 kilogramo?', respuestaCorrecta: 1000, opciones: [100, 250, 500, 1000] },
      { pregunta: '¿Cuántos gramos son medio kilo?', respuestaCorrecta: 500, opciones: [200, 250, 500, 1000] },
      { pregunta: '¿Cuántos mililitros tiene 1 litro?', respuestaCorrecta: 1000, opciones: [10, 100, 500, 1000] }
    ];
    return Array.from({ length: 15 }, (_, i) => banco[i % banco.length]);
  }

  private generarEjerciciosDecimales1012(): EjercicioTema[] {
    return Array.from({ length: 15 }, (_, i) => {
      const a = (i + 1) * 1.5;
      const b = 2.5;
      const res = a + b;
      return {
        pregunta: `Calcula: ${a} + ${b} = ?`,
        respuestaCorrecta: res,
        opciones: [res - 1, res, res + 0.5, res + 1]
      };
    });
  }

  private generarEjerciciosPorcentajes1012(): EjercicioTema[] {
    return Array.from({ length: 15 }, (_, i) => {
      const base = (i + 2) * 100;
      const res = base * 0.1;
      return {
        pregunta: `Calcula el 10% de ${base}:`,
        respuestaCorrecta: res,
        opciones: [res / 2, res, res * 2, res + 10]
      };
    });
  }

  private generarEjerciciosPotencias1012(): EjercicioTema[] {
    return Array.from({ length: 15 }, (_, i) => {
      const base = (i % 10) + 2;
      const res = base * base;
      return {
        pregunta: `Calcula ${base}² (${base} al cuadrado):`,
        respuestaCorrecta: res,
        opciones: [base * 2, res, res + base, res - 1]
      };
    });
  }

  private generarEjerciciosAreas1012(): EjercicioTema[] {
    return Array.from({ length: 15 }, (_, i) => {
      const b = (i % 8) + 4;
      const h = ((i + 2) % 6) + 3;
      const res = b * h;
      return {
        pregunta: `Calcula el área (cm²) de un rectángulo de base ${b} cm y altura ${h} cm:`,
        respuestaCorrecta: res,
        opciones: [(b + h) * 2, res, res + b, res - h]
      };
    });
  }

  private generarEjerciciosEcuaciones1012(): EjercicioTema[] {
    return Array.from({ length: 15 }, (_, i) => {
      const x = i + 2;
      const suma = (i % 7) + 3;
      const total = x + suma;
      return {
        pregunta: `Encuentra el valor de x: x + ${suma} = ${total}`,
        respuestaCorrecta: x,
        opciones: [x - 1, x, x + 1, total + suma]
      };
    });
  }

  private generarEjerciciosEstadistica1012(): EjercicioTema[] {
    return Array.from({ length: 15 }, (_, i) => {
      const base = (i % 6) + 5;
      return {
        pregunta: `Calcula el promedio de: ${base - 1}, ${base}, ${base + 1}`,
        respuestaCorrecta: base,
        opciones: [base - 1, base, base + 1, base * 3]
      };
    });
  }
}
