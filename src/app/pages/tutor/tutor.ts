import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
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
export class Tutor implements OnInit {
  private router = inject(Router);
  private firebaseService = inject(FirebaseService);

  nombreEstudiante: string = 'Estudiante';
  edadNino: number = 7;
  nivelTexto: string = 'Nivel 6-7';
  puntosTotales: number = 0;
  actividadesCompletadasCount: number = 0;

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
    // ==================== MÓDULO 1: MATEMÁTICAS (6 EVALUACIONES) ====================
    {
      id: 'matematicas',
      nombre: 'Matemáticas',
      icono: '🔢',
      colorTema: 'azul',
      descripcion: '6 evaluaciones temáticas sobre sumas, tablas, divisiones, fracciones, geometría y medidas.',
      tests: [
        {
          id: 'mat-1', numero: 1, titulo: 'Sumas y Restas Rápidas', icono: '➕',
          preguntas: [
            { enunciado: '¿Cuánto es 28 + 15?', opciones: ['43', '33', '53'], indiceCorrecto: 0, explicacion: '20 + 10 = 30, y 8 + 5 = 13; 30 + 13 = 43.' },
            { enunciado: 'Si tienes 50 canicas y regalas 18, ¿cuántas te quedan?', opciones: ['32', '42', '28'], indiceCorrecto: 0, explicacion: '50 - 18 = 32 canicas.' },
            { enunciado: '¿Cuál es el resultado de 14 + 19 + 6?', opciones: ['39', '29', '41'], indiceCorrecto: 0, explicacion: '14 + 6 = 20, y 20 + 19 = 39.' },
            { enunciado: '¿Qué número falta en: 45 - ___ = 27?', opciones: ['18', '22', '16'], indiceCorrecto: 0, explicacion: '45 - 27 = 18.' },
            { enunciado: 'En una cesta hay 24 manzanas rojas y 17 verdes. ¿Cuántas hay en total?', opciones: ['41', '31', '43'], indiceCorrecto: 0, explicacion: '24 + 17 = 41 manzanas.' }
          ]
        },
        {
          id: 'mat-2', numero: 2, titulo: 'Tablas de Multiplicar', icono: '✖️',
          preguntas: [
            { enunciado: '¿Cuánto es 3 × 8?', opciones: ['24', '21', '27'], indiceCorrecto: 0, explicacion: '3 × 8 = 24.' },
            { enunciado: '¿Cuál es el resultado de 6 × 7?', opciones: ['42', '36', '48'], indiceCorrecto: 0, explicacion: '6 × 7 = 42.' },
            { enunciado: '¿Cuánto es 8 × 9?', opciones: ['72', '81', '64'], indiceCorrecto: 0, explicacion: '8 × 9 = 72.' },
            { enunciado: 'Si compras 4 paquetes con 6 lápices cada uno, ¿cuántos lápices tienes?', opciones: ['24', '10', '20'], indiceCorrecto: 0, explicacion: '4 × 6 = 24 lápices.' },
            { enunciado: '¿Cuánto es 7 × 8?', opciones: ['56', '54', '49'], indiceCorrecto: 0, explicacion: '7 × 8 = 56.' }
          ]
        },
        {
          id: 'mat-3', numero: 3, titulo: 'Reparto y Divisiones Exactas', icono: '➗',
          preguntas: [
            { enunciado: 'Si repartes 24 dulces entre 4 amigos en partes iguales, ¿cuántos recibe cada uno?', opciones: ['6 dulces', '5 dulces', '8 dulces'], indiceCorrecto: 0, explicacion: '24 ÷ 4 = 6 dulces para cada amigo.' },
            { enunciado: '¿Cuánto es 35 ÷ 5?', opciones: ['7', '6', '8'], indiceCorrecto: 0, explicacion: '5 × 7 = 35, por lo tanto 35 ÷ 5 = 7.' },
            { enunciado: 'Tienes 27 flores y haces ramos de 3 flores. ¿Cuántos ramos armas?', opciones: ['9 ramos', '8 ramos', '7 ramos'], indiceCorrecto: 0, explicacion: '27 ÷ 3 = 9 ramos.' },
            { enunciado: '¿Cuánto es 48 ÷ 6?', opciones: ['8', '7', '9'], indiceCorrecto: 0, explicacion: '6 × 8 = 48.' },
            { enunciado: 'Si 36 alumnos forman 6 equipos iguales, ¿cuántos niños hay en cada equipo?', opciones: ['6 niños', '5 niños', '7 niños'], indiceCorrecto: 0, explicacion: '36 ÷ 6 = 6 niños por equipo.' }
          ]
        },
        {
          id: 'mat-4', numero: 4, titulo: 'Fracciones Divertidas', icono: '🍕',
          preguntas: [
            { enunciado: 'Si cortas una pizza en 4 rebanadas iguales y te comes 1, ¿qué fracción comiste?', opciones: ['1/4 (un cuarto)', '1/2 (un medio)', '4/1'], indiceCorrecto: 0, explicacion: '1 rebanada de 4 partes iguales es 1/4.' },
            { enunciado: '¿Cuántos medios (1/2) forman una naranja entera?', opciones: ['2 medios', '4 medios', '3 medios'], indiceCorrecto: 0, explicacion: 'Dos mitades (1/2 + 1/2) forman 1 entero.' },
            { enunciado: '¿Qué fracción es mayor: 1/2 de pastel o 1/4 del mismo pastel?', opciones: ['1/2 de pastel', '1/4 de pastel', 'Son iguales'], indiceCorrecto: 0, explicacion: 'La mitad (1/2) es el doble de grande que un cuarto (1/4).' },
            { enunciado: '¿Cuánto es 2/5 + 1/5?', opciones: ['3/5', '3/10', '2/5'], indiceCorrecto: 0, explicacion: 'Con el mismo denominador se suman los numeradores: 2 + 1 = 3/5.' },
            { enunciado: 'Si un chocolate tiene 8 cuadritos y compartes 4, ¿qué parte regalaste?', opciones: ['La mitad (4/8)', 'Un cuarto (2/8)', 'Todo (8/8)'], indiceCorrecto: 0, explicacion: '4 de 8 es exactamente la mitad.' }
          ]
        },
        {
          id: 'mat-5', numero: 5, titulo: 'Figuras Geométricas y Cuerpos', icono: '📐',
          preguntas: [
            { enunciado: '¿Cuántos lados iguales tiene un cuadrado?', opciones: ['4 lados iguales', '3 lados iguales', '5 lados iguales'], indiceCorrecto: 0, explicacion: 'El cuadrado tiene 4 lados iguales y 4 ángulos rectos.' },
            { enunciado: '¿Qué figura geométrica tiene 3 lados y 3 vértices?', opciones: ['Triángulo', 'Rectángulo', 'Pentágono'], indiceCorrecto: 0, explicacion: 'Tri-ángulo significa tres ángulos y tres lados.' },
            { enunciado: '¿Cuántos lados tiene un hexágono como las celdas de las abejas?', opciones: ['6 lados', '5 lados', '8 lados'], indiceCorrecto: 0, explicacion: 'Un hexágono tiene 6 lados.' },
            { enunciado: '¿A qué cuerpo geométrico se parece un dado?', opciones: ['Cubo', 'Esfera', 'Cilindro'], indiceCorrecto: 0, explicacion: 'Un dado tiene 6 caras cuadradas iguales: es un cubo.' },
            { enunciado: '¿Cuánto mide el perímetro de un triángulo cuyos lados miden 5 cm cada uno?', opciones: ['15 cm', '10 cm', '25 cm'], indiceCorrecto: 0, explicacion: 'Perímetro = suma de sus lados: 5 + 5 + 5 = 15 cm.' }
          ]
        },
        {
          id: 'mat-6', numero: 6, titulo: 'Reloj, Dinero y Medidas', icono: '⏰',
          preguntas: [
            { enunciado: '¿Cuántos minutos tiene 1 hora completa?', opciones: ['60 minutos', '30 minutos', '100 minutos'], indiceCorrecto: 0, explicacion: '1 hora equivale a 60 minutos.' },
            { enunciado: 'Si un cuaderno cuesta $17 y pagas con un billete de $20, ¿cuánto cambio te dan?', opciones: ['$3', '$4', '$5'], indiceCorrecto: 0, explicacion: '20 - 17 = $3 de cambio.' },
            { enunciado: '¿Cuántos centímetros hay en 1 metro?', opciones: ['100 cm', '10 cm', '1,000 cm'], indiceCorrecto: 0, explicacion: '1 metro = 100 centímetros.' },
            { enunciado: 'Si la clase empieza a las 9:00 y dura 45 minutos, ¿a qué hora termina?', opciones: ['9:45', '9:30', '10:00'], indiceCorrecto: 0, explicacion: '9:00 + 45 minutos = 9:45.' },
            { enunciado: '¿Qué unidad usas para medir el agua de una botella grande?', opciones: ['Litros', 'Kilómetros', 'Gramos'], indiceCorrecto: 0, explicacion: 'Los líquidos se miden en litros y mililitros.' }
          ]
        }
      ]
    },

    // ==================== MÓDULO 2: COMPRENSIÓN LECTORA (6 EVALUACIONES) ====================
    {
      id: 'lectura',
      nombre: 'Comprensión Lectora',
      icono: '📚',
      colorTema: 'morado',
      descripcion: '6 evaluaciones sobre cuentos clásicos, fábulas, poemas, leyendas mexicanas, partes del cuento y comprensión.',
      tests: [
        {
          id: 'lec-1', numero: 1, titulo: 'Cuentos Clásicos', icono: '🐷',
          preguntas: [
            { enunciado: 'En "Los Tres Cerditos", ¿por qué resistió la casa del hermano mayor?', opciones: ['Porque la construyó con ladrillos y dedicación', 'Porque era de madera', 'Porque estaba escondida'], indiceCorrecto: 0, explicacion: 'Los ladrillos resistieron los soplidos del lobo.' },
            { enunciado: '¿Qué llevaba Caperucita Roja en su cesta para su abuela?', opciones: ['Pan y miel', 'Frutas y queso', 'Libros'], indiceCorrecto: 0, explicacion: 'Llevaba pan y miel.' },
            { enunciado: 'En "El Patito Feo", ¿en qué ave se transformó?', opciones: ['En un cisne blanco', 'En un águila', 'En un flamenco'], indiceCorrecto: 0, explicacion: 'Descubrió que era un cisne.' },
            { enunciado: '¿Cómo se llamaba el fiel escudero de Don Quijote?', opciones: ['Sancho Panza', 'Guillermo Tell', 'Geppetto'], indiceCorrecto: 0, explicacion: 'Sancho Panza lo acompañó.' },
            { enunciado: '¿Qué enseñanza deja "La Tortuga y la Liebre"?', opciones: ['La constancia vence a la arrogancia', 'Es mejor dormir en la carrera', 'Correr sin mirar'], indiceCorrecto: 0, explicacion: 'Paso a paso llegó a la meta.' }
          ]
        },
        {
          id: 'lec-2', numero: 2, titulo: 'Fábulas y Moralejas', icono: '🦊',
          preguntas: [
            { enunciado: '¿Qué es la moraleja de una fábula?', opciones: ['La enseñanza o consejo que deja la historia', 'El nombre del autor', 'El dibujo de la portada'], indiceCorrecto: 0, explicacion: 'Las fábulas siempre terminan con una enseñanza moral.' },
            { enunciado: 'En "El León y el Ratón", ¿cómo ayudó el pequeño ratón al león?', opciones: ['Royendo la red de los cazadores para liberarlo', 'Trayéndole comida', 'Llamando a otros leones'], indiceCorrecto: 0, explicacion: 'Hasta los más pequeños pueden ayudar a los más grandes.' },
            { enunciado: 'En "La Cigarra y la Hormiga", ¿qué hacía la hormiga durante el verano?', opciones: ['Guardaba alimento para el invierno', 'Dormía todo el día', 'Tocaba la guitarra'], indiceCorrecto: 0, explicacion: 'Trabajó con previsión antes de que llegara el frío.' },
            { enunciado: 'En "El Pastorcito Mentiroso", ¿por qué nadie le creyó cuando llegó el lobo de verdad?', opciones: ['Porque había dicho muchas mentiras antes', 'Porque estaba muy lejos', 'Porque nadie tenía teléfono'], indiceCorrecto: 0, explicacion: 'Quien miente pierde la confianza de los demás.' },
            { enunciado: '¿Quiénes suelen ser los protagonistas de las fábulas?', opciones: ['Animales que hablan y actúan como personas', 'Robots espaciales', 'Automóviles'], indiceCorrecto: 0, explicacion: 'Las fábulas usan animales con cualidades humanas.' }
          ]
        },
        {
          id: 'lec-3', numero: 3, titulo: 'Leyendas Tradicionales', icono: '🌙',
          preguntas: [
            { enunciado: 'Según la leyenda mexicana, ¿qué ave le regaló el fuego a los humanos?', opciones: ['El tlacuache (con su cola)', 'El colibrí', 'La lechuza'], indiceCorrecto: 0, explicacion: 'Por eso la cola del tlacuache quedó pelona según la leyenda.' },
            { enunciado: 'En la leyenda del Popocatépetl e Iztaccíhuatl, ¿quiénes eran los protagonistas?', opciones: ['Un valiente guerrero y una princesa', 'Dos hermanos pescadores', 'Un rey y un dragón'], indiceCorrecto: 0, explicacion: 'Dos jóvenes enamorados convertidos en volcanes.' },
            { enunciado: 'Según la leyenda maya, ¿para qué crearon los dioses al colibrí?', opciones: ['Para llevar buenos deseos y pensamientos de un lugar a otro', 'Para cuidar el oro', 'Para hacer llover'], indiceCorrecto: 0, explicacion: 'El colibrí es mensajero de buenos deseos.' },
            { enunciado: '¿Qué es una leyenda?', opciones: ['Un relato tradicional que mezcla hechos reales con fantasía', 'Una noticia del periódico de hoy', 'Una receta de cocina'], indiceCorrecto: 0, explicacion: 'Se transmite de generación en generación en los pueblos.' },
            { enunciado: 'En la leyenda del Conejo en la Luna, ¿por qué Quetzalcóatl puso su figura en la Luna?', opciones: ['Por la generosidad del conejo al ofrecerse para ayudarlo', 'Porque el conejo sabía volar', 'Porque era muy rápido'], indiceCorrecto: 0, explicacion: 'Premió su bondad dejándolo brillar en la Luna.' }
          ]
        },
        {
          id: 'lec-4', numero: 4, titulo: 'Poemas y Rimas', icono: '🎶',
          preguntas: [
            { enunciado: '¿Qué palabra rima con "estrella"?', opciones: ['Bella', 'Sol', 'Nube'], indiceCorrecto: 0, explicacion: 'Estrella y bella terminan con el mismo sonido (-ella).' },
            { enunciado: '¿Cómo se llama cada línea de un poema?', opciones: ['Verso', 'Párrafo', 'Capítulo'], indiceCorrecto: 0, explicacion: 'Cada renglón corto de un poema se llama verso.' },
            { enunciado: '¿Cómo se llama el conjunto de versos separados por un espacio en un poema?', opciones: ['Estrofa', 'Oración', 'Índice'], indiceCorrecto: 0, explicacion: 'Los versos se agrupan en estrofas.' },
            { enunciado: '¿Qué palabra rima con "canción"?', opciones: ['Corazón', 'Guitarra', 'Canto'], indiceCorrecto: 0, explicacion: 'Canción y corazón comparten la terminación -ón.' },
            { enunciado: '¿Para qué sirven los poemas principalmente?', opciones: ['Para expresar emociones, belleza y sentimientos con ritmo', 'Para dar instrucciones de armado', 'Para listar precios'], indiceCorrecto: 0, explicacion: 'La poesía transmite emociones mediante el lenguaje artístico.' }
          ]
        },
        {
          id: 'lec-5', numero: 5, titulo: 'Estructura del Cuento', icono: '📖',
          preguntas: [
            { enunciado: '¿Cuáles son las 3 partes principales de un cuento?', opciones: ['Inicio, desarrollo (nudo) y desenlace (final)', 'Título, índice y portada', 'Suma, resta y total'], indiceCorrecto: 0, explicacion: 'Todo cuento presenta personajes al inicio, un problema en el desarrollo y una solución al final.' },
            { enunciado: '¿En qué parte del cuento aparece el problema o conflicto principal?', opciones: ['En el desarrollo o nudo', 'En los agradecimientos', 'En el código de barras'], indiceCorrecto: 0, explicacion: 'El nudo es la parte más emocionante donde ocurre el reto.' },
            { enunciado: '¿Con qué frase suelen comenzar muchos cuentos tradicionales?', opciones: ['"Había una vez..."', '"Colorín colorado..."', '"En resumen..."'], indiceCorrecto: 0, explicacion: '"Había una vez..." introduce el inicio de la historia.' },
            { enunciado: '¿Cómo se llama el personaje principal de una historia?', opciones: ['Protagonista', 'Narrador', 'Ilustrador'], indiceCorrecto: 0, explicacion: 'El protagonista es quien vive la aventura principal.' },
            { enunciado: '¿Quién es el narrador en un cuento?', opciones: ['La voz que cuenta lo que sucede en la historia', 'Quien imprime el libro', 'Quien vende el libro'], indiceCorrecto: 0, explicacion: 'El narrador relata los hechos y acciones.' }
          ]
        },
        {
          id: 'lec-6', numero: 6, titulo: 'Idea Principal y Detalles', icono: '🔍',
          preguntas: [
            { enunciado: 'Lee: "Las abejas visitan las flores para recoger néctar y llevar polen de una planta a otra". ¿De qué trata el texto?', opciones: ['Del trabajo de las abejas en las flores', 'De cómo hacer pasteles', 'De los peces del mar'], indiceCorrecto: 0, explicacion: 'La idea principal habla de las abejas y la polinización.' },
            { enunciado: 'Lee: "Sofía guardó su paraguas y sus botas porque el cielo estaba despejado". ¿Cómo estaba el clima?', opciones: ['Soleado y sin lluvia', 'Tormentoso', 'Nevando'], indiceCorrecto: 0, explicacion: 'Si guardó el paraguas por cielo despejado, no iba a llover.' },
            { enunciado: '¿Para qué sirve el título de una lectura?', opciones: ['Para darnos una pista del tema principal', 'Para adornar la última página', 'Para contar las palabras'], indiceCorrecto: 0, explicacion: 'El título resume o anticipa de qué trata el texto.' },
            { enunciado: 'Lee: "El camaleón cambia el color de su piel para esconderse de sus depredadores". ¿Por qué cambia de color?', opciones: ['Para protegerse y camuflarse', 'Porque tiene frío', 'Porque quiere dormir'], indiceCorrecto: 0, explicacion: 'El camuflaje le ayuda a pasar desapercibido.' },
            { enunciado: 'Si no entiendes una palabra mientras lees, ¿qué debes hacer?', opciones: ['Leer la oración completa o buscarla en el diccionario', 'Cerrar el libro y rendirte', 'Saltarte toda la página'], indiceCorrecto: 0, explicacion: 'El contexto de la oración y el diccionario aclaran el significado.' }
          ]
        }
      ]
    },

    // ==================== MÓDULO 3: CIENCIAS Y MEDIO AMBIENTE (6 EVALUACIONES) ====================
    {
      id: 'ambiente',
      nombre: 'Ciencias y Medio Ambiente',
      icono: '🌱',
      colorTema: 'verde',
      descripcion: '6 evaluaciones sobre reciclaje, agua, energía verde, ecosistemas, animales y cambio climático.',
      tests: [
        {
          id: 'amb-1', numero: 1, titulo: 'Reciclaje y Cuidado del Agua', icono: '♻️',
          preguntas: [
            { enunciado: '¿En qué contenedor va una cáscara de plátano?', opciones: ['Orgánico', 'Reciclable', 'Peligroso'], indiceCorrecto: 0, explicacion: 'Los restos de fruta sirven para composta.' },
            { enunciado: '¿Qué debes hacer mientras te cepillas los dientes?', opciones: ['Cerrar la llave del agua', 'Dejarla abierta', 'Abrir dos llaves'], indiceCorrecto: 0, explicacion: 'Ahorra hasta 12 litros por minuto.' },
            { enunciado: '¿Qué energía aprovecha la luz del Sol?', opciones: ['Energía Solar', 'Energía Eólica', 'Energía de Carbón'], indiceCorrecto: 0, explicacion: 'Los paneles solares captan luz solar.' },
            { enunciado: '¿Qué gas absorben los árboles para limpiar el aire?', opciones: ['Dióxido de carbono (CO2)', 'Helio', 'Vapor'], indiceCorrecto: 0, explicacion: 'Absorben CO2 y liberan oxígeno.' },
            { enunciado: '¿Por qué son vitales las abejas para las plantas?', opciones: ['Porque polinizan las flores', 'Porque hacen ruido', 'Porque comen hojas'], indiceCorrecto: 0, explicacion: 'Sin polinizadores no crecerían muchas frutas.' }
          ]
        },
        {
          id: 'amb-2', numero: 2, titulo: 'Las 3 Erres: Reduce, Reutiliza, Recicla', icono: '🌍',
          preguntas: [
            { enunciado: '¿Qué significa "Reducir"?', opciones: ['Usar menos bolsas, plásticos y desperdiciar menos', 'Comprar el doble de cosas', 'Tirar todo a la calle'], indiceCorrecto: 0, explicacion: 'Reducir es evitar generar basura innecesaria.' },
            { enunciado: 'Si usas un frasco de vidrio limpio para guardar lápices, ¿qué estás haciendo?', opciones: ['Reutilizar', 'Contaminar', 'Desperdiciar'], indiceCorrecto: 0, explicacion: 'Darle una segunda vida a un objeto es reutilizar.' },
            { enunciado: '¿De qué material se fabrica el papel y el cartón?', opciones: ['De la celulosa de los árboles', 'De plástico', 'De metal'], indiceCorrecto: 0, explicacion: 'Reciclar papel salva miles de árboles.' },
            { enunciado: '¿Qué debes hacer con las pilas o baterías usadas?', opciones: ['Llevarlas a un centro de acopio especial', 'Tirarlas al río', 'Enterrarlas en el jardín'], indiceCorrecto: 0, explicacion: 'Las pilas contienen metales pesados que contaminan el suelo.' },
            { enunciado: '¿Cuál es mejor opción para ir de compras con tu familia?', opciones: ['Llevar bolsas de tela reutilizables', 'Pedir 10 bolsas de plástico desechables', 'Tirar las cajas'], indiceCorrecto: 0, explicacion: 'Una bolsa de tela reemplaza cientos de bolsas plásticas.' }
          ]
        },
        {
          id: 'amb-3', numero: 3, titulo: 'Plantas y Fotosíntesis', icono: '🌻',
          preguntas: [
            { enunciado: '¿Cómo se llama el proceso por el cual las plantas fabrican su alimento con luz solar?', opciones: ['Fotosíntesis', 'Evaporación', 'Digestión'], indiceCorrecto: 0, explicacion: 'La fotosíntesis transforma luz, agua y CO2 en energía y oxígeno.' },
            { enunciado: '¿Qué parte de la planta absorbe agua y minerales de la tierra?', opciones: ['La raíz', 'La flor', 'La semilla'], indiceCorrecto: 0, explicacion: 'Las raíces sujetan la planta y absorben nutrientes.' },
            { enunciado: '¿Qué gas liberan las plantas que todos los seres vivos necesitamos para respirar?', opciones: ['Oxígeno', 'Humo', 'Gasolina'], indiceCorrecto: 0, explicacion: 'Los bosques son los pulmones del planeta.' },
            { enunciado: '¿Qué necesita una semilla para germinar y crecer sana?', opciones: ['Agua, tierra fértil, aire y luz del sol', 'Solo oscuridad y plástico', 'Refresco'], indiceCorrecto: 0, explicacion: 'Agua, luz y nutrientes activan la germinación.' },
            { enunciado: '¿Qué parte de la planta se convierte en fruto con semillas?', opciones: ['La flor polinizada', 'La raíz', 'La corteza'], indiceCorrecto: 0, explicacion: 'Tras la polinización, la flor desarrolla el fruto.' }
          ]
        },
        {
          id: 'amb-4', numero: 4, titulo: 'Ecosistemas y Animales', icono: '🦎',
          preguntas: [
            { enunciado: '¿Dónde vive de forma natural el ajolote mexicano?', opciones: ['En los canales y lagos de Xochimilco', 'En el desierto seco', 'En el Polo Norte'], indiceCorrecto: 0, explicacion: 'El ajolote es un anfibio endémico de los lagos del Valle de México.' },
            { enunciado: '¿Cómo se llaman los animales que solo comen plantas?', opciones: ['Herbívoros', 'Carnívoros', 'Omnívoros'], indiceCorrecto: 0, explicacion: 'Los herbívoros se alimentan de hojas, frutos y hierbas.' },
            { enunciado: '¿Qué tipo de ecosistema tiene muy poca lluvia, arena y cactus?', opciones: ['El desierto', 'La selva tropical', 'El arrecife de coral'], indiceCorrecto: 0, explicacion: 'Los cactus almacenan agua para sobrevivir en el desierto.' },
            { enunciado: '¿Por qué es importante proteger a los animales en peligro de extinción?', opciones: ['Porque cada especie mantiene el equilibrio de la naturaleza', 'Porque no sirven para nada', 'Para encerrarlos en jaulas pequeñas'], indiceCorrecto: 0, explicacion: 'Todas las especies cumplen una función en la cadena alimentaria.' },
            { enunciado: '¿Cómo se llaman los animales que nacen de un huevo (como aves y tortugas)?', opciones: ['Ovíparos', 'Vivíparos', 'Mamíferos'], indiceCorrecto: 0, explicacion: 'Ovíparo significa que nace de un huevo.' }
          ]
        },
        {
          id: 'amb-5', numero: 5, titulo: 'El Ciclo del Agua', icono: '💧',
          preguntas: [
            { enunciado: '¿Qué pasa con el agua del mar cuando el Sol la calienta?', opciones: ['Se evapora y sube en forma de vapor', 'Se convierte en piedra', 'Desaparece para siempre'], indiceCorrecto: 0, explicacion: 'El calor del Sol produce la evaporación.' },
            { enunciado: '¿Cómo se forman las nubes en el cielo?', opciones: ['Cuando el vapor de agua se enfría y se condensa en gotitas', 'Con humo de fábricas', 'Con algodón'], indiceCorrecto: 0, explicacion: 'La condensación forma las nubes.' },
            { enunciado: '¿Cómo se llama cuando el agua de las nubes cae en forma de lluvia o nieve?', opciones: ['Precipitación', 'Evaporación', 'Filtración'], indiceCorrecto: 0, explicacion: 'La precipitación devuelve el agua a la tierra y los ríos.' },
            { enunciado: '¿Qué porcentaje aproximado de la Tierra está cubierto por agua?', opciones: ['Alrededor del 70%', 'Solo el 5%', 'El 100%'], indiceCorrecto: 0, explicacion: 'Casi tres cuartas partes del planeta son agua, pero poca es dulce.' },
            { enunciado: '¿Por qué debemos cuidar el agua dulce de ríos y lagos?', opciones: ['Porque es muy escasa y la necesitamos para vivir', 'Porque sobra demasiada', 'Porque es salada'], indiceCorrecto: 0, explicacion: 'Menos del 3% del agua del mundo es agua dulce.' }
          ]
        },
        {
          id: 'amb-6', numero: 6, titulo: 'Energías Limpias y Planeta Verde', icono: '🌬️',
          preguntas: [
            { enunciado: '¿Qué energía limpia produce electricidad gracias a la fuerza del viento?', opciones: ['Energía Eólica', 'Energía Solar', 'Gasolina'], indiceCorrecto: 0, explicacion: 'Los aerogeneradores giran con el viento.' },
            { enunciado: '¿Qué acción ayuda a ahorrar electricidad en casa?', opciones: ['Apagar las luces y aparatos que no estás usando', 'Dejar la TV prendida toda la noche', 'Abrir el refrigerador a cada rato'], indiceCorrecto: 0, explicacion: 'Apagar luces ahorra energía y reduce emisiones.' },
            { enunciado: '¿Qué transporte NO contamina el aire con humo?', opciones: ['La bicicleta', 'Un camión viejo con humo negro', 'Una motocicleta sin filtro'], indiceCorrecto: 0, explicacion: 'La bicicleta es saludable y cero emisiones.' },
            { enunciado: '¿Para qué sirve plantar árboles en parques y bosques?', opciones: ['Dan sombra, limpian el aire y son hogar de aves', 'Para ensuciar las calles', 'Para gastar agua'], indiceCorrecto: 0, explicacion: 'Reforestar combate el calentamiento global.' },
            { enunciado: '¿Qué es la composta?', opciones: ['Abono natural hecho con cáscaras y hojas secas', 'Un tipo de plástico', 'Un refresco'], indiceCorrecto: 0, explicacion: 'La composta nutre la tierra de forma ecológica.' }
          ]
        }
      ]
    },

    // ==================== MÓDULO 4: ORTOGRAFÍA Y GRAMÁTICA (6 EVALUACIONES) ====================
    {
      id: 'ortografia',
      nombre: 'Ortografía y Gramática',
      icono: '✏️',
      colorTema: 'naranja',
      descripcion: '6 evaluaciones sobre B/V, C/S/Z, uso de H, acentuación, mayúsculas y signos de puntuación.',
      tests: [
        {
          id: 'ort-1', numero: 1, titulo: 'Reglas de Ortografía y Acentos', icono: '🅱️',
          preguntas: [
            { enunciado: 'Después de la letra M (como en ta___or), siempre se escribe:', opciones: ['B (tambor)', 'V (tamvor)'], indiceCorrecto: 0, explicacion: 'Siempre se escribe B después de M.' },
            { enunciado: '¿Cuál es el plural correcto de "pez"?', opciones: ['Peces', 'Pezes', 'Peses'], indiceCorrecto: 0, explicacion: 'La Z cambia a C antes de E.' },
            { enunciado: '¿Qué palabras llevan tilde SIEMPRE sin excepción?', opciones: ['Las esdrújulas (pájaro, música)', 'Las agudas', 'Las graves'], indiceCorrecto: 0, explicacion: 'Todas las esdrújulas llevan tilde.' },
            { enunciado: 'En español, ¿cómo se escriben los signos de pregunta?', opciones: ['Al principio y al final (¿Cómo estás?)', 'Solo al final (Cómo estás?)', 'Solo al principio'], indiceCorrecto: 0, explicacion: 'Siempre abrimos (¿) y cerramos (?).' },
            { enunciado: '¿Cuál palabra está bien escrita?', opciones: ['Pingüino', 'Pinguino', 'Pinjüino'], indiceCorrecto: 0, explicacion: 'Lleva diéresis (ü) para que suene la u.' }
          ]
        },
        {
          id: 'ort-2', numero: 2, titulo: 'Uso Correcto de B y V', icono: '🔤',
          preguntas: [
            { enunciado: 'Completa correctamente: "El perro es muy ama___le".', opciones: ['amable (con b)', 'amavle (con v)'], indiceCorrecto: 0, explicacion: 'Las palabras terminadas en -ble se escriben con B.' },
            { enunciado: 'Después de la letra N (como en i___ierno), se escribe:', opciones: ['V (invierno)', 'B (inbierno)'], indiceCorrecto: 0, explicacion: 'Después de N siempre va V (invierno, envidia, enviar).' },
            { enunciado: '¿Cuál palabra está escrita correctamente?', opciones: ['Bicicleta', 'Vicicleta', 'Bisicleta'], indiceCorrecto: 0, explicacion: 'El prefijo bi- (dos) se escribe con B.' },
            { enunciado: 'Completa: "Ayer nosotros juga___amos en el parque".', opciones: ['jugábamos (con b)', 'jugávamos (con v)'], indiceCorrecto: 0, explicacion: 'Los verbos en pasado terminados en -aba, -ábamos van con B.' },
            { enunciado: '¿Cómo se escribe el animal que nos da leche?', opciones: ['Vaca', 'Baca'], indiceCorrecto: 0, explicacion: 'Vaca (animal) va con V; baca con B es el portaequipajes del coche.' }
          ]
        },
        {
          id: 'ort-3', numero: 3, titulo: 'Palabras con H y Sin H', icono: '🏠',
          preguntas: [
            { enunciado: 'Las palabras que empiezan con "hue-" (como ___evo y ___eso) se escriben:', opciones: ['Con H (huevo, hueso)', 'Sin H (uevo, ueso)'], indiceCorrecto: 0, explicacion: 'Todas las palabras que empiezan por hue-, hie-, hui- llevan H.' },
            { enunciado: '¿Cuál palabra está bien escrita?', opciones: ['Helado', 'Elado', 'Heladoo'], indiceCorrecto: 0, explicacion: 'Helado lleva H inicial.' },
            { enunciado: 'Completa: "La ___ormiga lleva una hoja".', opciones: ['hormiga (con h)', 'ormiga (sin h)'], indiceCorrecto: 0, explicacion: 'Hormiga se escribe con H.' },
            { enunciado: '¿Cómo se escribe el saludo cordial?', opciones: ['¡Hola!', '¡Ola!'], indiceCorrecto: 0, explicacion: '¡Hola! de saludo lleva H; ola sin H es la onda del mar.' },
            { enunciado: 'Completa: "En el jardín crecen muchas ___ierbas".', opciones: ['hierbas (con h)', 'ierbas (sin h)'], indiceCorrecto: 0, explicacion: 'Empieza por hie-, por lo tanto lleva H.' }
          ]
        },
        {
          id: 'ort-4', numero: 4, titulo: 'Uso de R, RR y Mayúsculas', icono: '👑',
          preguntas: [
            { enunciado: '¿Cuándo se escribe doble "rr"?', opciones: ['Entre dos vocales cuando suena fuerte (perro, carro)', 'Al principio de una palabra (rrosa)', 'Después de N (enrrique)'], indiceCorrecto: 0, explicacion: 'Nunca se escribe rr al inicio ni después de l, n, s.' },
            { enunciado: '¿Cuál palabra está escrita correctamente?', opciones: ['Alrededor', 'Alrrededor', 'Arededor'], indiceCorrecto: 0, explicacion: 'Después de L suena fuerte pero se escribe con una sola R.' },
            { enunciado: '¿Qué palabras deben empezar SIEMPRE con letra Mayúscula?', opciones: ['Los nombres propios de personas, ciudades y países', 'Todos los animales', 'Todos los colores'], indiceCorrecto: 0, explicacion: 'México, Sofía y Guadalajara empiezan con mayúscula.' },
            { enunciado: '¿Qué se escribe inmediatamente después de un punto y seguido?', opciones: ['Letra Mayúscula', 'Letra minúscula', 'Una coma'], indiceCorrecto: 0, explicacion: 'Después de punto siempre iniciamos con mayúscula.' },
            { enunciado: '¿Cuál oración usa bien las mayúsculas?', opciones: ['Mi amigo Carlos vive en Guanajuato.', 'mi amigo carlos vive en guanajuato.', 'Mi Amigo Carlos Vive En Guanajuato.'], indiceCorrecto: 0, explicacion: 'Se usa mayúscula al iniciar la oración y en nombres propios.' }
          ]
        },
        {
          id: 'ort-5', numero: 5, titulo: 'Sinónimos y Antónimos', icono: '🔄',
          preguntas: [
            { enunciado: '¿Cuál es un SINÓNIMO (significado parecido) de "feliz"?', opciones: ['Contento', 'Triste', 'Enojado'], indiceCorrecto: 0, explicacion: 'Feliz y contento significan lo mismo.' },
            { enunciado: '¿Cuál es el ANTÓNIMO (significado opuesto) de "gigante"?', opciones: ['Diminuto', 'Enorme', 'Alto'], indiceCorrecto: 0, explicacion: 'Lo contrario de gigante es diminuto.' },
            { enunciado: '¿Cuál es un sinónimo de "rápido"?', opciones: ['Veloz', 'Lento', 'Pesado'], indiceCorrecto: 0, explicacion: 'Rápido y veloz son sinónimos.' },
            { enunciado: '¿Cuál es el antónimo de "abrir"?', opciones: ['Cerrar', 'Destapar', 'Iniciar'], indiceCorrecto: 0, explicacion: 'Abrir y cerrar son acciones opuestas.' },
            { enunciado: '¿Cuál es un sinónimo de "bonito"?', opciones: ['Hermoso', 'Feo', 'Sucio'], indiceCorrecto: 0, explicacion: 'Bonito y hermoso tienen significado similar.' }
          ]
        },
        {
          id: 'ort-6', numero: 6, titulo: 'Sustantivos, Adjetivos y Verbos', icono: '📝',
          preguntas: [
            { enunciado: '¿Qué clase de palabra indica una ACCIÓN (como correr, saltar, leer)?', opciones: ['Verbo', 'Sustantivo', 'Adjetivo'], indiceCorrecto: 0, explicacion: 'Los verbos expresan acciones o estados.' },
            { enunciado: 'En "El gato negro duerme", ¿qué palabra es el ADJETIVO (cualidad)?', opciones: ['Negro', 'Gato', 'Duerme'], indiceCorrecto: 0, explicacion: '"Negro" describe cómo es el gato.' },
            { enunciado: '¿Cuál de estas palabras es un SUSTANTIVO (nombra persona, animal o cosa)?', opciones: ['Montaña', 'Cantar', 'Alegre'], indiceCorrecto: 0, explicacion: 'Montaña nombra un elemento de la naturaleza.' },
            { enunciado: 'En "Los niños juegan en el patio", ¿cuál es el verbo?', opciones: ['Juegan', 'Niños', 'Patio'], indiceCorrecto: 0, explicacion: 'Juegan es la acción que realizan los niños.' },
            { enunciado: '¿Qué adjetivo completa mejor: "La tortuga es muy ___"?', opciones: ['lenta', 'correr', 'caparazón'], indiceCorrecto: 0, explicacion: '"Lenta" es el adjetivo que califica a la tortuga.' }
          ]
        }
      ]
    }
  ];

  async ngOnInit(): Promise<void> {
    const datosFb = await this.firebaseService.obtenerDatosUsuario();
    if (datosFb) {
      this.nombreEstudiante = datosFb.nombre || 'Estudiante';
      this.edadNino = datosFb.edad ?? 7;
      this.puntosTotales = datosFb.puntos ?? 0;
      this.actividadesCompletadasCount = datosFb.actividadesCompletadasCount ?? 0;

      if (datosFb.resultadosEvaluador) {
        this.resultadosPorTest = datosFb.resultadosEvaluador;
        Object.keys(this.resultadosPorTest).forEach(id => this.testsCompletados.add(id));
      }
    } else {
      const uRaw = localStorage.getItem('usuario_apilando');
      if (uRaw) {
        const u = JSON.parse(uRaw);
        this.nombreEstudiante = u.nombre || 'Estudiante';
        this.edadNino = u.edad ?? 7;
        this.puntosTotales = u.puntos ?? 0;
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
      Object.keys(this.resultadosPorTest).forEach(id => this.testsCompletados.add(id));
    }
  }

  abrirModulo(modulo: ModuloEvaluacion): void {
    this.moduloSeleccionado = modulo;
    this.testActivo = null;
  }

  volverAModulos(): void {
    this.moduloSeleccionado = null;
    this.testActivo = null;
  }

  iniciarTest(test: TestTematico): void {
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

  responderPregunta(indiceOpcion: number): void {
    if (!this.testActivo || this.opcionSeleccionada !== null) return;
    this.opcionSeleccionada = indiceOpcion;
    const pregunta = this.testActivo.preguntas[this.indicePregunta];
    if (indiceOpcion === pregunta.indiceCorrecto) {
      this.esCorrectaActual = true;
      this.aciertosTest++;
      this.puntosTotales += 10;
      localStorage.setItem('apilando_puntos', String(this.puntosTotales));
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

      if (this.aciertosTest >= 4) {
        this.puntosTotales += 20;
        localStorage.setItem('apilando_puntos', String(this.puntosTotales));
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
      puntosFuertes: todos.filter(r => r.porcentaje >= 80),
      puntosDebiles: todos.filter(r => r.porcentaje < 80),
      historialReciente: [...todos].reverse().slice(0, 10)
    };

    localStorage.setItem('apilando_progreso_padres', JSON.stringify(resumenPadres));
    await this.firebaseService.actualizarDatosUsuario({
      puntos: this.puntosTotales,
      actividadesCompletadasCount: this.actividadesCompletadasCount,
      resultadosEvaluador: this.resultadosPorTest,
      progresoPadres: resumenPadres
    });
  }

  private resumenMod(id: ModuloId, nombre: string, todos: RegistroTemaProgreso[]) {
    const lista = todos.filter(r => r.moduloId === id);
    const aciertos = lista.reduce((s, r) => s + r.aciertos, 0);
    const total = lista.reduce((s, r) => s + r.total, 0);
    return {
      nombre,
      testsCompletados: lista.length,
      totalTests: 6,
      aciertosAcumulados: aciertos,
      preguntasRespondidas: total,
      porcentaje: total > 0 ? Math.round((aciertos / total) * 100) : 0
    };
  }

  contarTestsCompletadosModulo(modulo: ModuloEvaluacion): number {
    return modulo.tests.filter(t => this.testsCompletados.has(t.id)).length;
  }

  volverAlPanel(): void {
    this.router.navigate(['/panel']);
  }
}